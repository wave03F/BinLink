import { IsOptional, IsEnum, IsUUID } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { ActivityType, RelatedType } from '../enums/activity.enum';

export class QueryActivityDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: ActivityType })
  @IsOptional()
  @IsEnum(ActivityType)
  type?: ActivityType;

  @ApiPropertyOptional({ enum: RelatedType })
  @IsOptional()
  @IsEnum(RelatedType)
  relatedType?: RelatedType;

  @ApiPropertyOptional({ description: 'Filter by related entity ID' })
  @IsOptional()
  @IsUUID()
  relatedId?: string;

  @ApiPropertyOptional({ description: 'Filter by creator ID' })
  @IsOptional()
  @IsUUID()
  createdBy?: string;
}
