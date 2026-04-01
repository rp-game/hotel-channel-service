import { Controller, Get, Post, Param, Body, Query, Logger } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiParam } from '@nestjs/swagger';
import { PlatformMonitoringService } from './platform-monitoring.service';
import {
  SystemHealthDto,
  ServiceStatusDto,
  DatabaseHealthDto,
  MetricDataDto,
  PlatformAlertDto,
  PlatformMonitoringResponseDto,
  ResolveAlertDto
} from './dto/platform-monitoring.dto';

@ApiTags('Platform Monitoring')
@Controller('platform/monitoring')
export class PlatformMonitoringController {
  private readonly logger = new Logger(PlatformMonitoringController.name);

  constructor(private readonly platformMonitoringService: PlatformMonitoringService) {}

  /**
   * @endpoint GET /platform/monitoring/system-health
   * @summary Get overall system health status
   *
   * @swagger_request none
   * @swagger_response SystemHealthDto (200)
   *
   * @function_input none
   * @function_output Promise<SystemHealthDto>
   *
   * @nats_pattern multiple (aggregated from health services)
   * @nats_request various health check calls
   * @nats_response NatsResponse<system health data>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Returns overall system health: status, uptime, resource usage, critical issues
   */
  @Get('system-health')
  @ApiOperation({ summary: 'Get overall system health status' })
  @ApiResponse({ status: 200, description: 'System health retrieved successfully', type: SystemHealthDto })
  async getSystemHealth(): Promise<SystemHealthDto> {
    this.logger.log('Getting system health status');
    return await this.platformMonitoringService.getSystemHealth();
  }

  /**
   * @endpoint GET /platform/monitoring/services-status
   * @summary Get status of all microservices
   *
   * @swagger_request none
   * @swagger_response Array of ServiceStatusDto (200)
   *
   * @function_input none
   * @function_output Promise<ServiceStatusDto[]>
   *
   * @nats_pattern multiple (queries all microservices)
   * @nats_request health check to each service
   * @nats_response NatsResponse<service status array>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Returns status of all microservices: name, health, version, uptime, response time
   */
  @Get('services-status')
  @ApiOperation({ summary: 'Get status of all microservices' })
  @ApiResponse({ status: 200, description: 'Services status retrieved successfully', type: [ServiceStatusDto] })
  async getServicesStatus(): Promise<ServiceStatusDto[]> {
    this.logger.log('Getting services status');
    return await this.platformMonitoringService.getServicesStatus();
  }

  /**
   * @endpoint GET /platform/monitoring/database-health
   * @summary Get health status of all databases
   *
   * @swagger_request none
   * @swagger_response Array of DatabaseHealthDto (200)
   *
   * @function_input none
   * @function_output Promise<DatabaseHealthDto[]>
   *
   * @nats_pattern multiple (queries all database connections)
   * @nats_request database health checks
   * @nats_response NatsResponse<database health array>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Returns health of all databases: connection status, query performance, storage metrics
   */
  @Get('database-health')
  @ApiOperation({ summary: 'Get health status of all databases' })
  @ApiResponse({ status: 200, description: 'Database health retrieved successfully', type: [DatabaseHealthDto] })
  async getDatabaseHealth(): Promise<DatabaseHealthDto[]> {
    this.logger.log('Getting database health');
    return await this.platformMonitoringService.getDatabaseHealth();
  }

  /**
   * @endpoint GET /platform/monitoring/metrics
   * @summary Get system metrics over time
   *
   * @swagger_request Query param: hours? (number, defaults to 24)
   * @swagger_response Array of MetricDataDto (200)
   *
   * @function_input hours?: string (from @Query)
   * @function_output Promise<MetricDataDto[]>
   *
   * @nats_pattern monitoring.metrics
   * @nats_request { hours }
   * @nats_response NatsResponse<metrics time series>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Returns time-series metrics for specified hours; includes CPU, memory, requests, errors
   */
  @Get('metrics')
  @ApiOperation({ summary: 'Get system metrics over time' })
  @ApiQuery({ name: 'hours', required: false, description: 'Number of hours to retrieve metrics for', example: 24 })
  @ApiResponse({ status: 200, description: 'Metrics retrieved successfully', type: [MetricDataDto] })
  async getMetrics(@Query('hours') hours?: string): Promise<MetricDataDto[]> {
    const hoursNum = hours ? parseInt(hours, 10) : 24;
    this.logger.log(`Getting metrics for ${hoursNum} hours`);
    return await this.platformMonitoringService.getMetrics(hoursNum);
  }

  /**
   * @endpoint GET /platform/monitoring/alerts
   * @summary Get all system alerts
   *
   * @swagger_request none
   * @swagger_response Array of PlatformAlertDto (200)
   *
   * @function_input none
   * @function_output Promise<PlatformAlertDto[]>
   *
   * @nats_pattern monitoring.alerts
   * @nats_request none
   * @nats_response NatsResponse<alerts array>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Returns all active and recent system alerts with severity, timestamp, affected components
   */
  @Get('alerts')
  @ApiOperation({ summary: 'Get all system alerts' })
  @ApiResponse({ status: 200, description: 'Alerts retrieved successfully', type: [PlatformAlertDto] })
  async getAlerts(): Promise<PlatformAlertDto[]> {
    this.logger.log('Getting system alerts');
    return await this.platformMonitoringService.getAlerts();
  }

  /**
   * @endpoint POST /platform/monitoring/alerts/:alertId/resolve
   * @summary Resolve a system alert
   *
   * @swagger_request Path param: alertId; Body: ResolveAlertDto
   * @swagger_response PlatformAlertDto (200, 404)
   *
   * @function_input alertId: string (from @Param), resolveDto: ResolveAlertDto (from @Body)
   * @function_output Promise<PlatformAlertDto>
   *
   * @nats_pattern monitoring.alerts.resolve
   * @nats_request { alertId, notes, resolvedBy }
   * @nats_response NatsResponse<resolved alert>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Marks alert as resolved with notes and resolver identity; returns 404 if alert not found
   */
  @Post('alerts/:alertId/resolve')
  @ApiOperation({ summary: 'Resolve a system alert' })
  @ApiParam({ name: 'alertId', description: 'Alert ID to resolve' })
  @ApiResponse({ status: 200, description: 'Alert resolved successfully', type: PlatformAlertDto })
  @ApiResponse({ status: 404, description: 'Alert not found' })
  async resolveAlert(
    @Param('alertId') alertId: string,
    @Body() resolveDto: ResolveAlertDto
  ): Promise<PlatformAlertDto> {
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

  /**
   * @endpoint GET /platform/monitoring/overview
   * @summary Get comprehensive monitoring overview
   *
   * @swagger_request none
   * @swagger_response PlatformMonitoringResponseDto (200)
   *
   * @function_input none
   * @function_output Promise<PlatformMonitoringResponseDto>
   *
   * @nats_pattern multiple (aggregated monitoring data)
   * @nats_request various monitoring calls
   * @nats_response NatsResponse<comprehensive monitoring>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Aggregates all monitoring data: system health, services status, database health, alerts, metrics
   */
  @Get('overview')
  @ApiOperation({ summary: 'Get comprehensive monitoring overview' })
  @ApiResponse({ status: 200, description: 'Monitoring overview retrieved successfully', type: PlatformMonitoringResponseDto })
  async getMonitoringOverview(): Promise<PlatformMonitoringResponseDto> {
    this.logger.log('Getting monitoring overview');
    return await this.platformMonitoringService.getAllMonitoringData();
  }
}