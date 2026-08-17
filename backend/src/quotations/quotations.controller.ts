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
import { QuotationsService } from './quotations.service';
import { CreateQuotationDto, UpdateQuotationDto, QueryQuotationDto } from './dto';
import { QuotationStatus } from './enums/quotation.enum';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { Permissions } from '../common/decorators/permissions.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RoleName } from '../roles/enums/role-name.enum';

@ApiTags('Quotations')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
@Controller('quotations')
export class QuotationsController {
  constructor(private readonly quotationsService: QuotationsService) {}

  @Post()
  @Permissions('quotations:create')
  @ApiOperation({ summary: 'Create a new quotation with items (transactional)' })
  @ApiResponse({ status: 201, description: 'Quotation created' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  async create(
    @Body() dto: CreateQuotationDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.quotationsService.create(dto, userId);
  }

  @Get()
  @Permissions('quotations:read')
  @ApiOperation({ summary: 'Get all quotations with pagination and filters' })
  @ApiResponse({ status: 200, description: 'Quotations retrieved' })
  async findAll(@Query() query: QueryQuotationDto) {
    return this.quotationsService.findAll(query);
  }

  @Get(':id')
  @Permissions('quotations:read')
  @ApiOperation({ summary: 'Get quotation by ID with items' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Quotation retrieved' })
  @ApiResponse({ status: 404, description: 'Quotation not found' })
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.quotationsService.findOne(id);
  }

  @Patch(':id')
  @Permissions('quotations:update')
  @ApiOperation({ summary: 'Update a DRAFT quotation (header and/or items)' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Quotation updated' })
  @ApiResponse({ status: 400, description: 'Only DRAFT can be edited' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateQuotationDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.quotationsService.update(id, dto, userId);
  }

  @Patch(':id/send')
  @Permissions('quotations:send')
  @ApiOperation({ summary: 'Send a quotation (DRAFT -> SENT)' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Quotation sent' })
  async send(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.quotationsService.updateStatus(id, QuotationStatus.SENT, userId);
  }

  @Patch(':id/accept')
  @Permissions('quotations:approve')
  @ApiOperation({ summary: 'Accept a quotation' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Quotation accepted' })
  async accept(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.quotationsService.updateStatus(id, QuotationStatus.ACCEPTED, userId);
  }

  @Patch(':id/reject')
  @Permissions('quotations:approve')
  @ApiOperation({ summary: 'Reject a quotation' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Quotation rejected' })
  async reject(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.quotationsService.updateStatus(id, QuotationStatus.REJECTED, userId);
  }

  @Patch(':id/cancel')
  @Permissions('quotations:update')
  @ApiOperation({ summary: 'Cancel a quotation' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Quotation cancelled' })
  async cancel(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.quotationsService.updateStatus(id, QuotationStatus.CANCELLED, userId);
  }

  @Delete(':id')
  @Roles(RoleName.ADMIN)
  @ApiOperation({ summary: 'Delete a quotation (not accepted)' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Quotation deleted' })
  @ApiResponse({ status: 400, description: 'Cannot delete accepted quotation' })
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.quotationsService.remove(id);
    return { message: 'Quotation deleted successfully' };
  }
}
