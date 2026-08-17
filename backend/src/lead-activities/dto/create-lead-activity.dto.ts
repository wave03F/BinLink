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
import { LeadActivityType } from '../enums/lead-activity.enum';

export class CreateLeadActivityDto {
  @ApiProperty({ description: 'Lead ID' })
  @IsUUID()
  @IsNotEmpty()
  leadId: string;

  @ApiProperty({ enum: LeadActivityType, example: LeadActivityType.CALL })
  @IsEnum(LeadActivityType)
  type: LeadActivityType;

  @ApiProperty({ example: 'Follow-up call', description: 'Activity title' })
  @IsString()
  @IsNotEmpty({ message: 'Title is required' })
  @MaxLength(255)
  title: string;

  @ApiPropertyOptional({ example: 'Discussed project timeline' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: '2026-09-01T10:00:00Z' })
  @IsOptional()
  @IsDateString()
  scheduledAt?: string;

  @ApiPropertyOptional({ example: '2026-09-01T10:30:00Z' })
  @IsOptional()
  @IsDateString()
  completedAt?: string;
}
