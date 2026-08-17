import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { LeadSource } from './entities/lead-source.entity';
import { CreateLeadSourceDto, UpdateLeadSourceDto } from './dto';

@Injectable()
export class LeadSourcesService {
  constructor(
    @InjectRepository(LeadSource)
    private readonly leadSourceRepository: Repository<LeadSource>,
  ) {}

  async create(dto: CreateLeadSourceDto): Promise<LeadSource> {
    const exists = await this.leadSourceRepository.findOne({ where: { name: dto.name } });
    if (exists) {
      throw new ConflictException(`Lead source "${dto.name}" already exists`);
    }

    const source = this.leadSourceRepository.create(dto);
    return this.leadSourceRepository.save(source);
  }

  async findAll(): Promise<LeadSource[]> {
    return this.leadSourceRepository.find({ order: { name: 'ASC' } });
  }

  async findActive(): Promise<LeadSource[]> {
    return this.leadSourceRepository.find({
      where: { isActive: true },
      order: { name: 'ASC' },
    });
  }

  async findOne(id: string): Promise<LeadSource> {
    const source = await this.leadSourceRepository.findOne({ where: { id } });
    if (!source) {
      throw new NotFoundException('Lead source not found');
    }
    return source;
  }

  async update(id: string, dto: UpdateLeadSourceDto): Promise<LeadSource> {
    const source = await this.findOne(id);

    if (dto.name && dto.name !== source.name) {
      const exists = await this.leadSourceRepository.findOne({ where: { name: dto.name } });
      if (exists) {
        throw new ConflictException(`Lead source "${dto.name}" already exists`);
      }
    }

    Object.assign(source, dto);
    return this.leadSourceRepository.save(source);
  }

  async remove(id: string): Promise<void> {
    const source = await this.findOne(id);
    await this.leadSourceRepository.remove(source);
  }
}
