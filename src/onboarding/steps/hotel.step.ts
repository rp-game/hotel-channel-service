import { Injectable, Inject, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { NATS_SERVICE } from '../../config/services';
import { OnboardingMapperService } from '../onboarding-mapper.service';
import { OnboardingContext, HotelYaml } from '../onboarding.interfaces';

@Injectable()
export class HotelStep {
  private readonly logger = new Logger(HotelStep.name);

  constructor(
    @Inject(NATS_SERVICE) private readonly natsClient: ClientProxy,
    private readonly mapper: OnboardingMapperService,
  ) {}

  async execute(
    hotelYaml: HotelYaml,
    ctx: OnboardingContext,
    chainId?: string,
  ): Promise<string> {
    const hotelData = this.mapper.mapHotelCreate(hotelYaml, ctx.tenantId, chainId);

    this.logger.log(`Creating hotel: ${hotelYaml.name}`);

    const response = await firstValueFrom(
      this.natsClient.send('hotels.create', hotelData),
    );

    if (!response?.success || !response?.data) {
      const msg = response?.message?.en || response?.message?.vi || response?.message || response?.error || JSON.stringify(response);
      this.logger.error(`Hotel creation failed. Response: ${JSON.stringify(response)}`);
      throw new Error(`Failed to create hotel: ${msg}`);
    }

    const hotelId = response.data.id;
    ctx.hotelId = hotelId;
    ctx.created.push({
      step: 'hotel',
      entityType: 'Hotel',
      id: hotelId,
      name: hotelYaml.name,
    });

    this.logger.log(`Hotel created: ${hotelId}`);

    // Resolve hotel code for CMS (numeric code from tenant)
    await this.resolveHotelCode(ctx);

    return hotelId;
  }

  /**
   * After hotel creation, fetch the tenant to get numeric code for CMS
   */
  private async resolveHotelCode(ctx: OnboardingContext): Promise<void> {
    try {
      // Small delay to allow cache propagation
      await new Promise((resolve) => setTimeout(resolve, 500));

      const response = await firstValueFrom(
        this.natsClient.send('tenant.findBySlug', { slug: ctx.tenantSlug }),
      );

      if (response?.success && response?.data?.code) {
        ctx.hotelCode = response.data.code;
        this.logger.log(`Resolved hotel code: ${ctx.hotelCode}`);
      }
    } catch (e) {
      ctx.warnings.push(
        `Could not resolve hotel code for CMS: ${e.message}`,
      );
    }
  }
}
