import { Injectable, Inject, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { NATS_SERVICE } from '../../config/services';
import { OnboardingMapperService } from '../onboarding-mapper.service';
import { OnboardingContext, StockItemYaml } from '../onboarding.interfaces';

@Injectable()
export class StockItemStep {
  private readonly logger = new Logger(StockItemStep.name);

  constructor(
    @Inject(NATS_SERVICE) private readonly natsClient: ClientProxy,
    private readonly mapper: OnboardingMapperService,
  ) {}

  async execute(
    items: StockItemYaml[],
    ctx: OnboardingContext,
  ): Promise<void> {
    if (!items?.length) return;

    for (const item of items) {
      try {
        const payload = this.mapper.mapStockItem(
          item,
          ctx.tenantId,
          ctx.hotelId,
        );

        this.logger.log(`Creating stock item: ${item.name}`);

        const response = await firstValueFrom(
          this.natsClient.send('stock.item.create', payload),
        );

        if (!response?.success || !response?.data) {
          throw new Error(response?.message?.en || response?.message?.vi || response?.message || response?.error || JSON.stringify(response));
        }

        ctx.created.push({
          step: 'stock-item',
          entityType: 'StockItem',
          id: response.data.id,
          name: item.name,
          details: { code: response.data.code, category: item.category },
        });
      } catch (e) {
        ctx.errors.push({
          step: 'stock-item',
          message: `Failed to create stock item "${item.name}": ${e.message}`,
        });
      }
    }
  }
}
