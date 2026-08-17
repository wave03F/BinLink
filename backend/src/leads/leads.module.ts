import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LeadsController } from './leads.controller';
import { LeadsService } from './leads.service';
import { Lead } from './entities/lead.entity';
import { LeadScoringRule } from './entities/lead-scoring-rule.entity';
import { LeadScoreHistory } from './entities/lead-score-history.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Lead, LeadScoringRule, LeadScoreHistory])],
  controllers: [LeadsController],
  providers: [LeadsService],
  exports: [LeadsService],
})
export class LeadsModule {}
