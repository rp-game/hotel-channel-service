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

// Pricing DTOs matching pricing service handlers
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

interface RateResponse {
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
  async getRates(tenantId: string, query: RateQueryDto) {
    this.logger.log(`Getting rates for tenant ${tenantId} via NATS`);
    
    try {
      return await firstValueFrom(
        this.pricingClient.send<NatsResponse<RateResponse[]>, RateQueryDto>('pricing.rates.get', {
          tenantId,
          ...query
        }).pipe(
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
    
    const url = `${this.pricingServiceUrl}/rates/calculate`;
    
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
    
    const url = `${this.pricingServiceUrl}/rates/update`;
    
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
    
    const url = `${this.pricingServiceUrl}/rates/sync`;
    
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
  async getPromotions(tenantId: string, query: any) {
    this.logger.log(`Getting promotions for tenant ${tenantId} with query: ${JSON.stringify(query)}`);
    
    const { hotelId, roomTypeId, checkIn, checkOut, promoCode, status, page, limit } = query;
    
    const params = new URLSearchParams();
    params.append('tenantId', tenantId);
    params.append('hotelId', hotelId);
    
    if (roomTypeId) params.append('roomTypeId', roomTypeId);
    if (checkIn) params.append('checkIn', checkIn);
    if (checkOut) params.append('checkOut', checkOut);
    if (promoCode) params.append('promoCode', promoCode);
    if (status) params.append('status', status);
    if (page) params.append('page', page);
    if (limit) params.append('limit', limit);
    
    const url = `${this.pricingServiceUrl}/promotions?${params.toString()}`;
    
    try {
      const response = await firstValueFrom(this.pricingClient.send<any, any>('pricing.rates.get', params).pipe(timeout(10000), catchError(this.handleNatsError.bind(this))));
      return response.data;
    } catch (error) {
      this.logger.error(`Error getting promotions: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Get promotion by ID
   */
  async getPromotionById(tenantId: string, id: string) {
    this.logger.log(`Getting promotion ${id} for tenant ${tenantId}`);
    
    const url = `${this.pricingServiceUrl}/promotions/${id}?tenantId=${tenantId}`;
    
    try {
      const response = await firstValueFrom(this.pricingClient.send<any, any>('pricing.rates.get', params).pipe(timeout(10000), catchError(this.handleNatsError.bind(this))));
      return response.data;
    } catch (error) {
      this.logger.error(`Error getting promotion: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Create a new promotion
   */
  async createPromotion(tenantId: string, createPromotionDto: any) {
    this.logger.log(`Creating promotion for tenant ${tenantId}`);
    
    const url = `${this.pricingServiceUrl}/promotions`;
    
    try {
      const response = await firstValueFrom(
        this.httpService.post(url, { tenantId, ...createPromotionDto }),
      );
      return response.data;
    } catch (error) {
      this.logger.error(`Error creating promotion: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Update a promotion
   */
  async updatePromotion(tenantId: string, id: string, updatePromotionDto: any) {
    this.logger.log(`Updating promotion ${id} for tenant ${tenantId}`);
    
    const url = `${this.pricingServiceUrl}/promotions/${id}`;
    
    try {
      const response = await firstValueFrom(
        this.httpService.put(url, { tenantId, ...updatePromotionDto }),
      );
      return response.data;
    } catch (error) {
      this.logger.error(`Error updating promotion: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Delete (deactivate) a promotion
   */
  async deletePromotion(tenantId: string, id: string) {
    this.logger.log(`Deleting promotion ${id} for tenant ${tenantId}`);
    
    const url = `${this.pricingServiceUrl}/promotions/${id}?tenantId=${tenantId}`;
    
    try {
      const response = await firstValueFrom(this.pricingClient.send<any, any>('pricing.rates.delete', { tenantId, id }).pipe(timeout(10000), catchError(this.handleNatsError.bind(this))));
      return response.data;
    } catch (error) {
      this.logger.error(`Error deleting promotion: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Validate a promotion code
   */
  async validatePromotion(tenantId: string, validatePromotionDto: any) {
    this.logger.log(`Validating promotion for tenant ${tenantId}`);
    
    const url = `${this.pricingServiceUrl}/promotions/validate`;
    
    try {
      const response = await firstValueFrom(
        this.httpService.post(url, { tenantId, ...validatePromotionDto }),
      );
      return response.data;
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
    
    const url = `${this.pricingServiceUrl}/rates/${id}?tenantId=${tenantId}`;
    
    try {
      const response = await firstValueFrom(this.pricingClient.send<any, any>('pricing.rates.get', params).pipe(timeout(10000), catchError(this.handleNatsError.bind(this))));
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
    
    const url = `${this.pricingServiceUrl}/rates`;
    
    try {
      const response = await firstValueFrom(
        this.httpService.post(url, { tenantId, ...createRateDto }),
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
    
    const url = `${this.pricingServiceUrl}/rates/${id}`;
    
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
    
    const url = `${this.pricingServiceUrl}/rates/${id}?tenantId=${tenantId}`;
    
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
    
    const params = new URLSearchParams();
    params.append('tenantId', tenantId);
    params.append('hotelId', hotelId);
    params.append('roomTypeId', roomTypeId);
    
    if (checkIn) params.append('checkIn', checkIn);
    if (checkOut) params.append('checkOut', checkOut);
    
    const url = `${this.pricingServiceUrl}/rates/room-type/${roomTypeId}?${params.toString()}`;
    
    try {
      const response = await firstValueFrom(this.pricingClient.send<any, any>('pricing.rates.get', params).pipe(timeout(10000), catchError(this.handleNatsError.bind(this))));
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
    
    const url = `${this.pricingServiceUrl}/rates/bulk`;
    
    try {
      const response = await firstValueFrom(
        this.httpService.post(url, { tenantId, ...bulkCreateDto }),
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
    
    const url = `${this.pricingServiceUrl}/rates/bulk`;
    
    try {
      const response = await firstValueFrom(
        this.httpService.put(url, { tenantId, ...bulkUpdateDto }),
      );
      return response.data;
    } catch (error) {
      this.logger.error(`Error updating bulk rates: ${error.message}`, error.stack);
      throw error;
    }
  }
}
