import { IsNotEmpty, IsString, IsOptional, IsUUID, IsNumber, Min, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ConvertLeadDto {
  @ApiProperty({ example: 'ERP Implementation Deal', description: 'Deal title' })
  @IsString()
  @IsNotEmpty({ message: 'Deal title is required' })
  @MaxLength(255)
  dealTitle: string;

  @ApiPropertyOptional({ example: 500000, description: 'Deal value' })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  dealValue?: number;

  @ApiPropertyOptional({ description: 'Pipeline stage ID to place the deal' })
  @IsOptional()
  @IsUUID()
  stageId?: string;
}
