import { Injectable, Inject, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { NATS_SERVICE } from '../../config/services';
import { OnboardingMapperService } from '../onboarding-mapper.service';
import { OnboardingContext, HousekeepingYaml } from '../onboarding.interfaces';

@Injectable()
export class HousekeepingStep {
  private readonly logger = new Logger(HousekeepingStep.name);

  constructor(
    @Inject(NATS_SERVICE) private readonly natsClient: ClientProxy,
    private readonly mapper: OnboardingMapperService,
  ) {}

  async execute(
    housekeeping: HousekeepingYaml,
    ctx: OnboardingContext,
  ): Promise<void> {
    if (!housekeeping?.amenities) return;

    for (const amenity of housekeeping.amenities) {
      try {
        const payload = this.mapper.mapHousekeepingAmenity(
          amenity,
          ctx.tenantId,
          ctx.hotelId,
        );

        this.logger.log(`Creating amenity: ${amenity.name}`);

        const response = await firstValueFrom(
          this.natsClient.send('housekeeping.amenities.create', payload),
        );

        if (!response?.success || !response?.data) {
          throw new Error(response?.message?.en || response?.message?.vi || response?.message || response?.error || JSON.stringify(response));
        }

        ctx.created.push({
          step: 'housekeeping',
          entityType: 'Amenity',
          id: response.data.id,
          name: amenity.name,
        });
      } catch (e) {
        ctx.errors.push({
          step: 'housekeeping',
          message: `Failed to create amenity "${amenity.name}": ${e.message}`,
        });
      }
    }
  }
}
