import { Injectable, Logger, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { Observable } from 'rxjs';
import { NATS_SERVICE } from '../config/services';
import type { NatsResponse } from '@hotel/contracts/common';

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

export interface CreateBookingRequest {
  tenantId?: string;
  hotelId?: string;
  guestId?: string;
  guestInfo: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    nationality?: string;
    idType?: string;
    idNumber?: string;
  };
  bookingDetails: {
    checkInDate: string;
    checkOutDate: string;
    bookingType: 'OVERNIGHT' | 'HOURLY';
    startTime?: string;
    endTime?: string;
    totalAmount: number;
    currency?: string;
    source: string;
    specialRequests?: string;
    createdBy: string;
    rooms: Array<{
      roomTypeId: string;
      roomTypeName: string;
      quantity: number;
      pricePerUnit: number;
      adultCount: number;
      childCount: number;
      totalUnits: number;
    }>;
  };
  paymentInfo?: {
    paymentMethodId?: string;
    depositAmount?: number;
    paymentStatus: string;
  };
  updatedBy?: string;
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
  createBooking(bookingData: CreateBookingRequest): Observable<NatsResponse<Booking>> {
    return this.natsClient.send<NatsResponse<Booking>, CreateBookingRequest>('booking.create', bookingData);
  }

  findBookings(params: FindBookingsRequest): Observable<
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
  }): Observable<
    NatsResponse<{
      conflicts: BookingConflict[];
      total: number;
      page: number;
      limit: number;
    }>
  > {
    return this.natsClient.send<
      NatsResponse<{
        conflicts: BookingConflict[];
        total: number;
        page: number;
        limit: number;
      }>,
      {
        tenantId?: string;
        hotelId?: string;
        status?: string;
        page?: number;
        limit?: number;
      }
    >('booking.conflicts.get', params);
  }

  resolveConflict(
    conflictId: string,
    resolutionData: ConflictResolutionRequest,
  ): Observable<NatsResponse<BookingConflict>> {
    return this.natsClient.send<
      NatsResponse<BookingConflict>,
      { conflictId: string; resolutionData: ConflictResolutionRequest }
    >('booking.conflict.resolve', { conflictId, resolutionData });
  }

  getPendingConflicts(hotelId: string): Observable<NatsResponse<any[]>> {
    return this.natsClient.send<NatsResponse<any[]>, { hotelId: string }>(
      'booking.conflicts.pending',
      { hotelId }
    );
  }

  getCriticalConflicts(hotelId: string): Observable<NatsResponse<any[]>> {
    return this.natsClient.send<NatsResponse<any[]>, { hotelId: string }>(
      'booking.conflicts.critical',
      { hotelId }
    );
  }

  getConflictStats(hotelId: string, tenantId?: string): Observable<NatsResponse<{
    pending: number;
    inProgress: number;
    resolved: number;
    critical: number;
    total: number;
  }>> {
    return this.natsClient.send<NatsResponse<any>, { hotelId: string; tenantId?: string }>(
      'booking.conflicts.stats',
      { hotelId, tenantId }
    );
  }

  getConflictById(id: string): Observable<NatsResponse<any>> {
    return this.natsClient.send<NatsResponse<any>, { id: string }>(
      'booking.conflict.get_by_id',
      { id }
    );
  }

  detectConflicts(
    tenantId: string,
    hotelId: string,
    params: { start: string; end: string; roomIds?: string[] }
  ): Observable<NatsResponse<any>> {
    return this.natsClient.send<NatsResponse<any>, any>(
      'booking.conflicts.detect',
      { tenantId, hotelId, dateRange: params }
    );
  }

  createConflict(dto: any): Observable<NatsResponse<any>> {
    return this.natsClient.send<NatsResponse<any>, any>(
      'booking.conflict.create',
      dto
    );
  }

  updateConflict(id: string, dto: any): Observable<NatsResponse<any>> {
    return this.natsClient.send<NatsResponse<any>, { id: string; updateData: any }>(
      'booking.conflict.update',
      { id, updateData: dto }
    );
  }

  deleteConflict(id: string): Observable<NatsResponse<{ success: boolean }>> {
    return this.natsClient.send<NatsResponse<{ success: boolean }>, { id: string }>(
      'booking.conflict.delete',
      { id }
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
  moveBooking(bookingId: string, moveData: BookingMoveRequest): Observable<NatsResponse<Booking>> {
    return this.natsClient.send<NatsResponse<Booking>, { bookingId: string; moveData: BookingMoveRequest }>(
      'booking.move',
      { bookingId, moveData },
    );
  }

  // Quick Booking
  createQuickBooking(bookingData: CreateBookingRequest): Observable<NatsResponse<Booking>> {
    return this.natsClient.send<NatsResponse<Booking>, CreateBookingRequest>('booking.quick.create', bookingData);
  }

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
