import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, QueryRunner } from 'typeorm';
import { EventEmitter2, OnEvent } from '@nestjs/event-emitter';
import { Deal } from './entities/deal.entity';
import { DealStageHistory } from './entities/deal-stage-history.entity';
import { Pipeline } from '../deal-stages/entities/pipeline.entity';
import { PipelineStage } from '../deal-stages/entities/pipeline-stage.entity';
import { CreateDealDto, UpdateDealDto, ChangeStageDto, QueryDealDto } from './dto';
import { DealStatus } from './enums/deal.enum';
import { PaginatedResult } from '../common/dto/pagination-meta.dto';
import { ErrorCodes } from '../common/constants/error-codes';

@Injectable()
export class DealsService {
  private readonly logger = new Logger(DealsService.name);

  constructor(
    @InjectRepository(Deal)
    private readonly dealRepository: Repository<Deal>,
    @InjectRepository(DealStageHistory)
    private readonly stageHistoryRepository: Repository<DealStageHistory>,
    @InjectRepository(Pipeline)
    private readonly pipelineRepository: Repository<Pipeline>,
    @InjectRepository(PipelineStage)
    private readonly stageRepository: Repository<PipelineStage>,
    private readonly dataSource: DataSource,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async create(dto: CreateDealDto, currentUserId: string): Promise<Deal> {
    // Resolve pipeline
    let pipelineId = dto.pipelineId;
    if (!pipelineId) {
      const defaultPipeline = await this.pipelineRepository.findOne({
        where: { isDefault: true, isActive: true },
      });
      if (!defaultPipeline) {
        throw new BadRequestException('No default pipeline configured');
      }
      pipelineId = defaultPipeline.id;
    }

    // Resolve stage
    let stageId = dto.stageId;
    if (!stageId) {
      const firstStage = await this.stageRepository.findOne({
        where: { pipelineId },
        order: { order: 'ASC' },
      });
      if (!firstStage) {
        throw new BadRequestException('Pipeline has no stages');
      }
      stageId = firstStage.id;
    }

    // Get stage probability
    const stage = await this.stageRepository.findOne({ where: { id: stageId } });

    // Code generation, the deal INSERT and the initial stage-history row all share
    // one transaction so the per-prefix advisory lock taken in `generateDealCode`
    // is still held when the deal row lands.
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    let saved: Deal;
    try {
      const dealCode = await this.generateDealCode(queryRunner);

      const deal = queryRunner.manager.create(Deal, {
        ...dto,
        dealCode,
        pipelineId,
        stageId,
        probability: stage?.probability || 0,
        ownerId: dto.ownerId || currentUserId,
        status: DealStatus.OPEN,
      });

      saved = await queryRunner.manager.save(Deal, deal);

      // Record initial stage history
      const history = queryRunner.manager.create(DealStageHistory, {
        dealId: saved.id,
        oldStageId: null,
        newStageId: stageId,
        changedBy: currentUserId,
      });
      await queryRunner.manager.save(DealStageHistory, history);

      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }

    this.logger.log(`Deal created: ${saved.dealCode} - ${saved.title}`);
    this.eventEmitter.emit('deal.created', { dealId: saved.id });

    return this.findOne(saved.id);
  }

  async findAll(query: QueryDealDto): Promise<PaginatedResult<Deal>> {
    const {
      page = 1,
      limit = 20,
      search,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
      status,
      pipelineId,
      stageId,
      ownerId,
      customerId,
    } = query;

    const skip = (page - 1) * limit;

    const qb = this.dealRepository
      .createQueryBuilder('deal')
      .leftJoinAndSelect('deal.customer', 'customer')
      .leftJoinAndSelect('deal.contact', 'contact')
      .leftJoinAndSelect('deal.owner', 'owner')
      .leftJoinAndSelect('deal.stage', 'stage')
      .leftJoinAndSelect('deal.pipeline', 'pipeline')
      .select([
        'deal.id', 'deal.dealCode', 'deal.title', 'deal.value',
        'deal.probability', 'deal.expectedCloseDate', 'deal.status',
        'deal.pipelineId', 'deal.stageId', 'deal.ownerId', 'deal.customerId',
        'deal.createdAt', 'deal.updatedAt',
        'customer.id', 'customer.companyName', 'customer.customerCode',
        'contact.id', 'contact.firstName', 'contact.lastName',
        'owner.id', 'owner.firstName', 'owner.lastName',
        'stage.id', 'stage.name', 'stage.color', 'stage.order',
        'pipeline.id', 'pipeline.name',
      ]);

    if (search) {
      qb.where(
        '(deal.title ILIKE :search OR deal.dealCode ILIKE :search OR customer.companyName ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    if (status) qb.andWhere('deal.status = :status', { status });
    if (pipelineId) qb.andWhere('deal.pipelineId = :pipelineId', { pipelineId });
    if (stageId) qb.andWhere('deal.stageId = :stageId', { stageId });
    if (ownerId) qb.andWhere('deal.ownerId = :ownerId', { ownerId });
    if (customerId) qb.andWhere('deal.customerId = :customerId', { customerId });

    const allowedSortFields = [
      'dealCode', 'title', 'value', 'probability', 'status',
      'expectedCloseDate', 'createdAt', 'updatedAt',
    ];
    const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
    qb.orderBy(`deal.${safeSortBy}`, sortOrder === 'ASC' ? 'ASC' : 'DESC');

    qb.skip(skip).take(limit);

    const [items, totalItems] = await qb.getManyAndCount();
    return new PaginatedResult(items, totalItems, page, limit);
  }

  /**
   * Get deals grouped by stage for Kanban view.
   */
  async findByPipeline(pipelineId: string): Promise<{ stages: any[] }> {
    const stages = await this.stageRepository.find({
      where: { pipelineId },
      order: { order: 'ASC' },
    });

    const result = await Promise.all(
      stages.map(async (stage) => {
        const deals = await this.dealRepository.find({
          where: { stageId: stage.id, status: DealStatus.OPEN },
          relations: ['customer', 'owner'],
          order: { updatedAt: 'DESC' },
        });

        const totalValue = deals.reduce((sum, d) => sum + Number(d.value || 0), 0);

        return {
          stage: {
            id: stage.id,
            name: stage.name,
            order: stage.order,
            color: stage.color,
            probability: stage.probability,
            isWon: stage.isWon,
            isLost: stage.isLost,
          },
          deals,
          count: deals.length,
          totalValue,
        };
      }),
    );

    return { stages: result };
  }

  async findOne(id: string): Promise<Deal> {
    const deal = await this.dealRepository.findOne({
      where: { id },
      relations: ['customer', 'contact', 'owner', 'stage', 'pipeline', 'lead', 'stageHistories'],
    });

    if (!deal) {
      throw new NotFoundException({
        code: ErrorCodes.DEAL_NOT_FOUND,
        message: 'Deal not found',
      });
    }

    return deal;
  }

  async update(id: string, dto: UpdateDealDto): Promise<Deal> {
    // Load the row for mutation WITHOUT relations. `findOne()` pulls in customer,
    // contact and owner; TypeORM derives FK values from loaded relation objects on
    // save, so a `customerId` / `contactId` / `ownerId` change coming from the DTO
    // would be silently reverted to whatever the stale relation object points at.
    const deal = await this.dealRepository.findOne({ where: { id } });

    if (!deal) {
      throw new NotFoundException({
        code: ErrorCodes.DEAL_NOT_FOUND,
        message: 'Deal not found',
      });
    }

    Object.assign(deal, dto);
    await this.dealRepository.save(deal);
    this.logger.log(`Deal updated: ${deal.dealCode}`);
    return this.findOne(id);
  }

  async changeStage(id: string, dto: ChangeStageDto, userId: string): Promise<Deal> {
    const deal = await this.findOne(id);

    if (deal.status !== DealStatus.OPEN) {
      throw new BadRequestException('Cannot change stage of a closed deal');
    }

    const newStage = await this.stageRepository.findOne({ where: { id: dto.stageId } });
    if (!newStage) {
      throw new NotFoundException({
        code: ErrorCodes.PIPELINE_STAGE_NOT_FOUND,
        message: 'Pipeline stage not found',
      });
    }

    // Ensure stage belongs to same pipeline
    if (newStage.pipelineId !== deal.pipelineId) {
      throw new BadRequestException('Stage does not belong to the deal pipeline');
    }

    const oldStageId = deal.stageId;

    // Update deal.
    // NOTE: `findOne` above eagerly loads the `stage` relation. TypeORM derives the
    // FK from the loaded relation object on save, so setting `stageId` alone would be
    // silently reverted to the old stage. Keep both in sync.
    deal.stageId = newStage.id;
    deal.stage = newStage;
    deal.probability = newStage.probability;

    if (newStage.isWon) {
      deal.status = DealStatus.WON;
      deal.wonAt = new Date();
    } else if (newStage.isLost) {
      if (!dto.lostReason) {
        throw new BadRequestException('Lost reason is required when marking deal as lost');
      }
      deal.status = DealStatus.LOST;
      deal.lostAt = new Date();
      deal.lostReason = dto.lostReason;
    }

    await this.dealRepository.save(deal);

    // Record stage history
    await this.recordStageHistory(deal.id, oldStageId, newStage.id, userId);

    this.logger.log(`Deal ${deal.dealCode} stage changed to ${newStage.name}`);
    this.eventEmitter.emit('deal.stage_changed', {
      dealId: deal.id,
      oldStageId,
      newStageId: newStage.id,
      status: deal.status,
    });

    if (newStage.isWon) {
      this.eventEmitter.emit('deal.won', { dealId: deal.id, value: deal.value });
    } else if (newStage.isLost) {
      this.eventEmitter.emit('deal.lost', { dealId: deal.id, reason: deal.lostReason });
    }

    return this.findOne(id);
  }

  async remove(id: string): Promise<void> {
    const deal = await this.findOne(id);
    await this.dealRepository.softRemove(deal);
    this.logger.log(`Deal soft deleted: ${deal.dealCode}`);
  }

  /**
   * Listen for lead.converted events and create a deal automatically.
   */
  @OnEvent('lead.converted')
  async handleLeadConverted(payload: {
    leadId: string;
    customerId: string | null;
    contactId: string | null;
    ownerId: string;
    dealTitle: string;
    dealValue: number | null;
    stageId?: string;
    convertedBy: string;
  }) {
    this.logger.log(`Handling lead.converted event for lead ${payload.leadId}`);

    const deal = await this.create(
      {
        title: payload.dealTitle,
        customerId: payload.customerId || undefined,
        contactId: payload.contactId || undefined,
        leadId: payload.leadId,
        value: payload.dealValue || 0,
        ownerId: payload.ownerId,
        stageId: payload.stageId,
      },
      payload.convertedBy,
    );

    // Update lead with converted deal ID (fire and forget)
    this.dataSource.query(
      `UPDATE leads SET "convertedDealId" = $1 WHERE id = $2`,
      [deal.id, payload.leadId],
    ).catch((err) => this.logger.error(`Failed to update lead convertedDealId: ${err}`));
  }

  private async recordStageHistory(
    dealId: string,
    oldStageId: string | null,
    newStageId: string,
    changedBy: string,
  ) {
    const history = this.stageHistoryRepository.create({
      dealId,
      oldStageId,
      newStageId,
      changedBy,
    });
    await this.stageHistoryRepository.save(history);
  }

  /**
   * Generate deal code: DEAL-YYYYMMDD-XXXXX
   *
   * MUST run inside the transaction that inserts the deal. See the note on
   * `CustomersService.generateCustomerCode` — `FOR UPDATE` locks only returned
   * rows, so a transaction-scoped advisory lock on the date prefix is what
   * actually serialises concurrent generation.
   */
  private async generateDealCode(queryRunner: QueryRunner): Promise<string> {
    const today = new Date();
    const dateStr =
      today.getFullYear().toString() +
      (today.getMonth() + 1).toString().padStart(2, '0') +
      today.getDate().toString().padStart(2, '0');

    const prefix = `DEAL-${dateStr}-`;

    await queryRunner.query(`SELECT pg_advisory_xact_lock(hashtext($1))`, [prefix]);

    const result = await queryRunner.query(
      `SELECT "dealCode" FROM deals
       WHERE "dealCode" LIKE $1
       ORDER BY "dealCode" DESC
       LIMIT 1`,
      [`${prefix}%`],
    );

    let nextNumber = 1;
    if (result.length > 0) {
      const lastCode: string = result[0].dealCode;
      const lastNumber = parseInt(lastCode.replace(prefix, ''), 10);
      nextNumber = lastNumber + 1;
    }

    return `${prefix}${nextNumber.toString().padStart(5, '0')}`;
  }
}
