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
        // Step 1: Create item (tenant-level)
        const itemId = await this.createOrFindItem(item, ctx);
        if (!itemId) continue;

        // Step 2: Create warehouse allocations via GoodsReceipt
        if (item.warehouse_allocations?.length) {
          await this.createAllocations(item, itemId, ctx);
        }
      } catch (e) {
        ctx.errors.push({
          step: 'stock-item',
          message: `Failed to create stock item "${item.name}": ${e.message}`,
        });
      }
    }
  }

  /**
   * Create item or find existing one (dedup by code for chain multi-hotel).
   * Returns item ID or null if failed.
   */
  private async createOrFindItem(
    item: StockItemYaml,
    ctx: OnboardingContext,
  ): Promise<string | null> {
    const payload = this.mapper.mapStockItem(item, ctx.tenantId);

    this.logger.log(`Creating stock item: ${item.name}`);

    const response = await firstValueFrom(
      this.natsClient.send('stock.item.create', payload),
    );

    if (response?.success && response?.data?.id) {
      ctx.created.push({
        step: 'stock-item',
        entityType: 'StockItem',
        id: response.data.id,
        name: item.name,
        details: { code: response.data.code, category: item.category },
      });
      return response.data.id;
    }

    // Item code already exists → find existing item by code (tenant-level dedup)
    const errorMsg = response?.message?.en || response?.message?.vi || response?.message || response?.error || '';
    if (item.code && (errorMsg.includes('CODE_EXISTS') || errorMsg.includes('đã tồn tại') || errorMsg.includes('already exists'))) {
      this.logger.log(`Item code "${item.code}" already exists, looking up existing item`);
      return this.findItemByCode(item.code, ctx.tenantId);
    }

    throw new Error(errorMsg || JSON.stringify(response));
  }

  /**
   * Find existing item by code (for chain dedup when multiple sub-hotels define same item code)
   */
  private async findItemByCode(
    code: string,
    tenantId: string,
  ): Promise<string | null> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send('stock.item.findAll', { tenantId, search: code, page: 1, limit: 1 }),
      );

      if (response?.success && response?.data?.items?.length > 0) {
        const found = response.data.items.find((i: any) => i.code === code);
        if (found) {
          this.logger.log(`Found existing item: ${found.id} (code=${code})`);
          return found.id;
        }
      }
    } catch (e) {
      this.logger.warn(`Failed to find item by code "${code}": ${e.message}`);
    }
    return null;
  }

  /**
   * Create GoodsReceipt for each warehouse allocation to set initial stock
   */
  private async createAllocations(
    item: StockItemYaml,
    itemId: string,
    ctx: OnboardingContext,
  ): Promise<void> {
    for (const alloc of item.warehouse_allocations!) {
      const warehouseId = ctx.warehouseMap.get(alloc.warehouse_name);
      if (!warehouseId) {
        ctx.warnings.push(
          `Stock item "${item.name}": warehouse "${alloc.warehouse_name}" not found in warehouseMap, skipping allocation`,
        );
        continue;
      }

      try {
        const receiptPayload = {
          tenantId: ctx.tenantId,
          hotelId: ctx.hotelId || undefined,
          warehouseId,
          receiptDate: new Date().toISOString().split('T')[0],
          receivedBy: '00000000-0000-0000-0000-000000000000',
          receivedByName: 'Onboarding',
          notes: `Initial stock allocation via onboarding import`,
          items: [
            {
              itemId,
              quantity: alloc.initial_stock,
              unitPrice: alloc.unit_price ?? 0,
            },
          ],
        };

        this.logger.log(
          `Creating initial allocation: ${item.name} → ${alloc.warehouse_name} (qty=${alloc.initial_stock})`,
        );

        const response = await firstValueFrom(
          this.natsClient.send('stock.receipt.create', receiptPayload),
        );

        if (response?.success && response?.data) {
          ctx.created.push({
            step: 'stock-allocation',
            entityType: 'GoodsReceipt',
            id: response.data.id || response.data.receiptNumber,
            name: `${item.name} → ${alloc.warehouse_name}`,
            details: { quantity: alloc.initial_stock, unitPrice: alloc.unit_price ?? 0 },
          });
        } else {
          ctx.warnings.push(
            `Stock allocation "${item.name}" → "${alloc.warehouse_name}": ${response?.message?.en || response?.message?.vi || response?.message || 'unknown error'}`,
          );
        }
      } catch (e) {
        ctx.warnings.push(
          `Stock allocation "${item.name}" → "${alloc.warehouse_name}": ${e.message}`,
        );
      }
    }
  }
}
