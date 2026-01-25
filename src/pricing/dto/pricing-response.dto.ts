import { ApiProperty } from '@nestjs/swagger';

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

export class UpdateRateResponseDto {
  @ApiProperty({ type: RoomRateResponseDto, description: 'Updated rate data' })
  data: RoomRateResponseDto;
}

export class SyncRatesResponseDto {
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

export class RateDetailsResponseDto {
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

  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID' })
  hotelId: string;

  @ApiProperty({ description: 'Promotion name' })
  name: string;

  @ApiProperty({ description: 'Promotion code' })
  code: string;

  @ApiProperty({ description: 'Promotion description', required: false })
  description?: string;

  @ApiProperty({ description: 'Start date' })
  startDate: string;

  @ApiProperty({ description: 'End date' })
  endDate: string;

  @ApiProperty({ description: 'Discount type' })
  discountType: 'PERCENTAGE' | 'FIXED';

  @ApiProperty({ description: 'Discount value' })
  discountValue: number;

  @ApiProperty({ description: 'Applicable room types', required: false })
  applicableRoomTypes?: string[];

  @ApiProperty({ description: 'Applicable channels', required: false })
  applicableChannels?: string[];

  @ApiProperty({ description: 'Minimum stay requirement', required: false })
  minimumStay?: number;

  @ApiProperty({ description: 'Maximum stay requirement', required: false })
  maximumStay?: number;

  @ApiProperty({ description: 'Minimum advance booking days', required: false })
  minimumAdvanceBookingDays?: number;

  @ApiProperty({ description: 'Maximum advance booking days', required: false })
  maximumAdvanceBookingDays?: number;

  @ApiProperty({ description: 'Blackout dates', required: false, type: [String] })
  blackoutDates?: string[];

  @ApiProperty({ description: 'Usage limit' })
  usageLimit: number;

  @ApiProperty({ description: 'Current usage count' })
  usageCount: number;

  @ApiProperty({ description: 'Promotion conditions', required: false })
  conditions?: {
    minNights?: number;
    minGuests?: number;
    roomTypes?: string[];
    channels?: string[];
  };

  @ApiProperty({ description: 'Whether promotion is active' })
  isActive: boolean;

  @ApiProperty({ description: 'Promotion status' })
  status: 'ACTIVE' | 'INACTIVE' | 'EXPIRED' | 'UPCOMING';

  @ApiProperty({ description: 'Created timestamp' })
  createdAt: string;

  @ApiProperty({ description: 'Updated timestamp' })
  updatedAt: string;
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

// PromotionDetailsResponseDto is directly the promotion object (not wrapped in data)
export class PromotionDetailsResponseDto extends PromotionResponseDto {}

export class ValidatePromotionResponseDto {
  @ApiProperty({ description: 'Whether the promotion is valid' })
  isValid: boolean;

  @ApiProperty({ description: 'Promotion ID if valid', required: false })
  promotionId?: string;

  @ApiProperty({ description: 'Promotion code' })
  promoCode: string;

  @ApiProperty({ description: 'Discount type if valid', required: false })
  discountType?: 'PERCENTAGE' | 'FIXED_AMOUNT';

  @ApiProperty({ description: 'Discount value if valid', required: false })
  discountValue?: number;

  @ApiProperty({ description: 'Calculated discount amount if valid', required: false })
  discountAmount?: number;

  @ApiProperty({ description: 'Original amount before discount' })
  originalAmount: number;

  @ApiProperty({ description: 'Final amount after discount if valid', required: false })
  finalAmount?: number;

  @ApiProperty({ description: 'Currency code' })
  currency: string;

  @ApiProperty({ description: 'Promotion restrictions if valid', required: false })
  restrictions?: {
    minStay?: number;
    minAmount?: number;
    validDates?: string[];
    applicableRoomTypes?: string[];
  };

  @ApiProperty({ description: 'Error message if invalid', required: false })
  errorMessage?: string;

  @ApiProperty({ description: 'Error code if invalid', required: false })
  errorCode?: string;
}

export class CreateRateResponseDto {
  @ApiProperty({ type: RoomRateResponseDto, description: 'Created rate data' })
  data: RoomRateResponseDto;
}

export class BulkRatesResponseDto {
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

export class CreatePromotionResponseDto extends PromotionResponseDto {}

export class UpdatePromotionResponseDto extends PromotionResponseDto {}

export class DeletePromotionResponseDto {
  @ApiProperty({ description: 'Deletion success status' })
  success: boolean;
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