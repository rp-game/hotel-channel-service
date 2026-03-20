import { Injectable, HttpException, HttpStatus, Logger, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom, timeout, catchError, throwError } from 'rxjs';
import type { NatsResponse } from '@hotel/contracts/common';
import type {
  CreateTravelAgentNatsRequest,
  UpdateTravelAgentNatsRequest,
  FindTravelAgentsNatsRequest,
  GetTravelAgentNatsRequest,
  DeleteTravelAgentNatsRequest,
  FindCommissionRecordsNatsRequest,
} from '@hotel/contracts/travel-agent/nats';

@Injectable()
export class TravelAgentService {
  private readonly logger = new Logger(TravelAgentService.name);

  constructor(
    @Inject('BOOKING_SERVICE') private readonly bookingClient: ClientProxy,
  ) {}

  async createTravelAgent(dto: CreateTravelAgentNatsRequest) {
    try {
      this.logger.log(`Forwarding travel agent creation to booking service`);
      return await firstValueFrom(
        this.bookingClient.send<NatsResponse, CreateTravelAgentNatsRequest>('travel-agent.create', dto).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this)),
        ),
      );
    } catch (error) {
      this.logger.error(`Failed to create travel agent: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async updateTravelAgent(dto: UpdateTravelAgentNatsRequest) {
    try {
      return await firstValueFrom(
        this.bookingClient.send<NatsResponse, UpdateTravelAgentNatsRequest>('travel-agent.update', dto).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this)),
        ),
      );
    } catch (error) {
      this.logger.error(`Failed to update travel agent: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async getTravelAgent(dto: GetTravelAgentNatsRequest) {
    try {
      return await firstValueFrom(
        this.bookingClient.send<NatsResponse, GetTravelAgentNatsRequest>('travel-agent.find_one', dto).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this)),
        ),
      );
    } catch (error) {
      this.logger.error(`Failed to get travel agent: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async findTravelAgents(dto: FindTravelAgentsNatsRequest) {
    try {
      return await firstValueFrom(
        this.bookingClient.send<NatsResponse, FindTravelAgentsNatsRequest>('travel-agent.find_all', dto).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this)),
        ),
      );
    } catch (error) {
      this.logger.error(`Failed to find travel agents: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async deleteTravelAgent(dto: DeleteTravelAgentNatsRequest) {
    try {
      return await firstValueFrom(
        this.bookingClient.send<NatsResponse, DeleteTravelAgentNatsRequest>('travel-agent.delete', dto).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this)),
        ),
      );
    } catch (error) {
      this.logger.error(`Failed to delete travel agent: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async findCommissionRecords(dto: FindCommissionRecordsNatsRequest) {
    try {
      return await firstValueFrom(
        this.bookingClient.send<NatsResponse, FindCommissionRecordsNatsRequest>('commission-record.find_all', dto).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this)),
        ),
      );
    } catch (error) {
      this.logger.error(`Failed to find commission records: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  private handleServiceError(error: any): HttpException {
    if (error instanceof HttpException) {
      return error;
    }
    if (error.response) {
      const status = error.response.status || HttpStatus.INTERNAL_SERVER_ERROR;
      const message = error.response.data?.message || 'Service error occurred';
      return new HttpException(message, status);
    }
    if (error.code === 'ECONNREFUSED') {
      return new HttpException('Booking service unavailable', HttpStatus.SERVICE_UNAVAILABLE);
    }
    return new HttpException(
      error.message || 'Internal server error',
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }

  private handleNatsError(error: any) {
    this.logger.error('NATS communication error:', error);
    if (error.code === 'TIMEOUT') {
      return throwError(() => new HttpException('Booking service timeout', HttpStatus.GATEWAY_TIMEOUT));
    }
    if (error.code === 'NO_RESPONDERS') {
      return throwError(() => new HttpException('Booking service unavailable', HttpStatus.SERVICE_UNAVAILABLE));
    }
    return throwError(() => new HttpException(
      error.message || 'Service communication error',
      HttpStatus.INTERNAL_SERVER_ERROR,
    ));
  }
}
