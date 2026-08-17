import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam } from '@nestjs/swagger';
import { DealStagesService } from './deal-stages.service';
import { CreatePipelineDto, CreateStageDto, UpdateStageDto } from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { RoleName } from '../roles/enums/role-name.enum';

@ApiTags('Pipelines & Stages')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('pipelines')
export class DealStagesController {
  constructor(private readonly dealStagesService: DealStagesService) {}

  // ---- Pipelines ----

  @Post()
  @Roles(RoleName.ADMIN)
  @ApiOperation({ summary: 'Create a new pipeline' })
  @ApiResponse({ status: 201, description: 'Pipeline created' })
  async createPipeline(@Body() dto: CreatePipelineDto) {
    return this.dealStagesService.createPipeline(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all pipelines with stages' })
  @ApiResponse({ status: 200, description: 'Pipelines retrieved' })
  async findAllPipelines() {
    return this.dealStagesService.findAllPipelines();
  }

  @Get('default')
  @ApiOperation({ summary: 'Get default pipeline with stages' })
  @ApiResponse({ status: 200, description: 'Default pipeline retrieved' })
  async getDefaultPipeline() {
    return this.dealStagesService.getDefaultPipeline();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get pipeline by ID with stages' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Pipeline retrieved' })
  async findPipeline(@Param('id', ParseUUIDPipe) id: string) {
    return this.dealStagesService.findPipeline(id);
  }

  // ---- Stages ----

  @Post('stages')
  @Roles(RoleName.ADMIN)
  @ApiOperation({ summary: 'Create a new pipeline stage' })
  @ApiResponse({ status: 201, description: 'Stage created' })
  async createStage(@Body() dto: CreateStageDto) {
    return this.dealStagesService.createStage(dto);
  }

  @Get(':pipelineId/stages')
  @ApiOperation({ summary: 'Get all stages for a pipeline' })
  @ApiParam({ name: 'pipelineId', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Stages retrieved' })
  async getStages(@Param('pipelineId', ParseUUIDPipe) pipelineId: string) {
    return this.dealStagesService.getStagesByPipeline(pipelineId);
  }

  @Patch('stages/:id')
  @Roles(RoleName.ADMIN)
  @ApiOperation({ summary: 'Update a pipeline stage' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Stage updated' })
  async updateStage(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateStageDto,
  ) {
    return this.dealStagesService.updateStage(id, dto);
  }

  @Delete('stages/:id')
  @Roles(RoleName.ADMIN)
  @ApiOperation({ summary: 'Delete a pipeline stage' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Stage deleted' })
  async removeStage(@Param('id', ParseUUIDPipe) id: string) {
    await this.dealStagesService.removeStage(id);
    return { message: 'Stage deleted successfully' };
  }
}
