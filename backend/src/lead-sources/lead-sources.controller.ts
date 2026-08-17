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
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { LeadSourcesService } from './lead-sources.service';
import { CreateLeadSourceDto, UpdateLeadSourceDto } from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { RoleName } from '../roles/enums/role-name.enum';

@ApiTags('Lead Sources')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('lead-sources')
export class LeadSourcesController {
  constructor(private readonly leadSourcesService: LeadSourcesService) {}

  @Post()
  @Roles(RoleName.ADMIN, RoleName.SALES_MANAGER)
  @ApiOperation({ summary: 'Create a new lead source' })
  @ApiResponse({ status: 201, description: 'Lead source created' })
  @ApiResponse({ status: 409, description: 'Lead source name already exists' })
  async create(@Body() dto: CreateLeadSourceDto) {
    return this.leadSourcesService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all lead sources' })
  @ApiResponse({ status: 200, description: 'Lead sources retrieved' })
  async findAll() {
    return this.leadSourcesService.findAll();
  }

  @Get('active')
  @ApiOperation({ summary: 'Get active lead sources only' })
  @ApiResponse({ status: 200, description: 'Active lead sources retrieved' })
  async findActive() {
    return this.leadSourcesService.findActive();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get lead source by ID' })
  @ApiResponse({ status: 200, description: 'Lead source retrieved' })
  @ApiResponse({ status: 404, description: 'Lead source not found' })
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.leadSourcesService.findOne(id);
  }

  @Patch(':id')
  @Roles(RoleName.ADMIN, RoleName.SALES_MANAGER)
  @ApiOperation({ summary: 'Update a lead source' })
  @ApiResponse({ status: 200, description: 'Lead source updated' })
  async update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateLeadSourceDto) {
    return this.leadSourcesService.update(id, dto);
  }

  @Delete(':id')
  @Roles(RoleName.ADMIN)
  @ApiOperation({ summary: 'Delete a lead source' })
  @ApiResponse({ status: 200, description: 'Lead source deleted' })
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.leadSourcesService.remove(id);
    return { message: 'Lead source deleted successfully' };
  }
}
