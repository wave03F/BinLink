import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Task } from './entities/task.entity';
import { CreateTaskDto, UpdateTaskDto, QueryTaskDto } from './dto';
import { TaskStatus } from './enums/task.enum';
import { PaginatedResult } from '../common/dto/pagination-meta.dto';

@Injectable()
export class TasksService {
  private readonly logger = new Logger(TasksService.name);

  constructor(
    @InjectRepository(Task)
    private readonly taskRepository: Repository<Task>,
  ) {}

  async create(dto: CreateTaskDto, userId: string): Promise<Task> {
    const task = this.taskRepository.create({
      ...dto,
      status: TaskStatus.TODO,
      createdBy: userId,
    });
    const saved = await this.taskRepository.save(task);
    this.logger.log(`Task created: ${saved.title} assigned to ${saved.assignedTo}`);
    return this.findOne(saved.id);
  }

  async findAll(query: QueryTaskDto): Promise<PaginatedResult<Task>> {
    const { page = 1, limit = 20, search, sortBy = 'createdAt', sortOrder = 'DESC', status, priority, assignedTo, relatedType, relatedId } = query;
    const skip = (page - 1) * limit;

    const qb = this.taskRepository
      .createQueryBuilder('task')
      .leftJoinAndSelect('task.assignee', 'assignee')
      .leftJoinAndSelect('task.creator', 'creator')
      .select([
        'task.id', 'task.title', 'task.description', 'task.assignedTo',
        'task.relatedType', 'task.relatedId', 'task.dueDate',
        'task.priority', 'task.status', 'task.createdBy', 'task.createdAt', 'task.updatedAt',
        'assignee.id', 'assignee.firstName', 'assignee.lastName',
        'creator.id', 'creator.firstName', 'creator.lastName',
      ]);

    if (search) {
      qb.where('task.title ILIKE :search', { search: `%${search}%` });
    }
    if (status) qb.andWhere('task.status = :status', { status });
    if (priority) qb.andWhere('task.priority = :priority', { priority });
    if (assignedTo) qb.andWhere('task.assignedTo = :assignedTo', { assignedTo });
    if (relatedType) qb.andWhere('task.relatedType = :relatedType', { relatedType });
    if (relatedId) qb.andWhere('task.relatedId = :relatedId', { relatedId });

    const allowedSortFields = ['title', 'dueDate', 'priority', 'status', 'createdAt', 'updatedAt'];
    const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
    qb.orderBy(`task.${safeSortBy}`, sortOrder === 'ASC' ? 'ASC' : 'DESC');

    qb.skip(skip).take(limit);

    const [items, totalItems] = await qb.getManyAndCount();
    return new PaginatedResult(items, totalItems, page, limit);
  }

  async findOne(id: string): Promise<Task> {
    const task = await this.taskRepository.findOne({
      where: { id },
      relations: ['assignee', 'creator'],
    });
    if (!task) {
      throw new NotFoundException('Task not found');
    }
    return task;
  }

  async update(id: string, dto: UpdateTaskDto): Promise<Task> {
    // Load the row for mutation WITHOUT relations. `findOne()` pulls in assignee
    // (joined on `assignedTo`); TypeORM derives the FK from the loaded relation
    // object on save, so reassigning `assignedTo` would be silently reverted.
    const task = await this.taskRepository.findOne({ where: { id } });
    if (!task) {
      throw new NotFoundException('Task not found');
    }
    Object.assign(task, dto);
    await this.taskRepository.save(task);
    this.logger.log(`Task updated: ${task.id}`);
    return this.findOne(id);
  }

  async remove(id: string): Promise<void> {
    const task = await this.findOne(id);
    await this.taskRepository.remove(task);
    this.logger.log(`Task deleted: ${id}`);
  }
}
