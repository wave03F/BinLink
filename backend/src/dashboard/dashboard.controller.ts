import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { DashboardService } from './dashboard.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('Dashboard')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('overview')
  @ApiOperation({ summary: 'Get main dashboard statistics' })
  @ApiResponse({ status: 200, description: 'Dashboard overview retrieved' })
  async getOverview() {
    return this.dashboardService.getOverview();
  }

  @Get('pipeline')
  @ApiOperation({ summary: 'Get pipeline overview (deals per stage)' })
  @ApiQuery({ name: 'pipelineId', required: false, type: 'string' })
  @ApiResponse({ status: 200, description: 'Pipeline overview retrieved' })
  async getPipelineOverview(@Query('pipelineId') pipelineId?: string) {
    return this.dashboardService.getPipelineOverview(pipelineId);
  }

  @Get('sales-performance')
  @ApiOperation({ summary: 'Get sales team performance ranking' })
  @ApiResponse({ status: 200, description: 'Sales performance retrieved' })
  async getSalesPerformance() {
    return this.dashboardService.getSalesPerformance();
  }

  @Get('recent-activities')
  @ApiOperation({ summary: 'Get recent activities feed' })
  @ApiQuery({ name: 'limit', required: false, type: 'number' })
  @ApiResponse({ status: 200, description: 'Recent activities retrieved' })
  async getRecentActivities(@Query('limit') limit?: number) {
    return this.dashboardService.getRecentActivities(limit || 10);
  }
}
