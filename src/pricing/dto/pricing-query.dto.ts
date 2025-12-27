import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsEnum, IsUUID, IsBoolean, IsNumber, IsDateString, IsInt, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

export class BasePricingQueryDto {
  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Hotel ID' })
  @IsOptional()
  @IsUUID()
  hotelId?: string;
}

export class GetPricingRulesQueryDto extends BasePricingQueryDto {
  @ApiPropertyOptional({ description: 'Filter by rule type' })
  @IsOptional()
  @IsEnum(['BASE_RATE', 'SEASONAL', 'DYNAMIC', 'PROMOTIONAL'])
  ruleType?: string;

  @ApiPropertyOptional({ description: 'Filter by active status' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'Filter by room type' })
  @IsOptional()
  @IsString()
  roomType?: string;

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

export class GetRateCalendarQueryDto extends BasePricingQueryDto {
  @ApiPropertyOptional({ description: 'Start date for rate calendar' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for rate calendar' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Room type filter' })
  @IsOptional()
  @IsString()
  roomType?: string;

  @ApiPropertyOptional({ description: 'Include promotional rates' })
  @IsOptional()
  @IsBoolean()
  includePromotions?: boolean;
}

export class GetPricingAnalyticsQueryDto extends BasePricingQueryDto {
  @ApiPropertyOptional({ description: 'Start date for analytics period' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for analytics period' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Analytics metric', enum: ['ADR', 'REVPAR', 'OCCUPANCY', 'PRICING_EFFICIENCY'] })
  @IsOptional()
  @IsEnum(['ADR', 'REVPAR', 'OCCUPANCY', 'PRICING_EFFICIENCY'])
  metric?: string;

  @ApiPropertyOptional({ description: 'Group by period', enum: ['daily', 'weekly', 'monthly'] })
  @IsOptional()
  @IsEnum(['daily', 'weekly', 'monthly'])
  groupBy?: string;

  @ApiPropertyOptional({ description: 'Include competitive analysis' })
  @IsOptional()
  @IsBoolean()
  includeCompetitive?: boolean;
}

export class GetPromotionsPaginatedQueryDto extends BasePricingQueryDto {
  @ApiPropertyOptional({ description: 'Room type ID' })
  @IsOptional()
  @IsUUID()
  roomTypeId?: string;

  @ApiPropertyOptional({ description: 'Check-in date (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  checkIn?: string;

  @ApiPropertyOptional({ description: 'Check-out date (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  checkOut?: string;

  @ApiPropertyOptional({ description: 'Promotion code' })
  @IsOptional()
  @IsString()
  promoCode?: string;

  @ApiPropertyOptional({ description: 'Promotion status' })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional({ description: 'Search promotions by name or code' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ description: 'Filter by active status' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'Filter by discount type (PERCENTAGE, FIXED_AMOUNT, FREE_NIGHT)' })
  @IsOptional()
  @IsString()
  discountType?: string;

  @ApiPropertyOptional({ description: 'Page number for pagination', example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ description: 'Number of items per page', example: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}
