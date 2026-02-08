import { Controller, Get, Post, Query, Param, Body, Logger, Res, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiParam } from '@nestjs/swagger';
import { Response } from 'express';
import { PlatformLoggingService } from './platform-logging.service';
import {
  SystemLogDto,
  AuditTrailDto,
  LogStatisticsDto,
  AuditStatisticsDto,
  LogExportDto,
  PlatformLoggingOverviewDto,
  GetLogsQueryDto,
  GetAuditQueryDto,
  CreateExportQueryDto,
  LogLevel,
  LogSource,
  AuditAction
} from './dto/platform-logging.dto';

@ApiTags('Platform Logging')
@Controller('platform/logging')
export class PlatformLoggingController {
  private readonly logger = new Logger(PlatformLoggingController.name);

  constructor(private readonly platformLoggingService: PlatformLoggingService) {}

  /**
   * @endpoint GET /platform/logging/system-logs
   * @summary Get system logs with filtering and pagination
   *
   * @swagger_request Query params: level?, source?, startDate?, endDate?, search?, userId?, tenantId?, requestId?, page?, limit?, sortBy?, sortOrder?
   * @swagger_response { logs, total, page, limit } (200)
   *
   * @function_input query: GetLogsQueryDto (from @Query)
   * @function_output Promise<{ logs: SystemLogDto[]; total: number; page: number; limit: number }>
   *
   * @nats_pattern logging.systemLogs
   * @nats_request GetLogsQueryDto
   * @nats_response NatsResponse<logs array>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes System logs with extensive filtering: level, source, date range, search, user/tenant/request IDs; supports pagination and sorting
   */
  @Get('system-logs')
  @ApiOperation({ summary: 'Get system logs with filtering and pagination' })
  @ApiQuery({ name: 'level', enum: LogLevel, required: false, description: 'Filter by log level' })
  @ApiQuery({ name: 'source', enum: LogSource, required: false, description: 'Filter by log source' })
  @ApiQuery({ name: 'startDate', required: false, description: 'Start date for filtering (ISO format)' })
  @ApiQuery({ name: 'endDate', required: false, description: 'End date for filtering (ISO format)' })
  @ApiQuery({ name: 'search', required: false, description: 'Search term in log messages' })
  @ApiQuery({ name: 'userId', required: false, description: 'Filter by user ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Filter by tenant ID' })
  @ApiQuery({ name: 'requestId', required: false, description: 'Filter by request ID' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number', type: Number })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page', type: Number })
  @ApiQuery({ name: 'sortBy', required: false, description: 'Sort field' })
  @ApiQuery({ name: 'sortOrder', required: false, description: 'Sort direction', enum: ['asc', 'desc'] })
  @ApiResponse({ status: 200, description: 'System logs retrieved successfully' })
  async getSystemLogs(@Query() query: GetLogsQueryDto): Promise<{ logs: SystemLogDto[]; total: number; page: number; limit: number }> {
    this.logger.log(`Getting system logs with query: ${JSON.stringify(query)}`);
    
    // Set defaults
    const page = query.page || 1;
    const limit = query.limit || 100;
    const sortBy = query.sortBy || 'timestamp';
    const sortOrder = query.sortOrder || 'desc';

    const result = await this.platformLoggingService.getSystemLogs({
      ...query,
      page,
      limit,
      sortBy,
      sortOrder
    });

    return {
      ...result,
      page,
      limit
    };
  }

  /**
   * @endpoint GET /platform/logging/audit-trail
   * @summary Get audit trail with filtering and pagination
   *
   * @swagger_request Query params: action?, resourceType?, userId?, tenantId?, startDate?, endDate?, onlyFailed?, page?, limit?, sortBy?, sortOrder?
   * @swagger_response { audits, total, page, limit } (200)
   *
   * @function_input query: GetAuditQueryDto (from @Query)
   * @function_output Promise<{ audits: AuditTrailDto[]; total: number; page: number; limit: number }>
   *
   * @nats_pattern logging.auditTrail
   * @nats_request GetAuditQueryDto
   * @nats_response NatsResponse<audits array>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Audit trail with filtering: action type, resource, user/tenant IDs, date range, failed-only option; supports pagination and sorting
   */
  @Get('audit-trail')
  @ApiOperation({ summary: 'Get audit trail with filtering and pagination' })
  @ApiQuery({ name: 'action', enum: AuditAction, required: false, description: 'Filter by action type' })
  @ApiQuery({ name: 'resourceType', required: false, description: 'Filter by resource type' })
  @ApiQuery({ name: 'userId', required: false, description: 'Filter by user ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Filter by tenant ID' })
  @ApiQuery({ name: 'startDate', required: false, description: 'Start date for filtering (ISO format)' })
  @ApiQuery({ name: 'endDate', required: false, description: 'End date for filtering (ISO format)' })
  @ApiQuery({ name: 'onlyFailed', required: false, description: 'Show only failed actions', type: Boolean })
  @ApiQuery({ name: 'page', required: false, description: 'Page number', type: Number })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page', type: Number })
  @ApiQuery({ name: 'sortBy', required: false, description: 'Sort field' })
  @ApiQuery({ name: 'sortOrder', required: false, description: 'Sort direction', enum: ['asc', 'desc'] })
  @ApiResponse({ status: 200, description: 'Audit trail retrieved successfully' })
  async getAuditTrail(@Query() query: GetAuditQueryDto): Promise<{ audits: AuditTrailDto[]; total: number; page: number; limit: number }> {
    this.logger.log(`Getting audit trail with query: ${JSON.stringify(query)}`);
    
    // Set defaults
    const page = query.page || 1;
    const limit = query.limit || 100;
    const sortBy = query.sortBy || 'timestamp';
    const sortOrder = query.sortOrder || 'desc';

    const result = await this.platformLoggingService.getAuditTrail({
      ...query,
      page,
      limit,
      sortBy,
      sortOrder
    });

    return {
      ...result,
      page,
      limit
    };
  }

  /**
   * @endpoint GET /platform/logging/statistics/logs
   * @summary Get system logs statistics
   *
   * @swagger_request Query params: startDate?, endDate?
   * @swagger_response LogStatisticsDto (200)
   *
   * @function_input startDate?: string, endDate?: string (from @Query)
   * @function_output Promise<LogStatisticsDto>
   *
   * @nats_pattern logging.logStatistics
   * @nats_request { startDate?, endDate? }
   * @nats_response NatsResponse<log statistics>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Log statistics with optional date range; includes counts by level, source, trends
   */
  @Get('statistics/logs')
  @ApiOperation({ summary: 'Get system logs statistics' })
  @ApiQuery({ name: 'startDate', required: false, description: 'Start date for statistics (ISO format)' })
  @ApiQuery({ name: 'endDate', required: false, description: 'End date for statistics (ISO format)' })
  @ApiResponse({ status: 200, description: 'Log statistics retrieved successfully', type: LogStatisticsDto })
  async getLogStatistics(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string
  ): Promise<LogStatisticsDto> {
    this.logger.log(`Getting log statistics from ${startDate || 'beginning'} to ${endDate || 'now'}`);
    return await this.platformLoggingService.getLogStatistics(startDate, endDate);
  }

  /**
   * @endpoint GET /platform/logging/statistics/audit
   * @summary Get audit trail statistics
   *
   * @swagger_request Query params: startDate?, endDate?
   * @swagger_response AuditStatisticsDto (200)
   *
   * @function_input startDate?: string, endDate?: string (from @Query)
   * @function_output Promise<AuditStatisticsDto>
   *
   * @nats_pattern logging.auditStatistics
   * @nats_request { startDate?, endDate? }
   * @nats_response NatsResponse<audit statistics>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Audit statistics with optional date range; includes counts by action, resource type, success/failure rates
   */
  @Get('statistics/audit')
  @ApiOperation({ summary: 'Get audit trail statistics' })
  @ApiQuery({ name: 'startDate', required: false, description: 'Start date for statistics (ISO format)' })
  @ApiQuery({ name: 'endDate', required: false, description: 'End date for statistics (ISO format)' })
  @ApiResponse({ status: 200, description: 'Audit statistics retrieved successfully', type: AuditStatisticsDto })
  async getAuditStatistics(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string
  ): Promise<AuditStatisticsDto> {
    this.logger.log(`Getting audit statistics from ${startDate || 'beginning'} to ${endDate || 'now'}`);
    return await this.platformLoggingService.getAuditStatistics(startDate, endDate);
  }

  /**
   * @endpoint POST /platform/logging/exports
   * @summary Create a new export job for logs or audit trail
   *
   * @swagger_request CreateExportQueryDto
   * @swagger_response LogExportDto (201, 400)
   *
   * @function_input createExportDto: CreateExportQueryDto (from @Body)
   * @function_output Promise<LogExportDto>
   *
   * @nats_pattern logging.createExport
   * @nats_request CreateExportQueryDto
   * @nats_response NatsResponse<export job>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Creates async export job for logs/audit; returns job ID for status checking; supports CSV/JSON/PDF formats
   */
  @Post('exports')
  @ApiOperation({ summary: 'Create a new export job for logs or audit trail' })
  @ApiResponse({ status: 201, description: 'Export job created successfully', type: LogExportDto })
  @ApiResponse({ status: 400, description: 'Invalid export request' })
  async createExport(@Body() createExportDto: CreateExportQueryDto): Promise<LogExportDto> {
    this.logger.log(`Creating export job: ${JSON.stringify(createExportDto)}`);
    return await this.platformLoggingService.createExport(createExportDto);
  }

  /**
   * @endpoint GET /platform/logging/exports/:jobId
   * @summary Get export job status
   *
   * @swagger_request Path param: jobId
   * @swagger_response LogExportDto (200, 404)
   *
   * @function_input jobId: string (from @Param)
   * @function_output Promise<LogExportDto>
   *
   * @nats_pattern logging.exportStatus
   * @nats_request { jobId }
   * @nats_response NatsResponse<export job>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Returns export job status: pending/processing/completed/failed; includes progress percentage
   */
  @Get('exports/:jobId')
  @ApiOperation({ summary: 'Get export job status' })
  @ApiParam({ name: 'jobId', description: 'Export job ID' })
  @ApiResponse({ status: 200, description: 'Export status retrieved successfully', type: LogExportDto })
  @ApiResponse({ status: 404, description: 'Export job not found' })
  async getExportStatus(@Param('jobId') jobId: string): Promise<LogExportDto> {
    this.logger.log(`Getting export status for job: ${jobId}`);
    const exportJob = await this.platformLoggingService.getExportStatus(jobId);
    
    if (!exportJob) {
      throw new Error(`Export job ${jobId} not found`);
    }
    
    return exportJob;
  }

  /**
   * @endpoint GET /platform/logging/exports/:jobId/download
   * @summary Download export file
   *
   * @swagger_request Path param: jobId
   * @swagger_response File download (200, 404)
   *
   * @function_input jobId: string (from @Param), res: Response
   * @function_output Promise<void> (sends file response)
   *
   * @nats_pattern logging.exportStatus (checks status, streams file)
   * @nats_request { jobId }
   * @nats_response file stream
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Downloads completed export file; requires status=completed; sets Content-Disposition headers; returns 400 if not ready
   */
  @Get('exports/:jobId/download')
  @ApiOperation({ summary: 'Download export file' })
  @ApiParam({ name: 'jobId', description: 'Export job ID' })
  @ApiResponse({ status: 200, description: 'File download started' })
  @ApiResponse({ status: 404, description: 'Export job not found or not ready' })
  async downloadExport(@Param('jobId') jobId: string, @Res() res: Response): Promise<void> {
    this.logger.log(`Downloading export file for job: ${jobId}`);
    
    const exportJob = await this.platformLoggingService.getExportStatus(jobId);
    
    if (!exportJob) {
      res.status(HttpStatus.NOT_FOUND).json({ message: 'Export job not found' });
      return;
    }
    
    if (exportJob.status !== 'completed') {
      res.status(HttpStatus.BAD_REQUEST).json({ 
        message: `Export job is ${exportJob.status}, cannot download` 
      });
      return;
    }
    
    // In a real implementation, this would stream the actual file
    const filename = `${exportJob.type}_${jobId}.${exportJob.format}`;
    const mockContent = `# Export Job: ${jobId}\n# Type: ${exportJob.type}\n# Format: ${exportJob.format}\n# Generated: ${exportJob.completedAt}\n\n# This is a mock export file for development purposes\n`;
    
    res.setHeader('Content-Type', this.getContentType(exportJob.format));
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(mockContent);
  }

  /**
   * @endpoint GET /platform/logging/overview
   * @summary Get comprehensive logging overview
   *
   * @swagger_request Query param: hours? (number, max 168, defaults to 24)
   * @swagger_response PlatformLoggingOverviewDto (200)
   *
   * @function_input hours?: number (from @Query)
   * @function_output Promise<PlatformLoggingOverviewDto>
   *
   * @nats_pattern logging.overview
   * @nats_request { hours }
   * @nats_response NatsResponse<logging overview>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Comprehensive logging overview for specified hours; aggregates logs, audits, statistics; max 1 week (168 hours)
   */
  @Get('overview')
  @ApiOperation({ summary: 'Get comprehensive logging overview' })
  @ApiQuery({ name: 'hours', required: false, description: 'Hours of data to include', type: Number })
  @ApiResponse({ status: 200, description: 'Logging overview retrieved successfully', type: PlatformLoggingOverviewDto })
  async getLoggingOverview(@Query('hours') hours?: number): Promise<PlatformLoggingOverviewDto> {
    const hoursNum = hours && hours > 0 ? Math.min(hours, 168) : 24; // Max 1 week
    this.logger.log(`Getting logging overview for ${hoursNum} hours`);
    return await this.platformLoggingService.getAllLoggingData(hoursNum);
  }

  /**
   * @endpoint GET /platform/logging/errors
   * @summary Get recent error logs
   *
   * @swagger_request Query params: limit? (number, max 500, defaults to 50), hours? (number, max 168, defaults to 24)
   * @swagger_response { logs, total } (200)
   *
   * @function_input limit?: number, hours?: number (from @Query)
   * @function_output Promise<{ logs: SystemLogDto[]; total: number }>
   *
   * @nats_pattern logging.systemLogs (with ERROR level filter)
   * @nats_request { level: ERROR, startDate, endDate, limit, sortBy, sortOrder }
   * @nats_response NatsResponse<error logs>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Specialized endpoint for recent errors; auto-filters to ERROR level; time range limited to past week
   */
  // Specialized endpoints for common queries
  @Get('errors')
  @ApiOperation({ summary: 'Get recent error logs' })
  @ApiQuery({ name: 'limit', required: false, description: 'Number of errors to return', type: Number })
  @ApiQuery({ name: 'hours', required: false, description: 'Hours to look back', type: Number })
  @ApiResponse({ status: 200, description: 'Error logs retrieved successfully' })
  async getRecentErrors(
    @Query('limit') limit?: number,
    @Query('hours') hours?: number
  ): Promise<{ logs: SystemLogDto[]; total: number }> {
    const limitNum = limit && limit > 0 ? Math.min(limit, 500) : 50;
    const hoursNum = hours && hours > 0 ? Math.min(hours, 168) : 24;
    
    const endDate = new Date();
    const startDate = new Date(endDate.getTime() - hoursNum * 60 * 60 * 1000);
    
    this.logger.log(`Getting ${limitNum} recent errors from last ${hoursNum} hours`);
    
    return await this.platformLoggingService.getSystemLogs({
      level: LogLevel.ERROR,
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      page: 1,
      limit: limitNum,
      sortBy: 'timestamp',
      sortOrder: 'desc'
    });
  }

  /**
   * @endpoint GET /platform/logging/security-events
   * @summary Get security-related audit events
   *
   * @swagger_request Query params: limit? (number, max 500, defaults to 50), hours? (number, max 168, defaults to 24)
   * @swagger_response { audits, total } (200)
   *
   * @function_input limit?: number, hours?: number (from @Query)
   * @function_output Promise<{ audits: AuditTrailDto[]; total: number }>
   *
   * @nats_pattern logging.auditTrail (with onlyFailed and PERMISSION_DENIED filters, combined)
   * @nats_request multiple calls for failed actions and permission denied
   * @nats_response NatsResponse<security events> (merged)
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Security events: failed actions and permission denied; combines two audit queries and sorts by timestamp
   */
  @Get('security-events')
  @ApiOperation({ summary: 'Get security-related audit events' })
  @ApiQuery({ name: 'limit', required: false, description: 'Number of events to return', type: Number })
  @ApiQuery({ name: 'hours', required: false, description: 'Hours to look back', type: Number })
  @ApiResponse({ status: 200, description: 'Security events retrieved successfully' })
  async getSecurityEvents(
    @Query('limit') limit?: number,
    @Query('hours') hours?: number
  ): Promise<{ audits: AuditTrailDto[]; total: number }> {
    const limitNum = limit && limit > 0 ? Math.min(limit, 500) : 50;
    const hoursNum = hours && hours > 0 ? Math.min(hours, 168) : 24;
    
    const endDate = new Date();
    const startDate = new Date(endDate.getTime() - hoursNum * 60 * 60 * 1000);
    
    this.logger.log(`Getting ${limitNum} security events from last ${hoursNum} hours`);
    
    // Get failed actions and permission denied events
    const [failedActions, permissionDenied] = await Promise.all([
      this.platformLoggingService.getAuditTrail({
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        onlyFailed: true,
        page: 1,
        limit: Math.ceil(limitNum / 2),
        sortBy: 'timestamp',
        sortOrder: 'desc'
      }),
      this.platformLoggingService.getAuditTrail({
        action: AuditAction.PERMISSION_DENIED,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        page: 1,
        limit: Math.ceil(limitNum / 2),
        sortBy: 'timestamp',
        sortOrder: 'desc'
      })
    ]);

    // Combine and sort by timestamp
    const combinedAudits = [...failedActions.audits, ...permissionDenied.audits]
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, limitNum);

    return {
      audits: combinedAudits,
      total: failedActions.total + permissionDenied.total
    };
  }

  /**
   * @endpoint GET /platform/logging/user-activity/:userId
   * @summary Get activity logs for a specific user
   *
   * @swagger_request Path param: userId; Query params: limit? (number, max 500, defaults to 100), days? (number, max 30, defaults to 7)
   * @swagger_response { audits, logs, total } (200)
   *
   * @function_input userId: string (from @Param), limit?: number, days?: number (from @Query)
   * @function_output Promise<{ audits: AuditTrailDto[]; logs: SystemLogDto[]; total: number }>
   *
   * @nats_pattern logging.auditTrail + logging.systemLogs (both filtered by userId)
   * @nats_request parallel calls with userId filter
   * @nats_response NatsResponse<combined audits and logs>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes User activity combining audit trail and system logs; parallel fetch from both sources; max 30 days lookback
   */
  @Get('user-activity/:userId')
  @ApiOperation({ summary: 'Get activity logs for a specific user' })
  @ApiParam({ name: 'userId', description: 'User ID to get activity for' })
  @ApiQuery({ name: 'limit', required: false, description: 'Number of activities to return', type: Number })
  @ApiQuery({ name: 'days', required: false, description: 'Days to look back', type: Number })
  @ApiResponse({ status: 200, description: 'User activity retrieved successfully' })
  async getUserActivity(
    @Param('userId') userId: string,
    @Query('limit') limit?: number,
    @Query('days') days?: number
  ): Promise<{ audits: AuditTrailDto[]; logs: SystemLogDto[]; total: number }> {
    const limitNum = limit && limit > 0 ? Math.min(limit, 500) : 100;
    const daysNum = days && days > 0 ? Math.min(days, 30) : 7;
    
    const endDate = new Date();
    const startDate = new Date(endDate.getTime() - daysNum * 24 * 60 * 60 * 1000);
    
    this.logger.log(`Getting activity for user ${userId} from last ${daysNum} days`);
    
    const [auditResult, logResult] = await Promise.all([
      this.platformLoggingService.getAuditTrail({
        userId,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        page: 1,
        limit: Math.ceil(limitNum / 2),
        sortBy: 'timestamp',
        sortOrder: 'desc'
      }),
      this.platformLoggingService.getSystemLogs({
        userId,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        page: 1,
        limit: Math.ceil(limitNum / 2),
        sortBy: 'timestamp',
        sortOrder: 'desc'
      })
    ]);

    return {
      audits: auditResult.audits,
      logs: logResult.logs,
      total: auditResult.total + logResult.total
    };
  }

  // Helper method for content type mapping
  private getContentType(format: string): string {
    switch (format) {
      case 'csv':
        return 'text/csv';
      case 'json':
        return 'application/json';
      case 'pdf':
        return 'application/pdf';
      default:
        return 'application/octet-stream';
    }
  }
}