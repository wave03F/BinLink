import {
  Entity,
  Column,
  Index,
  ManyToOne,
  JoinColumn,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Quotation } from './quotation.entity';
import { Product } from '../../products/entities/product.entity';

@Entity('quotation_items')
export class QuotationItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'uuid' })
  quotationId: string;

  @Column({ type: 'uuid', nullable: true })
  productId: string | null;

  @Column({ type: 'varchar', length: 500 })
  description: string;

  @Column({ type: 'numeric', precision: 10, scale: 2, default: 1 })
  quantity: number;

  @Column({ type: 'numeric', precision: 15, scale: 2, default: 0 })
  unitPrice: number;

  @Column({ type: 'numeric', precision: 5, scale: 2, default: 0 })
  discount: number;

  @Column({ type: 'numeric', precision: 5, scale: 2, default: 7 })
  taxRate: number;

  @Column({ type: 'numeric', precision: 15, scale: 2, default: 0 })
  subtotal: number;

  @Column({ type: 'numeric', precision: 15, scale: 2, default: 0 })
  total: number;

  @Column({ type: 'int', default: 0 })
  sortOrder: number;

  // Relations
  @ManyToOne(() => Quotation, (q) => q.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'quotationId' })
  quotation: Quotation;

  @ManyToOne(() => Product, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'productId' })
  product: Product;
}
