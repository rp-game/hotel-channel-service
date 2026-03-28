import { Injectable, Inject, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom, timeout } from 'rxjs';
import { NATS_SERVICE } from '../../config/services';

export interface ExportRawData {
  roomTypes: any[];
  rooms: any[];
  baseRates: any[];
  ratePlans: any[];
  seasonalRates: any[];
  hourlyRules: any[];
  losDiscounts: any[];
  mealPlanRates: any[];
  extraPersonCharges: any[];
  amenities: any[];
  loyaltyPrograms: any[];
  segments: any[];
  einvoiceConfig: any;
  paymentMethods: any[];
  corporateAccounts: any[];
  stockItems: any[];
  promotions: any[];
  guestServices: any[];
  notificationTemplates: any[];
  staff: any[];
  warnings: string[];
}

export interface ExportChainLevelData {
  loyaltyPrograms: any[];
  segments: any[];
  corporateAccounts: any[];
  promotions: any[];
  staff: any[];
  warnings: string[];
}

@Injectable()
export class ExportDataCollectorService {
  private readonly logger = new Logger(ExportDataCollectorService.name);

  constructor(
    @Inject(NATS_SERVICE) private readonly natsClient: ClientProxy,
  ) {}

  async resolveTenantById(tenantId: string): Promise<any> {
    const response = await firstValueFrom(
      this.natsClient.send('tenants.findById', { id: tenantId }).pipe(timeout(10000)),
    );

    if (!response?.success || !response?.data) {
      throw new Error(`Tenant not found: ${tenantId}`);
    }

    return response.data;
  }

  async resolveTenant(slug: string): Promise<any> {
    const response = await firstValueFrom(
      this.natsClient.send('tenant.findBySlug', { slug }).pipe(timeout(10000)),
    );

    if (!response?.success || !response?.data) {
      throw new Error(
        `Failed to resolve tenant for slug "${slug}": ${response?.message?.en || response?.message?.vi || response?.message || response?.error || JSON.stringify(response)}`,
      );
    }

    return response.data;
  }

  async findHotel(tenantId: string, tenant?: any): Promise<any> {
    // Try by tenantId first
    const response = await firstValueFrom(
      this.natsClient
        .send('hotels.findByTenantId', { tenantId })
        .pipe(timeout(10000)),
    );

    if (response?.success && response?.data) {
      return response.data;
    }

    // Sub-hotel tenant: hotel uses chain tenantId, not sub-hotel tenantId
    // Try finding hotel by chain tenantId and matching by name/slug
    if (tenant?.chainId || tenant?.parentId) {
      const chainId = tenant.chainId || tenant.parentId;
      const allHotels = await this.findHotelsByChain(chainId);
      const match = allHotels.find(
        (h: any) => h.name === tenant.name || h.description === tenant.description,
      );
      if (match) {
        return match;
      }
    }

    throw new Error(`Failed to find hotel for tenant "${tenantId}"`);
  }

  async findHotelsByChain(chainTenantId: string): Promise<any[]> {
    const response = await firstValueFrom(
      this.natsClient
        .send('hotels.findAll', { tenantId: chainTenantId })
        .pipe(timeout(10000)),
    );

    if (!response?.success) {
      throw new Error(
        `Failed to find hotels for chain "${chainTenantId}": ${response?.message?.en || response?.message?.vi || response?.message || response?.error || JSON.stringify(response)}`,
      );
    }

    return response.data?.data || response.data || [];
  }

  async collectHotelData(
    tenantId: string,
    hotelId: string,
  ): Promise<ExportRawData> {
    const warnings: string[] = [];

    const hotelPayload = { tenantId, hotelId };
    const tenantPayload = { tenantId };
    const roomsPayload = {
      tenantId,
      hotelId,
      pagination: { page: 1, limit: 1000 },
    };

    const results = await Promise.allSettled([
      this.safeNatsCall('inventory.roomTypes.findAll', hotelPayload, 'Room Types'),
      this.safeNatsCall('inventory.rooms.findAll', roomsPayload, 'Rooms'),
      this.safeNatsCall('pricing.room-type-base-rates.findAll', hotelPayload, 'Base Rates'),
      this.safeNatsCall('pricing.rate-plan.list', hotelPayload, 'Rate Plans'),
      this.safeNatsCall('pricing.seasonal-adjustments.findAll', hotelPayload, 'Seasonal Rates'),
      this.safeNatsCall('pricing.hourly-rules.findAll', hotelPayload, 'Hourly Rules'),
      this.safeNatsCall('pricing.los-discounts.findAll', hotelPayload, 'LOS Discounts'),
      this.safeNatsCall('pricing.meal-plan-rates.findAll', hotelPayload, 'Meal Plan Rates'),
      this.safeNatsCall('pricing.extra-person-charges.findAll', hotelPayload, 'Extra Person Charges'),
      this.safeNatsCall('housekeeping.amenities.findAll', hotelPayload, 'Amenities'),
      this.safeNatsCall('crm.loyalty_program.findAll', tenantPayload, 'Loyalty Programs'),
      this.safeNatsCall('crm.segmentation.segments.findAll', tenantPayload, 'Segments'),
      this.safeNatsCall('einvoice.provider_config.get', hotelPayload, 'E-Invoice Config'),
      this.safeNatsCall('payment.payment-methods.findAll', hotelPayload, 'Payment Methods'),
      this.safeNatsCall('corporate-account.find_all', { ...tenantPayload, limit: 1000 }, 'Corporate Accounts'),
      this.safeNatsCall('stock.item.find', { ...hotelPayload, limit: 1000 }, 'Stock Items'),
      this.safeNatsCall('pricing.promotions.get', { ...tenantPayload, limit: 1000 }, 'Promotions'),
      this.safeNatsCall('guest_services.services.find_all', { ...hotelPayload, limit: 1000 }, 'Guest Services'),
      this.safeNatsCall('notification.template.findAll', tenantPayload, 'Notification Templates'),
      this.safeNatsCall('user.staff.findAll', { ...hotelPayload, limit: 1000 }, 'Staff'),
    ]);

    const extract = (index: number): any => {
      const result = results[index];
      if (result.status === 'fulfilled') {
        if (result.value.warning) {
          warnings.push(result.value.warning);
        }
        return result.value.data;
      }
      warnings.push(`Unexpected error at index ${index}: ${result.reason}`);
      return [];
    };

    return {
      roomTypes: extract(0) || [],
      rooms: extract(1) || [],
      baseRates: extract(2) || [],
      ratePlans: extract(3) || [],
      seasonalRates: extract(4) || [],
      hourlyRules: extract(5) || [],
      losDiscounts: extract(6) || [],
      mealPlanRates: extract(7) || [],
      extraPersonCharges: extract(8) || [],
      amenities: extract(9) || [],
      loyaltyPrograms: extract(10) || [],
      segments: extract(11) || [],
      einvoiceConfig: extract(12) || null,
      paymentMethods: extract(13) || [],
      corporateAccounts: extract(14) || [],
      stockItems: extract(15) || [],
      promotions: extract(16) || [],
      guestServices: extract(17) || [],
      notificationTemplates: extract(18) || [],
      staff: extract(19) || [],
      warnings,
    };
  }

  async collectChainLevelData(
    tenantId: string,
  ): Promise<ExportChainLevelData> {
    const warnings: string[] = [];

    const tenantPayload = { tenantId };
    const staffPayload = { tenantId, hotelId: '' };

    const results = await Promise.allSettled([
      this.safeNatsCall('crm.loyalty_program.findAll', tenantPayload, 'Loyalty Programs'),
      this.safeNatsCall('crm.segmentation.segments.findAll', { ...tenantPayload, limit: 1000 }, 'Segments'),
      this.safeNatsCall('corporate-account.find_all', { ...tenantPayload, limit: 1000 }, 'Corporate Accounts'),
      this.safeNatsCall('pricing.promotions.get', { ...tenantPayload, limit: 1000 }, 'Promotions'),
      this.safeNatsCall('user.staff.findAll', { ...staffPayload, limit: 1000 }, 'Staff'),
    ]);

    const extract = (index: number): any => {
      const result = results[index];
      if (result.status === 'fulfilled') {
        if (result.value.warning) {
          warnings.push(result.value.warning);
        }
        return result.value.data;
      }
      warnings.push(`Unexpected error at index ${index}: ${result.reason}`);
      return [];
    };

    return {
      loyaltyPrograms: extract(0) || [],
      segments: extract(1) || [],
      corporateAccounts: extract(2) || [],
      promotions: extract(3) || [],
      staff: extract(4) || [],
      warnings,
    };
  }

  private async safeNatsCall(
    pattern: string,
    payload: any,
    label: string,
  ): Promise<{ data: any; warning?: string }> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send(pattern, payload).pipe(timeout(10000)),
      );

      if (response?.success) {
        // Handle different response shapes:
        // { data: [...] } — direct array
        // { data: { data: [...] } } — paginated with nested data
        // { data: { corporateAccounts: [...] } } — named array property
        // { data: { ... } } — single object (e.g., einvoice config)
        let data = response.data;
        if (data && typeof data === 'object' && !Array.isArray(data)) {
          // Try common nested array patterns
          if (Array.isArray(data.data)) {
            data = data.data;
          } else {
            // Find first array property (corporateAccounts, promotions, etc.)
            const arrayProp = Object.values(data).find(v => Array.isArray(v));
            if (arrayProp) {
              data = arrayProp;
            }
            // else keep as object (single entity like einvoice config)
          }
        }
        return { data: data || [] };
      }

      const msg =
        response?.message?.en ||
        response?.message?.vi ||
        response?.message ||
        response?.error ||
        'Unknown error';
      this.logger.warn(`${label} call returned unsuccessful: ${msg}`);
      return { data: [], warning: `${label}: ${msg}` };
    } catch (error) {
      const errorMsg =
        error instanceof Error ? error.message : String(error);
      this.logger.warn(`${label} call failed: ${errorMsg}`);
      return { data: [], warning: `${label}: ${errorMsg}` };
    }
  }
}
