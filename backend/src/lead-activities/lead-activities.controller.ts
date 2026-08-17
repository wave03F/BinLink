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
import { LeadActivitiesService } from './lead-activities.service';
import { CreateLeadActivityDto, UpdateLeadActivityDto } from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { Permissions } from '../common/decorators/permissions.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Lead Activities')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('lead-activities')
export class LeadActivitiesController {
  constructor(private readonly leadActivitiesService: LeadActivitiesService) {}

  @Post()
  @Permissions('leads:update')
  @ApiOperation({ summary: 'Create a lead activity (triggers scoring)' })
  @ApiResponse({ status: 201, description: 'Activity created and lead scored' })
  async create(
    @Body() dto: CreateLeadActivityDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.leadActivitiesService.create(dto, userId);
  }

  @Get('lead/:leadId')
  @Permissions('leads:read')
  @ApiOperation({ summary: 'Get all activities for a lead' })
  @ApiParam({ name: 'leadId', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Activities retrieved' })
  async findAllByLead(@Param('leadId', ParseUUIDPipe) leadId: string) {
    return this.leadActivitiesService.findAllByLead(leadId);
  }

  @Get(':id')
  @Permissions('leads:read')
  @ApiOperation({ summary: 'Get activity by ID' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Activity retrieved' })
  @ApiResponse({ status: 404, description: 'Activity not found' })
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.leadActivitiesService.findOne(id);
  }

  @Patch(':id')
  @Permissions('leads:update')
  @ApiOperation({ summary: 'Update a lead activity' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Activity updated' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateLeadActivityDto,
  ) {
    return this.leadActivitiesService.update(id, dto);
  }

  @Delete(':id')
  @Permissions('leads:update')
  @ApiOperation({ summary: 'Delete a lead activity' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Activity deleted' })
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.leadActivitiesService.remove(id);
    return { message: 'Activity deleted successfully' };
  }
}
