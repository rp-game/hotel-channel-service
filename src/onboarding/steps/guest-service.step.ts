import { Injectable, Inject, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { NATS_SERVICE } from '../../config/services';
import { OnboardingMapperService } from '../onboarding-mapper.service';
import { OnboardingContext, GuestServiceYaml } from '../onboarding.interfaces';

@Injectable()
export class GuestServiceStep {
  private readonly logger = new Logger(GuestServiceStep.name);

  constructor(
    @Inject(NATS_SERVICE) private readonly natsClient: ClientProxy,
    private readonly mapper: OnboardingMapperService,
  ) {}

  async execute(
    services: GuestServiceYaml[],
    ctx: OnboardingContext,
  ): Promise<void> {
    if (!services?.length) return;

    for (const service of services) {
      try {
        const payload = this.mapper.mapGuestService(
          service,
          ctx.tenantId,
          ctx.hotelId,
        );

        this.logger.log(`Creating guest service: ${service.name}`);

        const response = await firstValueFrom(
          this.natsClient.send('guest_services.services.create', payload),
        );

        if (!response?.success || !response?.data) {
          throw new Error(response?.message?.en || response?.message?.vi || response?.message || response?.error || JSON.stringify(response));
        }

        ctx.created.push({
          step: 'guest-service',
          entityType: 'GuestService',
          id: response.data.id,
          name: service.name,
          details: { serviceType: service.service_type },
        });
      } catch (e) {
        ctx.errors.push({
          step: 'guest-service',
          message: `Failed to create guest service "${service.name}": ${e.message}`,
        });
      }
    }
  }
}
