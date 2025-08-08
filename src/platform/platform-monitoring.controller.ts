import { Controller, Get, Post, Param, Body, Query, Logger } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiParam } from '@nestjs/swagger';
import { PlatformMonitoringService } from './platform-monitoring.service';
import {
  SystemHealthDto,
  ServiceStatusDto,
  DatabaseHealthDto,
  MetricDataDto,
  AlertDto,
  PlatformMonitoringResponseDto,
  ResolveAlertDto
} from './dto/platform-monitoring.dto';

@ApiTags('Platform Monitoring')
@Controller('platform/monitoring')
export class PlatformMonitoringController {
  private readonly logger = new Logger(PlatformMonitoringController.name);

  constructor(private readonly platformMonitoringService: PlatformMonitoringService) {}

  @Get('system-health')
  @ApiOperation({ summary: 'Get overall system health status' })
  @ApiResponse({ status: 200, description: 'System health retrieved successfully', type: SystemHealthDto })
  async getSystemHealth(): Promise<SystemHealthDto> {
    this.logger.log('Getting system health status');
    return await this.platformMonitoringService.getSystemHealth();
  }

  @Get('services-status')
  @ApiOperation({ summary: 'Get status of all microservices' })
  @ApiResponse({ status: 200, description: 'Services status retrieved successfully', type: [ServiceStatusDto] })
  async getServicesStatus(): Promise<ServiceStatusDto[]> {
    this.logger.log('Getting services status');
    return await this.platformMonitoringService.getServicesStatus();
  }

  @Get('database-health')
  @ApiOperation({ summary: 'Get health status of all databases' })
  @ApiResponse({ status: 200, description: 'Database health retrieved successfully', type: [DatabaseHealthDto] })
  async getDatabaseHealth(): Promise<DatabaseHealthDto[]> {
    this.logger.log('Getting database health');
    return await this.platformMonitoringService.getDatabaseHealth();
  }

  @Get('metrics')
  @ApiOperation({ summary: 'Get system metrics over time' })
  @ApiQuery({ name: 'hours', required: false, description: 'Number of hours to retrieve metrics for', example: 24 })
  @ApiResponse({ status: 200, description: 'Metrics retrieved successfully', type: [MetricDataDto] })
  async getMetrics(@Query('hours') hours?: string): Promise<MetricDataDto[]> {
    const hoursNum = hours ? parseInt(hours, 10) : 24;
    this.logger.log(`Getting metrics for ${hoursNum} hours`);
    return await this.platformMonitoringService.getMetrics(hoursNum);
  }

  @Get('alerts')
  @ApiOperation({ summary: 'Get all system alerts' })
  @ApiResponse({ status: 200, description: 'Alerts retrieved successfully', type: [AlertDto] })
  async getAlerts(): Promise<AlertDto[]> {
    this.logger.log('Getting system alerts');
    return await this.platformMonitoringService.getAlerts();
  }

  @Post('alerts/:alertId/resolve')
  @ApiOperation({ summary: 'Resolve a system alert' })
  @ApiParam({ name: 'alertId', description: 'Alert ID to resolve' })
  @ApiResponse({ status: 200, description: 'Alert resolved successfully', type: AlertDto })
  @ApiResponse({ status: 404, description: 'Alert not found' })
  async resolveAlert(
    @Param('alertId') alertId: string,
    @Body() resolveDto: ResolveAlertDto
  ): Promise<AlertDto> {
    this.logger.log(`Resolving alert ${alertId}`);
    const resolvedAlert = await this.platformMonitoringService.resolveAlert(
      alertId, 
      resolveDto.notes, 
      resolveDto.resolvedBy
    );
    
    if (!resolvedAlert) {
      throw new Error(`Alert with ID ${alertId} not found`);
    }
    
    return resolvedAlert;
  }

  @Get('overview')
  @ApiOperation({ summary: 'Get comprehensive monitoring overview' })
  @ApiResponse({ status: 200, description: 'Monitoring overview retrieved successfully', type: PlatformMonitoringResponseDto })
  async getMonitoringOverview(): Promise<PlatformMonitoringResponseDto> {
    this.logger.log('Getting monitoring overview');
    return await this.platformMonitoringService.getAllMonitoringData();
  }
}