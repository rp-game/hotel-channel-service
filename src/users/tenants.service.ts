import { Injectable, Inject } from '@nestjs/common';
import type { NatsResponse } from '@hotel/contracts/common';
import { ClientProxy } from '@nestjs/microservices';
import { Observable } from 'rxjs';
import { NATS_SERVICE } from '../config/services';
import { CreateTenantDto, TenantResponseDto, UpdateTenantDto } from 'src/tenants/dto/tenants-request.dto';

// NATS Response Interface
export { NatsResponse } from '@hotel/contracts/common';

@Injectable()
export class TenantsService {
  constructor(@Inject(NATS_SERVICE) private readonly natsClient: ClientProxy) {}

  findAll(): Observable<NatsResponse<TenantResponseDto[]>> {
    return this.natsClient.send<NatsResponse<TenantResponseDto[]>, any>('tenants.findAll', {});
  }

  findOne(id: string): Observable<NatsResponse<TenantResponseDto>> {
    return this.natsClient.send<NatsResponse<TenantResponseDto>, { id: string }>('tenants.findById', { id });
  }

  create(createTenantDto: CreateTenantDto): Observable<NatsResponse<TenantResponseDto>> {
    return this.natsClient.send<NatsResponse<TenantResponseDto>, CreateTenantDto>('tenants.create', createTenantDto);
  }

  update(id: string, updateTenantDto: UpdateTenantDto): Observable<NatsResponse<TenantResponseDto>> {
    return this.natsClient.send<NatsResponse<TenantResponseDto>, any>('tenants.update', { id, ...updateTenantDto });
  }

  remove(id: string): Observable<NatsResponse<{ message: string }>> {
    return this.natsClient.send<NatsResponse<{ message: string }>, { id: string }>('tenants.delete', { id });
  }
}
