import { Injectable, Logger, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom, timeout, catchError, throwError } from 'rxjs';
import {
  // Rates contracts
  GetRatesRequest,
  GetRatesNatsResponse,
  CalculateRateRequest,
  CalculateRateNatsResponse,
  UpdateRateRequest,
  UpdateRateNatsResponse,
  SyncRatesRequest,
  SyncRatesNatsResponse,
  GetRateByIdRequest,
  GetRateByIdNatsResponse,
  CreateRateRequest,
  CreateRateNatsResponse,
  UpdateRateByIdRequest,
  UpdateRateByIdNatsResponse,
  DeleteRateRequest,
  DeleteRateNatsResponse,
  GetRatesByRoomTypeRequest,
  GetRatesByRoomTypeNatsResponse,
  BulkCreateRatesRequest,
  BulkCreateRatesNatsResponse,
  BulkUpdateRatesRequest,
  BulkUpdateRatesNatsResponse,
  // Promotions contracts
  GetPromotionsRequest,
  GetPromotionsNatsResponse,
  Promotion,
  GetPromotionsResponse,
  CreatePromotionRequest,
  UpdatePromotionRequest,
  ValidatePromotionRequest,
  ValidatePromotionResponse,
  DeletePromotionResponse,
  // Room Type Base Rates contracts
  FindAllRoomTypeBaseRatesRequest,
  FindAllRoomTypeBaseRatesNatsResponse,
  UpsertRoomTypeBaseRateRequest,
  UpsertRoomTypeBaseRateNatsResponse,
  BulkUpsertRoomTypeBaseRatesRequest,
  BulkUpsertRoomTypeBaseRatesNatsResponse,
  RemoveRoomTypeBaseRateRequest,
  RemoveRoomTypeBaseRateNatsResponse,
  // Date-Specific Rates contracts
  FindAllDateRatesRequest,
  FindAllDateRatesNatsResponse,
  FindDateRateByIdRequest,
  FindDateRateByIdNatsResponse,
  FindDateRateCalendarRequest,
  FindDateRateCalendarNatsResponse,
  CreateSpecificDateRateRequest,
  CreateSpecificDateRateNatsResponse,
  BulkCreateSpecificDateRatesRequest,
  BulkCreateSpecificDateRatesNatsResponse,
  UpdateDateRateRequest,
  UpdateDateRateNatsResponse,
  DeleteDateRateRequest,
  DeleteDateRateNatsResponse,
  // Extra Person Charges contracts
  FindAllExtraPersonChargesRequest,
  FindAllExtraPersonChargesNatsResponse,
  FindExtraPersonChargeByIdRequest,
  FindExtraPersonChargeByIdNatsResponse,
  CreateExtraPersonChargeRequest,
  CreateExtraPersonChargeNatsResponse,
  UpdateExtraPersonChargeRequest,
  UpdateExtraPersonChargeNatsResponse,
  DeleteExtraPersonChargeRequest,
  DeleteExtraPersonChargeNatsResponse,
  // Meal Plan Rates contracts
  FindAllMealPlanRatesRequest,
  FindAllMealPlanRatesNatsResponse,
  FindMealPlanRateByIdRequest,
  FindMealPlanRateByIdNatsResponse,
  CreateMealPlanRateRequest,
  CreateMealPlanRateNatsResponse,
  UpdateMealPlanRateRequest,
  UpdateMealPlanRateNatsResponse,
  DeleteMealPlanRateRequest,
  DeleteMealPlanRateNatsResponse,
  // LOS Discounts contracts
  FindAllLosDiscountsRequest,
  FindAllLosDiscountsNatsResponse,
  FindLosDiscountByIdRequest,
  FindLosDiscountByIdNatsResponse,
  CreateLosDiscountRequest,
  CreateLosDiscountNatsResponse,
  UpdateLosDiscountRequest,
  UpdateLosDiscountNatsResponse,
  DeleteLosDiscountRequest,
  DeleteLosDiscountNatsResponse,
  // Channel Pricing contracts
  GetChannelRateMappingRequest,
  GetChannelRateMappingNatsResponse,
  GetChannelMappingsByRatePlanRequest,
  GetChannelMappingsByRatePlanNatsResponse,
  UpdateChannelPricingConfigRequest,
  UpdateChannelPricingConfigNatsResponse,
  ClearChannelPricingConfigRequest,
  ClearChannelPricingConfigNatsResponse,
} from '@hotel/contracts/pricing';

// NATS Response type
interface NatsResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    vi: string;
    en: string;
  };
}

// Note: Promotion types are now imported from @hotel/contracts/pricing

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

// Local interfaces removed - using centralized contracts from @hotel/contracts/pricing

interface GetPromotionByIdQuery {
  id: string;
  tenantId: string;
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
    @Inject('INVENTORY_SERVICE') private readonly inventoryClient: ClientProxy,
  ) {}

  async getHotelTaxConfig(tenantId: string, hotelId: string): Promise<{ vatRate: number; serviceChargeRate: number } | undefined> {
    try {
      const response = await firstValueFrom(
        this.inventoryClient.send('hotels.findOne', { id: hotelId, tenantId }).pipe(timeout(5000)),
      );
      const taxConfig = response?.data?.operationSettings?.taxConfiguration;
      if (taxConfig?.vatRate != null && taxConfig?.serviceChargeRate != null) {
        return { vatRate: taxConfig.vatRate, serviceChargeRate: taxConfig.serviceChargeRate };
      }
    } catch {}
    return undefined;
  }

  private handleNatsError(error: any) {
    this.logger.error(`NATS request failed: ${error.message}`, error.stack);
    return throwError(() => error);
  }

  /**
   * Get room rates based on criteria
   */
  async getRates(tenantId: string, query: RateQueryDto): Promise<GetRatesNatsResponse> {
    this.logger.log(`Getting rates for tenant ${tenantId} via NATS`);

    try {
      return await firstValueFrom(
        this.pricingClient.send<GetRatesNatsResponse, GetRatesRequest>('pricing.rates.get', query).pipe(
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
    const payload = { tenantId, ...calculateRateDto };
    this.logger.log(`Sending to NATS pricing.rates.calculate with payload: ${JSON.stringify(payload)}`);

    try {
      const response = await firstValueFrom(
        this.pricingClient.send<CalculateRateNatsResponse, CalculateRateRequest>('pricing.rates.calculate', payload).pipe(timeout(10000), catchError(this.handleNatsError.bind(this))),
      );
      this.logger.log(`NATS Response received: ${JSON.stringify(response)}`);
      return response;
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
        this.pricingClient.send<UpdateRateNatsResponse, UpdateRateRequest>('pricing.rates.update', { tenantId, ...updateRateDto }).pipe(timeout(10000), catchError(this.handleNatsError.bind(this))),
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
        this.pricingClient.send<SyncRatesNatsResponse, SyncRatesRequest>('pricing.rates.sync', { tenantId, ...syncRatesDto }).pipe(timeout(10000), catchError(this.handleNatsError.bind(this))),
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
  async getPromotions(tenantId: string, query: GetPromotionsQuery): Promise<GetPromotionsNatsResponse> {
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
        this.pricingClient.send<GetPromotionsNatsResponse, GetPromotionsQuery>('pricing.promotions.get', queryData)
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
  async getPromotionById(tenantId: string, id: string): Promise<NatsResponse<Promotion>> {
    this.logger.log(`Getting promotion ${id} for tenant ${tenantId}`);

    const queryData: GetPromotionByIdQuery = { id, tenantId };

    try {
      const response = await firstValueFrom(
        this.pricingClient.send<NatsResponse<Promotion>, GetPromotionByIdQuery>('pricing.promotions.findOne', queryData)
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
  async createPromotion(tenantId: string, createPromotionDto: CreatePromotionRequest): Promise<NatsResponse<Promotion>> {
    this.logger.log(`Creating promotion for tenant ${tenantId}`);

    const requestData = { ...createPromotionDto, tenantId };

    try {
      const response = await firstValueFrom(
        this.pricingClient.send<NatsResponse<Promotion>, CreatePromotionRequest>('pricing.promotions.create', requestData)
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
  async updatePromotion(tenantId: string, id: string, updatePromotionDto: UpdatePromotionRequest): Promise<NatsResponse<Promotion>> {
    this.logger.log(`Updating promotion ${id} for tenant ${tenantId}`);

    // UpdatePromotionRequest already contains id and tenantId fields
    const requestData = { ...updatePromotionDto, id, tenantId };

    try {
      const response = await firstValueFrom(
        this.pricingClient.send<NatsResponse<Promotion>, UpdatePromotionRequest & { id: string }>('pricing.promotions.update', requestData)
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
  async deletePromotion(tenantId: string, id: string, performedBy?: string, performedByName?: string): Promise<NatsResponse<{ success: boolean }>> {
    this.logger.log(`Deleting promotion ${id} for tenant ${tenantId}`);

    const requestData = { tenantId, id, performedBy, performedByName };
    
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
   * Get promotion usage history
   */
  async getPromotionUsage(tenantId: string, promotionId: string, page?: number, limit?: number): Promise<NatsResponse<any>> {
    try {
      const response = await firstValueFrom(
        this.pricingClient.send('pricing.promotions.usage', { tenantId, promotionId, page, limit })
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response;
    } catch (error) {
      this.logger.error(`Error getting promotion usage: ${error.message}`, error.stack);
      throw error;
    }
  }

  async getPromotionAnalytics(req: any): Promise<any> {
    return firstValueFrom(this.pricingClient.send('pricing.promotions.analytics', req).pipe(timeout(10000), catchError(this.handleNatsError.bind(this))));
  }

  // ==================== VOUCHER METHODS ====================

  async createVoucher(req: any): Promise<any> {
    return firstValueFrom(this.pricingClient.send('pricing.vouchers.create', req).pipe(timeout(10000), catchError(this.handleNatsError.bind(this))));
  }

  async createVoucherBatch(req: any): Promise<any> {
    return firstValueFrom(this.pricingClient.send('pricing.vouchers.create_batch', req).pipe(timeout(30000), catchError(this.handleNatsError.bind(this))));
  }

  async getVouchers(req: any): Promise<any> {
    return firstValueFrom(this.pricingClient.send('pricing.vouchers.find_all', req).pipe(timeout(10000), catchError(this.handleNatsError.bind(this))));
  }

  async getVoucherById(req: any): Promise<any> {
    return firstValueFrom(this.pricingClient.send('pricing.vouchers.find_one', req).pipe(timeout(10000), catchError(this.handleNatsError.bind(this))));
  }

  async updateVoucher(req: any): Promise<any> {
    return firstValueFrom(this.pricingClient.send('pricing.vouchers.update', req).pipe(timeout(10000), catchError(this.handleNatsError.bind(this))));
  }

  async deleteVoucher(req: any): Promise<any> {
    return firstValueFrom(this.pricingClient.send('pricing.vouchers.delete', req).pipe(timeout(10000), catchError(this.handleNatsError.bind(this))));
  }

  async validateVoucher(req: any): Promise<any> {
    return firstValueFrom(this.pricingClient.send('pricing.vouchers.validate', req).pipe(timeout(10000), catchError(this.handleNatsError.bind(this))));
  }

  /**
   * Get specific rate by ID
   */
  async getRateById(tenantId: string, id: string) {
    this.logger.log(`Getting rate ${id} for tenant ${tenantId}`);

    try {
      const response = await firstValueFrom(this.pricingClient.send<GetRateByIdNatsResponse, GetRateByIdRequest>('pricing.rates.findOne', { id, tenantId }).pipe(timeout(10000), catchError(this.handleNatsError.bind(this))));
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
        this.pricingClient.send<CreateRateNatsResponse, CreateRateRequest>('pricing.rates.create', { tenantId, ...createRateDto }).pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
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
        this.pricingClient.send<UpdateRateByIdNatsResponse, UpdateRateByIdRequest>('pricing.rates.update', { tenantId, ...updateRateDto }).pipe(timeout(10000), catchError(this.handleNatsError.bind(this))),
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
      const response = await firstValueFrom(this.pricingClient.send<DeleteRateNatsResponse, DeleteRateRequest>('pricing.rates.delete', { tenantId, id }).pipe(timeout(10000), catchError(this.handleNatsError.bind(this))));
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
      const response = await firstValueFrom(this.pricingClient.send<GetRatesNatsResponse, GetRatesRequest>('pricing.rates.get', queryData).pipe(timeout(10000), catchError(this.handleNatsError.bind(this))));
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
        this.pricingClient.send<BulkCreateRatesNatsResponse, BulkCreateRatesRequest>('pricing.rates.bulk.create', { tenantId, ...bulkCreateDto }).pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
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
        this.pricingClient.send<BulkUpdateRatesNatsResponse, BulkUpdateRatesRequest>('pricing.rates.bulk.update', { tenantId, ...bulkUpdateDto }).pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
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
        this.pricingClient.send<FindAllRoomTypeBaseRatesNatsResponse, FindAllRoomTypeBaseRatesRequest>('pricing.room-type-base-rates.findAll', { tenantId, hotelId })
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
        this.pricingClient.send<UpsertRoomTypeBaseRateNatsResponse, UpsertRoomTypeBaseRateRequest>('pricing.room-type-base-rates.upsert', {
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
        this.pricingClient.send<BulkUpsertRoomTypeBaseRatesNatsResponse, BulkUpsertRoomTypeBaseRatesRequest>('pricing.room-type-base-rates.bulkUpsert', {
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
      this.pricingClient.send<RemoveRoomTypeBaseRateNatsResponse, RemoveRoomTypeBaseRateRequest>('pricing.room-type-base-rates.remove', {
        tenantId,
        hotelId,
        roomTypeId,
      })
    );
  }

  // ==================== Date-Specific Rates Methods ====================

  /**
   * Get all date-specific rates
   */
  async getDateRates(tenantId: string, hotelId: string, roomTypeId?: string) {
    this.logger.log(`Getting date-specific rates for hotel ${hotelId}`);

    try {
      return await firstValueFrom(
        this.pricingClient.send<FindAllDateRatesNatsResponse, FindAllDateRatesRequest>('pricing.date-rates.findAll', { tenantId, hotelId, roomTypeId })
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
    } catch (error) {
      this.logger.error(`Error getting date-specific rates: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Get date-specific rate by ID
   */
  async getDateRateById(tenantId: string, id: string) {
    this.logger.log(`Getting date-specific rate ${id}`);

    try {
      return await firstValueFrom(
        this.pricingClient.send<FindDateRateByIdNatsResponse, FindDateRateByIdRequest>('pricing.date-rates.findById', { id, tenantId })
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
    } catch (error) {
      this.logger.error(`Error getting date-specific rate: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Get calendar view of date-specific rates
   */
  async getDateRatesCalendar(
    tenantId: string,
    hotelId: string,
    roomTypeId: string,
    startDate: string,
    endDate: string,
  ) {
    this.logger.log(`Getting calendar for room type ${roomTypeId} from ${startDate} to ${endDate}`);

    try {
      return await firstValueFrom(
        this.pricingClient.send<FindDateRateCalendarNatsResponse, FindDateRateCalendarRequest>('pricing.date-rates.findCalendar', {
          tenantId,
          hotelId,
          roomTypeId,
          startDate,
          endDate,
        }).pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
    } catch (error) {
      this.logger.error(`Error getting calendar: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Create a date-specific rate
   */
  async createDateRate(createDto: any) {
    this.logger.log(`Creating date-specific rate for ${createDto.date}`);

    try {
      return await firstValueFrom(
        this.pricingClient.send<CreateSpecificDateRateNatsResponse, CreateSpecificDateRateRequest>('pricing.date-rates.create', createDto)
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
    } catch (error) {
      this.logger.error(`Error creating date-specific rate: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Bulk create date-specific rates
   */
  async bulkCreateDateRates(bulkCreateDto: any) {
    this.logger.log(`Bulk creating ${bulkCreateDto.rates.length} date-specific rates`);

    try {
      return await firstValueFrom(
        this.pricingClient.send<BulkCreateSpecificDateRatesNatsResponse, BulkCreateSpecificDateRatesRequest>('pricing.date-rates.bulkCreate', bulkCreateDto)
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
    } catch (error) {
      this.logger.error(`Error bulk creating date-specific rates: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Update a date-specific rate
   */
  async updateDateRate(tenantId: string, id: string, updateDto: any) {
    this.logger.log(`Updating date-specific rate ${id}`);

    try {
      return await firstValueFrom(
        this.pricingClient.send<UpdateDateRateNatsResponse, UpdateDateRateRequest>('pricing.date-rates.update', { id, tenantId, ...updateDto })
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
    } catch (error) {
      this.logger.error(`Error updating date-specific rate: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Delete a date-specific rate
   */
  async deleteDateRate(tenantId: string, id: string) {
    this.logger.log(`Deleting date-specific rate ${id}`);

    try {
      return await firstValueFrom(
        this.pricingClient.send<DeleteDateRateNatsResponse, DeleteDateRateRequest>('pricing.date-rates.delete', { id, tenantId })
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
    } catch (error) {
      this.logger.error(`Error deleting date-specific rate: ${error.message}`, error.stack);
      throw error;
    }
  }

  // ==================== Extra Person Charges Methods ====================

  /**
   * Get all extra person charges for a hotel
   */
  async getExtraPersonCharges(tenantId: string, hotelId: string) {
    this.logger.log(`Getting extra person charges for hotel ${hotelId}`);

    try {
      return await firstValueFrom(
        this.pricingClient.send<FindAllExtraPersonChargesNatsResponse, FindAllExtraPersonChargesRequest>('pricing.extra-person-charges.findAll', { tenantId, hotelId })
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
    } catch (error) {
      this.logger.error(`Error getting extra person charges: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Get extra person charge by ID
   */
  async getExtraPersonChargeById(tenantId: string, id: string) {
    this.logger.log(`Getting extra person charge ${id}`);

    try {
      return await firstValueFrom(
        this.pricingClient.send<FindExtraPersonChargeByIdNatsResponse, FindExtraPersonChargeByIdRequest>('pricing.extra-person-charges.findById', { id, tenantId })
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
    } catch (error) {
      this.logger.error(`Error getting extra person charge: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Create extra person charge configuration
   */
  async createExtraPersonCharge(createDto: any) {
    this.logger.log(`Creating extra person charge for room type ${createDto.roomTypeId}`);

    try {
      return await firstValueFrom(
        this.pricingClient.send<CreateExtraPersonChargeNatsResponse, CreateExtraPersonChargeRequest>('pricing.extra-person-charges.create', createDto)
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
    } catch (error) {
      this.logger.error(`Error creating extra person charge: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Update extra person charge configuration
   */
  async updateExtraPersonCharge(tenantId: string, id: string, updateDto: any) {
    this.logger.log(`Updating extra person charge ${id}`);

    try {
      return await firstValueFrom(
        this.pricingClient.send<UpdateExtraPersonChargeNatsResponse, UpdateExtraPersonChargeRequest>('pricing.extra-person-charges.update', { id, tenantId, ...updateDto })
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
    } catch (error) {
      this.logger.error(`Error updating extra person charge: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Delete extra person charge configuration
   */
  async deleteExtraPersonCharge(tenantId: string, id: string) {
    this.logger.log(`Deleting extra person charge ${id}`);

    try {
      return await firstValueFrom(
        this.pricingClient.send<DeleteExtraPersonChargeNatsResponse, DeleteExtraPersonChargeRequest>('pricing.extra-person-charges.delete', { id, tenantId })
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
    } catch (error) {
      this.logger.error(`Error deleting extra person charge: ${error.message}`, error.stack);
      throw error;
    }
  }

  // ==================== Meal Plan Rates Methods ====================

  /**
   * Get all meal plan rates for a hotel
   */
  async getMealPlanRates(tenantId: string, hotelId: string, roomTypeId?: string) {
    this.logger.log(`Getting meal plan rates for hotel ${hotelId}`);

    try {
      return await firstValueFrom(
        this.pricingClient.send<FindAllMealPlanRatesNatsResponse, FindAllMealPlanRatesRequest>('pricing.meal-plan-rates.findAll', { tenantId, hotelId, roomTypeId })
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
    } catch (error) {
      this.logger.error(`Error getting meal plan rates: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Get meal plan rate by ID
   */
  async getMealPlanRateById(tenantId: string, id: string) {
    this.logger.log(`Getting meal plan rate ${id}`);

    try {
      return await firstValueFrom(
        this.pricingClient.send<FindMealPlanRateByIdNatsResponse, FindMealPlanRateByIdRequest>('pricing.meal-plan-rates.findById', { id, tenantId })
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
    } catch (error) {
      this.logger.error(`Error getting meal plan rate: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Create meal plan rate configuration
   */
  async createMealPlanRate(createDto: CreateMealPlanRateRequest) {
    this.logger.log(`Creating meal plan rate ${createDto.mealPlanType} for room type ${createDto.roomTypeId}`);

    try {
      return await firstValueFrom(
        this.pricingClient.send<CreateMealPlanRateNatsResponse, CreateMealPlanRateRequest>('pricing.meal-plan-rates.create', createDto)
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
    } catch (error) {
      this.logger.error(`Error creating meal plan rate: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Update meal plan rate configuration
   */
  async updateMealPlanRate(tenantId: string, id: string, updateDto: Partial<UpdateMealPlanRateRequest>) {
    this.logger.log(`Updating meal plan rate ${id}`);

    try {
      return await firstValueFrom(
        this.pricingClient.send<UpdateMealPlanRateNatsResponse, UpdateMealPlanRateRequest>('pricing.meal-plan-rates.update', { id, tenantId, ...updateDto })
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
    } catch (error) {
      this.logger.error(`Error updating meal plan rate: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Delete meal plan rate configuration
   */
  async deleteMealPlanRate(tenantId: string, id: string) {
    this.logger.log(`Deleting meal plan rate ${id}`);

    try {
      return await firstValueFrom(
        this.pricingClient.send<DeleteMealPlanRateNatsResponse, DeleteMealPlanRateRequest>('pricing.meal-plan-rates.delete', { id, tenantId })
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
    } catch (error) {
      this.logger.error(`Error deleting meal plan rate: ${error.message}`, error.stack);
      throw error;
    }
  }

  // ==================== LOS Discounts Methods ====================

  /**
   * Get all LOS discounts for a hotel
   */
  async getLosDiscounts(tenantId: string, hotelId: string, roomTypeId?: string) {
    this.logger.log(`Getting LOS discounts for hotel ${hotelId}`);

    try {
      return await firstValueFrom(
        this.pricingClient.send<FindAllLosDiscountsNatsResponse, FindAllLosDiscountsRequest>('pricing.los-discounts.findAll', { tenantId, hotelId, roomTypeId })
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
    } catch (error) {
      this.logger.error(`Error getting LOS discounts: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Get LOS discount by ID
   */
  async getLosDiscountById(tenantId: string, id: string) {
    this.logger.log(`Getting LOS discount ${id}`);

    try {
      return await firstValueFrom(
        this.pricingClient.send<FindLosDiscountByIdNatsResponse, FindLosDiscountByIdRequest>('pricing.los-discounts.findById', { id, tenantId })
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
    } catch (error) {
      this.logger.error(`Error getting LOS discount: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Create LOS discount configuration
   */
  async createLosDiscount(createDto: CreateLosDiscountRequest) {
    this.logger.log(`Creating LOS discount for ${createDto.minNights} nights`);

    try {
      return await firstValueFrom(
        this.pricingClient.send<CreateLosDiscountNatsResponse, CreateLosDiscountRequest>('pricing.los-discounts.create', createDto)
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
    } catch (error) {
      this.logger.error(`Error creating LOS discount: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Update LOS discount configuration
   */
  async updateLosDiscount(tenantId: string, id: string, updateDto: Partial<UpdateLosDiscountRequest>) {
    this.logger.log(`Updating LOS discount ${id}`);

    try {
      return await firstValueFrom(
        this.pricingClient.send<UpdateLosDiscountNatsResponse, UpdateLosDiscountRequest>('pricing.los-discounts.update', { id, tenantId, ...updateDto })
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
    } catch (error) {
      this.logger.error(`Error updating LOS discount: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Delete LOS discount configuration
   */
  async deleteLosDiscount(tenantId: string, id: string) {
    this.logger.log(`Deleting LOS discount ${id}`);

    try {
      return await firstValueFrom(
        this.pricingClient.send<DeleteLosDiscountNatsResponse, DeleteLosDiscountRequest>('pricing.los-discounts.delete', { id, tenantId })
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
    } catch (error) {
      this.logger.error(`Error deleting LOS discount: ${error.message}`, error.stack);
      throw error;
    }
  }

  // ==================== Channel Pricing Configuration Methods ====================

  /**
   * Get channel rate mapping by ID
   */
  async getChannelRateMapping(tenantId: string, id: string) {
    this.logger.log(`Getting channel rate mapping ${id}`);

    try {
      return await firstValueFrom(
        this.pricingClient.send<GetChannelRateMappingNatsResponse, GetChannelRateMappingRequest>('pricing.channel-pricing.getMapping', { id, tenantId })
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
    } catch (error) {
      this.logger.error(`Error getting channel rate mapping: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Get all channel mappings for a rate plan
   */
  async getChannelMappingsByRatePlan(tenantId: string, ratePlanId: string) {
    this.logger.log(`Getting channel mappings for rate plan ${ratePlanId}`);

    try {
      return await firstValueFrom(
        this.pricingClient.send<GetChannelMappingsByRatePlanNatsResponse, GetChannelMappingsByRatePlanRequest>('pricing.channel-pricing.getByRatePlan', { ratePlanId, tenantId })
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
    } catch (error) {
      this.logger.error(`Error getting channel mappings: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Update channel pricing configuration
   */
  async updateChannelPricingConfig(tenantId: string, id: string, updateDto: any) {
    this.logger.log(`Updating channel pricing config for mapping ${id}`);

    try {
      return await firstValueFrom(
        this.pricingClient.send<UpdateChannelPricingConfigNatsResponse, UpdateChannelPricingConfigRequest>('pricing.channel-pricing.updateConfig', { id, tenantId, ...updateDto })
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
    } catch (error) {
      this.logger.error(`Error updating channel pricing config: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Clear channel pricing configuration
   */
  async clearChannelPricingConfig(tenantId: string, id: string) {
    this.logger.log(`Clearing channel pricing config for mapping ${id}`);

    try {
      return await firstValueFrom(
        this.pricingClient.send<ClearChannelPricingConfigNatsResponse, ClearChannelPricingConfigRequest>('pricing.channel-pricing.clearConfig', { id, tenantId })
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
    } catch (error) {
      this.logger.error(`Error clearing channel pricing config: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Generic NATS message sender for flexible endpoint routing
   */
  async sendNatsMessage(pattern: string, payload: any): Promise<NatsResponse<any>> {
    this.logger.log(`Sending NATS message: ${pattern}`);

    try {
      return await firstValueFrom(
        this.pricingClient.send(pattern, payload)
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
    } catch (error) {
      this.logger.error(`Error sending NATS message ${pattern}: ${error.message}`, error.stack);
      throw error;
    }
  }
}
