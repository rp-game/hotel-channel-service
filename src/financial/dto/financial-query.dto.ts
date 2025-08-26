import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsEnum, IsDateString, IsNumber, IsUUID, IsBoolean } from 'class-validator';
import { Type } from 'class-transformer';

export class BaseFinancialQueryDto {
  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Hotel ID' })
  @IsOptional()
  @IsUUID()
  hotelId?: string;
}

export class GetInvoicesQueryDto extends BaseFinancialQueryDto {
  @ApiPropertyOptional({ description: 'Filter by invoice status' })
  @IsOptional()
  @IsEnum(['DRAFT', 'SENT', 'PAID', 'OVERDUE', 'CANCELLED'])
  status?: string;

  @ApiPropertyOptional({ description: 'Start date for filtering' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for filtering' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Filter by booking ID' })
  @IsOptional()
  @IsUUID()
  bookingId?: string;

  @ApiPropertyOptional({ description: 'Page number for pagination', minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  page?: number;

  @ApiPropertyOptional({ description: 'Items per page', minimum: 1, maximum: 100, default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  limit?: number;
}

export class GetFinancialStatsQueryDto extends BaseFinancialQueryDto {
  @ApiPropertyOptional({ description: 'Start date for statistics period' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for statistics period' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Group by period', enum: ['day', 'week', 'month', 'year'] })
  @IsOptional()
  @IsEnum(['day', 'week', 'month', 'year'])
  groupBy?: string;

  @ApiPropertyOptional({ description: 'Include forecasting data' })
  @IsOptional()
  @IsBoolean()
  includeForecast?: boolean;
}

export class GetRevenueBreakdownQueryDto extends BaseFinancialQueryDto {
  @ApiPropertyOptional({ description: 'Start date for breakdown period' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for breakdown period' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Breakdown type', enum: ['ROOM', 'SERVICE', 'CHANNEL', 'GUEST_TYPE'] })
  @IsOptional()
  @IsEnum(['ROOM', 'SERVICE', 'CHANNEL', 'GUEST_TYPE'])
  breakdownType?: string;
}

export class GetExpenseReportQueryDto extends BaseFinancialQueryDto {
  @ApiPropertyOptional({ description: 'Start date for expense period' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for expense period' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Filter by expense category' })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({ description: 'Filter by department' })
  @IsOptional()
  @IsString()
  department?: string;
}

export class GetProfitLossQueryDto extends BaseFinancialQueryDto {
  @ApiPropertyOptional({ description: 'Start date for P&L period' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for P&L period' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Include detailed breakdown' })
  @IsOptional()
  @IsBoolean()
  includeDetails?: boolean;
}

export class GetCashFlowQueryDto extends BaseFinancialQueryDto {
  @ApiPropertyOptional({ description: 'Start date for cash flow period' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for cash flow period' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Flow type', enum: ['INFLOW', 'OUTFLOW', 'BOTH'] })
  @IsOptional()
  @IsEnum(['INFLOW', 'OUTFLOW', 'BOTH'])
  flowType?: string;
}

export class GetAdditionalServicesQueryDto extends BaseFinancialQueryDto {
  @ApiPropertyOptional({ description: 'Filter by service category' })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({ description: 'Filter by active status' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'Page number for pagination', minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  page?: number;

  @ApiPropertyOptional({ description: 'Items per page', minimum: 1, maximum: 100, default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  limit?: number;
}

export class GetServiceCategoriesQueryDto extends BaseFinancialQueryDto {
  @ApiPropertyOptional({ description: 'Filter by active status' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class GetAdditionalServicesStatsQueryDto extends BaseFinancialQueryDto {
  @ApiPropertyOptional({ description: 'Start date for statistics period' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for statistics period' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Filter by service category' })
  @IsOptional()
  @IsString()
  category?: string;
}

export class GetAdditionalServicesDashboardQueryDto extends BaseFinancialQueryDto {
  @ApiPropertyOptional({ description: 'Dashboard date range', enum: ['TODAY', 'WEEK', 'MONTH', 'YEAR'] })
  @IsOptional()
  @IsEnum(['TODAY', 'WEEK', 'MONTH', 'YEAR'])
  period?: string;
}

export class GetServiceRevenueQueryDto extends BaseFinancialQueryDto {
  @ApiPropertyOptional({ description: 'Start date for revenue period' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for revenue period' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Filter by service ID' })
  @IsOptional()
  @IsUUID()
  serviceId?: string;
}

export class GetServicePerformanceQueryDto extends BaseFinancialQueryDto {
  @ApiPropertyOptional({ description: 'Start date for performance period' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for performance period' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Performance metric', enum: ['REVENUE', 'BOOKINGS', 'UTILIZATION'] })
  @IsOptional()
  @IsEnum(['REVENUE', 'BOOKINGS', 'UTILIZATION'])
  metric?: string;
}

export class GetServiceTrendsQueryDto extends BaseFinancialQueryDto {
  @ApiPropertyOptional({ description: 'Start date for trends period' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for trends period' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Trend interval', enum: ['DAILY', 'WEEKLY', 'MONTHLY'] })
  @IsOptional()
  @IsEnum(['DAILY', 'WEEKLY', 'MONTHLY'])
  interval?: string;
}

export class GetServiceBookingsQueryDto extends BaseFinancialQueryDto {
  @ApiPropertyOptional({ description: 'Filter by booking status' })
  @IsOptional()
  @IsEnum(['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED'])
  status?: string;

  @ApiPropertyOptional({ description: 'Start date for bookings' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for bookings' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Filter by service ID' })
  @IsOptional()
  @IsUUID()
  serviceId?: string;

  @ApiPropertyOptional({ description: 'Page number for pagination', minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  page?: number;

  @ApiPropertyOptional({ description: 'Items per page', minimum: 1, maximum: 100, default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  limit?: number;
}

export class GetServiceBookingDetailsQueryDto extends BaseFinancialQueryDto {}

export class GetServiceBookingHistoryQueryDto extends BaseFinancialQueryDto {
  @ApiPropertyOptional({ description: 'Page number for pagination', minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  page?: number;

  @ApiPropertyOptional({ description: 'Items per page', minimum: 1, maximum: 100, default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  limit?: number;
}

export class CancelServiceBookingQueryDto extends BaseFinancialQueryDto {
  @ApiPropertyOptional({ description: 'Cancellation reason' })
  @IsOptional()
  @IsString()
  reason?: string;
}

export class GetInvoiceQueryDto extends BaseFinancialQueryDto {}

export class UpdateInvoiceQueryDto extends BaseFinancialQueryDto {}

export class DeleteInvoiceQueryDto extends BaseFinancialQueryDto {}

export class MarkInvoiceAsPaidQueryDto extends BaseFinancialQueryDto {}