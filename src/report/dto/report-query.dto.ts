import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsEnum, IsDateString, IsNumber, IsUUID, IsBoolean } from 'class-validator';
import { Type } from 'class-transformer';

export class BaseReportQueryDto {
  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Hotel ID' })
  @IsOptional()
  @IsUUID()
  hotelId?: string;
}

export class GetRevenueReportQueryDto extends BaseReportQueryDto {
  @ApiPropertyOptional({ description: 'Start date for revenue report' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for revenue report' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Report granularity', enum: ['daily', 'weekly', 'monthly', 'yearly'] })
  @IsOptional()
  @IsEnum(['daily', 'weekly', 'monthly', 'yearly'])
  granularity?: string;

  @ApiPropertyOptional({ description: 'Include forecasting data' })
  @IsOptional()
  @IsBoolean()
  includeForecast?: boolean;
}

export class GetOccupancyReportQueryDto extends BaseReportQueryDto {
  @ApiPropertyOptional({ description: 'Start date for occupancy report' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for occupancy report' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Report granularity', enum: ['daily', 'weekly', 'monthly'] })
  @IsOptional()
  @IsEnum(['daily', 'weekly', 'monthly'])
  granularity?: string;

  @ApiPropertyOptional({ description: 'Room type filter' })
  @IsOptional()
  @IsString()
  roomType?: string;
}

export class GetGuestAnalyticsReportQueryDto extends BaseReportQueryDto {
  @ApiPropertyOptional({ description: 'Start date for guest analytics' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for guest analytics' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Guest segment', enum: ['BUSINESS', 'LEISURE', 'GROUP', 'VIP'] })
  @IsOptional()
  @IsEnum(['BUSINESS', 'LEISURE', 'GROUP', 'VIP'])
  segment?: string;

  @ApiPropertyOptional({ description: 'Include demographic breakdown' })
  @IsOptional()
  @IsBoolean()
  includeDemographics?: boolean;
}

export class GetFinancialReportQueryDto extends BaseReportQueryDto {
  @ApiPropertyOptional({ description: 'Start date for financial report' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for financial report' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Report type', enum: ['PROFIT_LOSS', 'CASH_FLOW', 'BALANCE_SHEET'] })
  @IsOptional()
  @IsEnum(['PROFIT_LOSS', 'CASH_FLOW', 'BALANCE_SHEET'])
  reportType?: string;

  @ApiPropertyOptional({ description: 'Include detailed breakdown' })
  @IsOptional()
  @IsBoolean()
  includeDetails?: boolean;
}

export class GetPerformanceReportQueryDto extends BaseReportQueryDto {
  @ApiPropertyOptional({ description: 'Start date for performance report' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for performance report' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Performance metric', enum: ['ADR', 'REVPAR', 'OCCUPANCY', 'SATISFACTION'] })
  @IsOptional()
  @IsEnum(['ADR', 'REVPAR', 'OCCUPANCY', 'SATISFACTION'])
  metric?: string;

  @ApiPropertyOptional({ description: 'Compare to previous period' })
  @IsOptional()
  @IsBoolean()
  compareToLastPeriod?: boolean;
}

export class GetCustomReportQueryDto extends BaseReportQueryDto {
  @ApiPropertyOptional({ description: 'Report template ID' })
  @IsOptional()
  @IsUUID()
  templateId?: string;

  @ApiPropertyOptional({ description: 'Start date for custom report' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for custom report' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Custom parameters as JSON string' })
  @IsOptional()
  @IsString()
  parameters?: string;

  @ApiPropertyOptional({ description: 'Report type' })
  @IsOptional()
  @IsString()
  reportType?: string;

  @ApiPropertyOptional({ description: 'Output format', enum: ['PDF', 'EXCEL', 'CSV', 'JSON'] })
  @IsOptional()
  @IsEnum(['PDF', 'EXCEL', 'CSV', 'JSON'])
  format?: string;
}

export class GetDashboardDataQueryDto extends BaseReportQueryDto {
  @ApiPropertyOptional({ description: 'Dashboard type', enum: ['SUMMARY', 'DETAILED', 'EXECUTIVE'] })
  @IsOptional()
  @IsEnum(['SUMMARY', 'DETAILED', 'EXECUTIVE'])
  dashboardType?: string;

  @ApiPropertyOptional({ description: 'Time period', enum: ['TODAY', 'WEEK', 'MONTH', 'QUARTER', 'YEAR'] })
  @IsOptional()
  @IsEnum(['TODAY', 'WEEK', 'MONTH', 'QUARTER', 'YEAR'])
  period?: string;

  @ApiPropertyOptional({ description: 'Include real-time data' })
  @IsOptional()
  @IsBoolean()
  realTime?: boolean;
}

export class GetComparativeReportQueryDto extends BaseReportQueryDto {
  @ApiPropertyOptional({ description: 'Primary period start date' })
  @IsOptional()
  @IsDateString()
  primaryStartDate?: string;

  @ApiPropertyOptional({ description: 'Primary period end date' })
  @IsOptional()
  @IsDateString()
  primaryEndDate?: string;

  @ApiPropertyOptional({ description: 'Comparison period start date' })
  @IsOptional()
  @IsDateString()
  comparisonStartDate?: string;

  @ApiPropertyOptional({ description: 'Comparison period end date' })
  @IsOptional()
  @IsDateString()
  comparisonEndDate?: string;

  @ApiPropertyOptional({ description: 'Metrics to compare', type: [String] })
  @IsOptional()
  @IsString({ each: true })
  metrics?: string[];

  @ApiPropertyOptional({ description: 'Comparison type', enum: ['PERCENTAGE', 'ABSOLUTE', 'BOTH'] })
  @IsOptional()
  @IsEnum(['PERCENTAGE', 'ABSOLUTE', 'BOTH'])
  comparisonType?: string;
}