import { Injectable, Logger, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { Observable } from 'rxjs';
import { NATS_SERVICE } from '../config/services';
import type { NatsResponse } from '@hotel/contracts/common';
import {
  CreateBookingRequest,
  CreateBookingNatsResponse,
  MoveBookingRequest,
  MoveBookingResponse,
  GetConflictsNatsResponse,
  GetPendingConflictsNatsResponse,
  GetCriticalConflictsNatsResponse,
  GetConflictStatsNatsResponse,
  GetConflictByIdNatsResponse,
  DetectConflictsNatsResponse,
  CreateConflictNatsResponse,
  UpdateConflictNatsResponse,
  DeleteConflictNatsResponse,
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

// Request Interfaces
export interface FindBookingsRequest {
  tenantId?: string;
  hotelId?: string;
  status?: string;
  guestId?: string;
  guestName?: string;
  checkInDateStart?: string;
  checkInDateEnd?: string;
  checkOutDateStart?: string;
  checkOutDateEnd?: string;
  roomTypeId?: string;
  page?: number;
  limit?: number;
}


export interface UpdateBookingRequest {
  tenantId?: string;
  hotelId?: string;
  status?: 'PENDING' | 'CONFIRMED' | 'CHECKED_IN' | 'CHECKED_OUT' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';
  checkInDate?: string;
  checkOutDate?: string;
  specialRequests?: string;
  notes?: string;
  updatedBy?: string;
  adultCount?: number;
  childCount?: number;
  guestInfo?: {
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
    nationality?: string;
    idType?: string;
    idNumber?: string;
  };
  paymentInfo?: {
    paymentMethodId?: string;
    depositAmount?: number;
    paymentStatus?: string;
  };
}

export interface CheckInRequest {
  tenantId?: string;
  hotelId?: string;
  actualCheckInTime?: string;
  keyCardNumbers?: string;
  depositAmount?: number;
  notes?: string;
  checkedInBy?: string;
  primaryGuest?: {
    fullName: string;
    email?: string;
    phone?: string;
    nationality?: string;
    address?: string;
    idType?: string;
    idNumber?: string;
    dateOfBirth?: string;
  };
  additionalGuests?: any[];
}

export interface CheckOutRequest {
  tenantId?: string;
  notes?: string;
  checkedOutBy?: string;
  actualCheckOutTime?: string;
  finalAmount?: number;
}

export interface AddServiceRequest {
  serviceId: string;
  quantity: number;
  unitPrice?: number;
  notes?: string;
  tenantId?: string;
  addedBy?: string;
}

export interface AddPaymentRequest {
  amount: number;
  method: string;
  reference?: string;
  notes?: string;
  tenantId?: string;
  addedBy?: string;
}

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

export interface SmartSearchRequest {
  query: string;
  checkInDate?: string;
  checkOutDate?: string;
  guestCount?: number;
  maxBudget?: number;
  tenantId?: string;
  hotelId?: string;
}

@Injectable()
export class BookingService {
  private readonly logger = new Logger(BookingService.name);

  constructor(@Inject(NATS_SERVICE) private readonly natsClient: ClientProxy) {}

  // Booking Management
  createBooking(bookingData: CreateBookingRequest): Observable<CreateBookingNatsResponse> {
    return this.natsClient.send<CreateBookingNatsResponse, CreateBookingRequest>('booking.create', bookingData);
  }

  findBookings(params: FindBookingsRequest): Observable<
    NatsResponse<{
      bookings: Booking[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>
  > {
    return this.natsClient.send<
      NatsResponse<{
        bookings: Booking[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
      }>,
      FindBookingsRequest
    >('booking.find_all', params);
  }

  findBookingById(id: string, tenantId: string, hotelId: string): Observable<NatsResponse<Booking>> {
    return this.natsClient.send<NatsResponse<Booking>, { id: string; tenantId: string; hotelId: string }>('booking.find_one', { id, tenantId, hotelId });
  }

  updateBooking(id: string, updateData: UpdateBookingRequest): Observable<NatsResponse<Booking>> {
    return this.natsClient.send<
      NatsResponse<Booking>,
      { id: string; updateBookingDto: UpdateBookingRequest; updatedBy?: string }
    >('booking.update', { id, updateBookingDto: updateData, updatedBy: updateData.updatedBy });
  }

  deleteBooking(id: string): Observable<NatsResponse<{ success: boolean; message: string }>> {
    return this.natsClient.send<NatsResponse<{ success: boolean; message: string }>, { id: string }>('booking.delete', {
      id,
    });
  }

  // Check-in/Check-out
  checkInBooking(id: string, checkInData: CheckInRequest): Observable<NatsResponse<Booking>> {
    return this.natsClient.send<NatsResponse<Booking>, { id: string; checkInBookingDto: CheckInRequest; checkedInBy: string }>(
      'booking.check_in',
      { id, checkInBookingDto: checkInData, checkedInBy: checkInData.checkedInBy || '' },
    );
  }

  checkOutBooking(id: string, checkOutData: CheckOutRequest): Observable<NatsResponse<Booking>> {
    return this.natsClient.send<NatsResponse<Booking>, { id: string; checkOutBookingDto: CheckOutRequest }>(
      'booking.check_out',
      { id, checkOutBookingDto: checkOutData },
    );
  }

  // Services and Payments
  addService(
    bookingId: string,
    serviceData: AddServiceRequest,
  ): Observable<NatsResponse<{ booking: Booking; service: any }>> {
    return this.natsClient.send<
      NatsResponse<{ booking: Booking; service: any }>,
      { bookingId: string; serviceData: AddServiceRequest }
    >('booking.add_service', { bookingId, serviceData });
  }

  addPayment(
    bookingId: string,
    paymentData: AddPaymentRequest,
  ): Observable<NatsResponse<{ booking: Booking; payment: any }>> {
    return this.natsClient.send<
      NatsResponse<{ booking: Booking; payment: any }>,
      { bookingId: string; paymentData: AddPaymentRequest }
    >('booking.add_payment', { bookingId, paymentData });
  }

  // Pending Check-ins
  getPendingCheckIns(params: {
    tenantId?: string;
    hotelId?: string;
    date?: string;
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
        date?: string;
        page?: number;
        limit?: number;
      }
    >('booking.checkins.pending', params);
  }

  // Booking Conflicts
  getBookingConflicts(params: {
    tenantId?: string;
    hotelId?: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Observable<GetConflictsNatsResponse> {
    return this.natsClient.send<GetConflictsNatsResponse, typeof params>(
      'booking.conflicts.get',
      params,
    );
  }

  detectConflicts(params: {
    tenantId: string;
    hotelId: string;
    startDate?: string;
    endDate?: string;
    roomIds?: string[];
  }): Observable<DetectConflictsNatsResponse> {
    return this.natsClient.send<DetectConflictsNatsResponse, typeof params>(
      'booking.conflicts.detect',
      params,
    );
  }

  createConflict(params: any): Observable<CreateConflictNatsResponse> {
    return this.natsClient.send<CreateConflictNatsResponse, typeof params>(
      'booking.conflict.create',
      params,
    );
  }

  updateConflict(id: string, params: any): Observable<UpdateConflictNatsResponse> {
    return this.natsClient.send<UpdateConflictNatsResponse, typeof params>(
      'booking.conflict.update',
      { id, ...params },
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

  getConflictStats(params: {
    tenantId?: string;
    hotelId?: string;
    startDate?: string;
    endDate?: string;
  }): Observable<GetConflictStatsNatsResponse> {
    return this.natsClient.send<GetConflictStatsNatsResponse, typeof params>(
      'booking.conflicts.stats',
      params,
    );
  }

  getConflictById(params: {
    id: string;
    tenantId?: string;
  }): Observable<GetConflictByIdNatsResponse> {
    return this.natsClient.send<GetConflictByIdNatsResponse, typeof params>(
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

  assignRoom(assignmentData: RoomAssignmentRequest): Observable<NatsResponse<BookingAssignment>> {
    return this.natsClient.send<NatsResponse<BookingAssignment>, RoomAssignmentRequest>(
      'booking.room.assign',
      assignmentData,
    );
  }

  getRoomAssignmentHistory(params: {
    bookingId?: string;
    roomId?: string;
    tenantId?: string;
    page?: number;
    limit?: number;
  }): Observable<
    NatsResponse<{
      assignments: BookingAssignment[];
      total: number;
      page: number;
      limit: number;
    }>
  > {
    return this.natsClient.send<
      NatsResponse<{
        assignments: BookingAssignment[];
        total: number;
        page: number;
        limit: number;
      }>,
      {
        bookingId?: string;
        roomId?: string;
        tenantId?: string;
        page?: number;
        limit?: number;
      }
    >('booking.room_assignment_history.get', params);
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
    >('booking.timeline.get', params);
  }

  getCalendarData(params: {
    tenantId?: string;
    hotelId?: string;
    startDate?: string;
    endDate?: string;
    roomTypeId?: string;
  }): Observable<
    NatsResponse<{
      calendar: any[];
      events: any[];
      occupancy: any;
    }>
  > {
    return this.natsClient.send<
      NatsResponse<{
        calendar: any[];
        events: any[];
        occupancy: any;
      }>,
      {
        tenantId?: string;
        hotelId?: string;
        startDate?: string;
        endDate?: string;
        roomTypeId?: string;
      }
    >('booking.calendar.get', params);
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

  // Quick Booking
  // Smart Search
  smartBookingSearch(searchData: SmartSearchRequest): Observable<
    NatsResponse<{
      bookings: Booking[];
      suggestions: any[];
      total: number;
    }>
  > {
    return this.natsClient.send<
      NatsResponse<{
        bookings: Booking[];
        suggestions: any[];
        total: number;
      }>,
      SmartSearchRequest
    >('booking.smart.search', searchData);
  }

  createSmartBooking(bookingData: CreateBookingRequest): Observable<NatsResponse<Booking>> {
    return this.natsClient.send<NatsResponse<Booking>, CreateBookingRequest>('booking.smart.create', bookingData);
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
    >('booking.activities.recent', params);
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
  getBookingStats(params: {
    tenantId?: string;
    hotelId?: string;
    period?: string;
    startDate?: string;
    endDate?: string;
  }): Observable<
    NatsResponse<{
      totalBookings: number;
      confirmedBookings: number;
      cancelledBookings: number;
      occupancyRate: number;
      averageStay: number;
      revenue: number;
    }>
  > {
    return this.natsClient.send<
      NatsResponse<{
        totalBookings: number;
        confirmedBookings: number;
        cancelledBookings: number;
        occupancyRate: number;
        averageStay: number;
        revenue: number;
      }>,
      {
        tenantId?: string;
        hotelId?: string;
        period?: string;
        startDate?: string;
        endDate?: string;
      }
    >('booking.stats.get', params);
  }
}
