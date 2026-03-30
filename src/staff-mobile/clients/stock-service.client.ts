import { Injectable, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { NatsResponse } from '@hotel/contracts/common';
import {
  SubmitMinibarCheckRequest,
  GetMinibarStatusRequest,
  FindMinibarTemplatesRequest,
} from '@hotel/contracts/stock';

@Injectable()
export class StockServiceClient {
  constructor(
    @Inject('STOCK_SERVICE') private readonly client: ClientProxy,
  ) {}

  async getMinibarTemplate(tenantId: string, hotelId: string, roomTypeId?: string): Promise<NatsResponse> {
    const payload: FindMinibarTemplatesRequest = { tenantId, hotelId, isActive: true };
    if (roomTypeId) payload.roomTypeId = roomTypeId;
    return firstValueFrom(this.client.send('stock.minibarTemplate.find', payload));
  }

  async submitMinibarCheck(payload: SubmitMinibarCheckRequest): Promise<NatsResponse> {
    return firstValueFrom(this.client.send('stock.minibar.check', payload));
  }

  async getMinibarStatus(tenantId: string, hotelId: string, roomId: string, bookingId?: string): Promise<NatsResponse> {
    const req: GetMinibarStatusRequest = { tenantId, hotelId, roomId };
    if (bookingId) req.bookingId = bookingId;
    return firstValueFrom(this.client.send('stock.minibar.status', req));
  }
}
