import { DeleteDateColumn } from 'typeorm';
import { BaseEntity } from './base.entity';

export abstract class BaseSoftDeleteEntity extends BaseEntity {
  @DeleteDateColumn({ type: 'timestamptz', nullable: true })
  deletedAt: Date | null;
}
