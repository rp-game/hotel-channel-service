import { Injectable, Inject, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { NATS_SERVICE } from '../../config/services';
import { OnboardingMapperService } from '../onboarding-mapper.service';
import { OnboardingContext, EInvoiceSettingsYaml } from '../onboarding.interfaces';

@Injectable()
export class EInvoiceStep {
  private readonly logger = new Logger(EInvoiceStep.name);

  constructor(
    @Inject(NATS_SERVICE) private readonly natsClient: ClientProxy,
    private readonly mapper: OnboardingMapperService,
  ) {}

  async execute(
    settings: EInvoiceSettingsYaml,
    ctx: OnboardingContext,
  ): Promise<void> {
    if (!settings) return;

    try {
      const payload = this.mapper.mapEInvoiceSettings(
        settings,
        ctx.tenantId,
        ctx.hotelId,
      );

      this.logger.log(`Creating e-invoice provider config: ${settings.provider_type}`);

      const response = await firstValueFrom(
        this.natsClient.send('einvoice.provider_config.save', payload),
      );

      if (!response?.success) {
        throw new Error(response?.message?.en || response?.message?.vi || response?.message || response?.error || JSON.stringify(response));
      }

      ctx.created.push({
        step: 'einvoice',
        entityType: 'InvoiceProviderConfig',
        id: response.data?.id || 'saved',
        name: `${settings.provider_type} — ${settings.tax_code}`,
      });
    } catch (e) {
      ctx.errors.push({
        step: 'einvoice',
        message: `Failed to create e-invoice settings: ${e.message}`,
      });
    }
  }
}
