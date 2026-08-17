import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, QueryRunner } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Quotation } from './entities/quotation.entity';
import { QuotationItem } from './entities/quotation-item.entity';
import { CreateQuotationDto, UpdateQuotationDto, QueryQuotationDto } from './dto';
import { CreateQuotationItemDto } from './dto/create-quotation-item.dto';
import { QuotationStatus } from './enums/quotation.enum';
import { PaginatedResult } from '../common/dto/pagination-meta.dto';
import { ErrorCodes } from '../common/constants/error-codes';

@Injectable()
export class QuotationsService {
  private readonly logger = new Logger(QuotationsService.name);

  constructor(
    @InjectRepository(Quotation)
    private readonly quotationRepository: Repository<Quotation>,
    @InjectRepository(QuotationItem)
    private readonly itemRepository: Repository<QuotationItem>,
    private readonly dataSource: DataSource,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async create(dto: CreateQuotationDto, userId: string): Promise<Quotation> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const quotationNumber = await this.generateQuotationNumber(queryRunner);

      // Calculate items
      const calculatedItems = this.calculateItems(dto.items);
      const totals = this.calculateTotals(calculatedItems);

      // Create quotation
      const quotation = queryRunner.manager.create(Quotation, {
        quotationNumber,
        customerId: dto.customerId,
        contactId: dto.contactId || null,
        dealId: dto.dealId || null,
        issueDate: dto.issueDate,
        validUntil: dto.validUntil,
        status: QuotationStatus.DRAFT,
        subtotal: totals.subtotal,
        discount: totals.discount,
        tax: totals.tax,
        total: totals.total,
        notes: dto.notes || null,
        terms: dto.terms || null,
        createdBy: userId,
      });

      const savedQuotation = await queryRunner.manager.save(Quotation, quotation);

      // Create items
      const items = calculatedItems.map((item, index) =>
        queryRunner.manager.create(QuotationItem, {
          ...item,
          quotationId: savedQuotation.id,
          sortOrder: item.sortOrder ?? index,
        }),
      );
      await queryRunner.manager.save(QuotationItem, items);

      await queryRunner.commitTransaction();
      this.logger.log(`Quotation created: ${savedQuotation.quotationNumber}`);
      this.eventEmitter.emit('quotation.created', { quotationId: savedQuotation.id });

      return this.findOne(savedQuotation.id);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async findAll(query: QueryQuotationDto): Promise<PaginatedResult<Quotation>> {
    const {
      page = 1,
      limit = 20,
      search,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
      status,
      customerId,
      dealId,
      createdBy,
    } = query;

    const skip = (page - 1) * limit;

    const qb = this.quotationRepository
      .createQueryBuilder('q')
      .leftJoinAndSelect('q.customer', 'customer')
      .leftJoinAndSelect('q.contact', 'contact')
      .leftJoinAndSelect('q.creator', 'creator')
      .select([
        'q.id', 'q.quotationNumber', 'q.issueDate', 'q.validUntil',
        'q.status', 'q.subtotal', 'q.discount', 'q.tax', 'q.total',
        'q.customerId', 'q.createdBy', 'q.createdAt', 'q.updatedAt',
        'customer.id', 'customer.companyName', 'customer.customerCode',
        'contact.id', 'contact.firstName', 'contact.lastName',
        'creator.id', 'creator.firstName', 'creator.lastName',
      ]);

    if (search) {
      qb.where(
        '(q.quotationNumber ILIKE :search OR customer.companyName ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    if (status) qb.andWhere('q.status = :status', { status });
    if (customerId) qb.andWhere('q.customerId = :customerId', { customerId });
    if (dealId) qb.andWhere('q.dealId = :dealId', { dealId });
    if (createdBy) qb.andWhere('q.createdBy = :createdBy', { createdBy });

    const allowedSortFields = [
      'quotationNumber', 'issueDate', 'validUntil', 'status',
      'total', 'createdAt', 'updatedAt',
    ];
    const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
    qb.orderBy(`q.${safeSortBy}`, sortOrder === 'ASC' ? 'ASC' : 'DESC');

    qb.skip(skip).take(limit);

    const [items, totalItems] = await qb.getManyAndCount();
    return new PaginatedResult(items, totalItems, page, limit);
  }

  async findOne(id: string): Promise<Quotation> {
    const quotation = await this.quotationRepository.findOne({
      where: { id },
      relations: ['customer', 'contact', 'deal', 'creator', 'approver', 'items', 'items.product'],
    });

    if (!quotation) {
      throw new NotFoundException({
        code: ErrorCodes.QUOTATION_NOT_FOUND,
        message: 'Quotation not found',
      });
    }

    // Sort items by sortOrder
    quotation.items?.sort((a, b) => a.sortOrder - b.sortOrder);
    return quotation;
  }

  async update(id: string, dto: UpdateQuotationDto, userId: string): Promise<Quotation> {
    // Load the row for mutation WITHOUT relations. `findOne()` pulls in customer,
    // contact and deal; TypeORM derives FK values from loaded relation objects on
    // save, so `customerId` / `contactId` / `dealId` changes from the DTO would be
    // silently reverted. Skipping the `items` relation also keeps the cascade from
    // re-saving the item rows this method replaces by hand below.
    const quotation = await this.quotationRepository.findOne({ where: { id } });

    if (!quotation) {
      throw new NotFoundException({
        code: ErrorCodes.QUOTATION_NOT_FOUND,
        message: 'Quotation not found',
      });
    }

    if (quotation.status !== QuotationStatus.DRAFT) {
      throw new BadRequestException('Only DRAFT quotations can be edited');
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Update header fields
      const { items: itemsDto, ...headerData } = dto;
      Object.assign(quotation, headerData);

      // If items provided, replace all items
      if (itemsDto && itemsDto.length > 0) {
        // Delete old items
        await queryRunner.manager.delete(QuotationItem, { quotationId: id });

        // Calculate and create new items
        const calculatedItems = this.calculateItems(itemsDto);
        const totals = this.calculateTotals(calculatedItems);

        quotation.subtotal = totals.subtotal;
        quotation.discount = totals.discount;
        quotation.tax = totals.tax;
        quotation.total = totals.total;

        const newItems = calculatedItems.map((item, index) =>
          queryRunner.manager.create(QuotationItem, {
            ...item,
            quotationId: id,
            sortOrder: item.sortOrder ?? index,
          }),
        );
        await queryRunner.manager.save(QuotationItem, newItems);
      }

      await queryRunner.manager.save(Quotation, quotation);
      await queryRunner.commitTransaction();

      this.logger.log(`Quotation updated: ${quotation.quotationNumber}`);
      return this.findOne(id);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async updateStatus(id: string, newStatus: QuotationStatus, userId: string): Promise<Quotation> {
    // Load the row for mutation WITHOUT relations. `findOne()` pulls in the
    // `approver` relation (joined on `approvedBy`), which is null for a quotation
    // that has not been approved yet; TypeORM derives the FK from the loaded
    // relation object on save, so setting `approvedBy` below would be silently
    // reverted back to null.
    const quotation = await this.quotationRepository.findOne({ where: { id } });

    if (!quotation) {
      throw new NotFoundException({
        code: ErrorCodes.QUOTATION_NOT_FOUND,
        message: 'Quotation not found',
      });
    }

    this.validateStatusTransition(quotation.status, newStatus);

    quotation.status = newStatus;

    if (newStatus === QuotationStatus.SENT) {
      quotation.sentAt = new Date();
    }
    if (newStatus === QuotationStatus.ACCEPTED) {
      quotation.approvedBy = userId;
      this.eventEmitter.emit('quotation.accepted', { quotationId: id });
    }

    await this.quotationRepository.save(quotation);
    this.logger.log(`Quotation ${quotation.quotationNumber} status changed to ${newStatus}`);

    if (newStatus === QuotationStatus.SENT) {
      this.eventEmitter.emit('quotation.sent', { quotationId: id });
    }

    return this.findOne(id);
  }

  async remove(id: string): Promise<void> {
    const quotation = await this.findOne(id);
    if (quotation.status === QuotationStatus.ACCEPTED) {
      throw new BadRequestException({
        code: ErrorCodes.QUOTATION_ALREADY_ACCEPTED,
        message: 'Cannot delete an accepted quotation',
      });
    }
    await this.quotationRepository.remove(quotation);
    this.logger.log(`Quotation deleted: ${quotation.quotationNumber}`);
  }

  // ---- Calculation Logic ----

  private calculateItems(items: CreateQuotationItemDto[]): Array<CreateQuotationItemDto & { subtotal: number; total: number }> {
    return items.map((item) => {
      const qty = Number(item.quantity);
      const price = Number(item.unitPrice);
      const discountRate = Number(item.discount || 0);
      const taxRate = Number(item.taxRate ?? 7);

      // subtotal = quantity * unitPrice
      const lineSubtotal = Math.round(qty * price * 100) / 100;
      // discountAmount = subtotal * (discount / 100)
      const discountAmount = Math.round(lineSubtotal * (discountRate / 100) * 100) / 100;
      // taxableAmount = subtotal - discountAmount
      const taxableAmount = lineSubtotal - discountAmount;
      // taxAmount = taxableAmount * (taxRate / 100)
      const taxAmount = Math.round(taxableAmount * (taxRate / 100) * 100) / 100;
      // total = taxableAmount + taxAmount
      const lineTotal = Math.round((taxableAmount + taxAmount) * 100) / 100;

      return {
        ...item,
        discount: discountRate,
        taxRate,
        subtotal: lineSubtotal,
        total: lineTotal,
      };
    });
  }

  private calculateTotals(items: Array<{ subtotal: number; total: number; discount?: number; taxRate?: number; quantity: number; unitPrice: number }>) {
    let subtotal = 0;
    let totalDiscount = 0;
    let totalTax = 0;
    let total = 0;

    for (const item of items) {
      const lineSubtotal = Number(item.subtotal);
      const discountRate = Number(item.discount || 0);
      const taxRate = Number(item.taxRate ?? 7);

      const discountAmount = Math.round(lineSubtotal * (discountRate / 100) * 100) / 100;
      const taxableAmount = lineSubtotal - discountAmount;
      const taxAmount = Math.round(taxableAmount * (taxRate / 100) * 100) / 100;

      subtotal += lineSubtotal;
      totalDiscount += discountAmount;
      totalTax += taxAmount;
      total += Number(item.total);
    }

    return {
      subtotal: Math.round(subtotal * 100) / 100,
      discount: Math.round(totalDiscount * 100) / 100,
      tax: Math.round(totalTax * 100) / 100,
      total: Math.round(total * 100) / 100,
    };
  }

  // ---- Status Workflow ----

  private validateStatusTransition(current: QuotationStatus, next: QuotationStatus): void {
    const validTransitions: Record<QuotationStatus, QuotationStatus[]> = {
      [QuotationStatus.DRAFT]: [QuotationStatus.SENT, QuotationStatus.CANCELLED],
      [QuotationStatus.SENT]: [QuotationStatus.VIEWED, QuotationStatus.ACCEPTED, QuotationStatus.REJECTED, QuotationStatus.CANCELLED],
      [QuotationStatus.VIEWED]: [QuotationStatus.ACCEPTED, QuotationStatus.REJECTED, QuotationStatus.EXPIRED, QuotationStatus.CANCELLED],
      [QuotationStatus.ACCEPTED]: [],
      [QuotationStatus.REJECTED]: [],
      [QuotationStatus.EXPIRED]: [],
      [QuotationStatus.CANCELLED]: [],
    };

    if (!validTransitions[current]?.includes(next)) {
      throw new BadRequestException({
        code: ErrorCodes.QUOTATION_INVALID_STATUS_TRANSITION,
        message: `Cannot transition from ${current} to ${next}`,
      });
    }
  }

  // ---- Number Generation ----

  /**
   * Generate quotation number: QT-YYYY-NNNNNN
   *
   * Runs inside `create()`'s transaction. `FOR UPDATE` was not enough: it locks
   * only the rows it returns, so it is a no-op for the first number of the year and
   * still lets two readers of the same "latest" row both compute `last + 1`. The
   * transaction-scoped advisory lock on the year prefix serialises generation and
   * is released on commit/rollback.
   */
  private async generateQuotationNumber(queryRunner: QueryRunner): Promise<string> {
    const year = new Date().getFullYear();
    const prefix = `QT-${year}-`;

    await queryRunner.query(`SELECT pg_advisory_xact_lock(hashtext($1))`, [prefix]);

    const result = await queryRunner.query(
      `SELECT "quotationNumber" FROM quotations
       WHERE "quotationNumber" LIKE $1
       ORDER BY "quotationNumber" DESC
       LIMIT 1`,
      [`${prefix}%`],
    );

    let nextNumber = 1;
    if (result.length > 0) {
      const lastNumber = parseInt(result[0].quotationNumber.replace(prefix, ''), 10);
      nextNumber = lastNumber + 1;
    }

    return `${prefix}${nextNumber.toString().padStart(6, '0')}`;
  }
}
