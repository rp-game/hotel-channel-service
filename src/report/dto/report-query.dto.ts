import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsEnum, IsDateString, IsUUID, IsBoolean } from 'class-validator';
import {
  GetRevenueReportNatsRequest,
  GetOccupancyReportNatsRequest,
  GetGuestAnalyticsReportNatsRequest,
  GetFinancialReportNatsRequest,
  GetPerformanceReportNatsRequest,
  ExportReportNatsRequest,
  GetDashboardDataNatsRequest,
  GetComparativeReportNatsRequest,
} from '@hotel/contracts/report/nats';

/**
 * Base query DTO for report endpoints.
 * tenantId/hotelId are optional in query because they are auto-filled from JWT context.
 */
class BaseReportQueryDto {
  @ApiPropertyOptional({ description: 'Tenant ID (defaults to user context)' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Hotel ID (defaults to user context)' })
  @IsOptional()
  @IsUUID()
  hotelId?: string;
}

/**
 * Revenue report query - extends contract GetRevenueReportNatsRequest.
 * All fields optional in query (tenantId/hotelId from JWT, dates have defaults).
 */
export class GetRevenueReportQueryDto extends BaseReportQueryDto implements Partial<GetRevenueReportNatsRequest> {
  @ApiPropertyOptional({ description: 'Start date (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Group by period (daily, monthly, yearly)' })
  @IsOptional()
  @IsString()
  groupBy?: string;
}

export class GetOccupancyReportQueryDto extends BaseReportQueryDto implements Partial<GetOccupancyReportNatsRequest> {
  @ApiPropertyOptional({ description: 'Start date (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Filter by room type ID' })
  @IsOptional()
  @IsString()
  roomTypeId?: string;
}

export class GetGuestAnalyticsReportQueryDto extends BaseReportQueryDto implements Partial<GetGuestAnalyticsReportNatsRequest> {
  @ApiPropertyOptional({ description: 'Start date (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Filter by guest type' })
  @IsOptional()
  @IsString()
  guestType?: string;
}

export class GetFinancialReportQueryDto extends BaseReportQueryDto implements Partial<GetFinancialReportNatsRequest> {
  @ApiPropertyOptional({ description: 'Start date (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Report type' })
  @IsOptional()
  @IsString()
  reportType?: string;
}

export class GetPerformanceReportQueryDto extends BaseReportQueryDto implements Partial<GetPerformanceReportNatsRequest> {
  @ApiPropertyOptional({ description: 'Start date (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Metric to filter by' })
  @IsOptional()
  @IsString()
  metric?: string;
}

export class GetCustomReportQueryDto extends BaseReportQueryDto implements Partial<ExportReportNatsRequest> {
  @ApiPropertyOptional({ description: 'Report type' })
  @IsOptional()
  @IsString()
  reportType?: string;

  @ApiPropertyOptional({ description: 'Export format (PDF, EXCEL, CSV, JSON)', enum: ['PDF', 'EXCEL', 'CSV', 'JSON'] })
  @IsOptional()
  @IsEnum(['PDF', 'EXCEL', 'CSV', 'JSON'])
  format?: string;

  @ApiPropertyOptional({ description: 'Start date (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  endDate?: string;
}

export class GetDashboardDataQueryDto extends BaseReportQueryDto implements Partial<GetDashboardDataNatsRequest> {
  @ApiPropertyOptional({ description: 'Time period (week, month, quarter, year)' })
  @IsOptional()
  @IsString()
  period?: string;

  @ApiPropertyOptional({ description: 'Specific metrics to include', type: [String] })
  @IsOptional()
  @IsString({ each: true })
  metrics?: string[];
}

export class GetComparativeReportQueryDto extends BaseReportQueryDto implements Partial<GetComparativeReportNatsRequest> {
  @ApiPropertyOptional({ description: 'Current period start date (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'Current period end date (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Comparison period start date (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  compareStartDate?: string;

  @ApiPropertyOptional({ description: 'Comparison period end date (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  compareEndDate?: string;
}
