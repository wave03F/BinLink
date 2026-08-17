import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DealsService } from './deals.service';
import { Deal } from './entities/deal.entity';
import { DealStageHistory } from './entities/deal-stage-history.entity';
import { Pipeline } from '../deal-stages/entities/pipeline.entity';
import { PipelineStage } from '../deal-stages/entities/pipeline-stage.entity';
import { DealStatus } from './enums/deal.enum';

describe('DealsService', () => {
  let service: DealsService;
  let dealRepository: any;
  let stageHistoryRepository: any;
  let pipelineRepository: any;
  let stageRepository: any;
  let eventEmitter: any;

  const mockStageNew = { id: 'stage-new', name: 'NEW', order: 1, probability: 10, pipelineId: 'pipe-1', isWon: false, isLost: false };
  const mockStageWon = { id: 'stage-won', name: 'WON', order: 5, probability: 100, pipelineId: 'pipe-1', isWon: true, isLost: false };
  const mockStageLost = { id: 'stage-lost', name: 'LOST', order: 6, probability: 0, pipelineId: 'pipe-1', isWon: false, isLost: true };
  const mockStageOther = { id: 'stage-other', name: 'QUALIFIED', order: 2, probability: 25, pipelineId: 'pipe-2', isWon: false, isLost: false };

  const mockDeal = {
    id: 'deal-uuid-1',
    dealCode: 'DEAL-20260811-00001',
    title: 'Test Deal',
    value: 100000,
    probability: 10,
    status: DealStatus.OPEN,
    pipelineId: 'pipe-1',
    stageId: 'stage-new',
    ownerId: 'user-uuid-1',
    wonAt: null,
    lostAt: null,
    lostReason: null,
    customer: null,
    contact: null,
    lead: null,
    pipeline: null,
    stage: mockStageNew,
    owner: null,
    stageHistories: [],
  };

  beforeEach(async () => {
    dealRepository = {
      create: jest.fn().mockReturnValue(mockDeal),
      save: jest.fn().mockImplementation((deal: any) => Promise.resolve(deal)),
      findOne: jest.fn().mockResolvedValue(mockDeal),
      softRemove: jest.fn(),
    };

    stageHistoryRepository = {
      create: jest.fn().mockReturnValue({}),
      save: jest.fn(),
    };

    pipelineRepository = {
      findOne: jest.fn().mockResolvedValue({ id: 'pipe-1', isDefault: true, isActive: true }),
    };

    stageRepository = {
      findOne: jest.fn(),
      find: jest.fn(),
    };

    eventEmitter = {
      emit: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DealsService,
        { provide: getRepositoryToken(Deal), useValue: dealRepository },
        { provide: getRepositoryToken(DealStageHistory), useValue: stageHistoryRepository },
        { provide: getRepositoryToken(Pipeline), useValue: pipelineRepository },
        { provide: getRepositoryToken(PipelineStage), useValue: stageRepository },
        { provide: DataSource, useValue: { query: jest.fn().mockResolvedValue([]), createQueryRunner: jest.fn() } },
        { provide: EventEmitter2, useValue: eventEmitter },
      ],
    }).compile();

    service = module.get<DealsService>(DealsService);
  });

  describe('changeStage', () => {
    it('should change stage and record history', async () => {
      stageRepository.findOne.mockResolvedValue({ ...mockStageNew, id: 'stage-qualified', name: 'QUALIFIED', order: 2, probability: 25, pipelineId: 'pipe-1', isWon: false, isLost: false });
      dealRepository.findOne.mockResolvedValue({ ...mockDeal, status: DealStatus.OPEN });

      const result = await service.changeStage('deal-uuid-1', { stageId: 'stage-qualified' }, 'user-1');

      expect(dealRepository.save).toHaveBeenCalled();
      expect(stageHistoryRepository.create).toHaveBeenCalled();
      expect(stageHistoryRepository.save).toHaveBeenCalled();
      expect(eventEmitter.emit).toHaveBeenCalledWith('deal.stage_changed', expect.anything());
    });

    it('should set status to WON when moving to WON stage', async () => {
      stageRepository.findOne.mockResolvedValue(mockStageWon);
      dealRepository.findOne.mockResolvedValue({ ...mockDeal, status: DealStatus.OPEN });

      await service.changeStage('deal-uuid-1', { stageId: 'stage-won' }, 'user-1');

      const savedDeal = dealRepository.save.mock.calls[0][0];
      expect(savedDeal.status).toBe(DealStatus.WON);
      expect(savedDeal.wonAt).toBeDefined();
      expect(eventEmitter.emit).toHaveBeenCalledWith('deal.won', expect.anything());
    });

    it('should set status to LOST when moving to LOST stage with reason', async () => {
      stageRepository.findOne.mockResolvedValue(mockStageLost);
      dealRepository.findOne.mockResolvedValue({ ...mockDeal, status: DealStatus.OPEN });

      await service.changeStage('deal-uuid-1', { stageId: 'stage-lost', lostReason: 'Budget issue' }, 'user-1');

      const savedDeal = dealRepository.save.mock.calls[0][0];
      expect(savedDeal.status).toBe(DealStatus.LOST);
      expect(savedDeal.lostAt).toBeDefined();
      expect(savedDeal.lostReason).toBe('Budget issue');
      expect(eventEmitter.emit).toHaveBeenCalledWith('deal.lost', expect.anything());
    });

    it('should throw BadRequestException when moving to LOST without reason', async () => {
      stageRepository.findOne.mockResolvedValue(mockStageLost);
      dealRepository.findOne.mockResolvedValue({ ...mockDeal, status: DealStatus.OPEN });

      await expect(
        service.changeStage('deal-uuid-1', { stageId: 'stage-lost' }, 'user-1'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException for closed deal', async () => {
      dealRepository.findOne.mockResolvedValue({ ...mockDeal, status: DealStatus.WON });

      await expect(
        service.changeStage('deal-uuid-1', { stageId: 'stage-qualified' }, 'user-1'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when stage belongs to different pipeline', async () => {
      stageRepository.findOne.mockResolvedValue(mockStageOther);
      dealRepository.findOne.mockResolvedValue({ ...mockDeal, status: DealStatus.OPEN });

      await expect(
        service.changeStage('deal-uuid-1', { stageId: 'stage-other' }, 'user-1'),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
