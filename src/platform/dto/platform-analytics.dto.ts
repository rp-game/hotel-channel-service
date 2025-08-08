import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNumber, IsOptional, IsArray, IsDateString, IsEnum } from 'class-validator';

export enum MetricType {
  REVENUE = 'revenue',
  BOOKINGS = 'bookings', 
  OCCUPANCY = 'occupancy',
  GUESTS = 'guests',
  SERVICES = 'services',
  PAYMENTS = 'payments',
  CANCELLATIONS = 'cancellations'
}

export enum TimeRange {
  HOUR = 'hour',
  DAY = 'day',
  WEEK = 'week', 
  MONTH = 'month',
  QUARTER = 'quarter',
  YEAR = 'year'
}

export class PlatformKPIDto {
  @ApiProperty({ description: 'KPI name' })
  name: string;

  @ApiProperty({ description: 'Current value' })
  value: number;

  @ApiProperty({ description: 'Previous period value for comparison' })
  previousValue: number;

  @ApiProperty({ description: 'Percentage change from previous period' })
  changePercent: number;

  @ApiProperty({ description: 'Trend direction', enum: ['up', 'down', 'stable'] })
  trend: 'up' | 'down' | 'stable';

  @ApiProperty({ description: 'Unit of measurement' })
  unit: string;

  @ApiProperty({ description: 'KPI category' })
  category: string;

  @ApiProperty({ description: 'Time period for the KPI' })
  period: string;

  @ApiProperty({ description: 'Last updated timestamp' })
  lastUpdated: string;
}

export class CrossTenantMetricDto {
  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Tenant name' })
  tenantName: string;

  @ApiProperty({ description: 'Hotel count for tenant' })
  hotelCount: number;

  @ApiProperty({ description: 'Total revenue' })
  revenue: number;

  @ApiProperty({ description: 'Total bookings' })
  bookings: number;

  @ApiProperty({ description: 'Average occupancy rate' })
  occupancyRate: number;

  @ApiProperty({ description: 'Total rooms' })
  totalRooms: number;

  @ApiProperty({ description: 'Active guests count' })
  activeGuests: number;

  @ApiProperty({ description: 'Platform subscription tier' })
  subscriptionTier: string;

  @ApiProperty({ description: 'Join date' })
  joinDate: string;

  @ApiProperty({ description: 'Last activity timestamp' })
  lastActivity: string;
}

export class TimeSeriesDataPointDto {
  @ApiProperty({ description: 'Timestamp' })
  timestamp: string;

  @ApiProperty({ description: 'Metric value' })
  value: number;

  @ApiPropertyOptional({ description: 'Additional metadata' })
  @IsOptional()
  metadata?: Record<string, any>;
}

export class TimeSeriesMetricDto {
  @ApiProperty({ description: 'Metric name' })
  name: string;

  @ApiProperty({ description: 'Metric type', enum: MetricType })
  type: MetricType;

  @ApiProperty({ description: 'Time range', enum: TimeRange })
  timeRange: TimeRange;

  @ApiProperty({ description: 'Data points', type: [TimeSeriesDataPointDto] })
  dataPoints: TimeSeriesDataPointDto[];

  @ApiProperty({ description: 'Total value across all data points' })
  total: number;

  @ApiProperty({ description: 'Average value' })
  average: number;

  @ApiProperty({ description: 'Peak value' })
  peak: number;

  @ApiProperty({ description: 'Peak timestamp' })
  peakTimestamp: string;
}

export class TenantPerformanceDto {
  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Tenant name' })
  tenantName: string;

  @ApiProperty({ description: 'Performance score (0-100)' })
  performanceScore: number;

  @ApiProperty({ description: 'Revenue rank among all tenants' })
  revenueRank: number;

  @ApiProperty({ description: 'Occupancy rank among all tenants' })
  occupancyRank: number;

  @ApiProperty({ description: 'Customer satisfaction score' })
  satisfactionScore: number;

  @ApiProperty({ description: 'Growth rate percentage' })
  growthRate: number;

  @ApiProperty({ description: 'Key strengths', type: [String] })
  strengths: string[];

  @ApiProperty({ description: 'Areas for improvement', type: [String] })
  improvements: string[];

  @ApiProperty({ description: 'Last evaluation date' })
  lastEvaluated: string;
}

export class PlatformAnalyticsOverviewDto {
  @ApiProperty({ description: 'Platform-wide KPIs', type: [PlatformKPIDto] })
  platformKPIs: PlatformKPIDto[];

  @ApiProperty({ description: 'Cross-tenant metrics', type: [CrossTenantMetricDto] })
  crossTenantMetrics: CrossTenantMetricDto[];

  @ApiProperty({ description: 'Time series metrics', type: [TimeSeriesMetricDto] })
  timeSeriesMetrics: TimeSeriesMetricDto[];

  @ApiProperty({ description: 'Tenant performance rankings', type: [TenantPerformanceDto] })
  tenantPerformance: TenantPerformanceDto[];

  @ApiProperty({ description: 'Generated at timestamp' })
  generatedAt: string;
}

export class GetAnalyticsQueryDto {
  @ApiPropertyOptional({ description: 'Time range', enum: TimeRange, default: TimeRange.MONTH })
  @IsOptional()
  @IsEnum(TimeRange)
  timeRange?: TimeRange = TimeRange.MONTH;

  @ApiPropertyOptional({ description: 'Specific metric types', enum: MetricType, isArray: true })
  @IsOptional()
  @IsArray()
  @IsEnum(MetricType, { each: true })
  metrics?: MetricType[];

  @ApiPropertyOptional({ description: 'Filter by tenant IDs', type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tenantIds?: string[];

  @ApiPropertyOptional({ description: 'Start date for custom range' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for custom range' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Include detailed breakdown' })
  @IsOptional()
  includeBreakdown?: boolean = false;
}