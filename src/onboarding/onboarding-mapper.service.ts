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
      features: yaml.features ? this.snakeToCamelDeep(yaml.features) : undefined,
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
      hotelId,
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
   * Map hotel YAML → tenant creation payload
   */
  mapTenantCreate(yaml: any, type: string, chainId?: string): any {
    const payload: any = {
      name: yaml.name,
      type,
      slug: yaml.slug,
      description: yaml.description || undefined,
      contactEmail: yaml.contact_email,
      contactPhone: yaml.contact_phone || undefined,
      address: yaml.address || undefined,
      city: yaml.city || undefined,
      country: yaml.country || undefined,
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
