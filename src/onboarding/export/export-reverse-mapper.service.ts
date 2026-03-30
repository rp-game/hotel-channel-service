import { Injectable } from '@nestjs/common';
import {
  ExportRawData,
  ExportChainLevelData,
} from './export-data-collector.service';

@Injectable()
export class ExportReverseMapperService {
  // ─── Utility methods ───────────────────────────────────────────────

  camelToSnake(str: string): string {
    return str.replace(/([A-Z])/g, '_$1').toLowerCase();
  }

  camelToSnakeDeep(obj: any): any {
    if (obj === null || obj === undefined) return obj;
    if (Array.isArray(obj)) return obj.map((item) => this.camelToSnakeDeep(item));
    if (typeof obj !== 'object') return obj;
    if (obj instanceof Date) return obj;

    const result: Record<string, any> = {};
    for (const [key, value] of Object.entries(obj)) {
      const snakeKey = this.camelToSnake(key);
      result[snakeKey] = this.camelToSnakeDeep(value);
    }
    return result;
  }

  private omitKeys(obj: any, keys: string[]): any {
    if (!obj || typeof obj !== 'object') return obj;
    const result: Record<string, any> = {};
    for (const [key, value] of Object.entries(obj)) {
      if (!keys.includes(key)) {
        result[key] = value;
      }
    }
    return result;
  }


  /**
   * Wrap array in { items: [...] } for Mustache.
   * Mustache {{#arr}} iterates arrays — wrapping prevents duplicate section headers.
   * Returns null if empty/undefined (Mustache {{#section}} skips null).
   */
  private wrapItems<T>(arr: T[] | null | undefined): { items: T[] } | null {
    return arr && arr.length > 0 ? { items: arr } : null;
  }

  // ─── Lookup map builders ───────────────────────────────────────────

  buildRoomTypeNameMap(roomTypes: any[]): Map<string, string> {
    const map = new Map<string, string>();
    for (const rt of roomTypes) {
      if (rt.id && rt.name) {
        map.set(rt.id, rt.name);
      }
    }
    return map;
  }

  buildRatePlanNameMap(ratePlans: any[]): Map<string, string> {
    const map = new Map<string, string>();
    for (const rp of ratePlans) {
      if (rp.id && rp.name) {
        map.set(rp.id, rp.name);
      }
    }
    return map;
  }

  // ─── Main export methods ──────────────────────────────────────────

  mapHotelExport(tenant: any, hotel: any, data: ExportRawData): any {
    const roomTypeNameMap = this.buildRoomTypeNameMap(data.roomTypes);
    const ratePlanNameMap = this.buildRatePlanNameMap(data.ratePlans);

    return {
      hotel: this.mapHotel(tenant, hotel),
      room_types: this.wrapItems(this.mapRoomTypes(data.roomTypes, data.rooms)),
      pricing: this.mapPricing(data, roomTypeNameMap, ratePlanNameMap),
      housekeeping: data.amenities?.length
        ? this.mapHousekeeping(data.amenities)
        : null,
      loyalty_program: data.loyaltyPrograms?.length
        ? this.mapLoyaltyProgram(data.loyaltyPrograms[0])
        : null,
      customer_segments: this.wrapItems(
        data.segments?.map((s) => this.mapCustomerSegment(s)),
      ),
      einvoice_settings: data.einvoiceConfig
        ? this.mapEInvoiceSettings(data.einvoiceConfig)
        : null,
      payment_methods: this.wrapItems(
        data.paymentMethods?.map((m) => this.mapPaymentMethod(m)),
      ),
      corporate_accounts: this.wrapItems(
        data.corporateAccounts?.map((a) => this.mapCorporateAccount(a)),
      ),
      warehouses: this.wrapItems(
        data.warehouses?.map((w) => this.mapWarehouse(w)),
      ),
      stock_items: this.wrapItems(
        data.stockItems?.map((i) => this.mapStockItem(i)),
      ),
      promotions: this.wrapItems(
        data.promotions?.map((p) => this.mapPromotion(p)),
      ),
      guest_services: this.wrapItems(
        data.guestServices?.map((s) => this.mapGuestService(s)),
      ),
      notification_templates: this.wrapItems(
        data.notificationTemplates?.map((t) => this.mapNotificationTemplate(t)),
      ),
      staff: this.wrapItems(data.staff?.map((u) => this.mapStaff(u))),
    };
  }

  mapChainExport(
    tenant: any,
    hotels: any[],
    chainData: ExportChainLevelData,
    hotelDataList: ExportRawData[],
  ): any {
    return {
      chain: {
        name: tenant.name,
        slug: tenant.slug,
        type: tenant.type,
        description: tenant.description,
        contact_email: tenant.contactEmail,
        contact_phone: tenant.contactPhone,
        address: tenant.address,
        city: tenant.city,
        country: tenant.country,
      },
      chain_warehouses: this.wrapItems(
        chainData.chainWarehouses?.map((w) => this.mapWarehouse(w)),
      ),
      sub_hotels: this.wrapItems(hotels.map((hotel, index) => {
        const data = hotelDataList[index];
        if (!data) return { hotel: this.camelToSnakeDeep(hotel) };
        const roomTypeNameMap = this.buildRoomTypeNameMap(data.roomTypes);
        const ratePlanNameMap = this.buildRatePlanNameMap(data.ratePlans);

        return {
          hotel: this.mapHotel(tenant, hotel),
          room_types: this.wrapItems(this.mapRoomTypes(data.roomTypes, data.rooms)),
          pricing: this.mapPricing(data, roomTypeNameMap, ratePlanNameMap),
          housekeeping: data.amenities?.length
            ? this.mapHousekeeping(data.amenities)
            : null,
          einvoice_settings: data.einvoiceConfig
            ? this.mapEInvoiceSettings(data.einvoiceConfig)
            : null,
          payment_methods: this.wrapItems(
            data.paymentMethods?.map((m) => this.mapPaymentMethod(m)),
          ),
          warehouses: this.wrapItems(
            data.warehouses?.map((w) => this.mapWarehouse(w)),
          ),
          stock_items: this.wrapItems(
            data.stockItems?.map((i) => this.mapStockItem(i)),
          ),
          guest_services: this.wrapItems(
            data.guestServices?.map((s) => this.mapGuestService(s)),
          ),
          notification_templates: this.wrapItems(
            data.notificationTemplates?.map((t) =>
              this.mapNotificationTemplate(t),
            ),
          ),
          staff: this.wrapItems(data.staff?.map((u) => this.mapStaff(u))),
        };
      })),
      loyalty_program: chainData.loyaltyPrograms?.length
        ? this.mapLoyaltyProgram(chainData.loyaltyPrograms[0])
        : null,
      customer_segments: this.wrapItems(
        chainData.segments?.map((s) => this.mapCustomerSegment(s)),
      ),
      corporate_accounts: this.wrapItems(
        chainData.corporateAccounts?.map((a) => this.mapCorporateAccount(a)),
      ),
      promotions: this.wrapItems(
        chainData.promotions?.map((p) => this.mapPromotion(p)),
      ),
      staff: this.wrapItems(chainData.staff?.map((u) => this.mapStaff(u))),
    };
  }

  // ─── Section-specific mappers ─────────────────────────────────────

  mapHotel(tenant: any, hotel: any): any {
    return {
      name: tenant.name,
      slug: tenant.slug,
      type: tenant.type,
      description: tenant.description,
      contact_email: tenant.contactEmail,
      contact_phone: tenant.contactPhone,
      address: tenant.address || hotel.address,
      city: tenant.city || hotel.city,
      country: tenant.country || hotel.country,
      stars: hotel.stars,
      phone: hotel.phone,
      email: hotel.email,
      website: hotel.website,
      status: hotel.status,
      amenities: hotel.amenities,
      operation_settings: hotel.operationSettings
        ? this.camelToSnakeDeep(hotel.operationSettings)
        : null,
      policies: hotel.policies
        ? this.camelToSnakeDeep(hotel.policies)
        : null,
    };
  }

  mapRoomTypes(roomTypes: any[], rooms: any[]): any[] {
    const roomsByType = new Map<string, any[]>();
    for (const room of rooms) {
      const typeId = room.roomTypeId;
      if (!typeId) continue;
      if (!roomsByType.has(typeId)) {
        roomsByType.set(typeId, []);
      }
      roomsByType.get(typeId)!.push({
        room_number: room.roomNumber,
        floor: room.floor,
      });
    }

    return roomTypes.map((rt) => {
      const typeRooms = roomsByType.get(rt.id) || [];
      return {
        name: rt.name,
        description: rt.description,
        base_price: rt.baseRate || rt.basePrice,
        capacity: rt.capacity,
        number_of_beds: rt.numberOfBeds,
        images: this.wrapItems(rt.images),
        amenities: this.wrapItems(rt.amenities),
        features: this.wrapItems(rt.features),
        rooms: this.wrapItems(typeRooms),
      };
    });
  }

  mapPricing(
    data: ExportRawData,
    roomTypeNameMap: Map<string, string>,
    ratePlanNameMap: Map<string, string>,
  ): any {
    return {
      room_type_base_rates: this.wrapItems(
        (data.baseRates || []).map((r) => this.mapRoomTypeBaseRate(r, roomTypeNameMap)),
      ),
      rate_plans: this.wrapItems(
        (data.ratePlans || []).map((rp) => this.mapRatePlan(rp, ratePlanNameMap)),
      ),
      seasonal_rates: this.wrapItems(
        (data.seasonalRates || []).map((sr) => this.mapSeasonalRate(sr, roomTypeNameMap)),
      ),
      hourly_pricing_rules: this.wrapItems(
        (data.hourlyRules || []).map((rule) => this.mapHourlyPricingRule(rule, roomTypeNameMap)),
      ),
      los_discounts: this.wrapItems(
        (data.losDiscounts || []).map((d) => this.mapLosDiscount(d, roomTypeNameMap)),
      ),
      meal_plan_rates: this.wrapItems(
        (data.mealPlanRates || []).map((r) => this.mapMealPlanRate(r, roomTypeNameMap)),
      ),
      extra_person_charges: this.wrapItems(
        (data.extraPersonCharges || []).map((c) => this.mapExtraPersonCharge(c, roomTypeNameMap)),
      ),
    };
  }

  mapRatePlan(rp: any, ratePlanNameMap: Map<string, string>): any {
    const result: any = {
      name: rp.name,
      description: rp.description,
      type: rp.type,
      is_active: rp.isActive,
      cancellation_policy: rp.cancellationPolicy
        ? this.camelToSnakeDeep(rp.cancellationPolicy)
        : null,
      meal_plan: rp.mealPlan,
      payment_type: rp.paymentType,
      deposit_percent: rp.depositPercent,
    };

    if (rp.type === 'DERIVED') {
      result.parent_rate_plan = rp.parentRatePlanId
        ? ratePlanNameMap.get(rp.parentRatePlanId) || rp.parentRatePlanId
        : null;
      result.derivation_type = rp.derivationType;
      result.derivation_value = rp.derivationValue;
    }

    return result;
  }

  mapSeasonalRate(sr: any, roomTypeNameMap: Map<string, string>): any {
    return {
      season_name: sr.seasonName,
      room_type: sr.roomTypeId
        ? roomTypeNameMap.get(sr.roomTypeId) || sr.roomTypeId
        : null,
      start_date: sr.startDate,
      end_date: sr.endDate,
      adjustment_type: sr.adjustmentType,
      adjustment_value: sr.adjustmentValue,
      description: sr.description,
      is_active: sr.isActive,
    };
  }

  mapRoomTypeBaseRate(rate: any, roomTypeNameMap: Map<string, string>): any {
    return {
      room_type: rate.roomTypeId
        ? roomTypeNameMap.get(rate.roomTypeId) || rate.roomTypeId
        : null,
      base_rate: rate.baseRate,
      weekday_rate: rate.weekdayRate,
      weekend_rate: rate.weekendRate,
      hourly_rate: rate.hourlyRate,
      use_weekday_weekend: rate.useWeekdayWeekend,
      currency: rate.currency,
    };
  }

  mapHourlyPricingRule(
    rule: any,
    roomTypeNameMap: Map<string, string>,
  ): any {
    return {
      room_type: rule.roomTypeId
        ? roomTypeNameMap.get(rule.roomTypeId) || rule.roomTypeId
        : null,
      min_hours: rule.minHours,
      max_hours: rule.maxHours,
      pricing_strategy: rule.pricingStrategy,
      fallback_hourly_rate: rule.fallbackHourlyRate,
      currency: rule.currency,
      hourly_blocks: (rule.hourlyBlocks || []).map((b: any) =>
        this.camelToSnakeDeep(b),
      ),
      peak_periods: (rule.peakPeriods || []).map((p: any) =>
        this.camelToSnakeDeep(p),
      ),
    };
  }

  mapLosDiscount(d: any, roomTypeNameMap: Map<string, string>): any {
    return {
      room_type: d.roomTypeId
        ? roomTypeNameMap.get(d.roomTypeId) || d.roomTypeId
        : null,
      min_nights: d.minNights,
      max_nights: d.maxNights,
      discount_type: d.discountType,
      discount_value: d.discountValue,
      description: d.description,
      currency: d.currency,
      is_active: d.isActive,
    };
  }

  mapMealPlanRate(r: any, roomTypeNameMap: Map<string, string>): any {
    return {
      room_type: r.roomTypeId
        ? roomTypeNameMap.get(r.roomTypeId) || r.roomTypeId
        : null,
      meal_plan_type: r.mealPlanType,
      description: r.description,
      additional_charge: r.additionalCharge,
      currency: r.currency,
      is_active: r.isActive,
    };
  }

  mapExtraPersonCharge(c: any, roomTypeNameMap: Map<string, string>): any {
    return {
      room_type: c.roomTypeId
        ? roomTypeNameMap.get(c.roomTypeId) || c.roomTypeId
        : null,
      standard_occupancy: c.standardOccupancy,
      max_occupancy: c.maxOccupancy,
      extra_adult_charge: c.extraAdultCharge,
      extra_child_charge: c.extraChildCharge,
      child_max_age: c.childMaxAge,
      currency: c.currency,
      is_active: c.isActive,
    };
  }

  mapHousekeeping(amenities: any[]): any {
    return {
      amenities: amenities.map((a) => ({
        name: a.name,
        category: a.category,
        description: a.description,
        cost: a.cost,
        estimated_time: a.estimatedTime,
        is_available: a.isAvailable,
      })),
    };
  }

  mapLoyaltyProgram(program: any): any {
    return {
      name: program.name,
      description: program.description,
      is_active: program.isActive,
      tier_basis: program.tierBasis,
      points_validity_period: program.pointsValidityPeriod,
      earning_rules: program.earningRules
        ? this.camelToSnakeDeep(program.earningRules)
        : null,
      redemption_rules: program.redemptionRules
        ? this.camelToSnakeDeep(program.redemptionRules)
        : null,
      tiers: this.wrapItems((program.tiers || []).map((tier: any) => ({
        name: tier.name,
        min_points: tier.minimumPoints,
        tier_order: tier.order,
        points_multiplier: tier.pointsMultiplier,
        color: tier.color,
        icon: tier.icon,
        benefits: tier.benefits
          ? this.camelToSnakeDeep(tier.benefits)
          : null,
      }))),
    };
  }

  mapCustomerSegment(segment: any): any {
    const result: any = {
      name: segment.name,
      description: segment.description,
      type: segment.type,
      status: segment.status,
      auto_update: segment.autoUpdate,
      update_frequency: segment.updateFrequency,
    };

    if (segment.criteria) {
      result.criteria = this.camelToSnakeDeep(segment.criteria);
    }
    if (segment.rfmRules) {
      result.rfm_rules = this.camelToSnakeDeep(segment.rfmRules);
    }
    if (segment.behavioralRules) {
      result.behavioral_rules = this.camelToSnakeDeep(
        segment.behavioralRules,
      );
    }
    if (segment.demographicRules) {
      result.demographic_rules = this.camelToSnakeDeep(
        segment.demographicRules,
      );
    }
    if (segment.valueRules) {
      result.value_rules = this.camelToSnakeDeep(segment.valueRules);
    }

    return result;
  }

  mapEInvoiceSettings(config: any): any {
    return {
      provider_type: config.providerType,
      api_url: config.apiUrl,
      username: config.username,
      password: '',
      tax_code: config.taxCode,
      company_name: config.companyName,
      company_address: config.companyAddress,
      pattern: config.pattern,
      serial: config.serial,
      default_currency: config.defaultCurrency,
      default_vat_rate: config.defaultVatRate,
      is_active: config.isActive,
    };
  }

  mapPaymentMethod(method: any): any {
    return {
      name: method.name,
      description: method.description,
      is_active: method.isActive,
    };
  }

  mapCorporateAccount(account: any): any {
    const omitted = this.omitKeys(account, [
      'id',
      'tenantId',
      'createdAt',
      'updatedAt',
      'createdBy',
      'createdByName',
    ]);
    return this.camelToSnakeDeep(omitted);
  }

  mapWarehouse(wh: any): any {
    return {
      name: wh.name,
      description: wh.description,
      is_default: wh.isDefault || false,
      scope: wh.scope || 'HOTEL',
      location: wh.location || undefined,
    };
  }

  mapStockItem(item: any): any {
    const result: any = {
      code: item.code,
      name: item.name,
      category: item.category,
      sub_category: item.subCategory,
      unit: item.unit,
      selling_price: item.sellingPrice,
      reorder_level: item.reorderLevel,
      is_active: item.isActive,
      is_per_guest_amenity: item.isPerGuestAmenity,
      has_expiry: item.hasExpiry,
      is_minibar_item: item.isMinibarItem,
    };

    // Export warehouse allocations (enriched by data collector)
    if (item.warehouseAllocations?.length) {
      result.warehouse_allocations = item.warehouseAllocations.map((a: any) => ({
        warehouse_name: a.warehouseName,
        initial_stock: a.currentStock,
        unit_price: a.averageCostPrice || 0,
      }));
    }

    return result;
  }

  mapPromotion(promo: any): any {
    const omitted = this.omitKeys(promo, [
      'id',
      'tenantId',
      'hotelId',
      'usageCount',
      'createdAt',
      'updatedAt',
    ]);
    return this.camelToSnakeDeep(omitted);
  }

  mapGuestService(service: any): any {
    const omitted = this.omitKeys(service, [
      'id',
      'tenantId',
      'hotelId',
      'createdAt',
      'updatedAt',
    ]);
    const mapped = this.camelToSnakeDeep(omitted);
    // Ensure serviceType is mapped as service_type (camelToSnake handles this)
    return mapped;
  }

  mapNotificationTemplate(template: any): any {
    return {
      name: template.name,
      channel: template.channel,
      provider: template.provider,
      provider_template_id: template.providerTemplateId,
      description: template.description,
      variables: template.variables,
      is_active: template.isActive,
    };
  }

  mapStaff(user: any): any {
    return {
      first_name: user.firstName,
      last_name: user.lastName,
      email: user.email,
      employee_id: user.employeeId,
      position: user.position,
      staff_status: user.staffStatus,
      roles: user.roles,
      phone: user.phone,
      department: user.department,
    };
  }
}
