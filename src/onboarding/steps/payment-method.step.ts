import { Injectable, Inject, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { NATS_SERVICE } from '../../config/services';
import { OnboardingMapperService } from '../onboarding-mapper.service';
import { OnboardingContext, PaymentMethodYaml } from '../onboarding.interfaces';

@Injectable()
export class PaymentMethodStep {
  private readonly logger = new Logger(PaymentMethodStep.name);

  constructor(
    @Inject(NATS_SERVICE) private readonly natsClient: ClientProxy,
    private readonly mapper: OnboardingMapperService,
  ) {}

  async execute(
    methods: PaymentMethodYaml[],
    ctx: OnboardingContext,
  ): Promise<void> {
    if (!methods?.length) return;

    for (const method of methods) {
      try {
        const payload = this.mapper.mapPaymentMethod(
          method,
          ctx.tenantId,
          ctx.hotelId,
        );

        this.logger.log(`Creating payment method: ${method.name}`);

        const response = await firstValueFrom(
          this.natsClient.send('payment.payment-methods.create', payload),
        );

        if (!response?.success || !response?.data) {
          throw new Error(response?.message?.en || response?.message?.vi || response?.message || response?.error || JSON.stringify(response));
        }

        ctx.created.push({
          step: 'payment-method',
          entityType: 'PaymentMethod',
          id: response.data.id,
          name: method.name,
        });
      } catch (e) {
        ctx.errors.push({
          step: 'payment-method',
          message: `Failed to create payment method "${method.name}": ${e.message}`,
        });
      }
    }
  }
}
