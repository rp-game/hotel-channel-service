import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID, IsString, IsNumber, IsDateString, IsEnum, Min, Max, IsBoolean, ValidateIf } from 'class-validator';
import { Type, Transform } from 'class-transformer';

// Base Query DTO for common fields
export class BaseHousekeepingQueryDto {
  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Hotel ID' })
  @IsOptional()
  @IsUUID()
  hotelId?: string;
}

// Amenities Query DTOs
export class ListAmenitiesQueryDto extends BaseHousekeepingQueryDto {
  @ApiPropertyOptional({ description: 'Filter by amenity category' })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({ description: 'Page number for pagination', minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ description: 'Items per page', minimum: 1, maximum: 100, default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class GetAmenityQueryDto extends BaseHousekeepingQueryDto {}

// Cleaning Tasks Query DTOs
export class ListCleaningTasksQueryDto extends BaseHousekeepingQueryDto {
  @ApiPropertyOptional({
    description: 'Filter by task status',
    enum: ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'],
  })
  @Transform(({ value }) => value === '' ? undefined : value)
  @IsOptional()
  @IsEnum(['PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'])
  status?: string;

  @ApiPropertyOptional({
    description: 'Filter by task type',
    enum: ['CLEANING', 'MAINTENANCE', 'INSPECTION', 'DEEP_CLEAN'],
  })
  @Transform(({ value }) => value === '' ? undefined : value)
  @IsOptional()
  @IsEnum(['CLEANING', 'MAINTENANCE', 'INSPECTION', 'DEEP_CLEAN'])
  type?: string;

  @ApiPropertyOptional({ description: 'Filter by priority', enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] })
  @Transform(({ value }) => value === '' ? undefined : value)
  @IsOptional()
  @IsEnum(['LOW', 'MEDIUM', 'HIGH', 'URGENT'])
  priority?: string;

  @ApiPropertyOptional({ description: 'Filter by assigned staff ID' })
  @Transform(({ value }) => value === '' ? undefined : value)
  @IsOptional()
  @IsUUID()
  assignedTo?: string;

  @ApiPropertyOptional({ description: 'Filter by room ID' })
  @IsOptional()
  @IsUUID()
  roomId?: string;

  @ApiPropertyOptional({ description: 'Filter by start date' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'Filter by end date' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Page number for pagination', minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ description: 'Items per page', minimum: 1, maximum: 100, default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class GetCleaningTaskStatsQueryDto extends BaseHousekeepingQueryDto {
  @ApiPropertyOptional({ description: 'Start date for stats period' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for stats period' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Group by period', enum: ['DAY', 'WEEK', 'MONTH'] })
  @IsOptional()
  @IsEnum(['DAY', 'WEEK', 'MONTH'])
  groupBy?: string;
}

export class GetCleaningTaskQueryDto extends BaseHousekeepingQueryDto {}

// Staff Query DTOs
export class ListStaffQueryDto extends BaseHousekeepingQueryDto {
  @ApiPropertyOptional({ description: 'Filter by staff status', enum: ['ACTIVE', 'INACTIVE', 'ON_LEAVE'] })
  @IsOptional()
  @IsEnum(['ACTIVE', 'INACTIVE', 'ON_LEAVE'])
  status?: string;

  @ApiPropertyOptional({ description: 'Filter by role', enum: ['HOUSEKEEPER', 'SUPERVISOR', 'MANAGER'] })
  @IsOptional()
  @IsEnum(['HOUSEKEEPER', 'SUPERVISOR', 'MANAGER'])
  role?: string;

  @ApiPropertyOptional({ description: 'Comma-separated list of roles to filter by' })
  @IsOptional()
  @IsString()
  roles?: string;

  @ApiPropertyOptional({ description: 'Filter by department' })
  @IsOptional()
  @IsString()
  department?: string;

  @ApiPropertyOptional({ description: 'Page number for pagination', minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ description: 'Items per page', minimum: 1, maximum: 100, default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class GetStaffQueryDto extends BaseHousekeepingQueryDto {}

// Automation Query DTOs
export class GetAutomationStatusQueryDto extends BaseHousekeepingQueryDto {}

export class GetAutomationSettingsQueryDto extends BaseHousekeepingQueryDto {}

export class GetAutomationStatisticsQueryDto extends BaseHousekeepingQueryDto {
  @ApiPropertyOptional({ description: 'Start date for statistics period' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for statistics period' })
  @IsOptional()
  @IsDateString()
  endDate?: string;
}

export class GetHousekeepingTasksQueryDto extends BaseHousekeepingQueryDto {
  @ApiPropertyOptional({ description: 'Filter by task type' })
  @IsOptional()
  @IsString()
  taskType?: string;

  @ApiPropertyOptional({ description: 'Filter by date' })
  @IsOptional()
  @IsDateString()
  date?: string;

  @ApiPropertyOptional({ description: 'Page number for pagination', minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ description: 'Items per page', minimum: 1, maximum: 100, default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;
}

// Performance Metrics Query DTOs
export class GetPerformanceMetricsQueryDto extends BaseHousekeepingQueryDto {
  @ApiPropertyOptional({ description: 'Staff ID to get metrics for' })
  @IsOptional()
  @IsUUID()
  staffId?: string;

  @ApiPropertyOptional({ description: 'Date for metrics (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  date?: string;

  @ApiPropertyOptional({ description: 'Start date for metrics period' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for metrics period' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Metrics type', enum: ['PRODUCTIVITY', 'QUALITY', 'EFFICIENCY', 'ALL'] })
  @IsOptional()
  @IsEnum(['PRODUCTIVITY', 'QUALITY', 'EFFICIENCY', 'ALL'])
  metricsType?: string;
}

// Quality Standards Query DTOs
export class GetAllQualityStandardsQueryDto extends BaseHousekeepingQueryDto {
  @ApiPropertyOptional({ description: 'Filter by room type' })
  @IsOptional()
  @IsString()
  roomType?: string;

  @ApiPropertyOptional({ description: 'Filter by active status' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'Page number for pagination', minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ description: 'Items per page', minimum: 1, maximum: 100, default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class GetQualityStandardsStatisticsQueryDto extends BaseHousekeepingQueryDto {
  @ApiPropertyOptional({ description: 'Start date for statistics period' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for statistics period' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Room type filter' })
  @IsOptional()
  @IsString()
  roomType?: string;
}

export class GetQualityStandardByIdQueryDto extends BaseHousekeepingQueryDto {}

export class GetActiveQualityStandardByRoomTypeQueryDto extends BaseHousekeepingQueryDto {}

// Timer Query DTOs
export class GetTaskTimerStatsQueryDto extends BaseHousekeepingQueryDto {
  @ApiPropertyOptional({ description: 'Filter by staff ID' })
  @IsOptional()
  @IsUUID()
  staffId?: string;
}

export class GetTaskTimersQueryDto extends BaseHousekeepingQueryDto {
  @ApiPropertyOptional({ description: 'Filter by active status' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'Filter by staff ID' })
  @IsOptional()
  @IsUUID()
  staffId?: string;
}

export class GetTimerReportQueryDto extends BaseHousekeepingQueryDto {
  @ApiPropertyOptional({ description: 'Start date for report period' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for report period' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Staff ID filter' })
  @IsOptional()
  @IsUUID()
  staffId?: string;

  @ApiPropertyOptional({ description: 'Task type filter' })
  @IsOptional()
  @IsString()
  taskType?: string;
}

// Notification Query DTOs
export class GetNotificationsQueryDto extends BaseHousekeepingQueryDto {
  @ApiPropertyOptional({ 
    description: 'Filter notifications by type', 
    enum: ['all', 'unread', 'urgent'], 
    example: 'all' 
  })
  @IsOptional()
  @IsEnum(['all', 'unread', 'urgent'])
  filter?: 'all' | 'unread' | 'urgent';

  @ApiPropertyOptional({ description: 'Filter by read status' })
  @IsOptional()
  @IsBoolean()
  isRead?: boolean;

  @ApiPropertyOptional({ 
    description: 'Filter by notification type', 
    enum: ['INFO', 'WARNING', 'ERROR', 'SUCCESS'] 
  })
  @IsOptional()
  @IsEnum(['INFO', 'WARNING', 'ERROR', 'SUCCESS'])
  type?: string;

  @ApiPropertyOptional({ 
    description: 'Filter by priority level',
    enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT']
  })
  @IsOptional()
  @IsEnum(['LOW', 'MEDIUM', 'HIGH', 'URGENT'])
  priority?: string;

  @ApiPropertyOptional({ description: 'Start date filter' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'Page number for pagination', minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ description: 'Items per page', minimum: 1, maximum: 100, default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class GetUnreadNotificationCountQueryDto extends BaseHousekeepingQueryDto {}

export class GetNotificationStatsQueryDto extends BaseHousekeepingQueryDto {
  @ApiPropertyOptional({ description: 'Start date for statistics period' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for statistics period' })
  @IsOptional()
  @IsDateString()
  endDate?: string;
}

export class MarkAllNotificationsAsReadQueryDto extends BaseHousekeepingQueryDto {}

export class DeleteNotificationQueryDto extends BaseHousekeepingQueryDto {}

// Analytics Query DTOs
export class GetAnalyticsDashboardSummaryQueryDto extends BaseHousekeepingQueryDto {
  @ApiPropertyOptional({ description: 'Dashboard period', enum: ['TODAY', 'WEEK', 'MONTH', 'YEAR'] })
  @IsOptional()
  @IsEnum(['TODAY', 'WEEK', 'MONTH', 'YEAR'])
  period?: string;
}

export class GetAnalyticsKPIsQueryDto extends BaseHousekeepingQueryDto {
  @ApiPropertyOptional({ description: 'KPI categories to include', type: [String] })
  @IsOptional()
  @IsString()
  categories?: string;

  @ApiPropertyOptional({ description: 'Start date for KPI calculation' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for KPI calculation' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Dashboard period', enum: ['TODAY', 'WEEK', 'MONTH', 'YEAR'] })
  @IsOptional()
  @IsEnum(['TODAY', 'WEEK', 'MONTH', 'YEAR'])
  period?: string;
}

export class GeneratePerformanceReportQueryDto extends BaseHousekeepingQueryDto {
  @ApiPropertyOptional({ description: 'Report type', enum: ['DAILY', 'WEEKLY', 'MONTHLY', 'CUSTOM'] })
  @IsOptional()
  @IsEnum(['DAILY', 'WEEKLY', 'MONTHLY', 'CUSTOM'])
  reportType?: string;

  @ApiPropertyOptional({ description: 'Start date for custom reports' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for custom reports' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Include staff performance details' })
  @IsOptional()
  @IsBoolean()
  includeStaffDetails?: boolean;

  @ApiPropertyOptional({ description: 'Export format', enum: ['JSON', 'PDF', 'EXCEL'] })
  @IsOptional()
  @IsEnum(['JSON', 'PDF', 'EXCEL'])
  format?: string;

  @ApiPropertyOptional({ description: 'Include staff breakdown' })
  @IsOptional()
  @IsBoolean()
  includeStaffBreakdown?: boolean;

  @ApiPropertyOptional({ description: 'Include room type analysis' })
  @IsOptional()
  @IsBoolean()
  includeRoomTypeAnalysis?: boolean;

  @ApiPropertyOptional({ description: 'Include efficiency metrics' })
  @IsOptional()
  @IsBoolean()
  includeEfficiencyMetrics?: boolean;
}

export class GetAnalyticsTrendsQueryDto extends BaseHousekeepingQueryDto {
  @ApiPropertyOptional({ description: 'Start date for trend analysis' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for trend analysis' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Trend period granularity', enum: ['HOUR', 'DAY', 'WEEK', 'MONTH'] })
  @IsOptional()
  @IsEnum(['HOUR', 'DAY', 'WEEK', 'MONTH'])
  granularity?: string;

  @ApiPropertyOptional({ description: 'Dashboard period', enum: ['TODAY', 'WEEK', 'MONTH', 'YEAR'] })
  @IsOptional()
  @IsEnum(['TODAY', 'WEEK', 'MONTH', 'YEAR'])
  period?: string;

  @IsOptional()
  @IsString()
  staffId?: string;

  @IsOptional()
  @IsString()
  roomType?: string;
}

export class GetAnalyticsComparisonQueryDto extends BaseHousekeepingQueryDto {
  @ApiPropertyOptional({ description: 'Comparison type', enum: ['PERIOD', 'STAFF', 'ROOM_TYPE', 'HOTEL'] })
  @IsOptional()
  @IsEnum(['PERIOD', 'STAFF', 'ROOM_TYPE', 'HOTEL'])
  comparisonType?: string;

  @ApiPropertyOptional({ description: 'First period start date' })
  @IsOptional()
  @IsDateString()
  period1Start?: string;

  @ApiPropertyOptional({ description: 'First period end date' })
  @IsOptional()
  @IsDateString()
  period1End?: string;

  @ApiPropertyOptional({ description: 'Second period start date' })
  @IsOptional()
  @IsDateString()
  period2Start?: string;

  @ApiPropertyOptional({ description: 'Second period end date' })
  @IsOptional()
  @IsDateString()
  period2End?: string;

  @ApiPropertyOptional({ description: 'Metrics to compare', type: [String] })
  @IsOptional()
  @IsString()
  metrics?: string;
}
