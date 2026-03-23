import { Injectable, Inject, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { NATS_SERVICE } from '../../config/services';
import { OnboardingMapperService } from '../onboarding-mapper.service';
import { OnboardingContext, PromotionYaml } from '../onboarding.interfaces';

@Injectable()
export class PromotionStep {
  private readonly logger = new Logger(PromotionStep.name);

  constructor(
    @Inject(NATS_SERVICE) private readonly natsClient: ClientProxy,
    private readonly mapper: OnboardingMapperService,
  ) {}

  async execute(
    promotions: PromotionYaml[],
    ctx: OnboardingContext,
    isChainLevel: boolean = false,
  ): Promise<void> {
    if (!promotions?.length) return;

    for (const promo of promotions) {
      try {
        const payload = this.mapper.mapPromotion(
          promo,
          ctx.tenantId,
          isChainLevel ? undefined : ctx.hotelId,
          isChainLevel,
        );

        this.logger.log(`Creating promotion: ${promo.name} (${promo.code})`);

        const response = await firstValueFrom(
          this.natsClient.send('pricing.promotions.create', payload),
        );

        if (!response?.success || !response?.data) {
          throw new Error(response?.message?.en || response?.message?.vi || response?.message || response?.error || JSON.stringify(response));
        }

        ctx.created.push({
          step: 'promotion',
          entityType: 'Promotion',
          id: response.data.id,
          name: promo.name,
          details: { code: promo.code, discountType: promo.discount_type },
        });
      } catch (e) {
        ctx.errors.push({
          step: 'promotion',
          message: `Failed to create promotion "${promo.name}": ${e.message}`,
        });
      }
    }
  }
}
