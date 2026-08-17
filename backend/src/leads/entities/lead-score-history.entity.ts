import {
  Entity,
  Column,
  Index,
  ManyToOne,
  JoinColumn,
  PrimaryGeneratedColumn,
  CreateDateColumn,
} from 'typeorm';
import { Lead } from './lead.entity';
import { LeadScoringRule } from './lead-scoring-rule.entity';
import { User } from '../../users/entities/user.entity';

@Entity('lead_score_histories')
export class LeadScoreHistory {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'uuid' })
  leadId: string;

  @Column({ type: 'uuid', nullable: true })
  ruleId: string | null;

  @Column({ type: 'int' })
  score: number;

  @Column({ type: 'varchar', length: 255, nullable: true })
  eventDescription: string | null;

  @Column({ type: 'uuid', nullable: true })
  createdBy: string | null;

  @Index()
  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  // Relations
  @ManyToOne(() => Lead, (lead) => lead.scoreHistories, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'leadId' })
  lead: Lead;

  @ManyToOne(() => LeadScoringRule, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'ruleId' })
  rule: LeadScoringRule;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'createdBy' })
  creator: User;
}
