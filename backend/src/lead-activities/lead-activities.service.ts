import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { LeadActivity } from './entities/lead-activity.entity';
import { CreateLeadActivityDto, UpdateLeadActivityDto } from './dto';
import { LeadsService } from '../leads/leads.service';
import { LeadActivityType } from './enums/lead-activity.enum';

/**
 * Maps activity types to scoring event types.
 * These event types must match entries in the lead_scoring_rules table.
 */
const ACTIVITY_TO_SCORING_EVENT: Record<LeadActivityType, string> = {
  [LeadActivityType.CALL]: 'PHONE_CONTACT',
  [LeadActivityType.EMAIL]: 'EMAIL_REPLY',
  [LeadActivityType.MEETING]: 'MEETING',
  [LeadActivityType.NOTE]: 'NOTE',
  [LeadActivityType.LINE]: 'LINE_CONTACT',
  [LeadActivityType.VISIT]: 'VISIT',
  [LeadActivityType.OTHER]: 'OTHER',
};

@Injectable()
export class LeadActivitiesService {
  private readonly logger = new Logger(LeadActivitiesService.name);

  constructor(
    @InjectRepository(LeadActivity)
    private readonly activityRepository: Repository<LeadActivity>,
    private readonly leadsService: LeadsService,
  ) {}

  async create(dto: CreateLeadActivityDto, userId: string): Promise<LeadActivity> {
    // Verify lead exists
    await this.leadsService.findOne(dto.leadId);

    const activity = this.activityRepository.create({
      ...dto,
      createdBy: userId,
    });

    const saved = await this.activityRepository.save(activity);
    this.logger.log(`Activity "${saved.title}" created for lead ${saved.leadId}`);

    // Trigger lead scoring based on activity type
    const scoringEvent = ACTIVITY_TO_SCORING_EVENT[dto.type];
    if (scoringEvent) {
      await this.leadsService.addScore(dto.leadId, scoringEvent, userId);
    }

    return saved;
  }

  async findAllByLead(leadId: string): Promise<LeadActivity[]> {
    return this.activityRepository.find({
      where: { leadId },
      relations: ['creator'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<LeadActivity> {
    const activity = await this.activityRepository.findOne({
      where: { id },
      relations: ['creator', 'lead'],
    });

    if (!activity) {
      throw new NotFoundException('Lead activity not found');
    }

    return activity;
  }

  async update(id: string, dto: UpdateLeadActivityDto): Promise<LeadActivity> {
    const activity = await this.findOne(id);
    Object.assign(activity, dto);
    return this.activityRepository.save(activity);
  }

  async remove(id: string): Promise<void> {
    const activity = await this.findOne(id);
    await this.activityRepository.remove(activity);
    this.logger.log(`Lead activity deleted: ${id}`);
  }
}
