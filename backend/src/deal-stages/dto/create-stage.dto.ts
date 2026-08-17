import {
  IsNotEmpty,
  IsString,
  IsOptional,
  IsBoolean,
  IsInt,
  IsUUID,
  Min,
  Max,
  MaxLength,
  Matches,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateStageDto {
  @ApiProperty({ description: 'Pipeline ID' })
  @IsUUID()
  @IsNotEmpty()
  pipelineId: string;

  @ApiProperty({ example: 'PROPOSAL' })
  @IsString()
  @IsNotEmpty({ message: 'Stage name is required' })
  @MaxLength(100)
  name: string;

  @ApiProperty({ example: 3, description: 'Display order' })
  @IsInt()
  @Min(0)
  order: number;

  @ApiPropertyOptional({ example: 50, description: 'Win probability percentage (0-100)' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  probability?: number;

  @ApiPropertyOptional({ example: '#3B82F6', description: 'Hex color code' })
  @IsOptional()
  @IsString()
  @Matches(/^#[0-9A-Fa-f]{6}$/, { message: 'Color must be a valid hex color (e.g. #3B82F6)' })
  color?: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isWon?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isLost?: boolean;
}
