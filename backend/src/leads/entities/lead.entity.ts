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
import { LeadSource } from '../../lead-sources/entities/lead-source.entity';
import { LeadActivity } from '../../lead-activities/entities/lead-activity.entity';
import { LeadScoreHistory } from './lead-score-history.entity';
import { LeadStatus, LeadTemperature } from '../enums/lead.enum';

@Entity('leads')
export class Lead {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 20, unique: true })
  leadCode: string;

  @Index()
  @Column({ type: 'uuid', nullable: true })
  customerId: string | null;

  @Column({ type: 'uuid', nullable: true })
  contactId: string | null;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'uuid', nullable: true })
  sourceId: string | null;

  @Index()
  @Column({ type: 'enum', enum: LeadStatus, default: LeadStatus.NEW })
  status: LeadStatus;

  @Index()
  @Column({ type: 'int', default: 0 })
  score: number;

  @Column({ type: 'enum', enum: LeadTemperature, default: LeadTemperature.COLD })
  temperature: LeadTemperature;

  @Index()
  @Column({ type: 'uuid', nullable: true })
  ownerId: string | null;

  @Column({ type: 'numeric', precision: 15, scale: 2, nullable: true })
  estimatedValue: number | null;

  @Column({ type: 'date', nullable: true })
  expectedCloseDate: Date | null;

  @Column({ type: 'uuid', nullable: true })
  convertedDealId: string | null;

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

  @ManyToOne(() => LeadSource, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'sourceId' })
  source: LeadSource;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'ownerId' })
  owner: User;

  @OneToMany(() => LeadActivity, (activity) => activity.lead)
  activities: LeadActivity[];

  @OneToMany(() => LeadScoreHistory, (history) => history.lead)
  scoreHistories: LeadScoreHistory[];
}
