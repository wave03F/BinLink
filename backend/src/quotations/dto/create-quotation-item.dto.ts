import {
  IsNotEmpty,
  IsString,
  IsOptional,
  IsUUID,
  IsNumber,
  IsInt,
  Min,
  Max,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateQuotationItemDto {
  @ApiPropertyOptional({ description: 'Product ID' })
  @IsOptional()
  @IsUUID()
  productId?: string;

  @ApiProperty({ example: 'ERP Software License - Annual' })
  @IsString()
  @IsNotEmpty({ message: 'Description is required' })
  @MaxLength(500)
  description: string;

  @ApiProperty({ example: 2, description: 'Quantity' })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01, { message: 'Quantity must be > 0' })
  quantity: number;

  @ApiProperty({ example: 150000, description: 'Unit price' })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0, { message: 'Unit price must be >= 0' })
  unitPrice: number;

  @ApiPropertyOptional({ example: 5, description: 'Discount percentage (0-100)' })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0, { message: 'Discount must be >= 0' })
  @Max(100, { message: 'Discount must be <= 100' })
  discount?: number;

  @ApiPropertyOptional({ example: 7, description: 'Tax rate percentage (0-100)' })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0, { message: 'Tax rate must be >= 0' })
  @Max(100, { message: 'Tax rate must be <= 100' })
  taxRate?: number;

  @ApiPropertyOptional({ example: 1, description: 'Sort order' })
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}
