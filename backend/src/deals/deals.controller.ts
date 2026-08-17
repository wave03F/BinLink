import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { DealsService } from './deals.service';
import { CreateDealDto, UpdateDealDto, ChangeStageDto, QueryDealDto } from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { Permissions } from '../common/decorators/permissions.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RoleName } from '../roles/enums/role-name.enum';

@ApiTags('Deals')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
@Controller('deals')
export class DealsController {
  constructor(private readonly dealsService: DealsService) {}

  @Post()
  @Permissions('deals:create')
  @ApiOperation({ summary: 'Create a new deal' })
  @ApiResponse({ status: 201, description: 'Deal created successfully' })
  async create(
    @Body() dto: CreateDealDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.dealsService.create(dto, userId);
  }

  @Get()
  @Permissions('deals:read')
  @ApiOperation({ summary: 'Get all deals with pagination and filters' })
  @ApiResponse({ status: 200, description: 'Deals retrieved successfully' })
  async findAll(@Query() query: QueryDealDto) {
    return this.dealsService.findAll(query);
  }

  @Get('pipeline/:pipelineId')
  @Permissions('deals:read')
  @ApiOperation({ summary: 'Get deals grouped by stage (Kanban view)' })
  @ApiParam({ name: 'pipelineId', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Pipeline deals retrieved for Kanban' })
  async findByPipeline(@Param('pipelineId', ParseUUIDPipe) pipelineId: string) {
    return this.dealsService.findByPipeline(pipelineId);
  }

  @Get(':id')
  @Permissions('deals:read')
  @ApiOperation({ summary: 'Get deal by ID with full details' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Deal retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Deal not found' })
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.dealsService.findOne(id);
  }

  @Patch(':id')
  @Permissions('deals:update')
  @ApiOperation({ summary: 'Update a deal' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Deal updated successfully' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateDealDto,
  ) {
    return this.dealsService.update(id, dto);
  }

  @Patch(':id/stage')
  @Permissions('deals:change_stage')
  @ApiOperation({ summary: 'Change deal stage (drag & drop in Kanban)' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Stage changed successfully' })
  @ApiResponse({ status: 400, description: 'Invalid stage transition' })
  async changeStage(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ChangeStageDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.dealsService.changeStage(id, dto, userId);
  }

  @Delete(':id')
  @Roles(RoleName.ADMIN)
  @ApiOperation({ summary: 'Soft delete a deal' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Deal deleted successfully' })
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.dealsService.remove(id);
    return { message: 'Deal deleted successfully' };
  }
}
