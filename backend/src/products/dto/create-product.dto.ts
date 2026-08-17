import {
  IsNotEmpty,
  IsString,
  IsOptional,
  IsEnum,
  IsUUID,
  IsNumber,
  MaxLength,
  Min,
  Max,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ProductStatus } from '../enums/product.enum';

export class CreateProductDto {
  @ApiProperty({ example: 'PRD-001', description: 'Product SKU (unique)' })
  @IsString()
  @IsNotEmpty({ message: 'SKU is required' })
  @MaxLength(50)
  sku: string;

  @ApiProperty({ example: 'ERP Software License', description: 'Product name' })
  @IsString()
  @IsNotEmpty({ message: 'Name is required' })
  @MaxLength(255)
  name: string;

  @ApiPropertyOptional({ example: 'Annual license for ERP system' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: 'Category ID' })
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @ApiPropertyOptional({ example: 'license', default: 'unit' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  unit?: string;

  @ApiProperty({ example: 150000, description: 'Selling price' })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0, { message: 'Price must be >= 0' })
  price: number;

  @ApiPropertyOptional({ example: 80000, description: 'Cost price' })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  cost?: number;

  @ApiPropertyOptional({ example: 7, description: 'Tax rate percentage (0-100)', default: 7 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0, { message: 'Tax rate must be >= 0' })
  @Max(100, { message: 'Tax rate must be <= 100' })
  taxRate?: number;

  @ApiPropertyOptional({ enum: ProductStatus, default: ProductStatus.ACTIVE })
  @IsOptional()
  @IsEnum(ProductStatus)
  status?: ProductStatus;
}
