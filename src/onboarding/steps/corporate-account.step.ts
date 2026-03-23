import { Injectable, Inject, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { NATS_SERVICE } from '../../config/services';
import { OnboardingMapperService } from '../onboarding-mapper.service';
import { OnboardingContext, CorporateAccountYaml } from '../onboarding.interfaces';

@Injectable()
export class CorporateAccountStep {
  private readonly logger = new Logger(CorporateAccountStep.name);

  constructor(
    @Inject(NATS_SERVICE) private readonly natsClient: ClientProxy,
    private readonly mapper: OnboardingMapperService,
  ) {}

  async execute(
    accounts: CorporateAccountYaml[],
    ctx: OnboardingContext,
  ): Promise<void> {
    if (!accounts?.length) return;

    for (const account of accounts) {
      try {
        const payload = this.mapper.mapCorporateAccount(
          account,
          ctx.tenantId,
        );

        this.logger.log(`Creating corporate account: ${account.company_name}`);

        const response = await firstValueFrom(
          this.natsClient.send('corporate-account.create', payload),
        );

        if (!response?.success || !response?.data) {
          throw new Error(response?.message?.en || response?.message?.vi || response?.message || response?.error || JSON.stringify(response));
        }

        ctx.created.push({
          step: 'corporate-account',
          entityType: 'CorporateAccount',
          id: response.data.id,
          name: account.company_name,
          details: { accountCode: response.data.accountCode },
        });
      } catch (e) {
        ctx.errors.push({
          step: 'corporate-account',
          message: `Failed to create corporate account "${account.company_name}": ${e.message}`,
        });
      }
    }
  }
}
