import {
  Entity,
  Column,
  Index,
  ManyToOne,
  OneToMany,
  JoinColumn,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Customer } from '../../customers/entities/customer.entity';
import { Contact } from '../../contacts/entities/contact.entity';
import { Lead } from '../../leads/entities/lead.entity';
import { Pipeline } from '../../deal-stages/entities/pipeline.entity';
import { PipelineStage } from '../../deal-stages/entities/pipeline-stage.entity';
import { DealStageHistory } from './deal-stage-history.entity';
import { DealStatus } from '../enums/deal.enum';

@Entity('deals')
export class Deal {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 20, unique: true })
  dealCode: string;

  @Index()
  @Column({ type: 'uuid', nullable: true })
  customerId: string | null;

  @Column({ type: 'uuid', nullable: true })
  contactId: string | null;

  @Column({ type: 'uuid', nullable: true })
  leadId: string | null;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'numeric', precision: 15, scale: 2, default: 0 })
  value: number;

  @Column({ type: 'int', default: 0 })
  probability: number;

  @Column({ type: 'date', nullable: true })
  expectedCloseDate: Date | null;

  @Index()
  @Column({ type: 'uuid' })
  pipelineId: string;

  @Index()
  @Column({ type: 'uuid' })
  stageId: string;

  @Index()
  @Column({ type: 'uuid', nullable: true })
  ownerId: string | null;

  @Index()
  @Column({ type: 'enum', enum: DealStatus, default: DealStatus.OPEN })
  status: DealStatus;

  @Column({ type: 'timestamptz', nullable: true })
  wonAt: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  lostAt: Date | null;

  @Column({ type: 'text', nullable: true })
  lostReason: string | null;

  @Index()
  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;

  @DeleteDateColumn({ type: 'timestamptz', nullable: true })
  deletedAt: Date | null;

  // Relations
  @ManyToOne(() => Customer, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'customerId' })
  customer: Customer;

  @ManyToOne(() => Contact, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'contactId' })
  contact: Contact;

  @ManyToOne(() => Lead, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'leadId' })
  lead: Lead;

  @ManyToOne(() => Pipeline, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'pipelineId' })
  pipeline: Pipeline;

  @ManyToOne(() => PipelineStage, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'stageId' })
  stage: PipelineStage;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'ownerId' })
  owner: User;

  @OneToMany(() => DealStageHistory, (history) => history.deal)
  stageHistories: DealStageHistory[];
}
