import { Injectable } from '@nestjs/common';

@Injectable()
export class OnboardingMapperService {
  /**
   * Recursively convert all keys from snake_case to camelCase
   */
  snakeToCamelDeep(obj: any): any {
    if (obj === null || obj === undefined) return obj;
    if (Array.isArray(obj)) return obj.map((item) => this.snakeToCamelDeep(item));
    if (typeof obj !== 'object') return obj;
    if (obj instanceof Date) return obj;

    const result: Record<string, any> = {};
    for (const [key, value] of Object.entries(obj)) {
      const camelKey = this.snakeToCamel(key);
      result[camelKey] = this.snakeToCamelDeep(value);
    }
    return result;
  }

  private snakeToCamel(str: string): string {
    return str.replace(/_([a-z0-9])/g, (_, char) => char.toUpperCase());
  }

  /**
   * Convert YAML features object to string array (matching seeder format)
   * e.g. { square_meters: 28, view: "City", balcony: true } → ["28 sqm", "City View", "Balcony"]
   */
  private featuresToArray(features: Record<string, any>): string[] {
    const result: string[] = [];
    for (const [key, value] of Object.entries(features)) {
      if (value === false || value === null || value === undefined) continue;
      if (value === true) {
        result.push(this.featureKeyToLabel(key));
      } else {
        result.push(`${this.featureKeyToLabel(key)}: ${value}`);
      }
    }
    return result;
  }

  private featureKeyToLabel(key: string): string {
    const labels: Record<string, string> = {
      square_meters: 'Square Meters',
      bedroom_count: 'Bedrooms',
      bathroom_count: 'Bathrooms',
      floor_type: 'Floor',
      view: 'View',
      balcony: 'Balcony',
      smoking: 'Smoking',
      connecting_room: 'Connecting Room',
      separate_living_area: 'Separate Living Area',
      jacuzzi: 'Jacuzzi',
      dining_area: 'Dining Area',
      private_pool: 'Private Pool',
    };
    return labels[key] || key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  }

  /**
   * Map YAML adjustment_type values to contract enum values
   * YAML uses FIXED_AMOUNT, contract uses FIXED
   */
  mapAdjustmentType(yamlType: string): string {
    if (yamlType === 'FIXED_AMOUNT') return 'FIXED';
    return yamlType; // PERCENTAGE stays as-is
  }

  /**
   * Map room type YAML → CreateRoomTypeRequest
   * Key rename: base_price → baseRate
   */
  mapRoomType(
    yaml: any,
    tenantId: string,
    hotelId: string,
  ): any {
    return {
      tenantId,
      hotelId,
      name: yaml.name,
      description: yaml.description || undefined,
      baseRate: yaml.base_price,  // YAML base_price → contract baseRate
      capacity: yaml.capacity,
      numberOfBeds: yaml.number_of_beds || 1,
      amenities: yaml.amenities || [],
      features: yaml.features ? this.featuresToArray(yaml.features) : undefined,
      images: yaml.images || [],
    };
  }

  /**
   * Map rate plan YAML → CreateRatePlanRequest
   */
  mapRatePlan(
    yaml: any,
    tenantId: string,
    hotelId: string,
    ratePlanMap: Map<string, string>,
  ): any {
    const mapped: any = {
      tenantId,
      hotelId,
      name: yaml.name,
      description: yaml.description || undefined,
      type: yaml.type,
      isActive: yaml.is_active !== false,
      mealPlan: yaml.meal_plan || undefined,
      paymentType: yaml.payment_type || undefined,
      depositPercent: yaml.deposit_percent ?? undefined,
    };

    // Cancellation policy — deep camelCase
    if (yaml.cancellation_policy) {
      mapped.cancellationPolicy = this.snakeToCamelDeep(yaml.cancellation_policy);
    }

    // DERIVED rate plan: resolve parent name → UUID
    if (yaml.type === 'DERIVED' && yaml.parent_rate_plan) {
      const parentId = ratePlanMap.get(yaml.parent_rate_plan);
      if (parentId) {
        mapped.parentRatePlanId = parentId;
      }
      mapped.derivationType = yaml.derivation_type;
      mapped.derivationValue = yaml.derivation_value;
    }

    return mapped;
  }

  /**
   * Map seasonal rate YAML → CreateSeasonalAdjustmentRequest
   */
  mapSeasonalRate(
    yaml: any,
    tenantId: string,
    hotelId: string,
    roomTypeMap: Map<string, string>,
  ): any | null {
    const roomTypeId = roomTypeMap.get(yaml.room_type);
    if (!roomTypeId) return null;

    return {
      tenantId,
      hotelId,
      roomTypeId,
      seasonName: yaml.season_name,
      startDate: yaml.start_date,
      endDate: yaml.end_date,
      adjustmentType: this.mapAdjustmentType(yaml.adjustment_type),
      adjustmentValue: yaml.adjustment_value,
      description: yaml.description || undefined,
      isActive: yaml.is_active !== false,
    };
  }

  /**
   * Map room type base rate YAML → UpsertRoomTypeBaseRateRequest
   */
  mapRoomTypeBaseRate(
    yaml: any,
    tenantId: string,
    hotelId: string,
    roomTypeMap: Map<string, string>,
  ): any | null {
    const roomTypeId = roomTypeMap.get(yaml.room_type);
    if (!roomTypeId) return null;

    return {
      tenantId,
      hotelId,
      roomTypeId,
      baseRate: yaml.base_rate,
      weekdayRate: yaml.weekday_rate || undefined,
      weekendRate: yaml.weekend_rate || undefined,
      hourlyRate: yaml.hourly_rate || undefined,
      useWeekdayWeekend: yaml.use_weekday_weekend || false,
      currency: yaml.currency || 'VND',
      isActive: true,
    };
  }

  /**
   * Map hourly pricing rule YAML → CreateHourlyPricingRuleRequest
   */
  mapHourlyPricingRule(
    yaml: any,
    tenantId: string,
    hotelId: string,
    roomTypeMap: Map<string, string>,
  ): any | null {
    const roomTypeId = roomTypeMap.get(yaml.room_type);
    if (!roomTypeId) return null;

    return {
      tenantId,
      hotelId,
      dto: {
        roomTypeId,
        hourlyBlocks: (yaml.hourly_blocks || []).map((b: any) => ({
          blockName: b.block_name,
          fromHour: b.from_hour,
          toHour: b.to_hour,
          ratePerHour: b.rate_per_hour,
          isFlat: b.is_flat || undefined,
          flatAmount: b.flat_amount || undefined,
        })),
        minHours: yaml.min_hours,
        maxHours: yaml.max_hours,
        pricingStrategy: yaml.pricing_strategy,
        fallbackHourlyRate: yaml.fallback_hourly_rate || undefined,
        enableDynamicAdjustments: yaml.enable_dynamic_adjustments || false,
        currency: yaml.currency || 'VND',
        priority: yaml.priority || 0,
        description: yaml.description || undefined,
      },
    };
  }

  /**
   * Map hourly peak period YAML → CreatePeakPeriodRequest
   */
  mapHourlyPeakPeriod(
    yaml: any,
    tenantId: string,
    hotelId: string,
    ruleId: string,
  ): any {
    return {
      tenantId,
      hotelId,
      ruleId,
      dto: {
        periodName: yaml.period_name,
        startTime: yaml.start_time,
        endTime: yaml.end_time,
        daysOfWeek: yaml.days_of_week,
        adjustmentType: yaml.adjustment_type,
        multiplier: yaml.multiplier,
        fixedAdjustment: yaml.fixed_adjustment || undefined,
        priority: yaml.priority || 0,
      },
    };
  }

  /**
   * Map LOS discount YAML → CreateLosDiscountRequest
   */
  mapLosDiscount(
    yaml: any,
    tenantId: string,
    hotelId: string,
    roomTypeMap: Map<string, string>,
  ): any | null {
    const roomTypeId = yaml.room_type ? roomTypeMap.get(yaml.room_type) : undefined;
    if (yaml.room_type && !roomTypeId) return null;

    return {
      tenantId,
      hotelId,
      roomTypeId: roomTypeId || undefined,
      minNights: yaml.min_nights,
      maxNights: yaml.max_nights || undefined,
      discountType: yaml.discount_type,
      discountValue: yaml.discount_value,
      description: yaml.description || undefined,
      currency: yaml.currency || 'VND',
      isActive: yaml.is_active !== false,
    };
  }

  /**
   * Map meal plan rate YAML → CreateMealPlanRateRequest
   */
  mapMealPlanRate(
    yaml: any,
    tenantId: string,
    hotelId: string,
    roomTypeMap: Map<string, string>,
  ): any | null {
    const roomTypeId = roomTypeMap.get(yaml.room_type);
    if (!roomTypeId) return null;

    return {
      tenantId,
      hotelId,
      roomTypeId,
      mealPlanType: yaml.meal_plan_type,
      description: yaml.description || undefined,
      additionalCharge: yaml.additional_charge,
      currency: yaml.currency || 'VND',
      isActive: yaml.is_active !== false,
    };
  }

  /**
   * Map extra person charge YAML → CreateExtraPersonChargeRequest
   */
  mapExtraPersonCharge(
    yaml: any,
    tenantId: string,
    hotelId: string,
    roomTypeMap: Map<string, string>,
  ): any | null {
    const roomTypeId = roomTypeMap.get(yaml.room_type);
    if (!roomTypeId) return null;

    return {
      tenantId,
      hotelId,
      roomTypeId,
      standardOccupancy: yaml.standard_occupancy,
      maxOccupancy: yaml.max_occupancy,
      extraAdultCharge: yaml.extra_adult_charge,
      extraChildCharge: yaml.extra_child_charge || undefined,
      childMaxAge: yaml.child_max_age || 12,
      currency: yaml.currency || 'VND',
      isActive: yaml.is_active !== false,
    };
  }

  /**
   * Map housekeeping amenity YAML → CreateAmenityNatsRequest
   */
  mapHousekeepingAmenity(
    yaml: any,
    tenantId: string,
    hotelId: string,
  ): any {
    return {
      tenantId,
      hotelId,
      name: yaml.name,
      description: yaml.description || undefined,
      category: yaml.category || undefined,
      cost: yaml.cost || 0,
      estimatedTime: yaml.estimated_time || undefined,
      isAvailable: yaml.is_available !== false,
    };
  }

  /**
   * Map loyalty program YAML → CreateLoyaltyProgramNatsRequest
   * Deep camelCase for earningRules and redemptionRules (stored as JSONB)
   */
  mapLoyaltyProgram(
    yaml: any,
    tenantId: string,
    hotelId?: string,
  ): any {
    return {
      tenantId,
      hotelId: hotelId || undefined,
      name: yaml.name,
      description: yaml.description || undefined,
      isActive: yaml.is_active !== false,
      tierBasis: yaml.tier_basis || undefined,
      pointsValidityPeriod: yaml.points_validity_period || undefined,
      earningRules: yaml.earning_rules
        ? this.snakeToCamelDeep(yaml.earning_rules)
        : undefined,
      redemptionRules: yaml.redemption_rules
        ? this.snakeToCamelDeep(yaml.redemption_rules)
        : undefined,
    };
  }

  /**
   * Map loyalty tier YAML → CreateLoyaltyTierNatsRequest
   * Key renames: min_points → minimumPoints, tier_order → order
   * Deep camelCase for benefits (stored as JSONB)
   */
  mapLoyaltyTier(
    yaml: any,
    tenantId: string,
    programId: string,
  ): any {
    return {
      programId,
      tenantId,
      createTierDto: {
        tenantId,
        programId,
        name: yaml.name,
        minimumPoints: yaml.min_points,       // min_points → minimumPoints (not simple camelCase)
        pointsMultiplier: yaml.points_multiplier || 1.0,
        order: yaml.tier_order,               // tier_order → order (explicit rename)
        isActive: true,
        benefits: yaml.benefits
          ? this.snakeToCamelDeep(yaml.benefits)
          : undefined,
      },
    };
  }

  /**
   * Map staff YAML → CreateStaffDto body
   */
  mapStaff(
    yaml: any,
    tenantId: string,
    hotelId: string,
    tempPassword: string,
  ): any {
    return {
      email: yaml.email,
      password: tempPassword,
      firstName: yaml.first_name,
      lastName: yaml.last_name,
      tenantId,
      hotelId: hotelId || null, // empty → null for chain-level staff
      roles: yaml.roles,
      phone: yaml.phone || undefined,
      position: yaml.position || undefined,
      department: yaml.department || undefined,
      employeeId: yaml.employee_id || undefined,
      staffStatus: yaml.staff_status || 'ACTIVE',
    };
  }

  /**
   * Map customer segment YAML → CreateSegmentNatsRequest
   * All rule objects (rfm_rules, behavioral_rules, etc.) are deep camelCased
   */
  mapCustomerSegment(yaml: any, tenantId: string): any {
    const payload: any = {
      tenantId,
      name: yaml.name,
      description: yaml.description || undefined,
      type: yaml.type,
      status: yaml.status || 'ACTIVE',
      autoUpdate: yaml.auto_update !== false,
      updateFrequency: yaml.update_frequency || undefined,
    };

    if (yaml.criteria) {
      payload.criteria = this.snakeToCamelDeep(yaml.criteria);
    }
    if (yaml.rfm_rules) {
      payload.rfmRules = this.snakeToCamelDeep(yaml.rfm_rules);
    }
    if (yaml.behavioral_rules) {
      payload.behavioralRules = this.snakeToCamelDeep(yaml.behavioral_rules);
    }
    if (yaml.demographic_rules) {
      payload.demographicRules = this.snakeToCamelDeep(yaml.demographic_rules);
    }
    if (yaml.value_rules) {
      payload.valueRules = this.snakeToCamelDeep(yaml.value_rules);
    }

    return payload;
  }

  /**
   * Map e-invoice settings YAML → SaveProviderConfigNatsRequest
   */
  mapEInvoiceSettings(yaml: any, tenantId: string, hotelId: string): any {
    return {
      tenantId,
      hotelId: hotelId || undefined,
      providerType: yaml.provider_type,
      apiUrl: yaml.api_url,
      username: yaml.username || '',
      password: yaml.password || '',
      apiKey: yaml.api_key || undefined,
      serialCert: yaml.serial_cert || undefined,
      taxCode: yaml.tax_code,
      companyName: yaml.company_name,
      companyAddress: yaml.company_address,
      pattern: yaml.pattern,
      serial: yaml.serial,
      defaultCurrency: yaml.default_currency || 'VND',
      defaultVatRate: yaml.default_vat_rate ?? 8,
    };
  }

  /**
   * Map payment method YAML → CreatePaymentMethodNatsRequest
   */
  mapPaymentMethod(yaml: any, tenantId: string, hotelId: string): any {
    return {
      tenantId,
      hotelId,
      name: yaml.name,
      description: yaml.description || undefined,
      isActive: yaml.is_active !== false,
    };
  }

  /**
   * Map corporate account YAML → CreateCorporateAccountNatsRequest
   */
  mapCorporateAccount(yaml: any, tenantId: string): any {
    return {
      tenantId,
      companyName: yaml.company_name,
      industry: yaml.industry || undefined,
      taxCode: yaml.tax_code || undefined,
      address: yaml.address || undefined,
      contactPerson: yaml.contact_person || undefined,
      contactEmail: yaml.contact_email || undefined,
      contactPhone: yaml.contact_phone || undefined,
      paymentMethod: yaml.payment_method || undefined,
      paymentTermDays: yaml.payment_term_days ?? 30,
      creditLimit: yaml.credit_limit || undefined,
      contractNumber: yaml.contract_number || undefined,
      contractStartDate: yaml.contract_start_date || undefined,
      contractEndDate: yaml.contract_end_date || undefined,
      projectedRoomNights: yaml.projected_room_nights || undefined,
      contractStatus: yaml.contract_status || undefined,
      renewalReminderDays: yaml.renewal_reminder_days ?? 30,
      notes: yaml.notes || undefined,
      createdBy: '00000000-0000-0000-0000-000000000000', // system import
      createdByName: 'System Import',
    };
  }

  /**
   * Map warehouse YAML → CreateWarehouseRequest
   */
  mapWarehouse(yaml: any, tenantId: string, hotelId?: string): any {
    return {
      tenantId,
      hotelId: hotelId || undefined,
      name: yaml.name,
      description: yaml.description || undefined,
      isDefault: yaml.is_default || false,
      scope: yaml.scope || 'HOTEL',
      location: yaml.location || undefined,
    };
  }

  /**
   * Map stock item YAML → CreateItemRequest (tenant-level, no hotelId)
   */
  mapStockItem(yaml: any, tenantId: string): any {
    return {
      tenantId,
      code: yaml.code || undefined,
      name: yaml.name,
      category: yaml.category,
      subCategory: yaml.sub_category || undefined,
      unit: yaml.unit,
      sellingPrice: yaml.selling_price || undefined,
      reorderLevel: yaml.reorder_level || undefined,
      isMinibarItem: yaml.is_minibar_item || false,
      isPerGuestAmenity: yaml.is_per_guest_amenity || false,
      hasExpiry: yaml.has_expiry || false,
      imageUrl: yaml.image_url || undefined,
      notes: yaml.notes || undefined,
    };
  }

  /**
   * Map promotion YAML → CreatePromotionRequest
   */
  mapPromotion(
    yaml: any,
    tenantId: string,
    hotelId?: string,
    isChainLevel: boolean = false,
  ): any {
    return {
      tenantId,
      hotelId: hotelId || undefined,
      promotionScope: isChainLevel ? 'CHAIN' : 'HOTEL',
      name: yaml.name,
      code: yaml.code,
      description: yaml.description || undefined,
      startDate: yaml.start_date,
      endDate: yaml.end_date,
      discountType: yaml.discount_type,
      discountValue: yaml.discount_value,
      freeNightStayRequired: yaml.free_night_stay_required || undefined,
      freeNightCount: yaml.free_night_count || undefined,
      applicableRoomTypes: yaml.applicable_room_types || undefined,
      applicableChannels: yaml.applicable_channels || undefined,
      minimumStay: yaml.minimum_stay || undefined,
      maximumStay: yaml.maximum_stay || undefined,
      minimumAdvanceBookingDays: yaml.minimum_advance_booking_days || undefined,
      maximumAdvanceBookingDays: yaml.maximum_advance_booking_days || undefined,
      blackoutDates: yaml.blackout_dates || undefined,
      usageLimit: yaml.usage_limit ?? 0,
      maxUsagePerCustomer: yaml.max_usage_per_customer || undefined,
      flashSaleStartTime: yaml.flash_sale_start_time || undefined,
      flashSaleEndTime: yaml.flash_sale_end_time || undefined,
      isActive: yaml.is_active !== false,
    };
  }

  /**
   * Map guest service YAML → CreateGuestServiceNatsRequest
   */
  mapGuestService(yaml: any, tenantId: string, hotelId: string): any {
    return {
      tenantId,
      hotelId,
      name: yaml.name,
      description: yaml.description || undefined,
      serviceType: yaml.service_type,
      status: yaml.status || 'ACTIVE',
      price: yaml.price || undefined,
      currency: yaml.currency || undefined,
      durationMinutes: yaml.duration_minutes || undefined,
      maxCapacity: yaml.max_capacity || undefined,
      requiresBooking: yaml.requires_booking || false,
      advanceBookingHours: yaml.advance_booking_hours || undefined,
      operatingHours: yaml.operating_hours || undefined,
      location: yaml.location || undefined,
      contactInfo: yaml.contact_info || undefined,
      amenities: yaml.amenities || undefined,
      specialRequirements: yaml.special_requirements || undefined,
    };
  }

  /**
   * Map notification template YAML → CreateNotificationTemplateNatsRequest
   */
  mapNotificationTemplate(yaml: any, tenantId: string): any {
    return {
      tenantId,
      name: yaml.name,
      channel: yaml.channel,
      provider: yaml.provider,
      providerTemplateId: yaml.provider_template_id,
      description: yaml.description || undefined,
      variables: yaml.variables || [],
      isActive: yaml.is_active !== false,
    };
  }

  /**
   * Map hotel YAML → tenant creation payload
   */
  mapTenantCreate(yaml: any, type: string, chainId?: string): any {
    const payload: any = {
      name: yaml.name,
      type,
      slug: yaml.slug,
      // code: auto-generated by user-service (max existing + 1)
      description: yaml.description || undefined,
      contactEmail: yaml.contact_email,
      contactPhone: yaml.contact_phone || undefined,
      address: yaml.address || undefined,
      city: yaml.city || undefined,
      country: yaml.country || undefined,
      skipHotelSync: true, // Import pipeline creates hotel separately via hotelStep
    };

    if (chainId) {
      payload.chainId = chainId;
    }

    // Tenant-level operation settings
    if (yaml.tenant_settings || yaml.operation_settings) {
      payload.operationSettings = this.snakeToCamelDeep(
        yaml.tenant_settings || yaml.operation_settings,
      );
    }

    return payload;
  }

  /**
   * Map hotel YAML → hotel creation payload
   */
  mapHotelCreate(yaml: any, tenantId: string, chainId?: string): any {
    const hotelData: any = {
      tenantId,
      name: yaml.name,
      description: yaml.description || undefined,
      address: yaml.address || undefined,
      city: yaml.city || undefined,
      country: yaml.country || undefined,
      postalCode: yaml.postal_code || undefined,
      latitude: yaml.latitude || undefined,
      longitude: yaml.longitude || undefined,
      phone: yaml.phone || undefined,
      email: yaml.email || undefined,
      website: yaml.website || undefined,
      stars: yaml.stars || undefined,
      status: yaml.status || 'ACTIVE',
      amenities: yaml.amenities || [],
    };

    if (chainId) {
      hotelData.chainId = chainId;
    }

    // Operation settings — deep camelCase all nested keys
    if (yaml.operation_settings) {
      hotelData.operationSettings = this.snakeToCamelDeep(yaml.operation_settings);

      // Also set top-level fields that are stored separately
      const ops = yaml.operation_settings;
      if (ops.check_in_time) hotelData.checkInTime = ops.check_in_time;
      if (ops.check_out_time) hotelData.checkOutTime = ops.check_out_time;
      if (ops.timezone) hotelData.timezone = ops.timezone;
      if (ops.currency) hotelData.currency = ops.currency;
    }

    // Policies — deep camelCase all nested keys
    if (yaml.policies) {
      hotelData.policies = this.snakeToCamelDeep(yaml.policies);
    }

    return hotelData;
  }
}
