import { Injectable, Logger, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom, timeout, catchError, throwError } from 'rxjs';

// NATS Response type
interface NatsResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    vi: string;
    en: string;
  };
}

// Pagination response interface
export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

// Promotion related interfaces
export interface PromotionDto {
  id: string;
  code: string;
  name: string;
  description: string;
  discountType: 'PERCENTAGE' | 'FIXED_AMOUNT';
  discountValue: number;
  validFrom: string;
  validTo: string;
  minStay?: number;
  maxStay?: number;
  advanceBookingDays?: number;
  roomTypeIds: string[];
  maxUses: number;
  currentUses: number;
  isActive: boolean;
  createdAt: string;
}

// Query interfaces  
export interface GetPromotionsQuery {
  tenantId?: string;
  hotelId?: string;
  roomTypeId?: string;
  checkIn?: string;
  checkOut?: string;
  promoCode?: string;
  status?: string;
  page?: number;
  limit?: number;
}

interface GetPromotionByIdQuery {
  id: string;
  tenantId: string;
}

interface CreatePromotionRequest {
  tenantId: string;
  hotelId: string;
  name: string;
  code: string;
  description?: string;
  discountType: 'percentage' | 'fixed' | 'nights';
  discountValue: number;
  startDate: string;
  endDate: string;
  minNights?: number;
  maxNights?: number;
  applicableRoomTypes?: string[];
  isActive?: boolean;
}

interface UpdatePromotionRequest {
  tenantId: string;
  name?: string;
  description?: string;
  discountType?: 'percentage' | 'fixed' | 'nights';
  discountValue?: number;
  startDate?: string;
  endDate?: string;
  isActive?: boolean;
}

interface ValidatePromotionRequest {
  tenantId: string;
  hotelId: string;
  promotionCode: string;
  roomTypeId: string;
  checkIn: string;
  checkOut: string;
  totalAmount?: number;
}

export interface ValidatePromotionResponse {
  isValid: boolean;
  promotion?: {
    id: string;
    name: string;
    discountType: string;
    discountValue: number;
    calculatedDiscount: number;
  };
  error?: string;
}

// Rate related interfaces
interface RateDto {
  id: string;
  hotelId: string;
  roomTypeId: string;
  baseRate: number;
  currency: string;
  validFrom: Date;
  validTo: Date;
  restrictions?: any;
}

interface RateQueryDto {
  tenantId: string;
  hotelId: string;
  roomTypeId?: string;
  checkIn?: string;
  checkOut?: string;
  guests?: number;
  channel?: string;
  page?: number;
  limit?: number;
}

interface CalculateRateRequestDto {
  tenantId: string;
  hotelId: string;
  roomTypeId: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  childCount?: number;
  channel?: string;
  promoCode?: string;
  corporateId?: string;
  loyaltyId?: string;
  customerType?: string;
}

interface UpdateRateRequestDto {
  tenantId: string;
  hotelId: string;
  baseRate: number;
  startDate?: string;
  endDate?: string;
}

interface SyncRatesRequestDto {
  tenantId: string;
  hotelId: string;
  roomTypeIds?: string[];
  source?: string;
  forceSync?: boolean;
}

interface CreateRateRequestDto {
  tenantId: string;
  hotelId: string;
  roomTypeId: string;
  baseRate: number;
  startDate?: string;
  endDate?: string;
  isActive?: boolean;
}

interface BulkCreateRatesRequestDto {
  tenantId: string;
  hotelId: string;
  rates: CreateRateRequestDto[];
}

interface BulkUpdateRatesRequestDto {
  tenantId: string;
  hotelId: string;
  updates: Array<{
    id: string;
    data: UpdateRateRequestDto;
  }>;
}

export interface RateResponse {
  id: string;
  hotelId: string;
  roomTypeId: string;
  baseRate: number;
  currency: string;
  validFrom: Date;
  validTo: Date;
  restrictions?: any;
}

interface CalculateRateDto {
  hotelId: string;
  roomTypeId: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  channel?: string;
  modifiers?: any[];
}

interface CalculatedRateResponse {
  baseRate: number;
  totalRate: number;
  breakdown: any;
  currency: string;
  taxes: any;
}

@Injectable()
export class PricingService {
  private readonly logger = new Logger(PricingService.name);

  constructor(
    @Inject('PRICING_SERVICE') private readonly pricingClient: ClientProxy,
  ) {}

  private handleNatsError(error: any) {
    this.logger.error(`NATS request failed: ${error.message}`, error.stack);
    return throwError(() => error);
  }

  /**
   * Get room rates based on criteria
   */
  async getRates(tenantId: string, query: RateQueryDto): Promise<NatsResponse<RateResponse[]>> {
    this.logger.log(`Getting rates for tenant ${tenantId} via NATS`);
    
    try {
      return await firstValueFrom(
        this.pricingClient.send<NatsResponse<RateResponse[]>, RateQueryDto>('pricing.rates.get', query).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this))
        )
      );
    } catch (error) {
      this.logger.error(`Error getting rates: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Calculate real-time rates based on input parameters
   */
  async calculateRate(tenantId: string, calculateRateDto: any) {
    this.logger.log(`Calculating rates for tenant ${tenantId}`);
    
    
    try {
      const response = await firstValueFrom(
        this.pricingClient.send<any, any>('pricing.rates.calculate', { tenantId, ...calculateRateDto }).pipe(timeout(10000), catchError(this.handleNatsError.bind(this))),
      );
      return response.data;
    } catch (error) {
      this.logger.error(`Error calculating rates: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Update room rates
   */
  async updateRate(tenantId: string, updateRateDto: any) {
    this.logger.log(`Updating rates for tenant ${tenantId}`);
    
    
    try {
      const response = await firstValueFrom(
        this.pricingClient.send<any, any>('pricing.rates.update', { tenantId, ...updateRateDto }).pipe(timeout(10000), catchError(this.handleNatsError.bind(this))),
      );
      return response.data;
    } catch (error) {
      this.logger.error(`Error updating rates: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Synchronize rates with OTA channels
   */
  async syncRates(tenantId: string, syncRatesDto: any) {
    this.logger.log(`Syncing rates for tenant ${tenantId}`);
    
    
    try {
      const response = await firstValueFrom(
        this.pricingClient.send<any, any>('pricing.rates.sync', { tenantId, ...syncRatesDto }).pipe(timeout(10000), catchError(this.handleNatsError.bind(this))),
      );
      return response.data;
    } catch (error) {
      this.logger.error(`Error syncing rates: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Get available promotions based on criteria
   */
  async getPromotions(tenantId: string, query: GetPromotionsQuery): Promise<NatsResponse<PaginatedResponse<PromotionDto>>> {
    this.logger.log(`Getting promotions for tenant ${tenantId} with query: ${JSON.stringify(query)}`);
    
    const { hotelId, roomTypeId, checkIn, checkOut, promoCode, status, page, limit } = query;
    
    const queryData: GetPromotionsQuery = {
      tenantId,
      hotelId,
      roomTypeId,
      checkIn,
      checkOut,
      promoCode,
      status,
      page,
      limit
    };
    
    try {
      const response = await firstValueFrom(
        this.pricingClient.send<NatsResponse<PaginatedResponse<PromotionDto>>, GetPromotionsQuery>('pricing.promotions.get', queryData)
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response;
    } catch (error) {
      this.logger.error(`Error getting promotions: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Get promotion by ID
   */
  async getPromotionById(tenantId: string, id: string): Promise<NatsResponse<PromotionDto>> {
    this.logger.log(`Getting promotion ${id} for tenant ${tenantId}`);
    
    const queryData: GetPromotionByIdQuery = { id, tenantId };
    
    try {
      const response = await firstValueFrom(
        this.pricingClient.send<NatsResponse<PromotionDto>, GetPromotionByIdQuery>('pricing.promotions.findOne', queryData)
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response;
    } catch (error) {
      this.logger.error(`Error getting promotion: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Create a new promotion
   */
  async createPromotion(tenantId: string, createPromotionDto: CreatePromotionRequest): Promise<NatsResponse<PromotionDto>> {
    this.logger.log(`Creating promotion for tenant ${tenantId}`);
    
    const requestData = { ...createPromotionDto, tenantId };
    
    try {
      const response = await firstValueFrom(
        this.pricingClient.send<NatsResponse<PromotionDto>, CreatePromotionRequest>('pricing.promotions.create', requestData)
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response;
    } catch (error) {
      this.logger.error(`Error creating promotion: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Update a promotion
   */
  async updatePromotion(tenantId: string, id: string, updatePromotionDto: UpdatePromotionRequest): Promise<NatsResponse<PromotionDto>> {
    this.logger.log(`Updating promotion ${id} for tenant ${tenantId}`);
    
    const requestData = { id, ...updatePromotionDto, tenantId };
    
    try {
      const response = await firstValueFrom(
        this.pricingClient.send<NatsResponse<PromotionDto>, UpdatePromotionRequest & { id: string }>('pricing.promotions.update', requestData)
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response;
    } catch (error) {
      this.logger.error(`Error updating promotion: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Delete (deactivate) a promotion
   */
  async deletePromotion(tenantId: string, id: string): Promise<NatsResponse<{ success: boolean }>> {
    this.logger.log(`Deleting promotion ${id} for tenant ${tenantId}`);
    
    const requestData = { tenantId, id };
    
    try {
      const response = await firstValueFrom(
        this.pricingClient.send<NatsResponse<{ success: boolean }>, { tenantId: string; id: string }>('pricing.promotions.delete', requestData)
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response;
    } catch (error) {
      this.logger.error(`Error deleting promotion: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Validate a promotion code
   */
  async validatePromotion(tenantId: string, validatePromotionDto: ValidatePromotionRequest): Promise<NatsResponse<ValidatePromotionResponse>> {
    this.logger.log(`Validating promotion for tenant ${tenantId}`);
    
    const requestData = { ...validatePromotionDto, tenantId };
    
    try {
      const response = await firstValueFrom(
        this.pricingClient.send<NatsResponse<ValidatePromotionResponse>, ValidatePromotionRequest>('pricing.promotions.validate', requestData)
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response;
    } catch (error) {
      this.logger.error(`Error validating promotion: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Get specific rate by ID
   */
  async getRateById(tenantId: string, id: string) {
    this.logger.log(`Getting rate ${id} for tenant ${tenantId}`);
    
    try {
      const response = await firstValueFrom(this.pricingClient.send<any, any>('pricing.rates.findOne', { id, tenantId }).pipe(timeout(10000), catchError(this.handleNatsError.bind(this))));
      return response.data;
    } catch (error) {
      this.logger.error(`Error getting rate: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Create a new rate
   */
  async createRate(tenantId: string, createRateDto: any) {
    this.logger.log(`Creating rate for tenant ${tenantId}`);
    
    try {
      const response = await firstValueFrom(
        this.pricingClient.send<any, any>('pricing.rates.create', { tenantId, ...createRateDto }).pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response.data;
    } catch (error) {
      this.logger.error(`Error creating rate: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Update specific rate by ID
   */
  async updateRateById(tenantId: string, id: string, updateRateDto: any) {
    this.logger.log(`Updating rate ${id} for tenant ${tenantId}`);
    
    try {
      const response = await firstValueFrom(
        this.pricingClient.send<any, any>('pricing.rates.update', { tenantId, ...updateRateDto }).pipe(timeout(10000), catchError(this.handleNatsError.bind(this))),
      );
      return response.data;
    } catch (error) {
      this.logger.error(`Error updating rate: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Delete specific rate by ID
   */
  async deleteRate(tenantId: string, id: string) {
    this.logger.log(`Deleting rate ${id} for tenant ${tenantId}`);
    
    try {
      const response = await firstValueFrom(this.pricingClient.send<any, any>('pricing.rates.delete', { tenantId, id }).pipe(timeout(10000), catchError(this.handleNatsError.bind(this))));
      return response.data;
    } catch (error) {
      this.logger.error(`Error deleting rate: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Get rates for specific room type
   */
  async getRatesByRoomType(tenantId: string, roomTypeId: string, query: any) {
    this.logger.log(`Getting rates for room type ${roomTypeId}, tenant ${tenantId}`);
    
    const { hotelId, checkIn, checkOut } = query;
    
    const queryData = {
      tenantId,
      hotelId,
      roomTypeId,
      checkIn,
      checkOut
    };
    
    try {
      const response = await firstValueFrom(this.pricingClient.send<any, any>('pricing.rates.get', queryData).pipe(timeout(10000), catchError(this.handleNatsError.bind(this))));
      return response.data;
    } catch (error) {
      this.logger.error(`Error getting rates by room type: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Create multiple rates in bulk
   */
  async createBulkRates(tenantId: string, bulkCreateDto: any) {
    this.logger.log(`Creating bulk rates for tenant ${tenantId}`);
    
    try {
      const response = await firstValueFrom(
        this.pricingClient.send<any, any>('pricing.rates.bulk.create', { tenantId, ...bulkCreateDto }).pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response.data;
    } catch (error) {
      this.logger.error(`Error creating bulk rates: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Update multiple rates in bulk
   */
  async updateBulkRates(tenantId: string, bulkUpdateDto: any) {
    this.logger.log(`Updating bulk rates for tenant ${tenantId}`);

    try {
      const response = await firstValueFrom(
        this.pricingClient.send<any, any>('pricing.rates.bulk.update', { tenantId, ...bulkUpdateDto }).pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response.data;
    } catch (error) {
      this.logger.error(`Error updating bulk rates: ${error.message}`, error.stack);
      throw error;
    }
  }

  // ==================== Room Type Base Rates Methods ====================

  /**
   * Get all room type base rates
   */
  async getRoomTypeBaseRates(tenantId: string, hotelId: string) {
    this.logger.log(`Getting room type base rates for hotel ${hotelId}`);

    try {
      return await firstValueFrom(
        this.pricingClient.send('pricing.room-type-base-rates.findAll', { tenantId, hotelId })
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
    } catch (error) {
      this.logger.error(`Error getting room type base rates: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Upsert room type base rate
   */
  async upsertRoomTypeBaseRate(
    tenantId: string,
    hotelId: string,
    roomTypeId: string,
    upsertDto: any,
  ) {
    this.logger.log(`Upserting room type base rate for room type ${roomTypeId}`);

    try {
      return await firstValueFrom(
        this.pricingClient.send('pricing.room-type-base-rates.upsert', {
          tenantId,
          hotelId,
          roomTypeId,
          ...upsertDto,
        }).pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
    } catch (error) {
      this.logger.error(`Error upserting room type base rate: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Bulk upsert room type base rates
   */
  async bulkUpsertRoomTypeBaseRates(
    tenantId: string,
    hotelId: string,
    rates: Array<{ roomTypeId: string; baseRate: number; currency?: string }>,
  ) {
    this.logger.log(`Bulk upserting ${rates.length} room type base rates`);

    try {
      return await firstValueFrom(
        this.pricingClient.send('pricing.room-type-base-rates.bulkUpsert', {
          tenantId,
          hotelId,
          rates,
        }).pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
    } catch (error) {
      this.logger.error(`Error bulk upserting room type base rates: ${error.message}`, error.stack);
      throw error;
    }
  }


  async deleteRoomTypeBaseRate(tenantId: string, hotelId: string, roomTypeId: string) {
    this.logger.log(`Deleting room type base rate for roomType: ${roomTypeId}`);

    return await firstValueFrom(
      this.pricingClient.send('pricing.room-type-base-rates.remove', {
        tenantId,
        hotelId,
        roomTypeId,
      })
    );
  }
}
