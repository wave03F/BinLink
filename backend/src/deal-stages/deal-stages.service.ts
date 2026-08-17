import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Pipeline } from './entities/pipeline.entity';
import { PipelineStage } from './entities/pipeline-stage.entity';
import { CreatePipelineDto, CreateStageDto, UpdateStageDto } from './dto';

@Injectable()
export class DealStagesService {
  constructor(
    @InjectRepository(Pipeline)
    private readonly pipelineRepository: Repository<Pipeline>,
    @InjectRepository(PipelineStage)
    private readonly stageRepository: Repository<PipelineStage>,
  ) {}

  // ---- Pipelines ----

  async createPipeline(dto: CreatePipelineDto): Promise<Pipeline> {
    if (dto.isDefault) {
      await this.pipelineRepository.update({}, { isDefault: false });
    }
    const pipeline = this.pipelineRepository.create(dto);
    return this.pipelineRepository.save(pipeline);
  }

  async findAllPipelines(): Promise<Pipeline[]> {
    return this.pipelineRepository.find({
      relations: ['stages'],
      order: { isDefault: 'DESC', name: 'ASC' },
    });
  }

  async findPipeline(id: string): Promise<Pipeline> {
    const pipeline = await this.pipelineRepository.findOne({
      where: { id },
      relations: ['stages'],
    });
    if (!pipeline) {
      throw new NotFoundException('Pipeline not found');
    }
    // Sort stages by order
    pipeline.stages?.sort((a, b) => a.order - b.order);
    return pipeline;
  }

  async getDefaultPipeline(): Promise<Pipeline> {
    const pipeline = await this.pipelineRepository.findOne({
      where: { isDefault: true, isActive: true },
      relations: ['stages'],
    });
    if (!pipeline) {
      throw new NotFoundException('No default pipeline configured');
    }
    pipeline.stages?.sort((a, b) => a.order - b.order);
    return pipeline;
  }

  // ---- Stages ----

  async createStage(dto: CreateStageDto): Promise<PipelineStage> {
    // Verify pipeline exists
    await this.findPipeline(dto.pipelineId);

    const stage = this.stageRepository.create(dto);
    return this.stageRepository.save(stage);
  }

  async findStage(id: string): Promise<PipelineStage> {
    const stage = await this.stageRepository.findOne({
      where: { id },
      relations: ['pipeline'],
    });
    if (!stage) {
      throw new NotFoundException('Pipeline stage not found');
    }
    return stage;
  }

  async updateStage(id: string, dto: UpdateStageDto): Promise<PipelineStage> {
    const stage = await this.findStage(id);
    Object.assign(stage, dto);
    return this.stageRepository.save(stage);
  }

  async removeStage(id: string): Promise<void> {
    const stage = await this.findStage(id);
    await this.stageRepository.remove(stage);
  }

  async getStagesByPipeline(pipelineId: string): Promise<PipelineStage[]> {
    return this.stageRepository.find({
      where: { pipelineId },
      order: { order: 'ASC' },
    });
  }
}
