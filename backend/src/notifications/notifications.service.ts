import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { OnEvent } from '@nestjs/event-emitter';
import { Notification } from './entities/notification.entity';
import { NotificationType } from './enums/notification.enum';
import { PaginatedResult } from '../common/dto/pagination-meta.dto';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepository: Repository<Notification>,
  ) {}

  // ---- CRUD ----

  async create(
    userId: string,
    type: NotificationType,
    title: string,
    message?: string,
    data?: Record<string, any>,
  ): Promise<Notification> {
    const notification = this.notificationRepository.create({
      userId,
      type,
      title,
      message: message || null,
      data: data || null,
    });
    return this.notificationRepository.save(notification);
  }

  async findByUser(userId: string, page = 1, limit = 20): Promise<PaginatedResult<Notification>> {
    const skip = (page - 1) * limit;
    const [items, totalItems] = await this.notificationRepository.findAndCount({
      where: { userId },
      order: { createdAt: 'DESC' },
      skip,
      take: limit,
    });
    return new PaginatedResult(items, totalItems, page, limit);
  }

  async getUnreadCount(userId: string): Promise<number> {
    return this.notificationRepository.count({
      where: { userId, isRead: false },
    });
  }

  async markAsRead(id: string, userId: string): Promise<Notification> {
    await this.notificationRepository.update(
      { id, userId },
      { isRead: true, readAt: new Date() },
    );
    return this.notificationRepository.findOne({ where: { id } }) as Promise<Notification>;
  }

  async markAllAsRead(userId: string): Promise<void> {
    await this.notificationRepository.update(
      { userId, isRead: false },
      { isRead: true, readAt: new Date() },
    );
  }

  // ---- Event Listeners ----

  @OnEvent('lead.scored')
  async handleLeadScored(payload: { leadId: string; score: number; temperature: string }) {
    if (payload.temperature === 'HOT') {
      // Notify the lead owner that lead is now HOT
      const lead = await this.notificationRepository.manager.query(
        `SELECT "ownerId" as owner_id, "leadCode" as lead_code, title FROM leads WHERE id = $1`,
        [payload.leadId],
      );
      if (lead[0]?.owner_id) {
        await this.create(
          lead[0].owner_id,
          NotificationType.LEAD_HOT,
          'Lead is HOT!',
          `Lead ${lead[0].lead_code} "${lead[0].title}" has reached HOT temperature (score: ${payload.score})`,
          { leadId: payload.leadId, score: payload.score },
        );
        this.logger.log(`Notification sent: Lead HOT for ${lead[0].lead_code}`);
      }
    }
  }

  @OnEvent('deal.stage_changed')
  async handleDealStageChanged(payload: { dealId: string; oldStageId: string; newStageId: string; status: string }) {
    const deal = await this.notificationRepository.manager.query(
      `SELECT d."ownerId" as owner_id, d."dealCode" as deal_code, d.title, ps.name as stage_name
       FROM deals d
       LEFT JOIN pipeline_stages ps ON ps.id = $2
       WHERE d.id = $1`,
      [payload.dealId, payload.newStageId],
    );
    if (deal[0]?.owner_id) {
      await this.create(
        deal[0].owner_id,
        NotificationType.DEAL_STAGE_CHANGED,
        'Deal stage updated',
        `Deal ${deal[0].deal_code} "${deal[0].title}" moved to ${deal[0].stage_name}`,
        { dealId: payload.dealId, newStageId: payload.newStageId },
      );
    }
  }

  @OnEvent('deal.won')
  async handleDealWon(payload: { dealId: string; value: number }) {
    const deal = await this.notificationRepository.manager.query(
      `SELECT "ownerId" as owner_id, "dealCode" as deal_code, title FROM deals WHERE id = $1`,
      [payload.dealId],
    );
    if (deal[0]?.owner_id) {
      await this.create(
        deal[0].owner_id,
        NotificationType.DEAL_WON,
        'Deal Won!',
        `Deal ${deal[0].deal_code} "${deal[0].title}" has been won (${payload.value.toLocaleString()})`,
        { dealId: payload.dealId, value: payload.value },
      );
    }
  }

  @OnEvent('quotation.accepted')
  async handleQuotationAccepted(payload: { quotationId: string }) {
    const qt = await this.notificationRepository.manager.query(
      `SELECT "createdBy" as created_by, "quotationNumber" as quotation_number, total FROM quotations WHERE id = $1`,
      [payload.quotationId],
    );
    if (qt[0]?.created_by) {
      await this.create(
        qt[0].created_by,
        NotificationType.QUOTATION_ACCEPTED,
        'Quotation Accepted',
        `Quotation ${qt[0].quotation_number} has been accepted`,
        { quotationId: payload.quotationId, total: qt[0].total },
      );
    }
  }

  @OnEvent('quotation.sent')
  async handleQuotationSent(payload: { quotationId: string }) {
    const qt = await this.notificationRepository.manager.query(
      `SELECT "createdBy" as created_by, "quotationNumber" as quotation_number FROM quotations WHERE id = $1`,
      [payload.quotationId],
    );
    if (qt[0]?.created_by) {
      await this.create(
        qt[0].created_by,
        NotificationType.QUOTATION_SENT,
        'Quotation Sent',
        `Quotation ${qt[0].quotation_number} has been sent to the customer`,
        { quotationId: payload.quotationId },
      );
    }
  }
}
