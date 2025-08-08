import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNumber, IsOptional, IsArray, IsDateString, IsEnum, IsBoolean } from 'class-validator';

export enum LogLevel {
  DEBUG = 'debug',
  INFO = 'info',
  WARN = 'warn',
  ERROR = 'error',
  FATAL = 'fatal'
}

export enum LogSource {
  API_GATEWAY = 'api-gateway',
  USER_SERVICE = 'user-service',
  BOOKING_SERVICE = 'booking-service',
  PAYMENT_SERVICE = 'payment-service',
  INVENTORY_SERVICE = 'inventory-service',
  HOUSEKEEPING_SERVICE = 'housekeeping-service',
  CRM_SERVICE = 'crm-service',
  PRICING_SERVICE = 'pricing-service',
  FINANCIAL_SERVICE = 'financial-service',
  REPORT_SERVICE = 'report-service',
  FRONTEND = 'frontend',
  SYSTEM = 'system'
}

export enum AuditAction {
  CREATE = 'create',
  READ = 'read',
  UPDATE = 'update',
  DELETE = 'delete',
  LOGIN = 'login',
  LOGOUT = 'logout',
  PERMISSION_DENIED = 'permission_denied',
  CONFIGURATION_CHANGE = 'configuration_change',
  DATA_EXPORT = 'data_export',
  DATA_IMPORT = 'data_import',
  SYSTEM_MAINTENANCE = 'system_maintenance'
}

export class SystemLogDto {
  @ApiProperty({ description: 'Log entry ID' })
  id: string;

  @ApiProperty({ description: 'Timestamp of the log entry' })
  timestamp: string;

  @ApiProperty({ description: 'Log level', enum: LogLevel })
  level: LogLevel;

  @ApiProperty({ description: 'Source service/component', enum: LogSource })
  source: LogSource;

  @ApiProperty({ description: 'Log message' })
  message: string;

  @ApiPropertyOptional({ description: 'Additional context data' })
  @IsOptional()
  context?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Request ID for tracing' })
  @IsOptional()
  @IsString()
  requestId?: string;

  @ApiPropertyOptional({ description: 'User ID associated with the log' })
  @IsOptional()
  @IsString()
  userId?: string;

  @ApiPropertyOptional({ description: 'Tenant ID associated with the log' })
  @IsOptional()
  @IsString()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Hotel ID associated with the log' })
  @IsOptional()
  @IsString()
  hotelId?: string;

  @ApiPropertyOptional({ description: 'Stack trace for errors' })
  @IsOptional()
  @IsString()
  stackTrace?: string;

  @ApiPropertyOptional({ description: 'Duration in milliseconds' })
  @IsOptional()
  @IsNumber()
  duration?: number;

  @ApiPropertyOptional({ description: 'HTTP status code if applicable' })
  @IsOptional()
  @IsNumber()
  statusCode?: number;

  @ApiPropertyOptional({ description: 'Request method if applicable' })
  @IsOptional()
  @IsString()
  method?: string;

  @ApiPropertyOptional({ description: 'Request URL if applicable' })
  @IsOptional()
  @IsString()
  url?: string;
}

export class AuditTrailDto {
  @ApiProperty({ description: 'Audit entry ID' })
  id: string;

  @ApiProperty({ description: 'Timestamp of the audit entry' })
  timestamp: string;

  @ApiProperty({ description: 'User who performed the action' })
  userId: string;

  @ApiProperty({ description: 'Username for display' })
  username: string;

  @ApiPropertyOptional({ description: 'User role at time of action' })
  @IsOptional()
  @IsString()
  userRole?: string;

  @ApiProperty({ description: 'Action performed', enum: AuditAction })
  action: AuditAction;

  @ApiProperty({ description: 'Resource type affected' })
  resourceType: string;

  @ApiProperty({ description: 'Resource ID affected' })
  resourceId: string;

  @ApiPropertyOptional({ description: 'Resource name for display' })
  @IsOptional()
  @IsString()
  resourceName?: string;

  @ApiPropertyOptional({ description: 'Changes made (before/after)' })
  @IsOptional()
  changes?: {
    before?: Record<string, any>;
    after?: Record<string, any>;
  };

  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Tenant name for display' })
  tenantName: string;

  @ApiPropertyOptional({ description: 'Hotel ID if applicable' })
  @IsOptional()
  @IsString()
  hotelId?: string;

  @ApiPropertyOptional({ description: 'Hotel name if applicable' })
  @IsOptional()
  @IsString()
  hotelName?: string;

  @ApiPropertyOptional({ description: 'IP address of the user' })
  @IsOptional()
  @IsString()
  ipAddress?: string;

  @ApiPropertyOptional({ description: 'User agent string' })
  @IsOptional()
  @IsString()
  userAgent?: string;

  @ApiPropertyOptional({ description: 'Additional metadata' })
  @IsOptional()
  metadata?: Record<string, any>;

  @ApiProperty({ description: 'Whether the action was successful' })
  success: boolean;

  @ApiPropertyOptional({ description: 'Error message if action failed' })
  @IsOptional()
  @IsString()
  errorMessage?: string;
}

export class LogStatisticsDto {
  @ApiProperty({ description: 'Total number of log entries' })
  totalLogs: number;

  @ApiProperty({ description: 'Logs by level' })
  byLevel: Record<LogLevel, number>;

  @ApiProperty({ description: 'Logs by source' })
  bySource: Record<LogSource, number>;

  @ApiProperty({ description: 'Error rate percentage' })
  errorRate: number;

  @ApiProperty({ description: 'Average response time in milliseconds' })
  avgResponseTime: number;

  @ApiProperty({ description: 'Most common error messages', type: [String] })
  commonErrors: string[];

  @ApiProperty({ description: 'Peak activity hours', type: [Number] })
  peakHours: number[];

  @ApiProperty({ description: 'Generated for time period' })
  period: string;

  @ApiProperty({ description: 'Statistics generated at' })
  generatedAt: string;
}

export class AuditStatisticsDto {
  @ApiProperty({ description: 'Total number of audit entries' })
  totalAudits: number;

  @ApiProperty({ description: 'Audits by action' })
  byAction: Record<AuditAction, number>;

  @ApiProperty({ description: 'Most active users', type: [Object] })
  topUsers: { userId: string; username: string; actionCount: number }[];

  @ApiProperty({ description: 'Most accessed resources', type: [Object] })
  topResources: { resourceType: string; accessCount: number }[];

  @ApiProperty({ description: 'Failed actions count' })
  failedActions: number;

  @ApiProperty({ description: 'Success rate percentage' })
  successRate: number;

  @ApiProperty({ description: 'Most active tenants', type: [Object] })
  topTenants: { tenantId: string; tenantName: string; actionCount: number }[];

  @ApiProperty({ description: 'Generated for time period' })
  period: string;

  @ApiProperty({ description: 'Statistics generated at' })
  generatedAt: string;
}

export class LogExportDto {
  @ApiProperty({ description: 'Export job ID' })
  jobId: string;

  @ApiProperty({ description: 'Export status' })
  status: 'pending' | 'processing' | 'completed' | 'failed';

  @ApiProperty({ description: 'Export format' })
  format: 'csv' | 'json' | 'pdf';

  @ApiProperty({ description: 'Export type' })
  type: 'system_logs' | 'audit_trail' | 'combined';

  @ApiProperty({ description: 'Number of records to export' })
  recordCount: number;

  @ApiProperty({ description: 'Export created at' })
  createdAt: string;

  @ApiPropertyOptional({ description: 'Export completed at' })
  @IsOptional()
  @IsDateString()
  completedAt?: string;

  @ApiPropertyOptional({ description: 'Download URL when ready' })
  @IsOptional()
  @IsString()
  downloadUrl?: string;

  @ApiPropertyOptional({ description: 'File size in bytes' })
  @IsOptional()
  @IsNumber()
  fileSize?: number;

  @ApiPropertyOptional({ description: 'Expiry time for download' })
  @IsOptional()
  @IsDateString()
  expiresAt?: string;

  @ApiPropertyOptional({ description: 'Error message if failed' })
  @IsOptional()
  @IsString()
  errorMessage?: string;
}

export class GetLogsQueryDto {
  @ApiPropertyOptional({ description: 'Log level filter', enum: LogLevel })
  @IsOptional()
  @IsEnum(LogLevel)
  level?: LogLevel;

  @ApiPropertyOptional({ description: 'Source filter', enum: LogSource })
  @IsOptional()
  @IsEnum(LogSource)
  source?: LogSource;

  @ApiPropertyOptional({ description: 'Start date for filtering' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for filtering' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Search term in message' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ description: 'User ID filter' })
  @IsOptional()
  @IsString()
  userId?: string;

  @ApiPropertyOptional({ description: 'Tenant ID filter' })
  @IsOptional()
  @IsString()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Request ID filter' })
  @IsOptional()
  @IsString()
  requestId?: string;

  @ApiPropertyOptional({ description: 'Page number for pagination' })
  @IsOptional()
  @IsNumber()
  page?: number = 1;

  @ApiPropertyOptional({ description: 'Items per page' })
  @IsOptional()
  @IsNumber()
  limit?: number = 100;

  @ApiPropertyOptional({ description: 'Sort field' })
  @IsOptional()
  @IsString()
  sortBy?: string = 'timestamp';

  @ApiPropertyOptional({ description: 'Sort direction' })
  @IsOptional()
  @IsString()
  sortOrder?: 'asc' | 'desc' = 'desc';
}

export class GetAuditQueryDto {
  @ApiPropertyOptional({ description: 'Action filter', enum: AuditAction })
  @IsOptional()
  @IsEnum(AuditAction)
  action?: AuditAction;

  @ApiPropertyOptional({ description: 'Resource type filter' })
  @IsOptional()
  @IsString()
  resourceType?: string;

  @ApiPropertyOptional({ description: 'User ID filter' })
  @IsOptional()
  @IsString()
  userId?: string;

  @ApiPropertyOptional({ description: 'Tenant ID filter' })
  @IsOptional()
  @IsString()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Start date for filtering' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for filtering' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Only show failed actions' })
  @IsOptional()
  @IsBoolean()
  onlyFailed?: boolean;

  @ApiPropertyOptional({ description: 'Page number for pagination' })
  @IsOptional()
  @IsNumber()
  page?: number = 1;

  @ApiPropertyOptional({ description: 'Items per page' })
  @IsOptional()
  @IsNumber()
  limit?: number = 100;

  @ApiPropertyOptional({ description: 'Sort field' })
  @IsOptional()
  @IsString()
  sortBy?: string = 'timestamp';

  @ApiPropertyOptional({ description: 'Sort direction' })
  @IsOptional()
  @IsString()
  sortOrder?: 'asc' | 'desc' = 'desc';
}

export class CreateExportQueryDto {
  @ApiProperty({ description: 'Export type' })
  @IsEnum(['system_logs', 'audit_trail', 'combined'])
  type: 'system_logs' | 'audit_trail' | 'combined';

  @ApiProperty({ description: 'Export format' })
  @IsEnum(['csv', 'json', 'pdf'])
  format: 'csv' | 'json' | 'pdf';

  @ApiPropertyOptional({ description: 'Start date for export' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for export' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Filters to apply' })
  @IsOptional()
  filters?: Record<string, any>;
}

export class PlatformLoggingOverviewDto {
  @ApiProperty({ description: 'Recent system logs', type: [SystemLogDto] })
  systemLogs: SystemLogDto[];

  @ApiProperty({ description: 'Recent audit trail entries', type: [AuditTrailDto] })
  auditTrail: AuditTrailDto[];

  @ApiProperty({ description: 'Log statistics', type: LogStatisticsDto })
  logStatistics: LogStatisticsDto;

  @ApiProperty({ description: 'Audit statistics', type: AuditStatisticsDto })
  auditStatistics: AuditStatisticsDto;

  @ApiProperty({ description: 'Active export jobs', type: [LogExportDto] })
  activeExports: LogExportDto[];

  @ApiProperty({ description: 'Generated at timestamp' })
  generatedAt: string;
}