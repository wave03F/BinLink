import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { ReportsService } from './reports.service';
import { ReportQueryDto } from './dto/report-query.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { Permissions } from '../common/decorators/permissions.decorator';

@ApiTags('Reports')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('sales')
  @Permissions('reports:read')
  @ApiOperation({ summary: 'Sales report - deals by period' })
  @ApiResponse({ status: 200, description: 'Sales report data' })
  async salesReport(@Query() query: ReportQueryDto) {
    return this.reportsService.salesReport(query);
  }

  @Get('leads')
  @Permissions('reports:read')
  @ApiOperation({ summary: 'Lead report - leads by source and status' })
  @ApiResponse({ status: 200, description: 'Lead report data' })
  async leadReport(@Query() query: ReportQueryDto) {
    return this.reportsService.leadReport(query);
  }

  @Get('conversion')
  @Permissions('reports:read')
  @ApiOperation({ summary: 'Conversion report - lead to deal conversion rates' })
  @ApiResponse({ status: 200, description: 'Conversion report data' })
  async conversionReport(@Query() query: ReportQueryDto) {
    return this.reportsService.conversionReport(query);
  }

  @Get('revenue')
  @Permissions('reports:read')
  @ApiOperation({ summary: 'Revenue report - revenue by period and salesperson' })
  @ApiResponse({ status: 200, description: 'Revenue report data' })
  async revenueReport(@Query() query: ReportQueryDto) {
    return this.reportsService.revenueReport(query);
  }

  @Get('pipeline')
  @Permissions('reports:read')
  @ApiOperation({ summary: 'Pipeline report - deals per stage' })
  @ApiResponse({ status: 200, description: 'Pipeline report data' })
  async pipelineReport(@Query() query: ReportQueryDto) {
    return this.reportsService.pipelineReport(query);
  }

  @Get('salesperson')
  @Permissions('reports:read')
  @ApiOperation({ summary: 'Salesperson performance report' })
  @ApiResponse({ status: 200, description: 'Salesperson report data' })
  async salespersonReport(@Query() query: ReportQueryDto) {
    return this.reportsService.salespersonReport(query);
  }

  @Get('quotations')
  @Permissions('reports:read')
  @ApiOperation({ summary: 'Quotation report - by status' })
  @ApiResponse({ status: 200, description: 'Quotation report data' })
  async quotationReport(@Query() query: ReportQueryDto) {
    return this.reportsService.quotationReport(query);
  }
}
