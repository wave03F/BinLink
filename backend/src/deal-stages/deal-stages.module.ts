import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DealStagesController } from './deal-stages.controller';
import { DealStagesService } from './deal-stages.service';
import { Pipeline } from './entities/pipeline.entity';
import { PipelineStage } from './entities/pipeline-stage.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Pipeline, PipelineStage])],
  controllers: [DealStagesController],
  providers: [DealStagesService],
  exports: [DealStagesService],
})
export class DealStagesModule {}
