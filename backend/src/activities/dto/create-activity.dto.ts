import {
  IsNotEmpty,
  IsString,
  IsOptional,
  IsEnum,
  IsUUID,
  IsDateString,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ActivityType, RelatedType } from '../enums/activity.enum';

export class CreateActivityDto {
  @ApiProperty({ enum: ActivityType, example: ActivityType.CALL })
  @IsEnum(ActivityType)
  type: ActivityType;

  @ApiProperty({ example: 'Follow-up call with client' })
  @IsString()
  @IsNotEmpty({ message: 'Title is required' })
  @MaxLength(255)
  title: string;

  @ApiPropertyOptional({ example: 'Discussed pricing and timeline' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ enum: RelatedType, example: RelatedType.DEAL })
  @IsEnum(RelatedType)
  relatedType: RelatedType;

  @ApiProperty({ description: 'Related entity ID (customer/lead/deal)' })
  @IsUUID()
  @IsNotEmpty()
  relatedId: string;

  @ApiPropertyOptional({ example: '2026-09-01T10:00:00Z' })
  @IsOptional()
  @IsDateString()
  scheduledAt?: string;

  @ApiPropertyOptional({ example: '2026-09-01T10:30:00Z' })
  @IsOptional()
  @IsDateString()
  completedAt?: string;
}
