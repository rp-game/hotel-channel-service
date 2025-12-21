import { Injectable, HttpException, HttpStatus, Logger, Inject } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom, timeout, catchError, throwError } from 'rxjs';
import type { NatsResponse } from '@hotel/contracts/common';
import {
  InitiateRoomMoveRequest,
  InitiateRoomMoveNatsResponse,
  ApproveRoomMoveRequest,
  ApproveRoomMoveNatsResponse,
  RejectRoomMoveRequest,
  RejectRoomMoveNatsResponse,
  ScheduleRoomMoveRequest,
  ScheduleRoomMoveNatsResponse,
  ExecuteRoomMoveRequest,
  ExecuteRoomMoveNatsResponse,
  CancelRoomMoveRequest,
  CancelRoomMoveNatsResponse,
  SearchRoomMoveRequest,
  SearchRoomMoveNatsResponse,
  GetRoomMoveByIdRequest,
  GetRoomMoveByIdNatsResponse,
  GetRoomMoveByBookingRequest,
  GetRoomMoveByBookingNatsResponse,
  UpdateRoomMoveStatusRequest,
  UpdateRoomMoveStatusNatsResponse,
  EmergencyRoomMoveRequest,
  EmergencyRoomMoveNatsResponse,
  CalculateRoomMovePricingRequest,
  CalculateRoomMovePricingNatsResponse,
  QuickRoomMovePricingEstimateRequest,
  QuickRoomMovePricingEstimateNatsResponse,
  RoomMoveDetails,
} from '@hotel/contracts/room-move';

// Local DTOs for REST API input (these wrap the contracts)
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

interface BookingDetails {
  roomId: string;
  nights: number;
  checkInDate: string;
  checkOutDate: string;
  hotelId: string;
}

@Injectable()
export class RoomMoveService {
  private readonly logger = new Logger(RoomMoveService.name);

  constructor(
    private readonly configService: ConfigService,
    @Inject('BOOKING_SERVICE') private readonly bookingClient: ClientProxy,
    @Inject('PRICING_SERVICE') private readonly pricingClient: ClientProxy
  ) {}

  async initiateRoomMove(dto: InitiateRoomMoveRequest) {
    try {
      this.logger.log(`Forwarding room move initiation to booking service via NATS`);

      return await firstValueFrom(
        this.bookingClient.send<InitiateRoomMoveNatsResponse, InitiateRoomMoveRequest>('room-move.initiate', dto).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this))
        )
      );
    } catch (error) {
      this.logger.error(`Failed to initiate room move: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async approveRoomMove(id: string, dto: ApproveRoomMoveDto, tenantId: string, hotelId: string) {
    try {
      this.logger.log(`Forwarding room move approval to booking service via NATS`);

      const request: ApproveRoomMoveRequest = {
        moveRequestId: id,
        approvedBy: dto.approvedBy,
        notes: dto.approvalNotes,
        tenantId,
        hotelId,
      };

      return await firstValueFrom(
        this.bookingClient.send<ApproveRoomMoveNatsResponse, ApproveRoomMoveRequest>('room-move.approve', request).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this))
        )
      );
    } catch (error) {
      this.logger.error(`Failed to approve room move: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async rejectRoomMove(id: string, dto: RejectRoomMoveDto, tenantId: string, hotelId: string) {
    try {
      this.logger.log(`Forwarding room move rejection to booking service via NATS`);

      const request: RejectRoomMoveRequest = {
        moveRequestId: id,
        rejectedBy: dto.rejectedBy,
        reason: dto.rejectionReason,
        tenantId,
        hotelId,
      };

      return await firstValueFrom(
        this.bookingClient.send<RejectRoomMoveNatsResponse, RejectRoomMoveRequest>('room-move.reject', request).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this))
        )
      );
    } catch (error) {
      this.logger.error(`Failed to reject room move: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async scheduleRoomMove(id: string, scheduledFor: string, tenantId: string, hotelId: string, estimatedDuration?: number, notes?: string) {
    try {
      this.logger.log(`Forwarding room move scheduling to booking service via NATS`);

      const request: ScheduleRoomMoveRequest = {
        moveRequestId: id,
        scheduledFor,
        estimatedDuration,
        notes,
        tenantId,
        hotelId,
      };

      return await firstValueFrom(
        this.bookingClient.send<ScheduleRoomMoveNatsResponse, ScheduleRoomMoveRequest>('room-move.schedule', request).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this))
        )
      );
    } catch (error) {
      this.logger.error(`Failed to schedule room move: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async executeRoomMove(id: string, dto: ExecuteRoomMoveDto, tenantId: string, hotelId: string) {
    try {
      this.logger.log(`Forwarding room move execution to booking service via NATS`);

      const request: ExecuteRoomMoveRequest = {
        moveRequestId: id,
        executedBy: dto.executedBy,
        mode: 'standard',
        actualDuration: dto.actualTime ? Math.round((new Date(dto.actualTime).getTime() - Date.now()) / 60000) : undefined,
        notes: dto.executionNotes,
        tenantId,
        hotelId,
      };

      return await firstValueFrom(
        this.bookingClient.send<ExecuteRoomMoveNatsResponse, ExecuteRoomMoveRequest>('room-move.execute', request).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this))
        )
      );
    } catch (error) {
      this.logger.error(`Failed to execute room move: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async cancelRoomMove(id: string, cancelledBy: string, reason: string, tenantId: string, hotelId: string, refundApplicable?: boolean) {
    try {
      this.logger.log(`Forwarding room move cancellation to booking service via NATS`);

      const request: CancelRoomMoveRequest = {
        moveRequestId: id,
        cancelledBy,
        reason,
        refundApplicable,
        tenantId,
        hotelId,
      };

      return await firstValueFrom(
        this.bookingClient.send<CancelRoomMoveNatsResponse, CancelRoomMoveRequest>('room-move.cancel', request).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this))
        )
      );
    } catch (error) {
      this.logger.error(`Failed to cancel room move: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async quickTransferRoom(bookingId: string, currentRoomId: string, targetRoomId: string, executedBy: string, tenantId: string, hotelId: string, notes?: string) {
    try {
      this.logger.log(`Forwarding quick room transfer to booking service via NATS`);

      const request: ExecuteRoomMoveRequest = {
        moveRequestId: `quick-transfer-${bookingId}`,
        executedBy,
        mode: 'quick-transfer',
        notes,
        tenantId,
        hotelId,
      };

      return await firstValueFrom(
        this.bookingClient.send<ExecuteRoomMoveNatsResponse, ExecuteRoomMoveRequest>('room-move.execute', request).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this))
        )
      );
    } catch (error) {
      this.logger.error(`Failed to transfer room: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async getRoomMoveById(
    id: string,
    tenantId: string,
    hotelId: string,
    options?: { includeTimeline?: boolean; includeBookingDetails?: boolean; includeGuestDetails?: boolean; includeStaffDetails?: boolean; includeRoomDetails?: boolean }
  ) {
    try {
      this.logger.log(`Fetching room move details from booking service via NATS`);

      const request: GetRoomMoveByIdRequest = {
        moveRequestId: id,
        tenantId,
        hotelId,
      };

      return await firstValueFrom(
        this.bookingClient.send<GetRoomMoveByIdNatsResponse, GetRoomMoveByIdRequest>('room-move.get-by-id', request).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this))
        )
      );
    } catch (error) {
      this.logger.error(`Failed to get room move: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async getRoomMovesByBooking(bookingId: string, tenantId: string, hotelId: string) {
    try {
      this.logger.log(`Fetching room moves by booking from booking service via NATS`);

      const request: GetRoomMoveByBookingRequest = {
        bookingId,
        tenantId,
        hotelId,
      };

      return await firstValueFrom(
        this.bookingClient.send<GetRoomMoveByBookingNatsResponse, GetRoomMoveByBookingRequest>('room-move.get-by-booking', request).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this))
        )
      );
    } catch (error) {
      this.logger.error(`Failed to get room moves by booking: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async searchRoomMoves(criteria: SearchRoomMoveRequest) {
    try {
      this.logger.log(`Searching room moves in booking service via NATS`);

      return await firstValueFrom(
        this.bookingClient.send<SearchRoomMoveNatsResponse, SearchRoomMoveRequest>('room-move.search', criteria).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this))
        )
      );
    } catch (error) {
      this.logger.error(`Failed to search room moves: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async getAvailableRooms(bookingId: string, tenantId: string, hotelId: string, page?: number, limit?: number) {
    try {
      this.logger.log(`Fetching available rooms from booking service via NATS`);

      const request: SearchRoomMoveRequest = {
        bookingId,
        tenantId,
        hotelId,
        searchType: 'emergency-available-rooms',
        page,
        limit,
      };

      return await firstValueFrom(
        this.bookingClient.send<SearchRoomMoveNatsResponse, SearchRoomMoveRequest>('room-move.search', request).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this))
        )
      );
    } catch (error) {
      this.logger.error(`Failed to get available rooms: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async calculateMovePricing(request: CalculateRoomMovePricingRequest) {
    try {
      this.logger.log(`Calculating move pricing via NATS`);

      return await firstValueFrom(
        this.pricingClient.send<CalculateRoomMovePricingNatsResponse, CalculateRoomMovePricingRequest>('room-move.pricing.calculate', request).pipe(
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
    tenantId: string,
    hotelId: string
  ) {
    try {
      this.logger.log(`Getting quick pricing estimate via NATS`);

      const request: QuickRoomMovePricingEstimateRequest = {
        currentRoomId,
        targetRoomId,
        tenantId,
        hotelId,
      };

      return await firstValueFrom(
        this.pricingClient.send<QuickRoomMovePricingEstimateNatsResponse, QuickRoomMovePricingEstimateRequest>('room-move.pricing.quick-estimate', request).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this))
        )
      );
    } catch (error) {
      this.logger.error(`Failed to get quick pricing estimate: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async getDashboardStats(tenantId: string, hotelId: string) {
    try {
      this.logger.log(`Fetching room move dashboard stats via NATS`);

      const request: SearchRoomMoveRequest = {
        tenantId,
        hotelId,
        searchType: 'dashboard-stats',
      };

      return await firstValueFrom(
        this.bookingClient.send<SearchRoomMoveNatsResponse, SearchRoomMoveRequest>('room-move.search', request).pipe(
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

  async getMobileRoomMoves(staffId: string, tenantId: string, hotelId: string, page?: number, limit?: number) {
    try {
      this.logger.log(`Fetching mobile room moves for staff ${staffId} via NATS`);

      const request: SearchRoomMoveRequest = {
        tenantId,
        hotelId,
        searchType: 'mobile-staff',
        bookingId: staffId,
        page,
        limit,
      };

      return await firstValueFrom(
        this.bookingClient.send<SearchRoomMoveNatsResponse, SearchRoomMoveRequest>('room-move.search', request).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this))
        )
      );
    } catch (error) {
      this.logger.error(`Failed to get mobile room moves: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async updateMobileRoomMoveStatus(id: string, status: string, updatedBy: string, tenantId: string, hotelId: string, notes?: string) {
    try {
      this.logger.log(`Updating mobile room move status for ${id} via NATS`);

      const request: UpdateRoomMoveStatusRequest = {
        moveRequestId: id,
        status: status as any, // Type cast from string to enum
        updatedBy,
        notes,
        tenantId,
        hotelId,
      };

      return await firstValueFrom(
        this.bookingClient.send<UpdateRoomMoveStatusNatsResponse, UpdateRoomMoveStatusRequest>('room-move.update-status', request).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this))
        )
      );
    } catch (error) {
      this.logger.error(`Failed to update mobile room move status: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async getMobileRoomMoveDetails(id: string, tenantId: string, hotelId: string) {
    try {
      this.logger.log(`Fetching mobile room move details for ${id} via NATS`);

      const request: GetRoomMoveByIdRequest = {
        moveRequestId: id,
        tenantId,
        hotelId,
      };

      return await firstValueFrom(
        this.bookingClient.send<GetRoomMoveByIdNatsResponse, GetRoomMoveByIdRequest>('room-move.get-by-id', request).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this))
        )
      );
    } catch (error) {
      this.logger.error(`Failed to get mobile room move details: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async startMobileRoomMove(id: string, staffId: string, tenantId: string, hotelId: string, notes?: string) {
    try {
      this.logger.log(`Starting mobile room move ${id} by staff ${staffId}`);

      const request: ExecuteRoomMoveRequest = {
        moveRequestId: id,
        executedBy: staffId,
        mode: 'mobile-start',
        notes,
        tenantId,
        hotelId,
      };

      return await firstValueFrom(
        this.bookingClient.send<ExecuteRoomMoveNatsResponse, ExecuteRoomMoveRequest>('room-move.execute', request).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this))
        )
      );
    } catch (error) {
      this.logger.error(`Failed to start mobile room move: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async completeMobileRoomMove(id: string, staffId: string, tenantId: string, hotelId: string, actualDuration?: number, notes?: string) {
    try {
      this.logger.log(`Completing mobile room move ${id} by staff ${staffId}`);

      const request: ExecuteRoomMoveRequest = {
        moveRequestId: id,
        executedBy: staffId,
        mode: 'mobile-complete',
        actualDuration,
        notes,
        tenantId,
        hotelId,
      };

      const response = await firstValueFrom(
        this.bookingClient.send<ExecuteRoomMoveNatsResponse, ExecuteRoomMoveRequest>('room-move.execute', request)
      );

      return response.data;
    } catch (error) {
      this.logger.error(`Failed to complete mobile room move: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  // Emergency room move methods

  async initiateEmergencyMove(bookingId: string, currentRoomId: string, reason: string, requestedBy: string, tenantId: string, hotelId: string, emergencyType?: string, notes?: string) {
    try {
      this.logger.log(`Initiating emergency room move`);

      const request: EmergencyRoomMoveRequest = {
        bookingId,
        currentRoomId,
        reason,
        requestedBy,
        emergencyType: emergencyType as any,
        notes,
        tenantId,
        hotelId,
      };

      const response = await firstValueFrom(
        this.bookingClient.send<EmergencyRoomMoveNatsResponse, EmergencyRoomMoveRequest>('room-move.emergency', request).pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );

      return response.data;
    } catch (error) {
      this.logger.error(`Failed to initiate emergency move: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async getEmergencyAvailableRooms(bookingId: string, tenantId: string, hotelId: string) {
    try {
      this.logger.log(`Fetching emergency available rooms`);

      const request: SearchRoomMoveRequest = {
        bookingId,
        tenantId,
        hotelId,
        searchType: 'emergency-available-rooms',
      };

      const response = await firstValueFrom(
        this.bookingClient.send<SearchRoomMoveNatsResponse, SearchRoomMoveRequest>('room-move.search', request).pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );

      return response.data;
    } catch (error) {
      this.logger.error(`Failed to get emergency available rooms: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async getBookingDetails(bookingId: string, tenantId: string): Promise<BookingDetails> {
    try {
      this.logger.log(`Getting booking details for ${bookingId}`);
      
      const response = await firstValueFrom(
        this.bookingClient.send<NatsResponse<any>, { bookingId: string; tenantId: string }>('booking.findOne', {
          bookingId,
          tenantId
        }).pipe(
          timeout(10000),
          catchError(error => {
            this.logger.error(`NATS request failed: ${error.message}`, error.stack);
            return throwError(() => error);
          })
        )
      );

      const booking = response.data;
      
      // Calculate nights between check-in and check-out
      const checkIn = new Date(booking.checkInDate);
      const checkOut = new Date(booking.checkOutDate);
      const nights = Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24));

      return {
        roomId: booking.roomId,
        nights,
        checkInDate: booking.checkInDate,
        checkOutDate: booking.checkOutDate,
        hotelId: booking.hotelId
      };
    } catch (error) {
      this.logger.error(`Failed to get booking details: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  // Analytics and reporting methods

  async getRoomMoveAnalytics(tenantId: string, params: any) {
    try {
      this.logger.log(`Fetching room move analytics`);
      
      const analyticsRequest = {
        tenantId,
        ...params
      };
      
      const response = await firstValueFrom(
        this.bookingClient.send<any, any>('room-move.analytics.get', analyticsRequest).pipe(
          timeout(10000),
          catchError(error => {
            this.logger.error(`NATS request failed: ${error.message}`, error.stack);
            return throwError(() => error);
          })
        )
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
      
      const exportRequest = {
        tenantId,
        ...params
      };
      
      const response = await firstValueFrom(
        this.bookingClient.send<any, any>('room-move.export', exportRequest).pipe(
          timeout(10000),
          catchError(error => {
            this.logger.error(`NATS request failed: ${error.message}`, error.stack);
            return throwError(() => error);
          })
        )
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