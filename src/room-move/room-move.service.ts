import { Injectable, HttpException, HttpStatus, Logger, Inject } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom, timeout, catchError, throwError } from 'rxjs';

// NATS Response type from booking service
interface NatsResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    vi: string;
    en: string;
  };
}

// Room Move DTOs matching booking service
interface InitiateRoomMoveDto {
  bookingId: string;
  currentRoomId: string;
  targetRoomId: string;
  reason: string;
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  requestedBy: string;
  requestedDate: string;
  tenantId: string;
  hotelId: string;
}

interface ApproveRoomMoveDto {
  approvedBy: string;
  approvalNotes?: string;
  scheduledTime?: string;
}

interface RejectRoomMoveDto {
  rejectedBy: string;
  rejectionReason: string;
  rejectionNotes?: string;
}

interface ExecuteRoomMoveDto {
  executedBy: string;
  executionNotes?: string;
  actualTime?: string;
}

interface RoomMoveSearchDto {
  tenantId: string;
  hotelId: string;
  status?: string;
  priority?: string;
  type?: string;
  bookingId?: string;
  staffId?: string;
  page?: number;
  limit?: number;
}

interface RoomMoveRequest {
  id: string;
  bookingId: string;
  currentRoomId: string;
  targetRoomId: string;
  status: string;
  priority: string;
  reason: string;
  requestedBy: string;
  createdAt: Date;
  updatedAt: Date;
}

// Pricing DTOs matching pricing service
interface RoomMovePricingRequest {
  currentRoomId: string;
  targetRoomId: string;
  nights: number;
  checkInDate: string;
  checkOutDate: string;
  tenantId: string;
  hotelId: string;
}

interface RoomMovePricingResponse {
  originalPrice: number;
  newPrice: number;
  difference: number;
  additionalFees: number;
  totalCost: number;
  currency: string;
}

@Injectable()
export class RoomMoveService {
  private readonly logger = new Logger(RoomMoveService.name);

  constructor(
    private readonly configService: ConfigService,
    @Inject('BOOKING_SERVICE') private readonly bookingClient: ClientProxy,
    @Inject('PRICING_SERVICE') private readonly pricingClient: ClientProxy
  ) {}

  async initiateRoomMove(dto: InitiateRoomMoveDto) {
    try {
      this.logger.log(`Forwarding room move initiation to booking service via NATS`);
      
      return await firstValueFrom(
        this.bookingClient.send<NatsResponse<RoomMoveRequest>, InitiateRoomMoveDto>('room-move.initiate', dto).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this))
        )
      );
    } catch (error) {
      this.logger.error(`Failed to initiate room move: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async approveRoomMove(id: string, dto: ApproveRoomMoveDto) {
    try {
      this.logger.log(`Forwarding room move approval to booking service via NATS`);
      
      return await firstValueFrom(
        this.bookingClient.send<NatsResponse<RoomMoveRequest>, { moveRequestId: string } & ApproveRoomMoveDto>('room-move.approve', { moveRequestId: id, ...dto }).pipe(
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
        this.bookingClient.send<any, any>('room-move.reject', { moveRequestId: id, ...dto }).pipe(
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
        this.bookingClient.send<any, any>('room-move.schedule', { moveRequestId: id, ...dto }).pipe(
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
        this.bookingClient.send<any, any>('room-move.execute', { moveRequestId: id, ...dto }).pipe(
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
        this.bookingClient.send<any, any>('room-move.cancel', { moveRequestId: id, ...dto }).pipe(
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
      this.logger.log(`Forwarding quick room transfer to booking service via NATS`);
      
      return await firstValueFrom(
        this.bookingClient.send<any, any>('room-move.execute', { bookingId, ...dto }).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this))
        )
      );
    } catch (error) {
      this.logger.error(`Failed to transfer room: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async getRoomMoveById(id: string, tenantId: string, options?: any) {
    try {
      this.logger.log(`Fetching room move details from booking service via NATS`);
      
      return await firstValueFrom(
        this.bookingClient.send<any, any>('room-move.get-by-id', { 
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
        this.bookingClient.send<any, any>('room-move.get-by-booking', { 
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
        this.bookingClient.send<any, any>('room-move.search', criteria).pipe(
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
      this.logger.log(`Fetching available rooms from booking service via NATS`);
      
      return await firstValueFrom(
        this.bookingClient.send<any, any>('room-move.search', {
          bookingId,
          tenantId,
          type: 'available-rooms',
          ...options
        }).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this))
        )
      );
    } catch (error) {
      this.logger.error(`Failed to get available rooms: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async calculateMovePricing(request: RoomMovePricingRequest) {
    try {
      this.logger.log(`Calculating move pricing via NATS`);
      
      return await firstValueFrom(
        this.pricingClient.send<NatsResponse<RoomMovePricingResponse>, RoomMovePricingRequest>('room-move.pricing.calculate', request).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this))
        )
      );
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
      this.logger.log(`Getting quick pricing estimate via NATS`);
      
      return await firstValueFrom(
        this.pricingClient.send<NatsResponse<RoomMovePricingResponse>, RoomMovePricingRequest>('room-move.pricing.quick-estimate', {
          currentRoomId,
          targetRoomId,
          nights,
          checkInDate: new Date().toISOString(),
          checkOutDate: new Date().toISOString(),
          tenantId,
          hotelId
        }).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this))
        )
      );
    } catch (error) {
      this.logger.error(`Failed to get quick pricing estimate: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async getDashboardStats(params: any) {
    try {
      this.logger.log(`Fetching room move dashboard stats via NATS`);
      
      return await firstValueFrom(
        this.bookingClient.send<any, any>('room-move.search', {
          type: 'dashboard-stats',
          ...params
        }).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this))
        )
      );
    } catch (error) {
      this.logger.error(`Failed to get dashboard stats: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  // Mobile app specific methods

  async getMobileRoomMoves(staffId: string, tenantId: string, options?: any) {
    try {
      this.logger.log(`Fetching mobile room moves for staff ${staffId} via NATS`);
      
      return await firstValueFrom(
        this.bookingClient.send<any, any>('room-move.search', {
          type: 'mobile-staff',
          staffId,
          tenantId,
          ...options
        }).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this))
        )
      );
    } catch (error) {
      this.logger.error(`Failed to get mobile room moves: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async updateMobileRoomMoveStatus(id: string, status: string, staffId: string, tenantId: string, notes?: string) {
    try {
      this.logger.log(`Updating mobile room move status for ${id} via NATS`);
      
      return await firstValueFrom(
        this.bookingClient.send<any, any>('room-move.update-status', {
          moveRequestId: id,
          status,
          staffId,
          tenantId,
          notes
        }).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this))
        )
      );
    } catch (error) {
      this.logger.error(`Failed to update mobile room move status: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async getMobileRoomMoveDetails(id: string, tenantId: string) {
    try {
      this.logger.log(`Fetching mobile room move details for ${id} via NATS`);
      
      return await firstValueFrom(
        this.bookingClient.send<any, any>('room-move.get-by-id', {
          moveRequestId: id,
          tenantId,
          type: 'mobile'
        }).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this))
        )
      );
    } catch (error) {
      this.logger.error(`Failed to get mobile room move details: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async startMobileRoomMove(id: string, staffId: string, tenantId: string, location?: any) {
    try {
      this.logger.log(`Starting mobile room move ${id} by staff ${staffId}`);
      
      return await firstValueFrom(
        this.bookingClient.send<any, any>('room-move.execute', {
          moveRequestId: id,
          staffId,
          tenantId,
          location,
          type: 'mobile-start'
        }).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this))
        )
      );
    } catch (error) {
      this.logger.error(`Failed to start mobile room move: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async completeMobileRoomMove(id: string, staffId: string, tenantId: string, completionData: any) {
    try {
      this.logger.log(`Completing mobile room move ${id} by staff ${staffId}`);
      
      const response = await firstValueFrom(
        this.bookingClient.send<any, any>('room-move.execute', { moveRequestId: id, type: 'mobile-complete',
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
        this.bookingClient.send<any, any>('room-move.emergency', dto).pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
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
        this.bookingClient.send<any, any>('room-move.search', { type: 'emergency-available-rooms', bookingId, tenantId }).pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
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