import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsEnum, IsUUID, IsBoolean, IsNumber, IsDateString } from 'class-validator';
import { Type } from 'class-transformer';

export class BasePlatformSubscriptionsQueryDto {
  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;
}

export class GetSubscriptionsQueryDto extends BasePlatformSubscriptionsQueryDto {
  @ApiPropertyOptional({ description: 'Filter by subscription status' })
  @IsOptional()
  @IsEnum(['ACTIVE', 'INACTIVE', 'PENDING', 'CANCELLED', 'EXPIRED'])
  status?: string;

  @ApiPropertyOptional({ description: 'Filter by subscription plan' })
  @IsOptional()
  @IsString()
  plan?: string;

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

export class GetRevenueAnalyticsQueryDto extends BasePlatformSubscriptionsQueryDto {
  @ApiPropertyOptional({ description: 'Start date for analytics period' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for analytics period' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Analytics granularity', enum: ['daily', 'weekly', 'monthly', 'yearly'] })
  @IsOptional()
  @IsEnum(['daily', 'weekly', 'monthly', 'yearly'])
  granularity?: string;

  @ApiPropertyOptional({ description: 'Include forecasting data' })
  @IsOptional()
  @IsBoolean()
  includeForecast?: boolean;
}