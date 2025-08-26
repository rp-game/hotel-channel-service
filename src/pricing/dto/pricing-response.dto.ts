import { ApiProperty } from '@nestjs/swagger';

export class PricingBaseResponseDto {
  @ApiProperty({ description: 'Response status' })
  status: string;

  @ApiProperty({ description: 'Response message' })
  message: string;
}

export class RoomRateResponseDto {
  @ApiProperty({ description: 'Rate ID' })
  id: string;

  @ApiProperty({ description: 'Room type ID' })
  roomTypeId: string;

  @ApiProperty({ description: 'Room type name' })
  roomTypeName: string;

  @ApiProperty({ description: 'Base rate' })
  baseRate: number;

  @ApiProperty({ description: 'Discounted rate' })
  discountedRate?: number;

  @ApiProperty({ description: 'Currency' })
  currency: string;

  @ApiProperty({ description: 'Date' })
  date: string;

  @ApiProperty({ description: 'Available rooms' })
  availableRooms: number;

  @ApiProperty({ description: 'Rate restrictions' })
  restrictions: {
    minStay?: number;
    maxStay?: number;
    closedToArrival?: boolean;
    closedToDeparture?: boolean;
    stopSell?: boolean;
  };
}

export class GetRatesResponseDto extends PricingBaseResponseDto {
  @ApiProperty({ type: [RoomRateResponseDto], description: 'Room rates data' })
  data: RoomRateResponseDto[];

  @ApiProperty({ description: 'Total count' })
  totalCount: number;

  @ApiProperty({ description: 'Current page' })
  currentPage: number;

  @ApiProperty({ description: 'Items per page' })
  limit: number;
}

export class CalculatedRateResponseDto extends PricingBaseResponseDto {
  @ApiProperty({ description: 'Calculated rate data' })
  data: {
    roomTypeId: string;
    baseRate: number;
    totalRate: number;
    taxes: number;
    fees: number;
    discounts: Array<{
      type: string;
      amount: number;
      description: string;
    }>;
    breakdown: {
      roomRate: number;
      serviceFees: number;
      taxes: Array<{
        name: string;
        rate: number;
        amount: number;
      }>;
    };
    currency: string;
    checkIn: string;
    checkOut: string;
    nights: number;
  };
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

export class GetPromotionsResponseDto extends PricingBaseResponseDto {
  @ApiProperty({ type: [PromotionResponseDto], description: 'List of promotions' })
  data: PromotionResponseDto[];

  @ApiProperty({ description: 'Total count' })
  totalCount: number;

  @ApiProperty({ description: 'Current page' })
  currentPage: number;

  @ApiProperty({ description: 'Items per page' })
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