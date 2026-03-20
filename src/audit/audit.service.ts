import { Injectable, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { Observable } from 'rxjs';
import { NATS_SERVICE } from '../config/services';
import type { NatsResponse } from '@hotel/contracts/common';
import type { AuditLogListResponseDto } from '@hotel/contracts/audit';

@Injectable()
export class AuditService {
  constructor(
    @Inject(NATS_SERVICE) private readonly client: ClientProxy,
  ) {}

  findAll(query: any): Observable<NatsResponse<AuditLogListResponseDto>> {
    return this.client.send('audit.activity.find_all', query);
  }

  findByUser(query: any): Observable<NatsResponse<AuditLogListResponseDto>> {
    return this.client.send('audit.activity.find_by_user', query);
  }
}
