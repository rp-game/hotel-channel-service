import { ApiProperty } from '@nestjs/swagger';

export class PricingBaseResponseDto {
  @ApiProperty({ description: 'Response status' })
  status: string;

  @ApiProperty({ description: 'Response message' })
  message: string;
}

export class RateDetailsDto {
  @ApiProperty({ description: 'Weekday rate' })
  weekdayRate: number;

  @ApiProperty({ description: 'Weekend rate' })
  weekendRate: number;

  @ApiProperty({ description: 'Extra person charge' })
  extraPersonCharge: number;
}

export class RoomRateResponseDto {
  @ApiProperty({ description: 'Rate ID (null if no base rate configured)', nullable: true })
  id: string | null;

  @ApiProperty({ description: 'Room type ID' })
  roomTypeId: string;

  @ApiProperty({ description: 'Room type name from inventory service' })
  roomTypeName: string;

  @ApiProperty({ description: 'Base rate price' })
  baseRate: number;

  @ApiProperty({ description: 'Current calculated rate' })
  currentRate: number;

  @ApiProperty({ description: 'Currency code (e.g., VND, USD)' })
  currency: string;

  @ApiProperty({ description: 'Number of available rooms' })
  availableRooms: number;

  @ApiProperty({ description: 'Detailed rate breakdown', type: RateDetailsDto })
  rateDetails: RateDetailsDto;
}

export class GetRatesResponseDto {
  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID' })
  hotelId: string;

  @ApiProperty({ type: [RoomRateResponseDto], description: 'List of room types with their rates' })
  roomTypes: RoomRateResponseDto[];
}

export class CalculatedRateResponseDto {
  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID' })
  hotelId: string;

  @ApiProperty({ description: 'Room type ID' })
  roomTypeId: string;

  @ApiProperty({ description: 'Check-in date' })
  checkIn: string;

  @ApiProperty({ description: 'Check-out date' })
  checkOut: string;

  @ApiProperty({ description: 'Number of guests' })
  guests: number;

  @ApiProperty({ description: 'Number of nights (for overnight bookings)' })
  nights: number;

  @ApiProperty({ description: 'Number of units (nights for overnight, hours for hourly)' })
  units: number;

  @ApiProperty({ description: 'Base rate per night/hour' })
  baseRate: number | string;

  @ApiProperty({ description: 'Final calculated rate' })
  calculatedRate: number;

  @ApiProperty({ description: 'Currency code' })
  currency: string;

  @ApiProperty({ description: 'Rate breakdown details' })
  breakdown: {
    baseAmount: number | string;
    seasonalAdjustment: number;
    occupancyAdjustment: number;
    lengthOfStayDiscount: number;
    promotionDiscount: number;
    yieldAdjustment: number;
    advanceBookingDiscount: number;
    lastMinuteDiscount: number;
    taxes: number;
  };

  @ApiProperty({ description: 'Adjustment details', isArray: true })
  adjustmentDetails: string[];
}

export class UpdateRateResponseDto extends PricingBaseResponseDto {
  @ApiProperty({ type: RoomRateResponseDto, description: 'Updated rate data' })
  data: RoomRateResponseDto;
}

export class SyncRatesResponseDto extends PricingBaseResponseDto {
  @ApiProperty({ description: 'Sync status data' })
  data: {
    success: boolean;
    syncedChannels: string[];
    failedChannels: string[];
    syncedRates: number;
    failedRates: number;
    errors: Array<{
      channel: string;
      error: string;
    }>;
    lastSyncDate: string;
  };
}

export class RateDetailsResponseDto extends PricingBaseResponseDto {
  @ApiProperty({ description: 'Rate details data' })
  data: {
    id: string;
    roomTypeId: string;
    roomTypeName: string;
    rateName: string;
    rateCode: string;
    baseRate: number;
    currency: string;
    rateType: string;
    validFrom: string;
    validTo: string;
    restrictions: {
      minStay?: number;
      maxStay?: number;
      advanceBooking?: number;
      closedDates?: string[];
    };
    channels: Array<{
      channelName: string;
      rate: number;
      commission: number;
      isActive: boolean;
    }>;
    modifiers: Array<{
      type: string;
      value: number;
      conditions: Record<string, any>;
    }>;
  };
}

export class PromotionResponseDto {
  @ApiProperty({ description: 'Promotion ID' })
  id: string;

  @ApiProperty({ description: 'Promotion code' })
  promoCode: string;

  @ApiProperty({ description: 'Promotion name' })
  name: string;

  @ApiProperty({ description: 'Promotion description' })
  description: string;

  @ApiProperty({ description: 'Discount type' })
  discountType: 'PERCENTAGE' | 'FIXED_AMOUNT';

  @ApiProperty({ description: 'Discount value' })
  discountValue: number;

  @ApiProperty({ description: 'Valid from date' })
  validFrom: string;

  @ApiProperty({ description: 'Valid to date' })
  validTo: string;

  @ApiProperty({ description: 'Minimum stay requirement' })
  minStay?: number;

  @ApiProperty({ description: 'Minimum booking amount' })
  minAmount?: number;

  @ApiProperty({ description: 'Maximum discount amount' })
  maxDiscount?: number;

  @ApiProperty({ description: 'Applicable room types' })
  roomTypes?: string[];

  @ApiProperty({ description: 'Promotion status' })
  status: 'ACTIVE' | 'INACTIVE' | 'EXPIRED';

  @ApiProperty({ description: 'Usage count' })
  usageCount: number;

  @ApiProperty({ description: 'Usage limit' })
  usageLimit?: number;
}

export class GetPromotionsResponseDto {
  @ApiProperty({ type: [PromotionResponseDto], description: 'List of promotions' })
  data: PromotionResponseDto[];

  @ApiProperty({ description: 'Total number of promotions' })
  total: number;

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Number of items per page' })
  limit: number;
}

export class PromotionDetailsResponseDto extends PricingBaseResponseDto {
  @ApiProperty({ type: PromotionResponseDto, description: 'Promotion details' })
  data: PromotionResponseDto;
}

export class ValidatePromotionResponseDto extends PricingBaseResponseDto {
  @ApiProperty({ description: 'Validation result and discount data' })
  data: {
    isValid: boolean;
    promotionId?: string;
    promoCode: string;
    discountType?: 'PERCENTAGE' | 'FIXED_AMOUNT';
    discountValue?: number;
    discountAmount?: number;
    originalAmount: number;
    finalAmount?: number;
    currency: string;
    restrictions?: {
      minStay?: number;
      minAmount?: number;
      validDates?: string[];
      applicableRoomTypes?: string[];
    };
    errorMessage?: string;
    errorCode?: string;
  };
}

export class CreateRateResponseDto extends PricingBaseResponseDto {
  @ApiProperty({ type: RoomRateResponseDto, description: 'Created rate data' })
  data: RoomRateResponseDto;
}

export class BulkRatesResponseDto extends PricingBaseResponseDto {
  @ApiProperty({ description: 'Bulk operation results' })
  data: {
    successful: number;
    failed: number;
    errors: Array<{
      index: number;
      error: string;
    }>;
    createdRates: RoomRateResponseDto[];
  };
}

export class CreatePromotionResponseDto extends PricingBaseResponseDto {
  @ApiProperty({ type: PromotionResponseDto, description: 'Created promotion data' })
  data: PromotionResponseDto;
}

export class UpdatePromotionResponseDto extends PricingBaseResponseDto {
  @ApiProperty({ type: PromotionResponseDto, description: 'Updated promotion data' })
  data: PromotionResponseDto;
}

export class DeletePromotionResponseDto extends PricingBaseResponseDto {
  @ApiProperty({ description: 'Deletion confirmation' })
  data: {
    deleted: boolean;
    promotionId: string;
  };
}

// Room Type Base Rates DTOs
export class RoomTypeBaseRateDto {
  @ApiProperty({ description: 'Room type base rate ID' })
  id: string;

  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID' })
  hotelId: string;

  @ApiProperty({ description: 'Room type ID' })
  roomTypeId: string;

  @ApiProperty({ description: 'Base rate price' })
  baseRate: number;

  @ApiProperty({ description: 'Weekday rate price', required: false, nullable: true })
  weekdayRate?: number;

  @ApiProperty({ description: 'Weekend rate price', required: false, nullable: true })
  weekendRate?: number;

  @ApiProperty({ description: 'Hourly rate price', required: false, nullable: true })
  hourlyRate?: number;

  @ApiProperty({ description: 'Whether to use separate weekday/weekend rates' })
  useWeekdayWeekend: boolean;

  @ApiProperty({ description: 'Currency code', example: 'VND' })
  currency: string;

  @ApiProperty({ description: 'Whether this rate is active' })
  isActive: boolean;

  @ApiProperty({ description: 'Created timestamp' })
  createdAt: string;

  @ApiProperty({ description: 'Updated timestamp' })
  updatedAt: string;
}

export class GetRoomTypeBaseRatesResponseDto {
  @ApiProperty({ type: [RoomTypeBaseRateDto], description: 'List of room type base rates' })
  data: RoomTypeBaseRateDto[];
}

export class UpsertRoomTypeBaseRateResponseDto {
  @ApiProperty({ type: RoomTypeBaseRateDto, description: 'Upserted room type base rate' })
  data: RoomTypeBaseRateDto;
}

export class BulkUpsertRoomTypeBaseRatesResponseDto {
  @ApiProperty({ type: [RoomTypeBaseRateDto], description: 'Upserted room type base rates' })
  data: RoomTypeBaseRateDto[];
}