import { IsNotEmpty, IsUUID, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ChangeStageDto {
  @ApiProperty({ description: 'New stage ID' })
  @IsUUID()
  @IsNotEmpty({ message: 'Stage ID is required' })
  stageId: string;

  @ApiPropertyOptional({ description: 'Reason for losing (required when moving to LOST stage)' })
  @IsOptional()
  @IsString()
  lostReason?: string;
}
