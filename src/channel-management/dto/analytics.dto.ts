import { IsString, IsUUID, IsOptional, IsNumber, IsDateString, IsObject, ValidateNested, IsArray, IsEnum, Min, Max, IsBoolean } from 'class-validator';
import { Type, Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SyncOperation, SyncStatus, SyncDirection } from './sync-operations.dto';

export enum TimeRange {
  LAST_24_HOURS = 'LAST_24_HOURS',
  LAST_7_DAYS = 'LAST_7_DAYS',
  LAST_30_DAYS = 'LAST_30_DAYS',
  LAST_90_DAYS = 'LAST_90_DAYS',
  CUSTOM = 'CUSTOM'
}

export enum MetricType {
  BOOKING_VOLUME = 'BOOKING_VOLUME',
  REVENUE = 'REVENUE',
  AVERAGE_DAILY_RATE = 'AVERAGE_DAILY_RATE',
  RESPONSE_TIME = 'RESPONSE_TIME',
  ERROR_RATE = 'ERROR_RATE',
  SYNC_SUCCESS_RATE = 'SYNC_SUCCESS_RATE'
}

export class ProviderPerformanceDto {
  @IsUUID()
  @ApiProperty({ description: 'Provider ID' })
  providerId: string;

  @IsString()
  @ApiProperty({ description: 'Provider name' })
  providerName: string;

  @IsNumber()
  @ApiProperty({ description: 'Total bookings in period' })
  bookingVolume: number;

  @IsNumber()
  @Transform(({ value }) => parseFloat(value))
  @ApiProperty({ description: 'Total revenue generated' })
  revenue: number;

  @IsNumber()
  @Transform(({ value }) => parseFloat(value))
  @ApiProperty({ description: 'Average daily rate' })
  averageDailyRate: number;

  @IsNumber()
  @ApiProperty({ description: 'Average response time in milliseconds' })
  responseTime: number;

  @IsNumber()
  @Min(0)
  @Max(1)
  @Transform(({ value }) => parseFloat(value))
  @ApiProperty({ description: 'Error rate (0-1)' })
  errorRate: number;

  @IsNumber()
  @Min(0)
  @Max(1)
  @Transform(({ value }) => parseFloat(value))
  @ApiProperty({ description: 'Sync success rate (0-1)' })
  syncSuccessRate: number;

  @IsArray()
  @ApiProperty({ description: 'Top performing channels' })
  topChannels: string[];

  @IsOptional()
  @IsObject()
  @ApiPropertyOptional({ description: 'Additional performance metrics' })
  additionalMetrics?: Record<string, any>;
}

export class SyncHistoryDto {
  @IsUUID()
  @ApiProperty({ description: 'Sync record ID' })
  id: string;

  @IsUUID()
  @ApiProperty({ description: 'Provider ID' })
  providerId: string;

  @IsString()
  @ApiProperty({ description: 'Provider name' })
  providerName: string;

  @IsEnum(SyncOperation)
  @ApiProperty({ description: 'Sync operation type' })
  operation: string;

  @IsEnum(SyncDirection)
  @ApiProperty({ description: 'Sync direction' })
  direction: string;

  @IsEnum(SyncStatus)
  @ApiProperty({ description: 'Sync status' })
  status: string;

  @ApiProperty({ description: 'Sync start timestamp' })
  startedAt: Date;

  @IsOptional()
  @ApiProperty({ description: 'Sync completion timestamp' })
  completedAt?: Date;

  @IsOptional()
  @IsNumber()
  @ApiPropertyOptional({ description: 'Duration in milliseconds' })
  durationMs?: number;

  @IsNumber()
  @ApiProperty({ description: 'Total records processed' })
  recordsProcessed: number;

  @IsNumber()
  @ApiProperty({ description: 'Successfully processed records' })
  recordsSuccessful: number;

  @IsNumber()
  @ApiProperty({ description: 'Failed records count' })
  recordsFailed: number;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Error message if failed' })
  errorMessage?: string;

  @IsOptional()
  @IsObject()
  @ApiPropertyOptional({ description: 'Additional sync metadata' })
  metadata?: Record<string, any>;
}

export class AnalyticsDashboardDto {
  @IsObject()
  @ValidateNested()
  @Type(() => Object)
  @ApiProperty({ description: 'Real-time metrics summary' })
  realtimeMetrics: {
    totalBookingsToday: number;
    totalRevenueToday: number;
    averageResponseTime: number;
    overallSyncSuccessRate: number;
  };

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProviderPerformanceDto)
  @ApiProperty({ description: 'Provider performance data', type: [ProviderPerformanceDto] })
  providerPerformance: ProviderPerformanceDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SyncHistoryDto)
  @ApiProperty({ description: 'Recent sync history', type: [SyncHistoryDto] })
  recentSyncs: SyncHistoryDto[];

  @IsArray()
  @ApiProperty({ description: 'Active alerts' })
  activeAlerts: {
    id: string;
    severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    message: string;
    providerId?: string;
    createdAt: Date;
  }[];

  @IsOptional()
  @IsObject()
  @ApiPropertyOptional({ description: 'Chart data for dashboard visualizations' })
  chartData?: {
    bookingTrends: Array<{ date: string; bookings: number; revenue: number }>;
    providerComparison: Array<{ providerId: string; bookings: number; revenue: number }>;
    syncStatusDistribution: Array<{ status: string; count: number }>;
  };
}

export class GetAnalyticsQueryDto {
  @IsOptional()
  @IsEnum(TimeRange)
  @ApiPropertyOptional({ description: 'Time range for analytics', enum: TimeRange, default: TimeRange.LAST_7_DAYS })
  timeRange?: TimeRange;

  @IsOptional()
  @IsDateString()
  @ApiPropertyOptional({ description: 'Custom start date (required if timeRange is CUSTOM)' })
  startDate?: string;

  @IsOptional()
  @IsDateString()
  @ApiPropertyOptional({ description: 'Custom end date (required if timeRange is CUSTOM)' })
  endDate?: string;

  @IsOptional()
  @IsArray()
  @IsUUID(4, { each: true })
  @ApiPropertyOptional({ description: 'Filter by specific providers' })
  providerIds?: string[];

  @IsOptional()
  @IsUUID()
  @ApiPropertyOptional({ description: 'Filter by tenant ID' })
  tenantId?: string;

  @IsOptional()
  @IsUUID()
  @ApiPropertyOptional({ description: 'Filter by hotel ID' })
  hotelId?: string;

  @IsOptional()
  @IsArray()
  @IsEnum(MetricType, { each: true })
  @ApiPropertyOptional({ description: 'Specific metrics to include', enum: MetricType })
  metrics?: MetricType[];
}

export class GetSyncHistoryQueryDto {
  @IsOptional()
  @IsUUID()
  @ApiPropertyOptional({ description: 'Filter by provider ID' })
  providerId?: string;

  @IsOptional()
  @IsUUID()
  @ApiPropertyOptional({ description: 'Filter by tenant ID' })
  tenantId?: string;

  @IsOptional()
  @IsUUID()
  @ApiPropertyOptional({ description: 'Filter by hotel ID' })
  hotelId?: string;

  @IsOptional()
  @IsEnum(SyncStatus)
  @ApiPropertyOptional({ description: 'Filter by sync status', enum: SyncStatus })
  status?: SyncStatus;

  @IsOptional()
  @IsEnum(SyncOperation)
  @ApiPropertyOptional({ description: 'Filter by operation type', enum: SyncOperation })
  operation?: SyncOperation;

  @IsOptional()
  @IsDateString()
  @ApiPropertyOptional({ description: 'Filter by start date (YYYY-MM-DD)' })
  startDate?: string;

  @IsOptional()
  @IsDateString()
  @ApiPropertyOptional({ description: 'Filter by end date (YYYY-MM-DD)' })
  endDate?: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(100)
  @Transform(({ value }) => parseInt(value) || 20)
  @ApiPropertyOptional({ description: 'Number of records to return', default: 20 })
  limit?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Transform(({ value }) => parseInt(value) || 0)
  @ApiPropertyOptional({ description: 'Number of records to skip', default: 0 })
  offset?: number;
}

export class SyncHistoryListResponseDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SyncHistoryDto)
  @ApiProperty({ description: 'List of sync history records', type: [SyncHistoryDto] })
  history: SyncHistoryDto[];

  @IsNumber()
  @ApiProperty({ description: 'Total number of records' })
  total: number;

  @IsNumber()
  @ApiProperty({ description: 'Current page number' })
  page: number;

  @IsNumber()
  @ApiProperty({ description: 'Records per page' })
  limit: number;

  @IsNumber()
  @ApiProperty({ description: 'Total number of pages' })
  totalPages: number;
}

export class AlertDto {
  @IsUUID()
  @ApiProperty({ description: 'Alert ID' })
  id: string;

  @IsEnum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'])
  @ApiProperty({ description: 'Alert severity level' })
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

  @IsString()
  @ApiProperty({ description: 'Alert message' })
  message: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Alert message in Vietnamese' })
  messageVi?: string;

  @IsOptional()
  @IsUUID()
  @ApiPropertyOptional({ description: 'Related provider ID' })
  providerId?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Related provider name' })
  providerName?: string;

  @IsString()
  @ApiProperty({ description: 'Alert category' })
  category: string;

  @ApiProperty({ description: 'Alert creation timestamp' })
  createdAt: Date;

  @IsOptional()
  @ApiPropertyOptional({ description: 'Alert resolution timestamp' })
  resolvedAt?: Date;

  @IsBoolean()
  @ApiProperty({ description: 'Whether alert is acknowledged' })
  acknowledged: boolean;

  @IsOptional()
  @IsObject()
  @ApiPropertyOptional({ description: 'Additional alert context' })
  context?: Record<string, any>;
}

export class RealTimeMetricsDto {
  @IsNumber()
  @ApiProperty({ description: 'Total active sync operations' })
  activeSyncs: number;

  @IsNumber()
  @ApiProperty({ description: 'Total bookings processed today' })
  todayBookings: number;

  @IsNumber()
  @Transform(({ value }) => parseFloat(value))
  @ApiProperty({ description: 'Total revenue processed today' })
  todayRevenue: number;

  @IsNumber()
  @ApiProperty({ description: 'Average system response time in ms' })
  averageResponseTime: number;

  @IsNumber()
  @Min(0)
  @Max(1)
  @Transform(({ value }) => parseFloat(value))
  @ApiProperty({ description: 'Overall system health score (0-1)' })
  systemHealthScore: number;

  @IsArray()
  @ApiProperty({ description: 'Provider status summary' })
  providerStatuses: Array<{
    providerId: string;
    providerName: string;
    status: 'HEALTHY' | 'WARNING' | 'ERROR';
    lastSyncAt: Date;
  }>;

  @IsNumber()
  @ApiProperty({ description: 'Total unresolved alerts' })
  unresolvedAlerts: number;
}