import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { BookingStatus } from './booking-query.dto';

// Re-export contract DTOs for internal use
export {
  BookingResponseDto,
  BookingRoomResponseDto,
  BookingGuestResponseDto,
  BookingPaymentResponseDto,
  BookingServiceResponseDto,
} from '@hotel/contracts/booking';

export class BookingDto {
  @ApiProperty({ description: 'Booking ID' })
  id: string;

  @ApiProperty({ description: 'Booking reference number' })
  bookingReference: string;

  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID' })
  hotelId: string;

  @ApiProperty({ description: 'Guest name' })
  guestName: string;

  @ApiProperty({ description: 'Guest email' })
  guestEmail: string;

  @ApiProperty({ description: 'Guest phone number' })
  guestPhone: string;

  @ApiProperty({ description: 'Check-in date' })
  checkInDate: string;

  @ApiProperty({ description: 'Check-out date' })
  checkOutDate: string;

  @ApiProperty({ description: 'Room type ID' })
  roomTypeId: string;

  @ApiProperty({ description: 'Room type name' })
  roomTypeName: string;

  @ApiPropertyOptional({ description: 'Assigned room ID' })
  roomId?: string;

  @ApiPropertyOptional({ description: 'Assigned room number' })
  roomNumber?: string;

  @ApiProperty({ description: 'Number of guests' })
  guestCount: number;

  @ApiProperty({ description: 'Number of nights' })
  numberOfNights: number;

  @ApiProperty({ description: 'Total amount for booking' })
  totalAmount: number;

  @ApiProperty({ description: 'Paid amount' })
  paidAmount: number;

  @ApiProperty({ description: 'Outstanding balance' })
  balance: number;

  @ApiProperty({ 
    description: 'Booking status',
    enum: BookingStatus 
  })
  status: BookingStatus;

  @ApiPropertyOptional({ description: 'Special requests from guest' })
  specialRequests?: string;

  @ApiProperty({ description: 'Booking creation date' })
  createdAt: string;

  @ApiProperty({ description: 'Last updated date' })
  updatedAt: string;

  @ApiPropertyOptional({ description: 'User who created the booking' })
  createdBy?: string;

  @ApiPropertyOptional({ description: 'User who last updated the booking' })
  updatedBy?: string;

  @ApiPropertyOptional({ description: 'Actual check-in time' })
  actualCheckInTime?: string;

  @ApiPropertyOptional({ description: 'Actual check-out time' })
  actualCheckOutTime?: string;
}

export class BookingListResponseDto {
  @ApiProperty({ 
    description: 'List of bookings summary',
    type: [BookingDto] 
  })
  bookings: any[]; // Array of booking summaries from booking service

  @ApiProperty({ description: 'Total number of bookings' })
  total: number;

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Number of items per page' })
  limit: number;

  @ApiProperty({ description: 'Total number of pages' })
  totalPages: number;
}

// BookingResponseDto is now re-exported from @hotel/contracts (see line 6)
// The local class has been removed to avoid conflicts with contract definition

export class PendingCheckinsResponseDto {
  @ApiProperty({
    description: 'List of bookings pending check-in',
    type: [BookingDto]
  })
  bookings: BookingDto[];

  @ApiProperty({ description: 'Total number of pending check-ins' })
  total: number;

  @ApiProperty({ description: 'Current page number', example: 1 })
  page: number;

  @ApiProperty({ description: 'Number of items per page', example: 10 })
  limit: number;
}

export class CheckOutResponseDto {
  @ApiProperty({
    description: 'Updated booking after check-out',
    type: BookingDto
  })
  booking: BookingDto;

  @ApiProperty({ description: 'Success message', example: 'Check-out completed successfully' })
  message: string;
}

export class AdditionalServiceDto {
  @ApiProperty({ description: 'Service ID' })
  id: string;

  @ApiProperty({ description: 'Service name' })
  serviceName: string;

  @ApiProperty({ description: 'Quantity' })
  quantity: number;

  @ApiProperty({ description: 'Unit price' })
  unitPrice: string;

  @ApiProperty({ description: 'Total price' })
  totalPrice: string;

  @ApiProperty({ description: 'Service date' })
  date: string;

  @ApiProperty({ description: 'Payment status', enum: ['PENDING', 'PAID'] })
  status: 'PENDING' | 'PAID';
}

export class BillItemDto {
  @ApiProperty({ description: 'Item description' })
  description: string;

  @ApiProperty({ description: 'Quantity' })
  quantity: number;

  @ApiProperty({ description: 'Unit price' })
  unitPrice: string;

  @ApiProperty({ description: 'Total price' })
  totalPrice: string;

  @ApiProperty({ description: 'Item category', enum: ['ROOM', 'SERVICE', 'TAX', 'DEPOSIT'] })
  category: 'ROOM' | 'SERVICE' | 'TAX' | 'DEPOSIT';
}

export class CheckoutBookingDto extends BookingDto {
  @ApiProperty({ description: 'Additional services', type: [AdditionalServiceDto] })
  additionalServices: AdditionalServiceDto[];
}

export class BookingConflictDto {
  @ApiProperty({ description: 'Conflict ID' })
  id: string;

  @ApiProperty({ description: 'Conflict type' })
  type: string;

  @ApiProperty({ description: 'Conflict description' })
  description: string;

  @ApiProperty({ description: 'First booking involved' })
  booking1: BookingDto;

  @ApiProperty({ description: 'Second booking involved' })
  booking2: BookingDto;

  @ApiProperty({ description: 'Room ID where conflict occurs' })
  roomId: string;

  @ApiProperty({ description: 'Room number where conflict occurs' })
  roomNumber: string;

  @ApiProperty({ description: 'Conflict severity level' })
  severity: string;

  @ApiProperty({ description: 'Conflict status' })
  status: string;

  @ApiProperty({ description: 'Conflict detected date' })
  detectedAt: string;

  @ApiPropertyOptional({ description: 'Conflict resolution date' })
  resolvedAt?: string;

  @ApiPropertyOptional({ description: 'User who resolved the conflict' })
  resolvedBy?: string;
}

export class BookingConflictsResponseDto {
  @ApiProperty({ 
    description: 'List of booking conflicts',
    type: [BookingConflictDto] 
  })
  conflicts: BookingConflictDto[];

  @ApiProperty({ description: 'Total number of conflicts' })
  total: number;
}

export class CalendarEventDto {
  @ApiProperty({ description: 'Event ID (booking ID)' })
  id: string;

  @ApiProperty({ description: 'Event title (guest name)' })
  title: string;

  @ApiProperty({ description: 'Event start date' })
  start: string;

  @ApiProperty({ description: 'Event end date' })
  end: string;

  @ApiProperty({ description: 'Room ID' })
  resourceId: string;

  @ApiProperty({ description: 'Room number' })
  resource: string;

  @ApiProperty({ description: 'Booking status for styling' })
  status: BookingStatus;

  @ApiPropertyOptional({ description: 'Event color based on status' })
  color?: string;

  @ApiPropertyOptional({ description: 'Guest phone number' })
  extendedProps?: {
    guestPhone: string;
    guestEmail: string;
    guestCount: number;
    totalAmount: number;
  };
}

export class CalendarDataResponseDto {
  @ApiProperty({
    description: 'Calendar bookings array',
    type: [CalendarEventDto],
    isArray: true,
  })
  calendar: CalendarEventDto[];

  @ApiProperty({
    description: 'Calendar events (bookings)',
    type: [CalendarEventDto],
    isArray: true,
  })
  events: CalendarEventDto[];

  @ApiProperty({
    description: 'Room occupancy data',
    type: 'object',
    properties: {
      totalRooms: { type: 'number' },
      occupiedRooms: { type: 'number' },
      availableRooms: { type: 'number' },
      occupancyRate: { type: 'number' },
      revenue: { type: 'number' },
      averageRate: { type: 'number' },
    },
  })
  occupancy: {
    totalRooms: number;
    occupiedRooms: number;
    availableRooms: number;
    occupancyRate: number;
    revenue: number;
    averageRate: number;
  };
}

export class RoomAssignmentHistoryItemDto {
  @ApiProperty({ description: 'Assignment ID' })
  id: string;

  @ApiProperty({ description: 'Booking ID' })
  bookingId: string;

  @ApiProperty({ description: 'Room ID' })
  roomId: string;

  @ApiProperty({ description: 'Room number' })
  roomNumber: string;

  @ApiProperty({ description: 'Assignment action' })
  action: string;

  @ApiProperty({ description: 'Assignment date' })
  assignedAt: string;

  @ApiProperty({ description: 'User who made the assignment' })
  assignedBy: string;

  @ApiPropertyOptional({ description: 'Assignment reason' })
  reason?: string;
}

export class RoomAssignmentHistoryResponseDto {
  @ApiProperty({ 
    description: 'Room assignment history',
    type: [RoomAssignmentHistoryItemDto] 
  })
  history: RoomAssignmentHistoryItemDto[];

  @ApiProperty({ description: 'Total number of assignment records' })
  total: number;
}

export class ActivityItemDto {
  @ApiProperty({ description: 'Activity ID' })
  id: string;

  @ApiProperty({ description: 'Activity type' })
  type: string;

  @ApiProperty({ description: 'Activity description' })
  description: string;

  @ApiProperty({ description: 'Related booking ID' })
  bookingId: string;

  @ApiProperty({ description: 'Guest name' })
  guestName: string;

  @ApiProperty({ description: 'Room number if applicable' })
  roomNumber?: string;

  @ApiProperty({ description: 'Activity timestamp' })
  timestamp: string;

  @ApiProperty({ description: 'User who performed the activity' })
  performedBy: string;
}

export class RecentActivitiesResponseDto {
  @ApiProperty({ 
    description: 'Recent booking activities',
    type: [ActivityItemDto] 
  })
  activities: ActivityItemDto[];

  @ApiProperty({ description: 'Total number of activities' })
  total: number;
}

export class BookingOperationResponseDto {
  @ApiProperty({ description: 'Operation success status' })
  success: boolean;

  @ApiProperty({ description: 'Operation result message' })
  message: string;

  @ApiPropertyOptional({ 
    description: 'Updated booking data',
    type: BookingDto 
  })
  booking?: BookingDto;

  @ApiPropertyOptional({ description: 'Additional operation data' })
  data?: any;
}

export class SmartSearchSuggestionDto {
  @ApiProperty({ description: 'Suggestion ID' })
  id: string;

  @ApiProperty({ description: 'Suggested booking option' })
  suggestion: BookingDto;

  @ApiProperty({ description: 'Match score (0-100)' })
  score: number;

  @ApiProperty({ description: 'Why this option was suggested' })
  reason: string;

  @ApiPropertyOptional({ description: 'Alternative options' })
  alternatives?: BookingDto[];
}

export class SmartSearchResponseDto {
  @ApiProperty({ 
    description: 'AI-generated booking suggestions',
    type: [SmartSearchSuggestionDto] 
  })
  suggestions: SmartSearchSuggestionDto[];

  @ApiProperty({ 
    description: 'Available bookings matching criteria',
    type: [BookingDto] 
  })
  bookings: BookingDto[];

  @ApiProperty({ description: 'Total matching results' })
  total: number;
}

export class GuestDataDto {
  @ApiProperty({ description: 'Guest ID' })
  id: string;

  @ApiProperty({ description: 'Guest name' })
  name: string;

  @ApiProperty({ description: 'Guest email' })
  email: string;

  @ApiProperty({ description: 'Guest phone number' })
  phone: string;

  @ApiProperty({ description: 'Number of previous bookings' })
  bookingCount: number;

  @ApiProperty({ description: 'Last booking date' })
  lastBookingDate?: string;
}

export class GuestSearchResponseDto {
  @ApiProperty({ 
    description: 'Found guests',
    type: [GuestDataDto] 
  })
  data: GuestDataDto[];
}