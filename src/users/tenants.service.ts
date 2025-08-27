import { Injectable, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { Observable } from 'rxjs';
import { NATS_SERVICE } from '../config/services';

// NATS Response Interface
export interface NatsResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    vi: string;
    en: string;
  };
}

@Injectable()
export class TenantsService {
  constructor(
    @Inject(NATS_SERVICE) private readonly natsClient: ClientProxy,
  ) {}

  findAll(): Observable<NatsResponse<any>> {
    return this.natsClient.send<NatsResponse<any>, {}>('tenants.findAll', {});
  }

  findOne(id: string): Observable<NatsResponse<any>> {
    return this.natsClient.send<NatsResponse<any>, { id: string }>('tenants.findById', { id });
  }

  create(createTenantDto: any): Observable<NatsResponse<any>> {
    return this.natsClient.send<NatsResponse<any>, any>('tenants.create', createTenantDto);
  }

  update(id: string, updateTenantDto: any): Observable<NatsResponse<any>> {
    return this.natsClient.send<NatsResponse<any>, any>('tenants.update', { id, ...updateTenantDto });
  }

  remove(id: string): Observable<NatsResponse<any>> {
    return this.natsClient.send<NatsResponse<any>, { id: string }>('tenants.delete', { id });
  }
}
