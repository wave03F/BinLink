import {
  IsNotEmpty,
  IsString,
  IsOptional,
  IsEnum,
  IsEmail,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CustomerType, CustomerStatus } from '../enums/customer.enum';

export class CreateCustomerDto {
  @ApiProperty({ enum: CustomerType, example: CustomerType.COMPANY })
  @IsEnum(CustomerType)
  type: CustomerType;

  @ApiProperty({ example: 'ABC Company Ltd.', description: 'Company or individual name' })
  @IsString()
  @IsNotEmpty({ message: 'Company name is required' })
  @MaxLength(255)
  companyName: string;

  @ApiPropertyOptional({ example: '0105560123456' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  taxId?: string;

  @ApiPropertyOptional({ example: '02-123-4567' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  phone?: string;

  @ApiPropertyOptional({ example: 'info@abc.co.th' })
  @IsOptional()
  @IsEmail({}, { message: 'Invalid email format' })
  email?: string;

  @ApiPropertyOptional({ example: 'https://www.abc.co.th' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  website?: string;

  @ApiPropertyOptional({ example: '123 Sukhumvit Road' })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional({ example: 'Bangkok' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  province?: string;

  @ApiPropertyOptional({ example: 'Watthana' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  district?: string;

  @ApiPropertyOptional({ example: 'Khlong Toei Nuea' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  subDistrict?: string;

  @ApiPropertyOptional({ example: '10110' })
  @IsOptional()
  @IsString()
  @MaxLength(10)
  postalCode?: string;

  @ApiPropertyOptional({ example: 'Thailand', default: 'Thailand' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  country?: string;

  @ApiPropertyOptional({ enum: CustomerStatus, default: CustomerStatus.PROSPECT })
  @IsOptional()
  @IsEnum(CustomerStatus)
  status?: CustomerStatus;

  @ApiPropertyOptional({ description: 'Owner user ID (salesperson)' })
  @IsOptional()
  @IsUUID()
  ownerId?: string;
}
