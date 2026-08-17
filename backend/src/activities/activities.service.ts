import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Activity } from './entities/activity.entity';
import { CreateActivityDto, QueryActivityDto } from './dto';
import { PaginatedResult } from '../common/dto/pagination-meta.dto';

@Injectable()
export class ActivitiesService {
  private readonly logger = new Logger(ActivitiesService.name);

  constructor(
    @InjectRepository(Activity)
    private readonly activityRepository: Repository<Activity>,
  ) {}

  async create(dto: CreateActivityDto, userId: string): Promise<Activity> {
    const activity = this.activityRepository.create({
      ...dto,
      createdBy: userId,
    });
    const saved = await this.activityRepository.save(activity);
    this.logger.log(`Activity created: ${saved.type} - ${saved.title}`);
    return saved;
  }

  async findAll(query: QueryActivityDto): Promise<PaginatedResult<Activity>> {
    const { page = 1, limit = 20, search, sortBy = 'createdAt', sortOrder = 'DESC', type, relatedType, relatedId, createdBy } = query;
    const skip = (page - 1) * limit;

    const qb = this.activityRepository
      .createQueryBuilder('activity')
      .leftJoinAndSelect('activity.creator', 'creator')
      .select([
        'activity.id', 'activity.type', 'activity.title', 'activity.description',
        'activity.relatedType', 'activity.relatedId', 'activity.scheduledAt',
        'activity.completedAt', 'activity.createdBy', 'activity.createdAt',
        'creator.id', 'creator.firstName', 'creator.lastName',
      ]);

    if (search) {
      qb.where('activity.title ILIKE :search', { search: `%${search}%` });
    }
    if (type) qb.andWhere('activity.type = :type', { type });
    if (relatedType) qb.andWhere('activity.relatedType = :relatedType', { relatedType });
    if (relatedId) qb.andWhere('activity.relatedId = :relatedId', { relatedId });
    if (createdBy) qb.andWhere('activity.createdBy = :createdBy', { createdBy });

    const allowedSortFields = ['type', 'title', 'scheduledAt', 'completedAt', 'createdAt'];
    const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
    qb.orderBy(`activity.${safeSortBy}`, sortOrder === 'ASC' ? 'ASC' : 'DESC');

    qb.skip(skip).take(limit);

    const [items, totalItems] = await qb.getManyAndCount();
    return new PaginatedResult(items, totalItems, page, limit);
  }

  async findOne(id: string): Promise<Activity> {
    const activity = await this.activityRepository.findOne({
      where: { id },
      relations: ['creator'],
    });
    if (!activity) {
      throw new NotFoundException('Activity not found');
    }
    return activity;
  }

  async remove(id: string): Promise<void> {
    const activity = await this.findOne(id);
    await this.activityRepository.remove(activity);
  }
}
