import { Injectable, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import type { NatsResponse } from '@hotel/contracts/common';

@Injectable()
export class StockService {
  constructor(
    @Inject('STOCK_SERVICE') private readonly client: ClientProxy,
  ) {}

  // ─── Items ───

  async findItems(payload: any): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.item.find', payload));
  }

  async findOneItem(payload: any): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.item.findOne', payload));
  }

  async createItem(payload: any): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.item.create', payload));
  }

  async updateItem(payload: any): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.item.update', payload));
  }

  async deleteItem(payload: any): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.item.delete', payload));
  }

  // ─── Suppliers ───

  async findSuppliers(payload: any): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.supplier.find', payload));
  }

  async findOneSupplier(payload: any): Promise<NatsResponse> {
    return firstValueFrom(
      this.client.send('stock.supplier.findOne', payload),
    );
  }

  async createSupplier(payload: any): Promise<NatsResponse> {
    return firstValueFrom(
      this.client.send('stock.supplier.create', payload),
    );
  }

  async updateSupplier(payload: any): Promise<NatsResponse> {
    return firstValueFrom(
      this.client.send('stock.supplier.update', payload),
    );
  }

  async deleteSupplier(payload: any): Promise<NatsResponse> {
    return firstValueFrom(
      this.client.send('stock.supplier.delete', payload),
    );
  }

  // ─── Goods Receipts ───

  async createGoodsReceipt(payload: any): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.receipt.create', payload));
  }

  async findGoodsReceipts(payload: any): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.receipt.find', payload));
  }

  async findOneGoodsReceipt(payload: any): Promise<NatsResponse> {
    return firstValueFrom(
      this.client.send('stock.receipt.findOne', payload),
    );
  }

  // ─── Stock Issues ───

  async createStockIssue(payload: any): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.issue.create', payload));
  }

  async issueSupplyKit(payload: any): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.issue.kit', payload));
  }

  async findStockIssues(payload: any): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.issue.find', payload));
  }

  async findOneStockIssue(payload: any): Promise<NatsResponse> {
    return firstValueFrom(
      this.client.send('stock.issue.findOne', payload),
    );
  }

  // ─── Stock Adjustments ───

  async createStockAdjustment(payload: any): Promise<NatsResponse> {
    return firstValueFrom(
      this.client.send('stock.adjustment.create', payload),
    );
  }

  async findStockAdjustments(payload: any): Promise<NatsResponse> {
    return firstValueFrom(
      this.client.send('stock.adjustment.find', payload),
    );
  }

  async findOneStockAdjustment(payload: any): Promise<NatsResponse> {
    return firstValueFrom(
      this.client.send('stock.adjustment.findOne', payload),
    );
  }

  // ─── Supply Kits ───

  async findSupplyKits(payload: any): Promise<NatsResponse> {
    return firstValueFrom(
      this.client.send('stock.supplyKit.find', payload),
    );
  }

  async findOneSupplyKit(payload: any): Promise<NatsResponse> {
    return firstValueFrom(
      this.client.send('stock.supplyKit.findOne', payload),
    );
  }

  async createSupplyKit(payload: any): Promise<NatsResponse> {
    return firstValueFrom(
      this.client.send('stock.supplyKit.create', payload),
    );
  }

  async updateSupplyKit(payload: any): Promise<NatsResponse> {
    return firstValueFrom(
      this.client.send('stock.supplyKit.update', payload),
    );
  }

  async deleteSupplyKit(payload: any): Promise<NatsResponse> {
    return firstValueFrom(
      this.client.send('stock.supplyKit.delete', payload),
    );
  }

  // ─── Alerts ───

  async getLowStockAlerts(payload: any): Promise<NatsResponse> {
    return firstValueFrom(
      this.client.send('stock.alert.lowStock', payload),
    );
  }

  async getExpiryAlerts(payload: any): Promise<NatsResponse> {
    return firstValueFrom(
      this.client.send('stock.alert.expiry', payload),
    );
  }

  // ─── Reports ───

  async getInOutBalanceReport(payload: any): Promise<NatsResponse> {
    return firstValueFrom(
      this.client.send('stock.report.inOutBalance', payload),
    );
  }
}
