import {
  Entity,
  Column,
  Index,
  ManyToOne,
  JoinColumn,
  PrimaryGeneratedColumn,
  CreateDateColumn,
} from 'typeorm';
import { Deal } from './deal.entity';
import { PipelineStage } from '../../deal-stages/entities/pipeline-stage.entity';
import { User } from '../../users/entities/user.entity';

@Entity('deal_stage_histories')
export class DealStageHistory {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'uuid' })
  dealId: string;

  @Column({ type: 'uuid', nullable: true })
  oldStageId: string | null;

  @Column({ type: 'uuid' })
  newStageId: string;

  @Column({ type: 'uuid' })
  changedBy: string;

  @Index()
  @CreateDateColumn({ type: 'timestamptz' })
  changedAt: Date;

  // Relations
  @ManyToOne(() => Deal, (deal) => deal.stageHistories, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'dealId' })
  deal: Deal;

  @ManyToOne(() => PipelineStage, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'oldStageId' })
  oldStage: PipelineStage;

  @ManyToOne(() => PipelineStage, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'newStageId' })
  newStage: PipelineStage;

  @ManyToOne(() => User, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'changedBy' })
  changedByUser: User;
}
