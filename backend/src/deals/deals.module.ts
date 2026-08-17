import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DealsController } from './deals.controller';
import { DealsService } from './deals.service';
import { Deal } from './entities/deal.entity';
import { DealStageHistory } from './entities/deal-stage-history.entity';
import { Pipeline } from '../deal-stages/entities/pipeline.entity';
import { PipelineStage } from '../deal-stages/entities/pipeline-stage.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Deal, DealStageHistory, Pipeline, PipelineStage])],
  controllers: [DealsController],
  providers: [DealsService],
  exports: [DealsService],
})
export class DealsModule {}
