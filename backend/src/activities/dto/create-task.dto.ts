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
import { TaskPriority } from '../enums/task.enum';
import { RelatedType } from '../enums/activity.enum';

export class CreateTaskDto {
  @ApiProperty({ example: 'Prepare quotation for ABC Corp' })
  @IsString()
  @IsNotEmpty({ message: 'Title is required' })
  @MaxLength(255)
  title: string;

  @ApiPropertyOptional({ example: 'Need to include all product lines' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: 'Assigned user ID' })
  @IsUUID()
  @IsNotEmpty()
  assignedTo: string;

  @ApiPropertyOptional({ enum: RelatedType })
  @IsOptional()
  @IsEnum(RelatedType)
  relatedType?: RelatedType;

  @ApiPropertyOptional({ description: 'Related entity ID' })
  @IsOptional()
  @IsUUID()
  relatedId?: string;

  @ApiPropertyOptional({ example: '2026-09-15' })
  @IsOptional()
  @IsDateString()
  dueDate?: string;

  @ApiPropertyOptional({ enum: TaskPriority, default: TaskPriority.MEDIUM })
  @IsOptional()
  @IsEnum(TaskPriority)
  priority?: TaskPriority;
}
