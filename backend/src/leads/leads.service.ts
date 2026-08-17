import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, QueryRunner } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Lead } from './entities/lead.entity';
import { LeadScoringRule } from './entities/lead-scoring-rule.entity';
import { LeadScoreHistory } from './entities/lead-score-history.entity';
import { CreateLeadDto, UpdateLeadDto, QueryLeadDto, ConvertLeadDto } from './dto';
import { LeadStatus, LeadTemperature } from './enums/lead.enum';
import { PaginatedResult } from '../common/dto/pagination-meta.dto';
import { ErrorCodes } from '../common/constants/error-codes';

@Injectable()
export class LeadsService {
  private readonly logger = new Logger(LeadsService.name);

  constructor(
    @InjectRepository(Lead)
    private readonly leadRepository: Repository<Lead>,
    @InjectRepository(LeadScoringRule)
    private readonly scoringRuleRepository: Repository<LeadScoringRule>,
    @InjectRepository(LeadScoreHistory)
    private readonly scoreHistoryRepository: Repository<LeadScoreHistory>,
    private readonly dataSource: DataSource,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async create(dto: CreateLeadDto, currentUserId?: string): Promise<Lead> {
    // Code generation and the INSERT share one transaction so the per-prefix
    // advisory lock taken in `generateLeadCode` is still held when the row lands.
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    let saved: Lead;
    try {
      const leadCode = await this.generateLeadCode(queryRunner);

      const lead = queryRunner.manager.create(Lead, {
        ...dto,
        leadCode,
        ownerId: dto.ownerId || currentUserId || null,
        status: dto.status || LeadStatus.NEW,
        score: 0,
        temperature: LeadTemperature.COLD,
      });

      saved = await queryRunner.manager.save(Lead, lead);
      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }

    this.logger.log(`Lead created: ${saved.leadCode} - ${saved.title}`);
    this.eventEmitter.emit('lead.created', { leadId: saved.id });

    return this.findOne(saved.id);
  }

  async findAll(query: QueryLeadDto): Promise<PaginatedResult<Lead>> {
    const {
      page = 1,
      limit = 20,
      search,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
      status,
      temperature,
      ownerId,
      sourceId,
      customerId,
    } = query;

    const skip = (page - 1) * limit;

    const qb = this.leadRepository
      .createQueryBuilder('lead')
      .leftJoinAndSelect('lead.owner', 'owner')
      .leftJoinAndSelect('lead.customer', 'customer')
      .leftJoinAndSelect('lead.contact', 'contact')
      .leftJoinAndSelect('lead.source', 'source')
      .select([
        'lead.id',
        'lead.leadCode',
        'lead.title',
        'lead.status',
        'lead.score',
        'lead.temperature',
        'lead.estimatedValue',
        'lead.expectedCloseDate',
        'lead.ownerId',
        'lead.customerId',
        'lead.createdAt',
        'lead.updatedAt',
        'owner.id',
        'owner.firstName',
        'owner.lastName',
        'customer.id',
        'customer.companyName',
        'customer.customerCode',
        'contact.id',
        'contact.firstName',
        'contact.lastName',
        'source.id',
        'source.name',
      ]);

    if (search) {
      qb.where(
        '(lead.title ILIKE :search OR lead.leadCode ILIKE :search OR customer.companyName ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    if (status) qb.andWhere('lead.status = :status', { status });
    if (temperature) qb.andWhere('lead.temperature = :temperature', { temperature });
    if (ownerId) qb.andWhere('lead.ownerId = :ownerId', { ownerId });
    if (sourceId) qb.andWhere('lead.sourceId = :sourceId', { sourceId });
    if (customerId) qb.andWhere('lead.customerId = :customerId', { customerId });

    const allowedSortFields = [
      'leadCode', 'title', 'status', 'score', 'temperature',
      'estimatedValue', 'expectedCloseDate', 'createdAt', 'updatedAt',
    ];
    const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
    qb.orderBy(`lead.${safeSortBy}`, sortOrder === 'ASC' ? 'ASC' : 'DESC');

    qb.skip(skip).take(limit);

    const [items, totalItems] = await qb.getManyAndCount();
    return new PaginatedResult(items, totalItems, page, limit);
  }

  async findOne(id: string): Promise<Lead> {
    const lead = await this.leadRepository.findOne({
      where: { id },
      relations: ['owner', 'customer', 'contact', 'source', 'activities', 'scoreHistories'],
    });

    if (!lead) {
      throw new NotFoundException({
        code: ErrorCodes.LEAD_NOT_FOUND,
        message: 'Lead not found',
      });
    }

    return lead;
  }

  async update(id: string, dto: UpdateLeadDto): Promise<Lead> {
    // Load the row for mutation WITHOUT relations. `findOne()` pulls in customer,
    // contact, source and owner; TypeORM derives FK values from loaded relation
    // objects on save, so `customerId` / `contactId` / `sourceId` / `ownerId`
    // changes from the DTO would be silently reverted.
    const lead = await this.leadRepository.findOne({ where: { id } });

    if (!lead) {
      throw new NotFoundException({
        code: ErrorCodes.LEAD_NOT_FOUND,
        message: 'Lead not found',
      });
    }

    if (lead.status === LeadStatus.CONVERTED) {
      throw new BadRequestException({
        code: ErrorCodes.LEAD_ALREADY_CONVERTED,
        message: 'Cannot update a converted lead',
      });
    }

    Object.assign(lead, dto);
    await this.leadRepository.save(lead);
    this.logger.log(`Lead updated: ${lead.leadCode}`);

    return this.findOne(id);
  }

  async remove(id: string): Promise<void> {
    const lead = await this.findOne(id);
    await this.leadRepository.softRemove(lead);
    this.logger.log(`Lead soft deleted: ${lead.leadCode}`);
  }

  /**
   * Convert a qualified lead into a deal.
   * This marks the lead as CONVERTED and emits an event for the Deals module to consume.
   */
  async convert(id: string, dto: ConvertLeadDto, currentUserId: string): Promise<Lead> {
    const lead = await this.findOne(id);

    if (lead.status === LeadStatus.CONVERTED) {
      throw new BadRequestException({
        code: ErrorCodes.LEAD_ALREADY_CONVERTED,
        message: 'Lead has already been converted',
      });
    }

    if (lead.status === LeadStatus.LOST || lead.status === LeadStatus.UNQUALIFIED) {
      throw new BadRequestException('Cannot convert a lost or unqualified lead');
    }

    // Mark lead as converted
    lead.status = LeadStatus.CONVERTED;
    await this.leadRepository.save(lead);

    // Emit event for deal creation (handled by deals module in Phase 5)
    this.eventEmitter.emit('lead.converted', {
      leadId: lead.id,
      customerId: lead.customerId,
      contactId: lead.contactId,
      ownerId: lead.ownerId || currentUserId,
      dealTitle: dto.dealTitle,
      dealValue: dto.dealValue || lead.estimatedValue,
      stageId: dto.stageId,
      convertedBy: currentUserId,
    });

    this.logger.log(`Lead converted: ${lead.leadCode} -> Deal "${dto.dealTitle}"`);
    return this.findOne(id);
  }

  /**
   * Add score to a lead based on an event type.
   * Called by LeadActivities module when activities are recorded.
   */
  async addScore(leadId: string, eventType: string, userId?: string): Promise<Lead> {
    const lead = await this.leadRepository.findOne({ where: { id: leadId } });
    if (!lead) return lead as any;

    const rule = await this.scoringRuleRepository.findOne({
      where: { eventType, isActive: true },
    });

    if (!rule) return lead;

    // Add score
    lead.score = Math.min(100, lead.score + rule.score);
    lead.temperature = this.calculateTemperature(lead.score);
    await this.leadRepository.save(lead);

    // Record history
    const history = this.scoreHistoryRepository.create({
      leadId,
      ruleId: rule.id,
      score: rule.score,
      eventDescription: `${rule.name} (+${rule.score})`,
      createdBy: userId || null,
    });
    await this.scoreHistoryRepository.save(history);

    this.logger.log(`Lead ${lead.leadCode} scored +${rule.score} (${eventType}), total: ${lead.score}, temp: ${lead.temperature}`);

    // Emit scoring event
    this.eventEmitter.emit('lead.scored', {
      leadId: lead.id,
      score: lead.score,
      temperature: lead.temperature,
    });

    return lead;
  }

  private calculateTemperature(score: number): LeadTemperature {
    if (score >= 70) return LeadTemperature.HOT;
    if (score >= 40) return LeadTemperature.WARM;
    return LeadTemperature.COLD;
  }

  /**
   * Generate lead code: LEAD-YYYYMMDD-XXXXX
   *
   * MUST run inside the transaction that inserts the lead. See the note on
   * `CustomersService.generateCustomerCode` — `FOR UPDATE` locks only returned
   * rows, so a transaction-scoped advisory lock on the date prefix is what
   * actually serialises concurrent generation.
   */
  private async generateLeadCode(queryRunner: QueryRunner): Promise<string> {
    const today = new Date();
    const dateStr =
      today.getFullYear().toString() +
      (today.getMonth() + 1).toString().padStart(2, '0') +
      today.getDate().toString().padStart(2, '0');

    const prefix = `LEAD-${dateStr}-`;

    await queryRunner.query(`SELECT pg_advisory_xact_lock(hashtext($1))`, [prefix]);

    const result = await queryRunner.query(
      `SELECT "leadCode" FROM leads
       WHERE "leadCode" LIKE $1
       ORDER BY "leadCode" DESC
       LIMIT 1`,
      [`${prefix}%`],
    );

    let nextNumber = 1;
    if (result.length > 0) {
      const lastCode: string = result[0].leadCode;
      const lastNumber = parseInt(lastCode.replace(prefix, ''), 10);
      nextNumber = lastNumber + 1;
    }

    return `${prefix}${nextNumber.toString().padStart(5, '0')}`;
  }
}
