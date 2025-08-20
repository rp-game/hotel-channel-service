import { Injectable, HttpException, HttpStatus, Logger, Inject } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom, timeout, catchError, throwError } from 'rxjs';

@Injectable()
export class RoomMoveService {
  private readonly logger = new Logger(RoomMoveService.name);
  private readonly bookingServiceUrl: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
    @Inject('BOOKING_SERVICE') private readonly bookingClient: ClientProxy
  ) {
    this.bookingServiceUrl = this.configService.get<string>('BOOKING_SERVICE_URL') || 'http://booking-service:3000';
  }

  async initiateRoomMove(dto: any) {
    try {
      this.logger.log(`Forwarding room move initiation to booking service via NATS`);
      
      return await firstValueFrom(
        this.bookingClient.send('room-move.initiate', dto).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this))
        )
      );
    } catch (error) {
      this.logger.error(`Failed to initiate room move: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async approveRoomMove(id: string, dto: any) {
    try {
      this.logger.log(`Forwarding room move approval to booking service via NATS`);
      
      return await firstValueFrom(
        this.bookingClient.send('room-move.approve', { moveRequestId: id, ...dto }).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this))
        )
      );
    } catch (error) {
      this.logger.error(`Failed to approve room move: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async rejectRoomMove(id: string, dto: any) {
    try {
      this.logger.log(`Forwarding room move rejection to booking service via NATS`);
      
      return await firstValueFrom(
        this.bookingClient.send('room-move.reject', { moveRequestId: id, ...dto }).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this))
        )
      );
    } catch (error) {
      this.logger.error(`Failed to reject room move: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async scheduleRoomMove(id: string, dto: any) {
    try {
      this.logger.log(`Forwarding room move scheduling to booking service via NATS`);
      
      return await firstValueFrom(
        this.bookingClient.send('room-move.schedule', { moveRequestId: id, ...dto }).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this))
        )
      );
    } catch (error) {
      this.logger.error(`Failed to schedule room move: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async executeRoomMove(id: string, dto: any) {
    try {
      this.logger.log(`Forwarding room move execution to booking service via NATS`);
      
      return await firstValueFrom(
        this.bookingClient.send('room-move.execute', { moveRequestId: id, ...dto }).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this))
        )
      );
    } catch (error) {
      this.logger.error(`Failed to execute room move: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async cancelRoomMove(id: string, dto: any) {
    try {
      this.logger.log(`Forwarding room move cancellation to booking service via NATS`);
      
      return await firstValueFrom(
        this.bookingClient.send('room-move.cancel', { moveRequestId: id, ...dto }).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this))
        )
      );
    } catch (error) {
      this.logger.error(`Failed to cancel room move: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async quickTransferRoom(bookingId: string, dto: any) {
    try {
      this.logger.log(`Forwarding quick room transfer to booking service`);
      
      const response = await firstValueFrom(
        this.httpService.post(`${this.bookingServiceUrl}/room-moves/transfer/${bookingId}`, dto)
      );
      
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to transfer room: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async getRoomMoveById(id: string, tenantId: string, options?: any) {
    try {
      this.logger.log(`Fetching room move details from booking service via NATS`);
      
      return await firstValueFrom(
        this.bookingClient.send('room-move.get-by-id', { 
          moveRequestId: id, 
          tenantId,
          ...options
        }).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this))
        )
      );
    } catch (error) {
      this.logger.error(`Failed to get room move: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async getRoomMovesByBooking(bookingId: string, tenantId: string) {
    try {
      this.logger.log(`Fetching room moves by booking from booking service via NATS`);
      
      return await firstValueFrom(
        this.bookingClient.send('room-move.get-by-booking', { 
          bookingId, 
          tenantId
        }).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this))
        )
      );
    } catch (error) {
      this.logger.error(`Failed to get room moves by booking: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async searchRoomMoves(criteria: any) {
    try {
      this.logger.log(`Searching room moves in booking service via NATS`);
      
      return await firstValueFrom(
        this.bookingClient.send('room-move.search', criteria).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this))
        )
      );
    } catch (error) {
      this.logger.error(`Failed to search room moves: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async getAvailableRooms(bookingId: string, tenantId: string, options: any) {
    try {
      this.logger.log(`Fetching available rooms from booking service`);
      
      const params = new URLSearchParams();
      Object.keys(options).forEach(key => {
        if (options[key] !== undefined && options[key] !== null) {
          params.append(key, options[key].toString());
        }
      });
      
      const url = `${this.bookingServiceUrl}/room-moves/available-rooms/${bookingId}?${params.toString()}`;
      const response = await firstValueFrom(
        this.httpService.get(url, {
          headers: { 'tenant-id': tenantId }
        })
      );
      
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to get available rooms: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async calculateMovePricing(request: any) {
    try {
      this.logger.log(`Calculating move pricing in booking service`);
      
      const response = await firstValueFrom(
        this.httpService.post(`${this.bookingServiceUrl}/room-moves/pricing/calculate`, request, {
          headers: { 'tenant-id': request.tenantId }
        })
      );
      
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to calculate pricing: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async getQuickPricingEstimate(
    currentRoomId: string, 
    targetRoomId: string, 
    nights: number, 
    tenantId: string, 
    hotelId: string
  ) {
    try {
      this.logger.log(`Getting quick pricing estimate from booking service`);
      
      const response = await firstValueFrom(
        this.httpService.get(
          `${this.bookingServiceUrl}/room-moves/pricing/quick-estimate/${currentRoomId}/${targetRoomId}?nights=${nights}`,
          {
            headers: { 
              'tenant-id': tenantId,
              'hotel-id': hotelId
            }
          }
        )
      );
      
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to get quick pricing estimate: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async getDashboardStats(params: any) {
    try {
      this.logger.log(`Fetching room move dashboard stats from booking service`);
      
      const queryParams = new URLSearchParams();
      Object.keys(params).forEach(key => {
        if (params[key] !== undefined && params[key] !== null) {
          if (params[key] instanceof Date) {
            queryParams.append(key, params[key].toISOString());
          } else {
            queryParams.append(key, params[key].toString());
          }
        }
      });
      
      const url = `${this.bookingServiceUrl}/room-moves/dashboard/stats?${queryParams.toString()}`;
      const response = await firstValueFrom(
        this.httpService.get(url, {
          headers: { 'tenant-id': params.tenantId }
        })
      );
      
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to get dashboard stats: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  // Mobile app specific methods

  async getMobileRoomMoves(staffId: string, tenantId: string, options?: any) {
    try {
      this.logger.log(`Fetching mobile room moves for staff ${staffId}`);
      
      const params = new URLSearchParams();
      params.append('staffId', staffId);
      if (options?.status) params.append('status', options.status);
      if (options?.priority) params.append('priority', options.priority);
      if (options?.limit) params.append('limit', options.limit.toString());
      
      const url = `${this.bookingServiceUrl}/room-moves/mobile/staff?${params.toString()}`;
      const response = await firstValueFrom(
        this.httpService.get(url, {
          headers: { 'tenant-id': tenantId }
        })
      );
      
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to get mobile room moves: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async updateMobileRoomMoveStatus(id: string, status: string, staffId: string, tenantId: string, notes?: string) {
    try {
      this.logger.log(`Updating mobile room move status for ${id}`);
      
      const response = await firstValueFrom(
        this.httpService.put(
          `${this.bookingServiceUrl}/room-moves/${id}/mobile/status`,
          {
            status,
            staffId,
            notes,
            tenantId
          },
          {
            headers: { 'tenant-id': tenantId }
          }
        )
      );
      
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to update mobile room move status: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async getMobileRoomMoveDetails(id: string, tenantId: string) {
    try {
      this.logger.log(`Fetching mobile room move details for ${id}`);
      
      const response = await firstValueFrom(
        this.httpService.get(`${this.bookingServiceUrl}/room-moves/${id}/mobile`, {
          headers: { 'tenant-id': tenantId }
        })
      );
      
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to get mobile room move details: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async startMobileRoomMove(id: string, staffId: string, tenantId: string, location?: any) {
    try {
      this.logger.log(`Starting mobile room move ${id} by staff ${staffId}`);
      
      const response = await firstValueFrom(
        this.httpService.post(
          `${this.bookingServiceUrl}/room-moves/${id}/mobile/start`,
          {
            staffId,
            tenantId,
            location
          },
          {
            headers: { 'tenant-id': tenantId }
          }
        )
      );
      
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to start mobile room move: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async completeMobileRoomMove(id: string, staffId: string, tenantId: string, completionData: any) {
    try {
      this.logger.log(`Completing mobile room move ${id} by staff ${staffId}`);
      
      const response = await firstValueFrom(
        this.httpService.post(
          `${this.bookingServiceUrl}/room-moves/${id}/mobile/complete`,
          {
            staffId,
            tenantId,
            ...completionData
          },
          {
            headers: { 'tenant-id': tenantId }
          }
        )
      );
      
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to complete mobile room move: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  // Emergency room move methods

  async initiateEmergencyMove(dto: any) {
    try {
      this.logger.log(`Initiating emergency room move`);
      
      const response = await firstValueFrom(
        this.httpService.post(`${this.bookingServiceUrl}/room-moves/emergency/initiate`, dto)
      );
      
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to initiate emergency move: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async getEmergencyAvailableRooms(bookingId: string, tenantId: string) {
    try {
      this.logger.log(`Fetching emergency available rooms`);
      
      const response = await firstValueFrom(
        this.httpService.get(`${this.bookingServiceUrl}/room-moves/emergency/available-rooms/${bookingId}`, {
          headers: { 'tenant-id': tenantId }
        })
      );
      
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to get emergency available rooms: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  // Analytics and reporting methods

  async getRoomMoveAnalytics(tenantId: string, params: any) {
    try {
      this.logger.log(`Fetching room move analytics`);
      
      const queryParams = new URLSearchParams();
      Object.keys(params).forEach(key => {
        if (params[key] !== undefined && params[key] !== null) {
          if (params[key] instanceof Date) {
            queryParams.append(key, params[key].toISOString());
          } else {
            queryParams.append(key, params[key].toString());
          }
        }
      });
      
      const url = `${this.bookingServiceUrl}/room-moves/analytics?${queryParams.toString()}`;
      const response = await firstValueFrom(
        this.httpService.get(url, {
          headers: { 'tenant-id': tenantId }
        })
      );
      
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to get room move analytics: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async exportRoomMoves(tenantId: string, params: any) {
    try {
      this.logger.log(`Exporting room moves data`);
      
      const queryParams = new URLSearchParams();
      Object.keys(params).forEach(key => {
        if (params[key] !== undefined && params[key] !== null) {
          if (params[key] instanceof Date) {
            queryParams.append(key, params[key].toISOString());
          } else {
            queryParams.append(key, params[key].toString());
          }
        }
      });
      
      const url = `${this.bookingServiceUrl}/room-moves/export?${queryParams.toString()}`;
      const response = await firstValueFrom(
        this.httpService.get(url, {
          headers: { 'tenant-id': tenantId },
          responseType: 'stream'
        })
      );
      
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to export room moves: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  private handleServiceError(error: any): HttpException {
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
      HttpStatus.INTERNAL_SERVER_ERROR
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
      HttpStatus.INTERNAL_SERVER_ERROR
    ));
  }
}