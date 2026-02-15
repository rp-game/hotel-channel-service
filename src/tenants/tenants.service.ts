import { Injectable, Inject } from '@nestjs/common';
import type { NatsResponse } from '@hotel/contracts/common';
import { ClientProxy } from '@nestjs/microservices';
import { Observable } from 'rxjs';
import {
  CreateTenantRequestDto,
  UpdateTenantRequestDto,
  DeleteTenantRequestDto,
  TenantResponseDto,
  FindAllTenantsRequestDto
} from '@hotel/contracts/user/nats';

// NATS Response Interface
export { NatsResponse } from '@hotel/contracts/common';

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
  }): Observable<NatsResponse<TenantResponseDto[]>> {
    const request: FindAllTenantsRequestDto = { filters };
    return this.userClient.send<NatsResponse<TenantResponseDto[]>, FindAllTenantsRequestDto>(
      'tenants.findAll',
      request
    );
  }

  getTenantById(id: string): Observable<NatsResponse<TenantResponseDto>> {
    return this.userClient.send<NatsResponse<TenantResponseDto>, { id: string }>('tenants.findById', { id });
  }

  createTenant(createTenantDto: CreateTenantRequestDto): Observable<NatsResponse<TenantResponseDto>> {
    return this.userClient.send<NatsResponse<TenantResponseDto>, CreateTenantRequestDto>(
      'tenants.create',
      createTenantDto
    );
  }

  updateTenant(updateTenantDto: UpdateTenantRequestDto): Observable<NatsResponse<TenantResponseDto>> {
    return this.userClient.send<NatsResponse<TenantResponseDto>, UpdateTenantRequestDto>(
      'tenants.update',
      updateTenantDto
    );
  }

  deleteTenant(id: string): Observable<NatsResponse<void>> {
    const request: DeleteTenantRequestDto = { id };
    return this.userClient.send<NatsResponse<void>, DeleteTenantRequestDto>('tenants.delete', request);
  }

  updateTenantSettings(id: string, settings: any): Observable<NatsResponse<any>> {
    return this.userClient.send<NatsResponse<any>, any>('tenants.updateSettings', { id, settings });
  }

  getTenantSettings(id: string): Observable<NatsResponse<any>> {
    return this.userClient.send<NatsResponse<any>, { id: string }>('tenants.getSettings', { id });
  }
}
