import { Injectable, Inject, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { NATS_SERVICE } from '../../config/services';
import { OnboardingMapperService } from '../onboarding-mapper.service';
import { OnboardingContext, PricingYaml, RoomTypeYaml } from '../onboarding.interfaces';

@Injectable()
export class PricingStep {
  private readonly logger = new Logger(PricingStep.name);

  constructor(
    @Inject(NATS_SERVICE) private readonly natsClient: ClientProxy,
    private readonly mapper: OnboardingMapperService,
  ) {}

  async execute(
    pricing: PricingYaml,
    ctx: OnboardingContext,
    roomTypes?: RoomTypeYaml[],
  ): Promise<void> {
    // Step 0: Room type base rates
    if (pricing.room_type_base_rates?.length) {
      // Use explicit base rate declarations (with weekday/weekend/hourly)
      for (const rtbr of pricing.room_type_base_rates) {
        await this.createRoomTypeBaseRate(rtbr, ctx);
      }
    } else if (roomTypes?.length) {
      // Fallback: use room_types base_price (simple mode)
      for (const rt of roomTypes) {
        await this.createRoomTypeBaseRateSimple(rt, ctx);
      }
    }

    // Step 1: Rate plans — BASE first, then DERIVED
    const basePlans = pricing.rate_plans.filter((rp) => rp.type === 'BASE');
    const derivedPlans = pricing.rate_plans.filter((rp) => rp.type === 'DERIVED');

    for (const rp of basePlans) {
      await this.createRatePlan(rp, ctx);
    }
    for (const rp of derivedPlans) {
      await this.createRatePlan(rp, ctx);
    }

    // Step 2: Seasonal rates
    if (pricing.seasonal_rates) {
      for (const sr of pricing.seasonal_rates) {
        await this.createSeasonalRate(sr, ctx);
      }
    }

    // Step 3: Hourly pricing rules + peak periods
    if (pricing.hourly_pricing_rules?.length) {
      for (const rule of pricing.hourly_pricing_rules) {
        await this.createHourlyPricingRule(rule, ctx);
      }
    }

    // Step 4: Length-of-stay discounts
    if (pricing.los_discounts?.length) {
      for (const ld of pricing.los_discounts) {
        await this.createLosDiscount(ld, ctx);
      }
    }

    // Step 5: Meal plan rates
    if (pricing.meal_plan_rates?.length) {
      for (const mpr of pricing.meal_plan_rates) {
        await this.createMealPlanRate(mpr, ctx);
      }
    }

    // Step 6: Extra person charges
    if (pricing.extra_person_charges?.length) {
      for (const epc of pricing.extra_person_charges) {
        await this.createExtraPersonCharge(epc, ctx);
      }
    }
  }

  // ==========================================================================
  // Room Type Base Rates
  // ==========================================================================

  private async createRoomTypeBaseRate(
    rtbr: any,
    ctx: OnboardingContext,
  ): Promise<void> {
    try {
      const payload = this.mapper.mapRoomTypeBaseRate(
        rtbr, ctx.tenantId, ctx.hotelId, ctx.roomTypeMap,
      );
      if (!payload) {
        ctx.warnings.push(`Skipping base rate — room type "${rtbr.room_type}" not found`);
        return;
      }

      this.logger.log(`Creating base rate for ${rtbr.room_type}: ${rtbr.base_rate}`);
      const response = await firstValueFrom(
        this.natsClient.send('pricing.room-type-base-rates.upsert', payload),
      );
      if (!response?.success) {
        throw new Error(this.extractError(response));
      }

      ctx.created.push({
        step: 'pricing',
        entityType: 'RoomTypeBaseRate',
        id: response.data?.data?.id || response.data?.id || payload.roomTypeId,
        name: `${rtbr.room_type} — ${rtbr.base_rate.toLocaleString()} VND`,
      });
    } catch (e) {
      ctx.errors.push({ step: 'pricing', message: `Failed base rate "${rtbr.room_type}": ${e.message}` });
    }
  }

  private async createRoomTypeBaseRateSimple(
    rt: RoomTypeYaml,
    ctx: OnboardingContext,
  ): Promise<void> {
    const roomTypeId = ctx.roomTypeMap.get(rt.name);
    if (!roomTypeId) return;

    try {
      const payload = {
        tenantId: ctx.tenantId,
        hotelId: ctx.hotelId,
        roomTypeId,
        baseRate: rt.base_price,
        currency: 'VND',
        isActive: true,
      };

      this.logger.log(`Creating simple base rate for ${rt.name}: ${rt.base_price}`);
      const response = await firstValueFrom(
        this.natsClient.send('pricing.room-type-base-rates.upsert', payload),
      );
      if (!response?.success) {
        throw new Error(this.extractError(response));
      }

      ctx.created.push({
        step: 'pricing',
        entityType: 'RoomTypeBaseRate',
        id: response.data?.data?.id || response.data?.id || roomTypeId,
        name: `${rt.name} — ${rt.base_price.toLocaleString()} VND`,
      });
    } catch (e) {
      ctx.errors.push({ step: 'pricing', message: `Failed base rate "${rt.name}": ${e.message}` });
    }
  }

  // ==========================================================================
  // Rate Plans
  // ==========================================================================

  private async createRatePlan(rp: any, ctx: OnboardingContext): Promise<void> {
    try {
      const payload = this.mapper.mapRatePlan(rp, ctx.tenantId, ctx.hotelId, ctx.ratePlanMap);

      if (rp.type === 'DERIVED' && rp.parent_rate_plan && !payload.parentRatePlanId) {
        ctx.errors.push({
          step: 'pricing',
          message: `Cannot resolve parent rate plan "${rp.parent_rate_plan}" for "${rp.name}"`,
        });
        return;
      }

      this.logger.log(`Creating rate plan: ${rp.name} (${rp.type})`);
      const response = await firstValueFrom(
        this.natsClient.send('pricing.rate-plan.create', payload),
      );

      if (!response?.success || !response?.data) {
        throw new Error(this.extractError(response));
      }

      const ratePlanId = response.data.id;
      ctx.ratePlanMap.set(rp.name, ratePlanId);
      ctx.created.push({
        step: 'pricing',
        entityType: 'RatePlan',
        id: ratePlanId,
        name: rp.name,
      });
    } catch (e) {
      ctx.errors.push({ step: 'pricing', message: `Failed rate plan "${rp.name}": ${e.message}` });
    }
  }

  // ==========================================================================
  // Seasonal Rates
  // ==========================================================================

  private async createSeasonalRate(sr: any, ctx: OnboardingContext): Promise<void> {
    try {
      const payload = this.mapper.mapSeasonalRate(sr, ctx.tenantId, ctx.hotelId, ctx.roomTypeMap);
      if (!payload) {
        ctx.warnings.push(`Skipping seasonal rate "${sr.season_name}" — room type "${sr.room_type}" not found`);
        return;
      }

      this.logger.log(`Creating seasonal rate: ${sr.season_name} for ${sr.room_type}`);
      const response = await firstValueFrom(
        this.natsClient.send('pricing.seasonal-adjustments.create', payload),
      );

      if (!response?.success || !response?.data) {
        throw new Error(this.extractError(response));
      }

      ctx.created.push({
        step: 'pricing',
        entityType: 'SeasonalRate',
        id: response.data.data?.id || response.data.id || 'created',
        name: sr.season_name,
      });
    } catch (e) {
      ctx.errors.push({ step: 'pricing', message: `Failed seasonal rate "${sr.season_name}": ${e.message}` });
    }
  }

  // ==========================================================================
  // Hourly Pricing Rules
  // ==========================================================================

  private async createHourlyPricingRule(rule: any, ctx: OnboardingContext): Promise<void> {
    try {
      const payload = this.mapper.mapHourlyPricingRule(
        rule, ctx.tenantId, ctx.hotelId, ctx.roomTypeMap,
      );
      if (!payload) {
        ctx.warnings.push(`Skipping hourly rule — room type "${rule.room_type}" not found`);
        return;
      }

      this.logger.log(`Creating hourly pricing rule for ${rule.room_type}`);
      const response = await firstValueFrom(
        this.natsClient.send('pricing.hourly-rules.create', payload),
      );

      if (!response?.success) {
        throw new Error(this.extractError(response));
      }

      const ruleId = response.data?.data?.id || response.data?.id;
      ctx.created.push({
        step: 'pricing',
        entityType: 'HourlyPricingRule',
        id: ruleId || 'created',
        name: `Giá theo giờ: ${rule.room_type}`,
      });

      // Create peak periods (depends on ruleId)
      if (ruleId && rule.peak_periods?.length) {
        for (const pp of rule.peak_periods) {
          await this.createHourlyPeakPeriod(pp, ruleId, ctx);
        }
      }
    } catch (e) {
      ctx.errors.push({ step: 'pricing', message: `Failed hourly rule "${rule.room_type}": ${e.message}` });
    }
  }

  private async createHourlyPeakPeriod(
    pp: any,
    ruleId: string,
    ctx: OnboardingContext,
  ): Promise<void> {
    try {
      const payload = this.mapper.mapHourlyPeakPeriod(pp, ctx.tenantId, ctx.hotelId, ruleId);

      this.logger.log(`Creating peak period: ${pp.period_name}`);
      const response = await firstValueFrom(
        this.natsClient.send('pricing.hourly-peak-periods.create', payload),
      );

      if (!response?.success) {
        throw new Error(this.extractError(response));
      }

      ctx.created.push({
        step: 'pricing',
        entityType: 'HourlyPeakPeriod',
        id: response.data?.data?.id || response.data?.id || 'created',
        name: pp.period_name,
      });
    } catch (e) {
      ctx.errors.push({ step: 'pricing', message: `Failed peak period "${pp.period_name}": ${e.message}` });
    }
  }

  // ==========================================================================
  // Length-of-Stay Discounts
  // ==========================================================================

  private async createLosDiscount(ld: any, ctx: OnboardingContext): Promise<void> {
    try {
      const payload = this.mapper.mapLosDiscount(ld, ctx.tenantId, ctx.hotelId, ctx.roomTypeMap);
      if (!payload) {
        ctx.warnings.push(`Skipping LOS discount — room type "${ld.room_type}" not found`);
        return;
      }

      this.logger.log(`Creating LOS discount: ${ld.min_nights}+ nights`);
      const response = await firstValueFrom(
        this.natsClient.send('pricing.los-discounts.create', payload),
      );

      if (!response?.success) {
        throw new Error(this.extractError(response));
      }

      ctx.created.push({
        step: 'pricing',
        entityType: 'LosDiscount',
        id: response.data?.data?.id || response.data?.id || 'created',
        name: ld.description || `${ld.min_nights}+ đêm`,
      });
    } catch (e) {
      ctx.errors.push({ step: 'pricing', message: `Failed LOS discount: ${e.message}` });
    }
  }

  // ==========================================================================
  // Meal Plan Rates
  // ==========================================================================

  private async createMealPlanRate(mpr: any, ctx: OnboardingContext): Promise<void> {
    try {
      const payload = this.mapper.mapMealPlanRate(mpr, ctx.tenantId, ctx.hotelId, ctx.roomTypeMap);
      if (!payload) {
        ctx.warnings.push(`Skipping meal plan — room type "${mpr.room_type}" not found`);
        return;
      }

      this.logger.log(`Creating meal plan rate: ${mpr.meal_plan_type} for ${mpr.room_type}`);
      const response = await firstValueFrom(
        this.natsClient.send('pricing.meal-plan-rates.create', payload),
      );

      if (!response?.success) {
        throw new Error(this.extractError(response));
      }

      ctx.created.push({
        step: 'pricing',
        entityType: 'MealPlanRate',
        id: response.data?.data?.id || response.data?.id || 'created',
        name: `${mpr.room_type} — ${mpr.meal_plan_type}`,
      });
    } catch (e) {
      ctx.errors.push({ step: 'pricing', message: `Failed meal plan "${mpr.meal_plan_type}": ${e.message}` });
    }
  }

  // ==========================================================================
  // Extra Person Charges
  // ==========================================================================

  private async createExtraPersonCharge(epc: any, ctx: OnboardingContext): Promise<void> {
    try {
      const payload = this.mapper.mapExtraPersonCharge(epc, ctx.tenantId, ctx.hotelId, ctx.roomTypeMap);
      if (!payload) {
        ctx.warnings.push(`Skipping extra person charge — room type "${epc.room_type}" not found`);
        return;
      }

      this.logger.log(`Creating extra person charge for ${epc.room_type}`);
      const response = await firstValueFrom(
        this.natsClient.send('pricing.extra-person-charges.create', payload),
      );

      if (!response?.success) {
        throw new Error(this.extractError(response));
      }

      ctx.created.push({
        step: 'pricing',
        entityType: 'ExtraPersonCharge',
        id: response.data?.data?.id || response.data?.id || 'created',
        name: `${epc.room_type} — tối đa ${epc.max_occupancy} khách`,
      });
    } catch (e) {
      ctx.errors.push({ step: 'pricing', message: `Failed extra person charge "${epc.room_type}": ${e.message}` });
    }
  }

  // ==========================================================================
  // Helpers
  // ==========================================================================

  private extractError(response: any): string {
    return response?.message?.en || response?.message?.vi || response?.message || response?.error || JSON.stringify(response);
  }
}
