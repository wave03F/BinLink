import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { LeadsService } from './leads.service';
import { Lead } from './entities/lead.entity';
import { LeadScoringRule } from './entities/lead-scoring-rule.entity';
import { LeadScoreHistory } from './entities/lead-score-history.entity';
import { LeadStatus, LeadTemperature } from './enums/lead.enum';

describe('LeadsService', () => {
  let service: LeadsService;
  let leadRepository: any;
  let scoringRuleRepository: any;
  let scoreHistoryRepository: any;
  let eventEmitter: any;

  const mockLead = {
    id: 'lead-uuid-1',
    leadCode: 'LEAD-20260811-00001',
    title: 'Test Lead',
    status: LeadStatus.NEW,
    score: 0,
    temperature: LeadTemperature.COLD,
    ownerId: 'user-uuid-1',
    customerId: 'cust-uuid-1',
    contactId: null,
    sourceId: null,
    estimatedValue: 100000,
    expectedCloseDate: null,
    convertedDealId: null,
    activities: [],
    scoreHistories: [],
  };

  beforeEach(async () => {
    leadRepository = {
      create: jest.fn().mockReturnValue(mockLead),
      save: jest.fn().mockResolvedValue(mockLead),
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
        getManyAndCount: jest.fn().mockResolvedValue([[mockLead], 1]),
      }),
    };

    scoringRuleRepository = {
      findOne: jest.fn(),
    };

    scoreHistoryRepository = {
      create: jest.fn().mockReturnValue({}),
      save: jest.fn(),
    };

    eventEmitter = {
      emit: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LeadsService,
        { provide: getRepositoryToken(Lead), useValue: leadRepository },
        { provide: getRepositoryToken(LeadScoringRule), useValue: scoringRuleRepository },
        { provide: getRepositoryToken(LeadScoreHistory), useValue: scoreHistoryRepository },
        { provide: DataSource, useValue: { query: jest.fn().mockResolvedValue([]) } },
        { provide: EventEmitter2, useValue: eventEmitter },
      ],
    }).compile();

    service = module.get<LeadsService>(LeadsService);
  });

  describe('addScore', () => {
    it('should add score and update temperature to COLD (< 40)', async () => {
      leadRepository.findOne.mockResolvedValue({ ...mockLead, score: 10 });
      scoringRuleRepository.findOne.mockResolvedValue({ id: 'rule-1', eventType: 'PHONE_CONTACT', score: 20, name: 'Phone Contact' });
      leadRepository.save.mockResolvedValue({ ...mockLead, score: 30, temperature: LeadTemperature.COLD });

      const result = await service.addScore('lead-uuid-1', 'PHONE_CONTACT', 'user-1');

      expect(leadRepository.save).toHaveBeenCalled();
      expect(scoreHistoryRepository.save).toHaveBeenCalled();
      const savedLead = leadRepository.save.mock.calls[0][0];
      expect(savedLead.score).toBe(30);
      expect(savedLead.temperature).toBe(LeadTemperature.COLD);
    });

    it('should update temperature to WARM (40-69)', async () => {
      leadRepository.findOne.mockResolvedValue({ ...mockLead, score: 30 });
      scoringRuleRepository.findOne.mockResolvedValue({ id: 'rule-1', eventType: 'MEETING', score: 25, name: 'Meeting' });
      leadRepository.save.mockImplementation((lead: any) => Promise.resolve(lead));

      await service.addScore('lead-uuid-1', 'MEETING', 'user-1');

      const savedLead = leadRepository.save.mock.calls[0][0];
      expect(savedLead.score).toBe(55);
      expect(savedLead.temperature).toBe(LeadTemperature.WARM);
    });

    it('should update temperature to HOT (>= 70)', async () => {
      leadRepository.findOne.mockResolvedValue({ ...mockLead, score: 55 });
      scoringRuleRepository.findOne.mockResolvedValue({ id: 'rule-1', eventType: 'REQUEST_QUOTATION', score: 30, name: 'Request Quotation' });
      leadRepository.save.mockImplementation((lead: any) => Promise.resolve(lead));

      await service.addScore('lead-uuid-1', 'REQUEST_QUOTATION', 'user-1');

      const savedLead = leadRepository.save.mock.calls[0][0];
      expect(savedLead.score).toBe(85);
      expect(savedLead.temperature).toBe(LeadTemperature.HOT);
      expect(eventEmitter.emit).toHaveBeenCalledWith('lead.scored', expect.objectContaining({
        temperature: LeadTemperature.HOT,
      }));
    });

    it('should cap score at 100', async () => {
      leadRepository.findOne.mockResolvedValue({ ...mockLead, score: 90 });
      scoringRuleRepository.findOne.mockResolvedValue({ id: 'rule-1', eventType: 'PURCHASE', score: 50, name: 'Purchase' });
      leadRepository.save.mockImplementation((lead: any) => Promise.resolve(lead));

      await service.addScore('lead-uuid-1', 'PURCHASE', 'user-1');

      const savedLead = leadRepository.save.mock.calls[0][0];
      expect(savedLead.score).toBe(100);
    });

    it('should not change score if no matching rule', async () => {
      leadRepository.findOne.mockResolvedValue({ ...mockLead, score: 20 });
      scoringRuleRepository.findOne.mockResolvedValue(null);

      const result = await service.addScore('lead-uuid-1', 'UNKNOWN_EVENT', 'user-1');

      expect(leadRepository.save).not.toHaveBeenCalled();
      expect(scoreHistoryRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('convert', () => {
    it('should throw if lead is already converted', async () => {
      leadRepository.findOne.mockResolvedValue({
        ...mockLead,
        status: LeadStatus.CONVERTED,
        activities: [],
        scoreHistories: [],
        owner: null,
        customer: null,
        contact: null,
        source: null,
      });

      await expect(
        service.convert('lead-uuid-1', { dealTitle: 'New Deal' }, 'user-1'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw if lead is LOST', async () => {
      leadRepository.findOne.mockResolvedValue({
        ...mockLead,
        status: LeadStatus.LOST,
        activities: [],
        scoreHistories: [],
        owner: null,
        customer: null,
        contact: null,
        source: null,
      });

      await expect(
        service.convert('lead-uuid-1', { dealTitle: 'New Deal' }, 'user-1'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should convert lead and emit event', async () => {
      const qualifiedLead = {
        ...mockLead,
        status: LeadStatus.QUALIFIED,
        activities: [],
        scoreHistories: [],
        owner: null,
        customer: null,
        contact: null,
        source: null,
      };
      leadRepository.findOne.mockResolvedValue(qualifiedLead);
      leadRepository.save.mockResolvedValue({ ...qualifiedLead, status: LeadStatus.CONVERTED });

      await service.convert('lead-uuid-1', { dealTitle: 'New Deal', dealValue: 500000 }, 'user-1');

      expect(leadRepository.save).toHaveBeenCalled();
      expect(eventEmitter.emit).toHaveBeenCalledWith('lead.converted', expect.objectContaining({
        leadId: 'lead-uuid-1',
        dealTitle: 'New Deal',
        dealValue: 500000,
      }));
    });
  });
});
