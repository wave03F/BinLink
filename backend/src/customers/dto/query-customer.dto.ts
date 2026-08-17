import { IsOptional, IsEnum, IsUUID } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { CustomerType, CustomerStatus } from '../enums/customer.enum';

export class QueryCustomerDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: CustomerType, description: 'Filter by customer type' })
  @IsOptional()
  @IsEnum(CustomerType)
  type?: CustomerType;

  @ApiPropertyOptional({ enum: CustomerStatus, description: 'Filter by status' })
  @IsOptional()
  @IsEnum(CustomerStatus)
  status?: CustomerStatus;

  @ApiPropertyOptional({ description: 'Filter by owner (salesperson) ID' })
  @IsOptional()
  @IsUUID()
  ownerId?: string;
}
