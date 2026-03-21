import { Injectable, HttpException, HttpStatus, Logger, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom, timeout, catchError, throwError } from 'rxjs';
import type { NatsResponse } from '@hotel/contracts/common';
import type {
  LookupReferCodeRequest,
  LookupReferCodeResponse,
  CreateReferCodeRequest,
  ReferCodeResponse,
  FindReferCodesRequest,
  ReferCodeListResponse,
  DeleteReferCodeRequest,
  DeleteReferCodeResponse,
} from '@hotel/contracts/booking/nats';

@Injectable()
export class ReferCodeService {
  private readonly logger = new Logger(ReferCodeService.name);

  constructor(
    @Inject('BOOKING_SERVICE') private readonly bookingClient: ClientProxy,
  ) {}

  async lookup(dto: LookupReferCodeRequest): Promise<NatsResponse<LookupReferCodeResponse>> {
    return this.send('refer-code.lookup', dto);
  }

  async create(dto: CreateReferCodeRequest): Promise<NatsResponse<ReferCodeResponse>> {
    return this.send('refer-code.create', dto);
  }

  async findAll(dto: FindReferCodesRequest): Promise<NatsResponse<ReferCodeListResponse>> {
    return this.send('refer-code.find_all', dto);
  }

  async delete(dto: DeleteReferCodeRequest): Promise<NatsResponse<DeleteReferCodeResponse>> {
    return this.send('refer-code.delete', dto);
  }

  private async send<T>(pattern: string, data: T) {
    try {
      return await firstValueFrom(
        this.bookingClient.send<NatsResponse, T>(pattern, data).pipe(
          timeout(10000),
          catchError((error) => {
            this.logger.error(`NATS error on ${pattern}: ${error.message}`);
            if (error.code === 'TIMEOUT') {
              return throwError(() => new HttpException('Booking service timeout', HttpStatus.GATEWAY_TIMEOUT));
            }
            if (error.code === 'NO_RESPONDERS') {
              return throwError(() => new HttpException('Booking service unavailable', HttpStatus.SERVICE_UNAVAILABLE));
            }
            return throwError(() => new HttpException(error.message || 'Service error', HttpStatus.INTERNAL_SERVER_ERROR));
          }),
        ),
      );
    } catch (error) {
      this.logger.error(`Failed ${pattern}: ${error.message}`);
      if (error instanceof HttpException) throw error;
      throw new HttpException(error.message || 'Internal server error', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
}
