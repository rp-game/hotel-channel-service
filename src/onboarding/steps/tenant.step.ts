import { Injectable, Inject, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { NATS_SERVICE } from '../../config/services';
import { OnboardingMapperService } from '../onboarding-mapper.service';
import { OnboardingContext, HotelYaml, ChainYaml } from '../onboarding.interfaces';

@Injectable()
export class TenantStep {
  private readonly logger = new Logger(TenantStep.name);

  constructor(
    @Inject(NATS_SERVICE) private readonly natsClient: ClientProxy,
    private readonly mapper: OnboardingMapperService,
  ) {}

  /**
   * Create tenant for individual hotel
   */
  async createHotelTenant(
    hotelYaml: HotelYaml,
    ctx: OnboardingContext,
  ): Promise<string> {
    const type = hotelYaml.type || 'INDIVIDUAL_HOTEL';
    const payload = this.mapper.mapTenantCreate(hotelYaml, type);

    this.logger.log(`Creating tenant: ${hotelYaml.name} (${type}), payload: ${JSON.stringify(payload)}`);

    const response = await firstValueFrom(
      this.natsClient.send('tenants.create', payload),
    );

    if (!response?.success || !response?.data) {
      const msg = response?.message?.en || response?.message?.vi || response?.message || response?.error || JSON.stringify(response);
      this.logger.error(`Tenant creation failed. Response: ${JSON.stringify(response)}`);
      throw new Error(`Failed to create tenant: ${msg}`);
    }

    const tenantId = response.data.id;
    ctx.tenantId = tenantId;
    ctx.tenantSlug = hotelYaml.slug;
    ctx.created.push({
      step: 'tenant',
      entityType: 'Tenant',
      id: tenantId,
      name: hotelYaml.name,
    });

    this.logger.log(`Tenant created: ${tenantId}`);
    return tenantId;
  }

  /**
   * Create chain tenant
   */
  async createChainTenant(
    chainYaml: ChainYaml,
    ctx: OnboardingContext,
  ): Promise<string> {
    const payload = this.mapper.mapTenantCreate(chainYaml, 'HOTEL_CHAIN');

    this.logger.log(`Creating chain tenant: ${chainYaml.name}`);

    const response = await firstValueFrom(
      this.natsClient.send('tenants.create', payload),
    );

    if (!response?.success || !response?.data) {
      throw new Error(
        `Failed to create chain tenant: ${response?.message?.en || response?.message?.vi || response?.message || response?.error || JSON.stringify(response)}`,
      );
    }

    const tenantId = response.data.id;
    ctx.chainTenantId = tenantId;
    ctx.created.push({
      step: 'tenant',
      entityType: 'ChainTenant',
      id: tenantId,
      name: chainYaml.name,
    });

    this.logger.log(`Chain tenant created: ${tenantId}`);
    return tenantId;
  }

  /**
   * Create sub-hotel tenant under a chain
   */
  async createSubHotelTenant(
    hotelYaml: HotelYaml,
    chainTenantId: string,
    ctx: OnboardingContext,
  ): Promise<string> {
    const payload = this.mapper.mapTenantCreate(
      hotelYaml,
      'HOTEL_CHAIN_SUB',
      chainTenantId,
    );

    this.logger.log(`Creating sub-hotel tenant: ${hotelYaml.name}`);

    const response = await firstValueFrom(
      this.natsClient.send('tenants.create', payload),
    );

    if (!response?.success || !response?.data) {
      throw new Error(
        `Failed to create sub-hotel tenant: ${response?.message?.en || response?.message?.vi || response?.message || response?.error || JSON.stringify(response)}`,
      );
    }

    const tenantId = response.data.id;
    ctx.created.push({
      step: 'tenant',
      entityType: 'SubHotelTenant',
      id: tenantId,
      name: hotelYaml.name,
    });

    this.logger.log(`Sub-hotel tenant created: ${tenantId}`);
    return tenantId;
  }
}
