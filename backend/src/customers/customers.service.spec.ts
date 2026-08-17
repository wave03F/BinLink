import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { CustomersService } from './customers.service';
import { Customer } from './entities/customer.entity';
import { CustomerType, CustomerStatus } from './enums/customer.enum';

describe('CustomersService', () => {
  let service: CustomersService;
  let customerRepository: any;
  let dataSource: any;
  let queryRunner: any;

  const mockCustomer = {
    id: 'cust-uuid-1',
    customerCode: 'CUS-20260811-00001',
    type: CustomerType.COMPANY,
    companyName: 'Test Company',
    email: 'test@company.com',
    status: CustomerStatus.PROSPECT,
    ownerId: 'user-uuid-1',
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
    contacts: [],
    owner: null,
  };

  beforeEach(async () => {
    customerRepository = {
      create: jest.fn().mockReturnValue(mockCustomer),
      save: jest.fn().mockResolvedValue(mockCustomer),
      findOne: jest.fn(),
      softRemove: jest.fn(),
      createQueryBuilder: jest.fn().mockReturnValue({
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([[mockCustomer], 1]),
      }),
    };

    // `create()` runs code generation + INSERT inside one transaction so the
    // per-prefix advisory lock is still held when the row lands, so the DataSource
    // mock has to hand out a QueryRunner.
    queryRunner = {
      connect: jest.fn(),
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      rollbackTransaction: jest.fn(),
      release: jest.fn(),
      query: jest.fn().mockResolvedValue([]),
      manager: {
        create: jest.fn().mockReturnValue(mockCustomer),
        save: jest.fn().mockResolvedValue(mockCustomer),
      },
    };

    dataSource = {
      query: jest.fn().mockResolvedValue([]),
      createQueryRunner: jest.fn().mockReturnValue(queryRunner),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CustomersService,
        { provide: getRepositoryToken(Customer), useValue: customerRepository },
        { provide: DataSource, useValue: dataSource },
      ],
    }).compile();

    service = module.get<CustomersService>(CustomersService);
  });

  describe('create', () => {
    it('should create a customer with auto-generated code', async () => {
      customerRepository.findOne.mockResolvedValue(mockCustomer);

      const result = await service.create(
        {
          type: CustomerType.COMPANY,
          companyName: 'Test Company',
        },
        'user-uuid-1',
      );

      expect(queryRunner.manager.create).toHaveBeenCalled();
      expect(queryRunner.manager.save).toHaveBeenCalled();
      expect(queryRunner.commitTransaction).toHaveBeenCalled();
      expect(queryRunner.release).toHaveBeenCalled();
      expect(result).toBeDefined();
      expect(result.companyName).toBe('Test Company');

      const generated = queryRunner.manager.create.mock.calls[0][1];
      expect(generated.customerCode).toMatch(/^CUS-\d{8}-\d{5}$/);
    });

    it('should generate the code under a per-prefix advisory lock in the same transaction', async () => {
      customerRepository.findOne.mockResolvedValue(mockCustomer);

      await service.create(
        { type: CustomerType.COMPANY, companyName: 'Test Company' },
        'user-uuid-1',
      );

      // Lock is taken on the transaction's own connection, before the read.
      const lockCall = queryRunner.query.mock.calls.find(([sql]: [string]) =>
        sql.includes('pg_advisory_xact_lock'),
      );
      expect(lockCall).toBeDefined();
      expect(lockCall[1][0]).toMatch(/^CUS-\d{8}-$/);

      const lockIndex = queryRunner.query.mock.calls.indexOf(lockCall);
      const readIndex = queryRunner.query.mock.calls.findIndex(([sql]: [string]) =>
        sql.includes('FROM customers'),
      );
      expect(lockIndex).toBeLessThan(readIndex);

      // The old `FOR UPDATE` read is gone - it locked only returned rows.
      expect(
        queryRunner.query.mock.calls.some(([sql]: [string]) => sql.includes('FOR UPDATE')),
      ).toBe(false);

      // And nothing runs outside the transaction any more.
      expect(dataSource.query).not.toHaveBeenCalled();
    });

    it('should roll back and rethrow when the insert fails', async () => {
      queryRunner.manager.save.mockRejectedValueOnce(new Error('unique violation'));

      await expect(
        service.create({ type: CustomerType.COMPANY, companyName: 'Test Company' }, 'user-uuid-1'),
      ).rejects.toThrow('unique violation');

      expect(queryRunner.rollbackTransaction).toHaveBeenCalled();
      expect(queryRunner.commitTransaction).not.toHaveBeenCalled();
      expect(queryRunner.release).toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('should return paginated results', async () => {
      const result = await service.findAll({ page: 1, limit: 20 });

      expect(result.items).toHaveLength(1);
      expect(result.meta.totalItems).toBe(1);
      expect(result.meta.page).toBe(1);
    });

    it('should apply search filter', async () => {
      await service.findAll({ page: 1, limit: 20, search: 'Test' });

      const qb = customerRepository.createQueryBuilder();
      expect(qb.where).toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('should return customer when found', async () => {
      customerRepository.findOne.mockResolvedValue(mockCustomer);

      const result = await service.findOne('cust-uuid-1');
      expect(result.id).toBe('cust-uuid-1');
    });

    it('should throw NotFoundException when not found', async () => {
      customerRepository.findOne.mockResolvedValue(null);

      await expect(service.findOne('nonexist')).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it('should soft delete a customer', async () => {
      customerRepository.findOne.mockResolvedValue(mockCustomer);
      customerRepository.softRemove.mockResolvedValue(mockCustomer);

      await service.remove('cust-uuid-1');
      expect(customerRepository.softRemove).toHaveBeenCalledWith(mockCustomer);
    });
  });
});
