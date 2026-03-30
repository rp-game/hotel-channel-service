import { Injectable, Inject, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { NATS_SERVICE } from '../../config/services';
import { OnboardingMapperService } from '../onboarding-mapper.service';
import { OnboardingContext, WarehouseYaml } from '../onboarding.interfaces';

@Injectable()
export class WarehouseStep {
  private readonly logger = new Logger(WarehouseStep.name);

  constructor(
    @Inject(NATS_SERVICE) private readonly natsClient: ClientProxy,
    private readonly mapper: OnboardingMapperService,
  ) {}

  async execute(
    warehouses: WarehouseYaml[],
    ctx: OnboardingContext,
    hotelId?: string,
  ): Promise<void> {
    if (!warehouses?.length) return;

    for (const wh of warehouses) {
      try {
        const payload = this.mapper.mapWarehouse(
          wh,
          ctx.tenantId,
          hotelId,
        );

        this.logger.log(`Creating warehouse: ${wh.name} (scope=${wh.scope || 'HOTEL'})`);

        const response = await firstValueFrom(
          this.natsClient.send('stock.warehouse.create', payload),
        );

        if (!response?.success || !response?.data) {
          throw new Error(response?.message?.en || response?.message?.vi || response?.message || response?.error || JSON.stringify(response));
        }

        ctx.warehouseMap.set(wh.name, response.data.id);

        ctx.created.push({
          step: 'warehouse',
          entityType: 'Warehouse',
          id: response.data.id,
          name: wh.name,
          details: { scope: wh.scope || 'HOTEL', isDefault: wh.is_default || false },
        });
      } catch (e) {
        ctx.warnings.push(`Failed to create warehouse "${wh.name}": ${e.message}`);
      }
    }
  }
}
