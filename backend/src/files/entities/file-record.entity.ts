import {
  Entity,
  Column,
  Index,
  ManyToOne,
  JoinColumn,
  PrimaryGeneratedColumn,
  CreateDateColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

export enum FileRelatedType {
  CUSTOMER = 'CUSTOMER',
  LEAD = 'LEAD',
  DEAL = 'DEAL',
  QUOTATION = 'QUOTATION',
  CONTACT = 'CONTACT',
}

@Entity('files')
export class FileRecord {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  fileName: string;

  @Column({ type: 'varchar', length: 500 })
  fileUrl: string;

  @Column({ type: 'varchar', length: 100 })
  mimeType: string;

  @Column({ type: 'int' })
  size: number;

  @Column({ type: 'varchar', length: 500 })
  storageKey: string;

  @Index()
  @Column({ type: 'enum', enum: FileRelatedType, nullable: true })
  relatedType: FileRelatedType | null;

  @Index()
  @Column({ type: 'uuid', nullable: true })
  relatedId: string | null;

  @Index()
  @Column({ type: 'uuid' })
  uploadedBy: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  // Relations
  @ManyToOne(() => User, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'uploadedBy' })
  uploader: User;
}
