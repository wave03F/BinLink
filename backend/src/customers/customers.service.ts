import {
  Injectable,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, QueryRunner } from 'typeorm';
import { Customer } from './entities/customer.entity';
import { CreateCustomerDto, UpdateCustomerDto, QueryCustomerDto } from './dto';
import { PaginatedResult } from '../common/dto/pagination-meta.dto';
import { ErrorCodes } from '../common/constants/error-codes';

@Injectable()
export class CustomersService {
  private readonly logger = new Logger(CustomersService.name);

  constructor(
    @InjectRepository(Customer)
    private readonly customerRepository: Repository<Customer>,
    private readonly dataSource: DataSource,
  ) {}

  async create(createCustomerDto: CreateCustomerDto, currentUserId?: string): Promise<Customer> {
    // Code generation and the INSERT must share one transaction: the per-prefix
    // advisory lock taken in `generateCustomerCode` is a *transaction* lock, so it
    // is only held until commit. If the INSERT happened after the transaction
    // ended, a concurrent request could read the same "latest" code and generate a
    // duplicate.
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    let savedCustomer: Customer;
    try {
      const customerCode = await this.generateCustomerCode(queryRunner);

      const customer = queryRunner.manager.create(Customer, {
        ...createCustomerDto,
        customerCode,
        ownerId: createCustomerDto.ownerId || currentUserId || null,
      });

      savedCustomer = await queryRunner.manager.save(Customer, customer);
      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }

    this.logger.log(`Customer created: ${savedCustomer.customerCode} - ${savedCustomer.companyName}`);

    return this.findOne(savedCustomer.id);
  }

  async findAll(query: QueryCustomerDto): Promise<PaginatedResult<Customer>> {
    const {
      page = 1,
      limit = 20,
      search,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
      type,
      status,
      ownerId,
    } = query;

    const skip = (page - 1) * limit;

    const qb = this.customerRepository
      .createQueryBuilder('customer')
      .leftJoinAndSelect('customer.owner', 'owner')
      .leftJoinAndSelect('customer.contacts', 'contact', 'contact.isPrimary = :isPrimary', {
        isPrimary: true,
      })
      .select([
        'customer.id',
        'customer.customerCode',
        'customer.type',
        'customer.companyName',
        'customer.taxId',
        'customer.phone',
        'customer.email',
        'customer.province',
        'customer.status',
        'customer.ownerId',
        'customer.createdAt',
        'customer.updatedAt',
        'owner.id',
        'owner.firstName',
        'owner.lastName',
        'contact.id',
        'contact.firstName',
        'contact.lastName',
        'contact.email',
        'contact.phone',
      ]);

    // Search
    if (search) {
      qb.where(
        '(customer.companyName ILIKE :search OR customer.customerCode ILIKE :search OR customer.email ILIKE :search OR customer.phone ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    // Filters
    if (type) {
      qb.andWhere('customer.type = :type', { type });
    }
    if (status) {
      qb.andWhere('customer.status = :status', { status });
    }
    if (ownerId) {
      qb.andWhere('customer.ownerId = :ownerId', { ownerId });
    }

    // Sort
    const allowedSortFields = [
      'customerCode',
      'companyName',
      'type',
      'status',
      'createdAt',
      'updatedAt',
    ];
    const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
    qb.orderBy(`customer.${safeSortBy}`, sortOrder === 'ASC' ? 'ASC' : 'DESC');

    // Pagination
    qb.skip(skip).take(limit);

    const [items, totalItems] = await qb.getManyAndCount();
    return new PaginatedResult(items, totalItems, page, limit);
  }

  async findOne(id: string): Promise<Customer> {
    const customer = await this.customerRepository.findOne({
      where: { id },
      relations: ['owner', 'contacts'],
    });

    if (!customer) {
      throw new NotFoundException({
        code: ErrorCodes.CUSTOMER_NOT_FOUND,
        message: 'Customer not found',
      });
    }

    return customer;
  }

  async update(id: string, updateCustomerDto: UpdateCustomerDto): Promise<Customer> {
    // Load the row for mutation WITHOUT relations. `findOne()` pulls in the owner
    // relation; TypeORM derives the FK from the loaded relation object on save, so
    // an `ownerId` change from the DTO would be silently reverted.
    const customer = await this.customerRepository.findOne({ where: { id } });

    if (!customer) {
      throw new NotFoundException({
        code: ErrorCodes.CUSTOMER_NOT_FOUND,
        message: 'Customer not found',
      });
    }

    Object.assign(customer, updateCustomerDto);
    await this.customerRepository.save(customer);

    this.logger.log(`Customer updated: ${customer.customerCode}`);
    return this.findOne(id);
  }

  async remove(id: string): Promise<void> {
    const customer = await this.findOne(id);
    await this.customerRepository.softRemove(customer);
    this.logger.log(`Customer soft deleted: ${customer.customerCode}`);
  }

  /**
   * Generate customer code: CUS-YYYYMMDD-XXXXX
   *
   * MUST be called inside the same transaction as the INSERT that consumes the
   * code. `SELECT ... FOR UPDATE` cannot protect this read: it locks only the rows
   * it returns, so it degenerates to a no-op for the very first code of a day and
   * still lets two readers of the same "latest" row both compute `last + 1`.
   * Instead we take a transaction-scoped advisory lock keyed on the date prefix,
   * which serialises generation per prefix and is released automatically on
   * commit/rollback.
   */
  private async generateCustomerCode(queryRunner: QueryRunner): Promise<string> {
    const today = new Date();
    const dateStr =
      today.getFullYear().toString() +
      (today.getMonth() + 1).toString().padStart(2, '0') +
      today.getDate().toString().padStart(2, '0');

    const prefix = `CUS-${dateStr}-`;

    await queryRunner.query(`SELECT pg_advisory_xact_lock(hashtext($1))`, [prefix]);

    const result = await queryRunner.query(
      `SELECT "customerCode" FROM customers
       WHERE "customerCode" LIKE $1
       ORDER BY "customerCode" DESC
       LIMIT 1`,
      [`${prefix}%`],
    );

    let nextNumber = 1;
    if (result.length > 0) {
      const lastCode: string = result[0].customerCode;
      const lastNumber = parseInt(lastCode.replace(prefix, ''), 10);
      nextNumber = lastNumber + 1;
    }

    return `${prefix}${nextNumber.toString().padStart(5, '0')}`;
  }
}
