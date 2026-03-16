import { Injectable, Inject, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { NATS_SERVICE } from '../../config/services';
import { OnboardingMapperService } from '../onboarding-mapper.service';
import { OnboardingContext, PricingYaml } from '../onboarding.interfaces';

@Injectable()
export class PricingStep {
  private readonly logger = new Logger(PricingStep.name);

  constructor(
    @Inject(NATS_SERVICE) private readonly natsClient: ClientProxy,
    private readonly mapper: OnboardingMapperService,
  ) {}

  async execute(pricing: PricingYaml, ctx: OnboardingContext): Promise<void> {
    // Create rate plans: BASE first, then DERIVED
    const basePlans = pricing.rate_plans.filter((rp) => rp.type === 'BASE');
    const derivedPlans = pricing.rate_plans.filter((rp) => rp.type === 'DERIVED');

    for (const rp of basePlans) {
      await this.createRatePlan(rp, ctx);
    }

    for (const rp of derivedPlans) {
      await this.createRatePlan(rp, ctx);
    }

    // Create seasonal rates
    if (pricing.seasonal_rates) {
      for (const sr of pricing.seasonal_rates) {
        await this.createSeasonalRate(sr, ctx);
      }
    }
  }

  private async createRatePlan(rp: any, ctx: OnboardingContext): Promise<void> {
    try {
      const payload = this.mapper.mapRatePlan(
        rp,
        ctx.tenantId,
        ctx.hotelId,
        ctx.ratePlanMap,
      );

      // Check DERIVED parent resolution
      if (rp.type === 'DERIVED' && rp.parent_rate_plan && !payload.parentRatePlanId) {
        ctx.errors.push({
          step: 'pricing',
          message: `Cannot resolve parent rate plan "${rp.parent_rate_plan}" for derived plan "${rp.name}"`,
        });
        return;
      }

      this.logger.log(`Creating rate plan: ${rp.name} (${rp.type})`);

      const response = await firstValueFrom(
        this.natsClient.send('pricing.rate-plan.create', payload),
      );

      if (!response?.success || !response?.data) {
        throw new Error(response?.error || 'Unknown error');
      }

      const ratePlanId = response.data.id;
      ctx.ratePlanMap.set(rp.name, ratePlanId);
      ctx.created.push({
        step: 'pricing',
        entityType: 'RatePlan',
        id: ratePlanId,
        name: rp.name,
      });

      this.logger.log(`Rate plan created: ${rp.name} → ${ratePlanId}`);
    } catch (e) {
      ctx.errors.push({
        step: 'pricing',
        message: `Failed to create rate plan "${rp.name}": ${e.message}`,
      });
    }
  }

  private async createSeasonalRate(sr: any, ctx: OnboardingContext): Promise<void> {
    try {
      const payload = this.mapper.mapSeasonalRate(
        sr,
        ctx.tenantId,
        ctx.hotelId,
        ctx.roomTypeMap,
      );

      if (!payload) {
        ctx.warnings.push(
          `Skipping seasonal rate "${sr.season_name}" — room type "${sr.room_type}" not found`,
        );
        return;
      }

      this.logger.log(`Creating seasonal rate: ${sr.season_name} for ${sr.room_type}`);

      const response = await firstValueFrom(
        this.natsClient.send('pricing.seasonal-adjustments.create', payload),
      );

      if (!response?.success || !response?.data) {
        throw new Error(response?.error || 'Unknown error');
      }

      ctx.created.push({
        step: 'pricing',
        entityType: 'SeasonalRate',
        id: response.data.data?.id || response.data.id || 'created',
        name: sr.season_name,
      });
    } catch (e) {
      ctx.errors.push({
        step: 'pricing',
        message: `Failed to create seasonal rate "${sr.season_name}": ${e.message}`,
      });
    }
  }
}
