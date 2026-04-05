import { Injectable, Logger, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { Observable } from 'rxjs';
import { NATS_SERVICE } from '../config/services';
import type { NatsResponse } from '@hotel/contracts/common';
import {
  CreateBookingRequest,
  CreateBookingResponse,
  CreateBookingNatsResponse,
  MoveBookingRequest,
  MoveBookingResponse,
  GetConflictsNatsRequest,
  GetConflictsNatsResponse,
  GetPendingConflictsNatsResponse,
  GetCriticalConflictsNatsResponse,
  GetConflictStatsNatsRequest,
  GetConflictStatsNatsResponse,
  GetConflictByIdNatsRequest,
  GetConflictByIdNatsResponse,
  DetectConflictsNatsRequest,
  DetectConflictsNatsResponse,
  CreateConflictNatsRequest,
  CreateConflictNatsResponse,
  UpdateConflictNatsRequest,
  UpdateConflictNatsResponse,
  DeleteConflictNatsResponse,
  GetCalendarDataRequest,
  GetCalendarDataResponse,
  GetCalendarDataNatsResponse,
  GetBookingStatsNatsRequest,
  GetBookingStatsNatsResponse,
  GetBookingWindowRequest,
  BookingWindowResponseDto,
  GetPendingCheckinsNatsRequest,
  GetPendingCheckinsNatsResponse,
  GetBookingByIdRequest,
  GetBookingByIdNatsResponse,
  UpdateBookingRequest,
  UpdateBookingNatsResponse,
  CheckInBookingNatsRequest,
  CheckInBookingNatsResponse,
  CheckOutBookingNatsRequest,
  CheckOutBookingNatsResponse,
  GetRoomAssignmentHistoryNatsRequest,
  GetRoomAssignmentHistoryNatsResponse,
  ReassignRoomNatsRequest,
  ReassignRoomNatsResponse,
  AddServiceNatsRequest,
  AddServiceNatsResponse,
  AddPaymentNatsRequest,
  AddPaymentNatsResponse,
  FindBookingsNatsRequest,
  FindBookingsNatsResponse,
  BookingListResponseDto,
  SmartSearchRequest,
  SmartSearchNatsResponse,
  SmartSearchResponseDto,
} from '@hotel/contracts/booking';

export { NatsResponse } from '@hotel/contracts/common';

// Booking Data Interfaces
export interface Booking {
  id: string;
  tenantId: string;
  hotelId: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  checkInDate: string;
  checkOutDate: string;
  roomTypeId: string;
  roomId?: string;
  guestCount: number;
  specialRequests?: string;
  totalAmount: number;
  status: 'pending' | 'confirmed' | 'checked_in' | 'checked_out' | 'cancelled' | 'completed';
  createdBy?: string;
  updatedBy?: string;
  createdAt: string;
  updatedAt: string;
}

// Temporary: Keep simple BookingAssignment for assignRoom/updateRoomAssignment endpoints
// TODO: Create proper contracts for these endpoints
export interface BookingAssignment {
  id: string;
  bookingId: string;
  roomId: string;
  assignedAt: string;
  assignedBy: string;
  notes?: string;
}

export interface BookingConflict {
  id: string;
  bookingId: string;
  conflictType: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  isResolved: boolean;
  resolutionNotes?: string;
  createdAt: string;
  resolvedAt?: string;
}

export interface BookingTimeline {
  id: string;
  bookingId: string;
  action: string;
  description: string;
  performedBy: string;
  performedAt: string;
  metadata?: Record<string, any>;
}

// Request Interfaces - Using contract types
// FindBookingsRequest is now an alias for FindBookingsNatsRequest from @hotel/contracts/booking
export type FindBookingsRequest = FindBookingsNatsRequest;


// UpdateBookingRequest now imported from @hotel/contracts/booking

// CheckInRequest now imported from @hotel/contracts/booking

// Removed: Local CheckOutRequest interface - using CheckOutBookingNatsRequest from contracts

// Removed: Local AddServiceRequest interface - using AddServiceNatsRequest from contracts
// Removed: Local AddPaymentRequest interface - using AddPaymentNatsRequest from contracts

export interface RoomAssignmentRequest {
  bookingId: string;
  newRoomId: string;
  assignedBy: string;
  reason?: string;
  tenantId?: string;
  hotelId?: string;
}

export interface BookingMoveRequest {
  newCheckInDate?: string;
  newCheckOutDate?: string;
  newRoomId?: string;
  reason?: string;
  tenantId?: string;
  updatedBy?: string;
}

export interface ConflictResolutionRequest {
  action: string;
  newRoomId?: string;
  newCheckInDate?: string;
  newCheckOutDate?: string;
  notes?: string;
  tenantId?: string;
  resolvedBy?: string;
}

@Injectable()
export class BookingService {
  private readonly logger = new Logger(BookingService.name);

  constructor(@Inject(NATS_SERVICE) private readonly natsClient: ClientProxy) {}

  // Booking Management
  createBooking(bookingData: CreateBookingRequest): Observable<CreateBookingNatsResponse> {
    return this.natsClient.send<CreateBookingNatsResponse, CreateBookingRequest>('booking.create', bookingData);
  }

  findBookings(params: FindBookingsRequest): Observable<FindBookingsNatsResponse> {
    return this.natsClient.send<FindBookingsNatsResponse, FindBookingsRequest>(
      'booking.find_all',
      params
    );
  }

  findBookingById(id: string, tenantId: string, hotelId: string): Observable<GetBookingByIdNatsResponse> {
    const request: GetBookingByIdRequest = {
      bookingId: id,
      tenantId,
      hotelId,
    };
    return this.natsClient.send<GetBookingByIdNatsResponse, GetBookingByIdRequest>('booking.find_one', request);
  }


  getPricingBreakdown(id: string): Observable<NatsResponse<any>> {
    return this.natsClient.send<NatsResponse<any>, { bookingId: string }>('booking.get_pricing_breakdown', {
      bookingId: id,
    });
  }

  updateBooking(id: string, updateData: Omit<UpdateBookingRequest, 'bookingId'>): Observable<UpdateBookingNatsResponse> {
    const request: UpdateBookingRequest = {
      ...updateData,
      bookingId: id,
    };
    console.log('[booking.service] request.notes:', request.notes);
    console.log('[booking.service] sending NATS with notes:', request.notes);
    return this.natsClient.send<UpdateBookingNatsResponse, UpdateBookingRequest>('booking.update', request);
  }

  deleteBooking(id: string): Observable<NatsResponse<{ success: boolean; message: string }>> {
    return this.natsClient.send<NatsResponse<{ success: boolean; message: string }>, { id: string }>('booking.delete', {
      id,
    });
  }

  // Check-in/Check-out
  checkInBooking(id: string, checkInData: Omit<CheckInBookingNatsRequest, 'id'>): Observable<CheckInBookingNatsResponse> {
    const request: CheckInBookingNatsRequest = {
      id,
      ...checkInData,
    };
    return this.natsClient.send<CheckInBookingNatsResponse, CheckInBookingNatsRequest>('booking.check_in', request);
  }

  checkOutBooking(id: string, checkOutData: Omit<CheckOutBookingNatsRequest, 'bookingId'>): Observable<CheckOutBookingNatsResponse> {
    const request: CheckOutBookingNatsRequest = {
      bookingId: id,
      ...checkOutData,
    };
    return this.natsClient.send<CheckOutBookingNatsResponse, CheckOutBookingNatsRequest>('booking.check_out', request);
  }

  // Services and Payments
  addService(
    bookingId: string,
    serviceData: Omit<AddServiceNatsRequest, 'bookingId'>
  ): Observable<AddServiceNatsResponse> {
    const request: AddServiceNatsRequest = {
      bookingId,
      ...serviceData,
    };
    return this.natsClient.send<AddServiceNatsResponse, AddServiceNatsRequest>(
      'booking.add_service',
      request
    );
  }

  addPayment(
    bookingId: string,
    paymentData: Omit<AddPaymentNatsRequest, 'bookingId'>
  ): Observable<AddPaymentNatsResponse> {
    const request: AddPaymentNatsRequest = {
      bookingId,
      ...paymentData,
    };
    return this.natsClient.send<AddPaymentNatsResponse, AddPaymentNatsRequest>(
      'booking.add_payment',
      request
    );
  }

  // Pending Check-ins
  getPendingCheckIns(params: GetPendingCheckinsNatsRequest): Observable<GetPendingCheckinsNatsResponse> {
    return this.natsClient.send<
      GetPendingCheckinsNatsResponse,
      GetPendingCheckinsNatsRequest
    >('booking.checkins.pending', params);
  }

  // Booking Conflicts
  getBookingConflicts(params: GetConflictsNatsRequest): Observable<GetConflictsNatsResponse> {
    return this.natsClient.send<GetConflictsNatsResponse, GetConflictsNatsRequest>(
      'booking.conflicts.get',
      params,
    );
  }

  detectConflicts(params: DetectConflictsNatsRequest): Observable<DetectConflictsNatsResponse> {
    return this.natsClient.send<DetectConflictsNatsResponse, DetectConflictsNatsRequest>(
      'booking.conflicts.detect',
      params,
    );
  }

  createConflict(params: CreateConflictNatsRequest): Observable<CreateConflictNatsResponse> {
    return this.natsClient.send<CreateConflictNatsResponse, CreateConflictNatsRequest>(
      'booking.conflict.create',
      params,
    );
  }

  updateConflict(id: string, params: Omit<UpdateConflictNatsRequest, 'id'>): Observable<UpdateConflictNatsResponse> {
    return this.natsClient.send<UpdateConflictNatsResponse, UpdateConflictNatsRequest>(
      'booking.conflict.update',
      { ...params, id } as UpdateConflictNatsRequest, // id must be last to override params.id (which may be undefined from class-transformer)
    );
  }

  deleteConflict(id: string, tenantId: string): Observable<DeleteConflictNatsResponse> {
    return this.natsClient.send<DeleteConflictNatsResponse, { id: string; tenantId: string }>(
      'booking.conflict.delete',
      { id, tenantId },
    );
  }

  getPendingConflicts(params: {
    tenantId?: string;
    hotelId?: string;
  }): Observable<GetPendingConflictsNatsResponse> {
    return this.natsClient.send<GetPendingConflictsNatsResponse, typeof params>(
      'booking.conflicts.pending',
      params,
    );
  }

  getCriticalConflicts(params: {
    tenantId?: string;
    hotelId?: string;
  }): Observable<GetCriticalConflictsNatsResponse> {
    return this.natsClient.send<GetCriticalConflictsNatsResponse, typeof params>(
      'booking.conflicts.critical',
      params,
    );
  }

  getConflictStats(params: GetConflictStatsNatsRequest): Observable<GetConflictStatsNatsResponse> {
    return this.natsClient.send<GetConflictStatsNatsResponse, GetConflictStatsNatsRequest>(
      'booking.conflicts.stats',
      params,
    );
  }

  getConflictById(params: GetConflictByIdNatsRequest): Observable<GetConflictByIdNatsResponse> {
    return this.natsClient.send<GetConflictByIdNatsResponse, GetConflictByIdNatsRequest>(
      'booking.conflict.get_by_id',
      params,
    );
  }

  autoResolveConflicts(params: {
    tenantId: string;
    hotelId?: string;
    dryRun?: boolean;
  }): Observable<DetectConflictsNatsResponse> {
    return this.natsClient.send<DetectConflictsNatsResponse, typeof params>(
      'booking.conflicts.auto_resolve',
      params,
    );
  }

  // Room Assignment
  getUnassignedBookings(params: {
    tenantId?: string;
    hotelId?: string;
    checkInDate?: string;
    page?: number;
    limit?: number;
  }): Observable<
    NatsResponse<{
      bookings: Booking[];
      total: number;
      page: number;
      limit: number;
    }>
  > {
    return this.natsClient.send<
      NatsResponse<{
        bookings: Booking[];
        total: number;
        page: number;
        limit: number;
      }>,
      {
        tenantId?: string;
        hotelId?: string;
        checkInDate?: string;
        page?: number;
        limit?: number;
      }
    >('booking.unassigned.get', params);
  }

  reassignRoom(reassignData: Omit<ReassignRoomNatsRequest, 'tenantId' | 'hotelId'>): Observable<ReassignRoomNatsResponse> {
    // tenantId and hotelId should be injected by controller
    return this.natsClient.send<ReassignRoomNatsResponse, ReassignRoomNatsRequest>(
      'booking.room.reassign',
      reassignData as ReassignRoomNatsRequest,
    );
  }

  assignRoom(assignmentData: RoomAssignmentRequest): Observable<NatsResponse<BookingAssignment>> {
    return this.natsClient.send<NatsResponse<BookingAssignment>, RoomAssignmentRequest>(
      'booking.assign_room',
      assignmentData,
    );
  }

  getRoomAssignmentHistory(
    bookingId: string,
    data: Omit<GetRoomAssignmentHistoryNatsRequest, 'bookingId'>
  ): Observable<GetRoomAssignmentHistoryNatsResponse> {
    const request: GetRoomAssignmentHistoryNatsRequest = {
      bookingId,
      ...data,
    };
    return this.natsClient.send<GetRoomAssignmentHistoryNatsResponse, GetRoomAssignmentHistoryNatsRequest>(
      'booking.room_assignment_history.get',
      request
    );
  }

  updateRoomAssignment(
    assignmentId: string,
    updateData: { newRoomId?: string; notes?: string; updatedBy?: string },
  ): Observable<NatsResponse<BookingAssignment>> {
    return this.natsClient.send<
      NatsResponse<BookingAssignment>,
      { assignmentId: string; updateData: { newRoomId?: string; notes?: string; updatedBy?: string } }
    >('booking.assignment.update', { assignmentId, updateData });
  }

  // Booking Timeline & Calendar
  getBookingTimeline(params: {
    bookingId?: string;
    tenantId?: string;
    hotelId?: string;
    startDate?: string;
    endDate?: string;
    page?: number;
    limit?: number;
  }): Observable<
    NatsResponse<{
      timeline: BookingTimeline[];
      total: number;
      page: number;
      limit: number;
    }>
  > {
    return this.natsClient.send<
      NatsResponse<{
        timeline: BookingTimeline[];
        total: number;
        page: number;
        limit: number;
      }>,
      {
        bookingId?: string;
        tenantId?: string;
        hotelId?: string;
        startDate?: string;
        endDate?: string;
        page?: number;
        limit?: number;
      }
    >('bookings.timeline.get', params);
  }

  getCalendarData(params: GetCalendarDataRequest): Observable<GetCalendarDataNatsResponse> {
    return this.natsClient.send<GetCalendarDataNatsResponse, GetCalendarDataRequest>(
      'booking.calendar.data',
      params,
    );
  }

  // Booking Move
  moveBooking(
    id: string,
    moveData: BookingMoveRequest,
    hotelId: string,
  ): Observable<NatsResponse<MoveBookingResponse>> {
    return this.natsClient.send<NatsResponse<MoveBookingResponse>, MoveBookingRequest>(
      'booking.move',
      {
        id,
        tenantId: moveData.tenantId,
        hotelId,
        checkInDate: moveData.newCheckInDate,
        checkOutDate: moveData.newCheckOutDate,
        roomId: moveData.newRoomId,
        transferReason: moveData.reason,
        movedBy: moveData.updatedBy,
      } as MoveBookingRequest,
    );
  }

  // Smart Booking Search
  /**
   * Smart booking search with AI-powered recommendations
   *
   * Returns ranked recommendations with confidence scores
   * NATS Pattern: booking.search_smart
   * Handler: booking-service (SmartBookingSearch handler)
   *
   * @param searchData SmartSearchRequest with date range, budget, and preferences
   * @returns SmartSearchResponseDto with recommendations and suggestions
   */
  smartBookingSearch(searchData: SmartSearchRequest): Observable<SmartSearchNatsResponse> {
    return this.natsClient.send<SmartSearchNatsResponse, SmartSearchRequest>(
      'booking.search_smart',
      searchData,
    );
  }

  createSmartBooking(bookingData: CreateBookingRequest): Observable<NatsResponse<CreateBookingResponse>> {
    // Smart create delegates to regular create with same data
    // In future, can add AI optimization logic here
    return this.natsClient.send<NatsResponse<CreateBookingResponse>, CreateBookingRequest>('booking.create', bookingData);
  }

  // Recent Activities
  getRecentActivities(params: { tenantId?: string; hotelId?: string; userId?: string; limit?: number }): Observable<
    NatsResponse<{
      activities: BookingTimeline[];
      total: number;
    }>
  > {
    return this.natsClient.send<
      NatsResponse<{
        activities: BookingTimeline[];
        total: number;
      }>,
      {
        tenantId?: string;
        hotelId?: string;
        userId?: string;
        limit?: number;
      }
    >('booking.recent_activities', params);
  }

  // Guest Search
  searchGuests(params: { query: string; tenantId?: string; hotelId?: string; limit?: number }) {
    return this.natsClient.send<
      NatsResponse<{
        data: {
          id: string;
          fullName: string;
          email: string;
          phone: string;
          // totalBookings: number;
          // lastBooking?: string;
        }[];
        total: number;
      }>,
      {
        query: string;
        tenantId?: string;
        hotelId?: string;
        limit?: number;
      }
    >('booking.guests.search', params);
  }

  // Get booking by room and guest
  findBookingByRoomAndGuest(params: {
    tenantId: string;
    hotelId: string;
    roomNumber?: string;
    guestName?: string;
    checkInDate?: string;
    checkOutDate?: string;
  }): Observable<NatsResponse<any>> {
    return this.natsClient.send<NatsResponse<any>, {
      tenantId: string;
      hotelId: string;
      roomNumber?: string;
      guestName?: string;
      checkInDate?: string;
      checkOutDate?: string;
    }>('booking.get_by_room_and_guest', params);
  }

  // Booking Statistics
  getBookingStats(params: GetBookingStatsNatsRequest): Observable<NatsResponse<GetBookingStatsNatsResponse>> {
    return this.natsClient.send<
      NatsResponse<GetBookingStatsNatsResponse>,
      GetBookingStatsNatsRequest
    >('booking.stats.get', params);
  }

  // Booking Window Analytics
  getBookingWindowAnalytics(params: GetBookingWindowRequest): Observable<NatsResponse<BookingWindowResponseDto>> {
    return this.natsClient.send<
      NatsResponse<BookingWindowResponseDto>,
      GetBookingWindowRequest
    >('bookings.analytics.booking_window', params);
  }
}
