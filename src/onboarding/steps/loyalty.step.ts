import { Injectable, Inject, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { NATS_SERVICE } from '../../config/services';
import { OnboardingMapperService } from '../onboarding-mapper.service';
import { OnboardingContext, LoyaltyProgramYaml } from '../onboarding.interfaces';

@Injectable()
export class LoyaltyStep {
  private readonly logger = new Logger(LoyaltyStep.name);

  constructor(
    @Inject(NATS_SERVICE) private readonly natsClient: ClientProxy,
    private readonly mapper: OnboardingMapperService,
  ) {}

  async execute(
    loyalty: LoyaltyProgramYaml,
    ctx: OnboardingContext,
    hotelId?: string,
  ): Promise<string | null> {
    try {
      // Create loyalty program
      const payload = this.mapper.mapLoyaltyProgram(
        loyalty,
        ctx.tenantId,
        hotelId,
      );

      this.logger.log(`Creating loyalty program: ${loyalty.name}`);

      const response = await firstValueFrom(
        this.natsClient.send('crm.loyalty_program.create', payload),
      );

      if (!response?.success || !response?.data) {
        throw new Error(response?.message?.en || response?.message?.vi || response?.message || response?.error || JSON.stringify(response));
      }

      const programId = response.data.id;
      ctx.created.push({
        step: 'loyalty',
        entityType: 'LoyaltyProgram',
        id: programId,
        name: loyalty.name,
      });

      this.logger.log(`Loyalty program created: ${programId}`);

      // Create tiers
      if (loyalty.tiers) {
        for (const tier of loyalty.tiers) {
          await this.createTier(tier, programId, ctx);
        }
      }

      return programId;
    } catch (e) {
      ctx.errors.push({
        step: 'loyalty',
        message: `Failed to create loyalty program "${loyalty.name}": ${e.message}`,
      });
      return null;
    }
  }

  private async createTier(
    tier: any,
    programId: string,
    ctx: OnboardingContext,
  ): Promise<void> {
    try {
      const payload = this.mapper.mapLoyaltyTier(tier, ctx.tenantId, programId);

      this.logger.log(`Creating loyalty tier: ${tier.name}`);

      const response = await firstValueFrom(
        this.natsClient.send('crm.loyalty_program.tier.add', payload),
      );

      if (!response?.success || !response?.data) {
        throw new Error(response?.message?.en || response?.message?.vi || response?.message || response?.error || JSON.stringify(response));
      }

      ctx.created.push({
        step: 'loyalty',
        entityType: 'LoyaltyTier',
        id: response.data.id,
        name: tier.name,
      });
    } catch (e) {
      ctx.errors.push({
        step: 'loyalty',
        message: `Failed to create loyalty tier "${tier.name}": ${e.message}`,
      });
    }
  }
}
