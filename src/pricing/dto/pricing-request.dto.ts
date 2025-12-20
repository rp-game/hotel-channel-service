import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsUUID, IsOptional, IsNumber, IsDateString, IsArray, IsBoolean, IsEnum, ValidateNested, Min } from 'class-validator';
import { Type } from 'class-transformer';

// Base request DTO for pricing operations
export class PricingRequestBaseDto {
  @ApiProperty({ description: 'Tenant ID' })
  @IsUUID()
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID' })
  @IsUUID() 
  hotelId: string;
}

// Calculate rate request DTO
export class CalculateRateRequestDto extends PricingRequestBaseDto {
  @ApiProperty({ description: 'Room type ID' })
  @IsUUID()
  roomTypeId: string;

  @ApiProperty({ description: 'Check-in date' })
  @IsDateString()
  checkIn: string;

  @ApiProperty({ description: 'Check-out date' })
  @IsDateString()
  checkOut: string;

  @ApiProperty({ description: 'Number of guests', required: false })
  @IsOptional()
  @IsNumber()
  guests?: number;

  @ApiProperty({ description: 'Distribution channel', required: false })
  @IsOptional()
  @IsString()
  channel?: string;

  @ApiProperty({ description: 'Promotion codes to apply', required: false })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  promotionCodes?: string[];

  @ApiProperty({ description: 'Booking type (OVERNIGHT or HOURLY)', enum: ['OVERNIGHT', 'HOURLY'], required: false })
  @IsOptional()
  @IsEnum(['OVERNIGHT', 'HOURLY'])
  bookingType?: 'OVERNIGHT' | 'HOURLY';

  @ApiProperty({ description: 'Start time for hourly bookings (HH:00 format)', required: false })
  @IsOptional()
  @IsString()
  startTime?: string;

  @ApiProperty({ description: 'End time for hourly bookings (HH:00 format)', required: false })
  @IsOptional()
  @IsString()
  endTime?: string;
}

// Update rate request DTO
export class UpdateRateRequestDto extends PricingRequestBaseDto {
  @ApiProperty({ description: 'Room type ID' })
  @IsUUID()
  roomTypeId: string;

  @ApiProperty({ description: 'Date to update rate for' })
  @IsDateString()
  date: string;

  @ApiProperty({ description: 'New base rate', required: false })
  @IsOptional()
  @IsNumber()
  baseRate?: number;

  @ApiProperty({ description: 'Minimum rate', required: false })
  @IsOptional()
  @IsNumber()
  minRate?: number;

  @ApiProperty({ description: 'Maximum rate', required: false })
  @IsOptional()
  @IsNumber()
  maxRate?: number;

  @ApiProperty({ description: 'Rate availability status', required: false })
  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean;

  @ApiProperty({ description: 'Additional pricing modifiers', required: false })
  @IsOptional()
  modifiers?: any;
}

// Sync rates request DTO
export class SyncRatesRequestDto extends PricingRequestBaseDto {
  @ApiProperty({ description: 'Room type IDs to sync' })
  @IsArray()
  @IsUUID(undefined, { each: true })
  roomTypeIds: string[];

  @ApiProperty({ description: 'Start date for sync period' })
  @IsDateString()
  startDate: string;

  @ApiProperty({ description: 'End date for sync period' })
  @IsDateString()
  endDate: string;

  @ApiProperty({ description: 'External channel to sync with', required: false })
  @IsOptional()
  @IsString()
  channel?: string;

  @ApiProperty({ description: 'Force sync override', required: false })
  @IsOptional()
  @IsBoolean()
  forceSync?: boolean;
}

// Create rate request DTO
export class CreateRateRequestDto extends PricingRequestBaseDto {
  @ApiProperty({ description: 'Room type ID' })
  @IsUUID()
  roomTypeId: string;

  @ApiProperty({ description: 'Rate name' })
  @IsString()
  rateName: string;

  @ApiProperty({ description: 'Base rate amount' })
  @IsNumber()
  baseRate: number;

  @ApiProperty({ description: 'Start date for rate validity' })
  @IsDateString()
  startDate: string;

  @ApiProperty({ description: 'End date for rate validity' })
  @IsDateString()
  endDate: string;

  @ApiProperty({ description: 'Minimum rate allowed', required: false })
  @IsOptional()
  @IsNumber()
  minRate?: number;

  @ApiProperty({ description: 'Maximum rate allowed', required: false })
  @IsOptional()
  @IsNumber()
  maxRate?: number;

  @ApiProperty({ description: 'Rate description', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: 'Rate category/type', required: false })
  @IsOptional()
  @IsString()
  category?: string;
}

// Update rate by ID request DTO
export class UpdateRateByIdRequestDto extends PricingRequestBaseDto {
  @ApiProperty({ description: 'Updated rate name', required: false })
  @IsOptional()
  @IsString()
  rateName?: string;

  @ApiProperty({ description: 'Updated base rate', required: false })
  @IsOptional()
  @IsNumber()
  baseRate?: number;

  @ApiProperty({ description: 'Currency code', required: false })
  @IsOptional()
  @IsString()
  currency?: string;

  @ApiProperty({ description: 'Updated minimum rate', required: false })
  @IsOptional()
  @IsNumber()
  minRate?: number;

  @ApiProperty({ description: 'Updated maximum rate', required: false })
  @IsOptional()
  @IsNumber()
  maxRate?: number;

  @ApiProperty({ description: 'Updated start date', required: false })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiProperty({ description: 'Updated end date', required: false })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiProperty({ description: 'Updated description', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: 'Updated rate status', required: false })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

// Bulk create rates request DTO
export class BulkCreateRatesRequestDto extends PricingRequestBaseDto {
  @ApiProperty({ description: 'Array of rates to create', type: [CreateRateRequestDto] })
  @IsArray()
  rates: Omit<CreateRateRequestDto, 'tenantId' | 'hotelId'>[];

  @ApiProperty({ description: 'Skip validation errors', required: false })
  @IsOptional()
  @IsBoolean()
  skipErrors?: boolean;
}

// Bulk update rates request DTO
export class BulkUpdateRatesRequestDto extends PricingRequestBaseDto {
  @ApiProperty({ description: 'Array of rate updates' })
  @IsArray()
  updates: {
    rateId: string;
    changes: Partial<UpdateRateByIdRequestDto>;
  }[];

  @ApiProperty({ description: 'Skip validation errors', required: false })
  @IsOptional()
  @IsBoolean()
  skipErrors?: boolean;
}

// Create promotion request DTO
export class CreatePromotionRequestDto extends PricingRequestBaseDto {
  @ApiProperty({ description: 'Promotion name' })
  @IsString()
  name: string;

  @ApiProperty({ description: 'Promotion code' })
  @IsString()
  code: string;

  @ApiProperty({ description: 'Promotion description', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: 'Discount type', enum: ['percentage', 'fixed', 'nights'] })
  @IsEnum(['percentage', 'fixed', 'nights'])
  discountType: 'percentage' | 'fixed' | 'nights';

  @ApiProperty({ description: 'Discount value' })
  @IsNumber()
  discountValue: number;

  @ApiProperty({ description: 'Promotion start date' })
  @IsDateString()
  startDate: string;

  @ApiProperty({ description: 'Promotion end date' })
  @IsDateString()
  endDate: string;

  @ApiProperty({ description: 'Minimum nights required', required: false })
  @IsOptional()
  @IsNumber()
  minNights?: number;

  @ApiProperty({ description: 'Maximum nights allowed', required: false })
  @IsOptional()
  @IsNumber()
  maxNights?: number;

  @ApiProperty({ description: 'Room types this promotion applies to', required: false })
  @IsOptional()
  @IsArray()
  @IsUUID(undefined, { each: true })
  applicableRoomTypes?: string[];
}

// Update promotion request DTO
export class UpdatePromotionRequestDto extends PricingRequestBaseDto {
  @ApiProperty({ description: 'Updated promotion name', required: false })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({ description: 'Updated promotion description', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: 'Updated discount type', required: false })
  @IsOptional()
  @IsEnum(['percentage', 'fixed', 'nights'])
  discountType?: 'percentage' | 'fixed' | 'nights';

  @ApiProperty({ description: 'Updated discount value', required: false })
  @IsOptional()
  @IsNumber()
  discountValue?: number;

  @ApiProperty({ description: 'Updated start date', required: false })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiProperty({ description: 'Updated end date', required: false })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiProperty({ description: 'Updated minimum nights', required: false })
  @IsOptional()
  @IsNumber()
  minNights?: number;

  @ApiProperty({ description: 'Updated maximum nights', required: false })
  @IsOptional()
  @IsNumber()
  maxNights?: number;

  @ApiProperty({ description: 'Updated applicable room types', required: false })
  @IsOptional()
  @IsArray()
  @IsUUID(undefined, { each: true })
  applicableRoomTypes?: string[];

  @ApiProperty({ description: 'Updated promotion status', required: false })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

// Validate promotion request DTO
export class ValidatePromotionRequestDto extends PricingRequestBaseDto {
  @ApiProperty({ description: 'Promotion code to validate' })
  @IsString()
  promotionCode: string;

  @ApiProperty({ description: 'Room type ID for validation' })
  @IsUUID()
  roomTypeId: string;

  @ApiProperty({ description: 'Check-in date' })
  @IsDateString()
  checkIn: string;

  @ApiProperty({ description: 'Check-out date' })
  @IsDateString()
  checkOut: string;

  @ApiProperty({ description: 'Number of guests', required: false })
  @IsOptional()
  @IsNumber()
  guests?: number;
}

// Room Type Base Rate Request DTOs
export class UpsertRoomTypeBaseRateRequestDto {
  @ApiProperty({ description: 'Base rate price', required: false })
  @IsOptional()
  @IsNumber()
  @Min(0)
  baseRate?: number;

  @ApiProperty({ description: 'Weekday rate (Mon-Thu)', required: false })
  @IsOptional()
  @IsNumber()
  @Min(0)
  weekdayRate?: number;

  @ApiProperty({ description: 'Weekend rate (Fri-Sun)', required: false })
  @IsOptional()
  @IsNumber()
  @Min(0)
  weekendRate?: number;

  @ApiProperty({ description: 'Enable weekday/weekend pricing', required: false, default: false })
  @IsOptional()
  @IsBoolean()
  useWeekdayWeekend?: boolean;

  @ApiProperty({ description: 'Hourly rate for hourly bookings', required: false })
  @IsOptional()
  @IsNumber()
  @Min(0)
  hourlyRate?: number;

  @ApiProperty({ description: 'Currency code', required: false, default: 'VND' })
  @IsOptional()
  @IsString()
  currency?: string;

  @ApiProperty({ description: 'Whether this rate is active', required: false, default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class RoomTypeBaseRateItemDto {
  @ApiProperty({ description: 'Room type ID' })
  @IsUUID()
  roomTypeId: string;

  @ApiProperty({ description: 'Base rate price' })
  @IsNumber()
  @Min(0)
  baseRate: number;

  @ApiProperty({ description: 'Currency code', required: false })
  @IsOptional()
  @IsString()
  currency?: string;
}

export class BulkUpsertRoomTypeBaseRatesRequestDto {
  @ApiProperty({ type: [RoomTypeBaseRateItemDto], description: 'Array of room type base rates to upsert' })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RoomTypeBaseRateItemDto)
  rates: RoomTypeBaseRateItemDto[];
}