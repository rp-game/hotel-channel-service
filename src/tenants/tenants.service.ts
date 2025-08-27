import { Injectable, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { Observable } from 'rxjs';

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
    @Inject('USER_SERVICE') private readonly userClient: ClientProxy,
    @Inject('CRM_SERVICE') private readonly crmClient: ClientProxy,
  ) {}

  getAllTenants(filters?: {
    country?: string;
    city?: string;
    status?: string;
    type?: string;
  }): Observable<NatsResponse<any>> {
    return this.userClient.send<NatsResponse<any>, any>('tenants.findAll', { filters });
  }

  getTenantById(id: string): Observable<NatsResponse<any>> {
    return this.userClient.send<NatsResponse<any>, { id: string }>('tenants.findById', { id });
  }

  createTenant(createTenantDto: any): Observable<NatsResponse<any>> {
    return this.userClient.send<NatsResponse<any>, any>('tenants.create', createTenantDto);
  }

  updateTenant(id: string, updateTenantDto: any): Observable<NatsResponse<any>> {
    return this.userClient.send<NatsResponse<any>, any>('tenants.update', { id, ...updateTenantDto });
  }

  deleteTenant(id: string): Observable<NatsResponse<any>> {
    return this.userClient.send<NatsResponse<any>, { id: string }>('tenants.delete', { id });
  }

  updateTenantSettings(id: string, settings: any): Observable<NatsResponse<any>> {
    return this.userClient.send<NatsResponse<any>, any>('tenants.updateSettings', { id, settings });
  }

  getTenantSettings(id: string): Observable<NatsResponse<any>> {
    return this.userClient.send<NatsResponse<any>, { id: string }>('tenants.getSettings', { id });
  }
}
