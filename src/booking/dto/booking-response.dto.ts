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

  @ApiProperty({ description: 'Booking code/reference number' })
  bookingCode: string;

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

export class RoomTypeInfoDto {
  @ApiProperty({ description: 'Room type name' })
  name: string;

  @ApiProperty({ description: 'Room type ID' })
  id: string;
}

export class CalendarEventDto {
  @ApiProperty({ description: 'Booking ID' })
  id: string;

  @ApiProperty({ description: 'Booking code (e.g., BK2024123456)' })
  bookingCode: string;

  @ApiProperty({ description: 'Event title (guest name) - for calendar display' })
  title: string;

  @ApiProperty({ description: 'Guest name' })
  guestName: string;

  @ApiPropertyOptional({ description: 'Guest email' })
  guestEmail?: string;

  @ApiProperty({ description: 'Room number (e.g., "101")' })
  roomNumber: string;

  @ApiProperty({ description: 'Room type information', type: () => RoomTypeInfoDto })
  roomType: RoomTypeInfoDto;

  @ApiProperty({ description: 'Check-in date (YYYY-MM-DD)' })
  checkInDate: string;

  @ApiProperty({ description: 'Check-out date (YYYY-MM-DD)' })
  checkOutDate: string;

  @ApiProperty({ description: 'Room ID for this booking' })
  roomId: string;

  @ApiProperty({ description: 'Booking status', enum: ['PENDING', 'CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT', 'CANCELLED'] })
  status: 'PENDING' | 'CONFIRMED' | 'CHECKED_IN' | 'CHECKED_OUT' | 'CANCELLED';

  @ApiProperty({ description: 'Total booking amount (as string for precision)' })
  totalAmount: string;

  @ApiProperty({ description: 'Number of adults' })
  adultCount: number;

  @ApiProperty({ description: 'Number of children' })
  childCount: number;

  @ApiPropertyOptional({ description: 'Room assignment status' })
  assignmentStatus?: string;

  @ApiPropertyOptional({ description: 'Special requests from guest' })
  specialRequests?: string;

  @ApiPropertyOptional({ description: 'Booking source (DIRECT, OTA, etc.)' })
  source?: string;

  @ApiPropertyOptional({ description: 'Creation timestamp' })
  createdAt?: Date;
}

export class OccupancyMetricsDto {
  @ApiProperty({ description: 'Total rooms in the hotel' })
  totalRooms: number;

  @ApiProperty({ description: 'Number of occupied rooms' })
  occupiedRooms: number;

  @ApiProperty({ description: 'Number of available rooms' })
  availableRooms: number;

  @ApiProperty({ description: 'Occupancy rate (0-1)' })
  occupancyRate: number;

  @ApiProperty({ description: 'Total revenue for the period' })
  revenue: number;

  @ApiProperty({ description: 'Average daily rate' })
  averageRate: number;
}

export class CalendarDataResponseDto {
  @ApiProperty({
    description: 'Calendar bookings array',
    type: CalendarEventDto,
    isArray: true,
  })
  calendar: CalendarEventDto[];

  @ApiProperty({
    description: 'Calendar events (bookings) - duplicate of calendar for compatibility',
    type: CalendarEventDto,
    isArray: true,
  })
  events: CalendarEventDto[];

  @ApiProperty({
    description: 'Room occupancy metrics for the period',
    type: () => OccupancyMetricsDto,
  })
  occupancy: OccupancyMetricsDto;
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

// ========== ACTUAL CONTRACT-BASED DTOs (for accurate Swagger) ==========

export class BookingRoomAssignmentDto {
  @ApiProperty({ description: 'Assigned room ID' })
  roomId: string;

  @ApiProperty({ description: 'Room number' })
  roomNumber: string;

  @ApiProperty({ description: 'Room type ID' })
  roomTypeId: string;

  @ApiProperty({ description: 'Check-in date for this room' })
  checkInDate: string;

  @ApiProperty({ description: 'Check-out date for this room' })
  checkOutDate: string;
}

export class CreateBookingResponseDto {
  @ApiProperty({ description: 'Unique booking ID' })
  bookingId: string;

  @ApiProperty({ description: 'Human-readable booking code (e.g., BK2024123456)' })
  bookingCode: string;

  @ApiProperty({ description: 'Booking status after creation' })
  status: string;

  @ApiProperty({ description: 'Total booking amount' })
  totalAmount: number;

  @ApiProperty({ description: 'Currency code' })
  currency: string;

  @ApiProperty({
    description: 'Room assignments for this booking',
    type: [BookingRoomAssignmentDto]
  })
  roomAssignments: BookingRoomAssignmentDto[];

  @ApiProperty({ description: 'Booking creation timestamp' })
  createdAt: string;

  @ApiPropertyOptional({
    description: 'Guest information',
    type: () => ({
      guestId: { type: 'string' },
      firstName: { type: 'string' },
      lastName: { type: 'string' },
      email: { type: 'string' },
    })
  })
  guest?: {
    guestId: string;
    firstName: string;
    lastName: string;
    email: string;
  };
}

export class BookingRoomDetailDto {
  @ApiProperty({ description: 'Room ID' })
  id: string;

  @ApiProperty({ description: 'Room number (e.g., "101")' })
  roomNumber: string;

  @ApiProperty({ description: 'Room type ID' })
  roomTypeId: string;

  @ApiProperty({ description: 'Room type name' })
  roomTypeName: string;

  @ApiProperty({ description: 'Check-in date for this room' })
  checkInDate: string;

  @ApiProperty({ description: 'Check-out date for this room' })
  checkOutDate: string;

  @ApiProperty({ description: 'Price per night for this room' })
  pricePerNight: number;

  @ApiProperty({ description: 'Total price for this room' })
  totalPrice: number;
}

export class BookingGuestDetailDto {
  @ApiProperty({ description: 'Guest ID' })
  id: string;

  @ApiProperty({ description: 'Guest first name' })
  firstName: string;

  @ApiProperty({ description: 'Guest last name' })
  lastName: string;

  @ApiProperty({ description: 'Guest full name' })
  fullName: string;

  @ApiProperty({ description: 'Guest email' })
  email: string;

  @ApiProperty({ description: 'Guest phone number' })
  phone: string;

  @ApiPropertyOptional({ description: 'Guest nationality' })
  nationality?: string;

  @ApiPropertyOptional({ description: 'Type of ID document (passport, driver\'s license, etc.)' })
  idType?: string;

  @ApiPropertyOptional({ description: 'ID document number' })
  idNumber?: string;
}

export class BookingPaymentDetailDto {
  @ApiProperty({ description: 'Payment ID' })
  id: string;

  @ApiProperty({ description: 'Payment method' })
  method: string;

  @ApiProperty({ description: 'Payment status', enum: ['PENDING', 'PARTIAL', 'COMPLETED', 'FAILED', 'CANCELLED', 'REFUNDED'] })
  status: 'PENDING' | 'PARTIAL' | 'COMPLETED' | 'FAILED' | 'CANCELLED' | 'REFUNDED';

  @ApiProperty({ description: 'Amount paid' })
  amount: number;

  @ApiPropertyOptional({ description: 'Payment date' })
  paidAt?: string;

  @ApiPropertyOptional({ description: 'Transaction reference' })
  transactionRef?: string;
}

export class GetBookingByIdResponseDto {
  @ApiProperty({ description: 'Booking ID' })
  id: string;

  @ApiProperty({ description: 'Booking code (e.g., BK2024123456)' })
  bookingCode: string;

  @ApiProperty({ description: 'Booking status' })
  status: 'PENDING' | 'CONFIRMED' | 'CHECKED_IN' | 'CHECKED_OUT' | 'CANCELLED';

  @ApiProperty({ description: 'Booking source (WEB, OTA, PHONE, WALK_IN, etc.)' })
  source: string;

  @ApiProperty({ description: 'Payment status', enum: ['PENDING', 'PARTIAL', 'COMPLETED', 'FAILED', 'CANCELLED', 'REFUNDED'] })
  paymentStatus: 'PENDING' | 'PARTIAL' | 'COMPLETED' | 'FAILED' | 'CANCELLED' | 'REFUNDED';

  @ApiProperty({ description: 'Check-in date (YYYY-MM-DD)' })
  checkInDate: string;

  @ApiProperty({ description: 'Check-out date (YYYY-MM-DD)' })
  checkOutDate: string;

  @ApiProperty({ description: 'Total booking amount' })
  totalAmount: number;

  @ApiProperty({ description: 'Amount already paid' })
  paidAmount: number;

  @ApiProperty({ description: 'Outstanding balance' })
  balance: number;

  @ApiProperty({
    description: 'Rooms in this booking',
    type: [BookingRoomDetailDto]
  })
  rooms: BookingRoomDetailDto[];

  @ApiProperty({
    description: 'Primary guest information',
    type: BookingGuestDetailDto
  })
  mainGuest: BookingGuestDetailDto;

  @ApiPropertyOptional({
    description: 'Additional guests',
    type: [BookingGuestDetailDto]
  })
  additionalGuests?: BookingGuestDetailDto[];

  @ApiProperty({
    description: 'Payment records',
    type: [BookingPaymentDetailDto]
  })
  payments: BookingPaymentDetailDto[];

  @ApiPropertyOptional({ description: 'Special requests from guest' })
  specialRequests?: string;

  @ApiProperty({ description: 'Booking creation date' })
  createdAt: string;

  @ApiProperty({ description: 'Last update date' })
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

export class BookingSimpleDto {
  @ApiProperty({ description: 'Booking ID' })
  id: string;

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

  @ApiPropertyOptional({ description: 'Assigned room ID' })
  roomId?: string;

  @ApiProperty({ description: 'Number of guests' })
  guestCount: number;

  @ApiPropertyOptional({ description: 'Special requests from guest' })
  specialRequests?: string;

  @ApiProperty({ description: 'Total booking amount' })
  totalAmount: number;

  @ApiProperty({ description: 'Booking status' })
  status: 'pending' | 'confirmed' | 'checked_in' | 'checked_out' | 'cancelled' | 'completed';

  @ApiPropertyOptional({ description: 'User who created the booking' })
  createdBy?: string;

  @ApiPropertyOptional({ description: 'User who last updated the booking' })
  updatedBy?: string;

  @ApiProperty({ description: 'Booking creation date' })
  createdAt: string;

  @ApiProperty({ description: 'Last update date' })
  updatedAt: string;
}

export class MovedBookingRoomDto {
  @ApiPropertyOptional({ description: 'Room ID (previous assignment)' })
  previousRoomId?: string;

  @ApiProperty({ description: 'New room ID (after move)' })
  roomId: string;

  @ApiProperty({ description: 'Room number' })
  roomNumber: string;

  @ApiProperty({ description: 'Room type ID' })
  roomTypeId: string;

  @ApiProperty({ description: 'Room type name' })
  roomTypeName: string;

  @ApiProperty({ description: 'New check-in date' })
  checkInDate: string;

  @ApiProperty({ description: 'New check-out date' })
  checkOutDate: string;

  @ApiProperty({ description: 'Price per night' })
  pricePerNight: number;

  @ApiProperty({ description: 'Total price for room' })
  totalPrice: number;
}

export class MoveBookingResponseDto {
  @ApiProperty({ description: 'Booking ID' })
  id: string;

  @ApiProperty({ description: 'Booking code' })
  bookingCode: string;

  @ApiProperty({ description: 'Booking status' })
  status: 'PENDING' | 'CONFIRMED' | 'CHECKED_IN' | 'CHECKED_OUT' | 'CANCELLED';

  @ApiProperty({ description: 'New check-in date' })
  checkInDate: string;

  @ApiProperty({ description: 'New check-out date' })
  checkOutDate: string;

  @ApiProperty({ description: 'Guest name' })
  guestName: string;

  @ApiPropertyOptional({ description: 'Guest email' })
  guestEmail?: string;

  @ApiPropertyOptional({ description: 'Guest phone number' })
  phoneNumber?: string;

  @ApiProperty({ description: 'Total booking amount (may change if room type changed)' })
  totalAmount: number;

  @ApiProperty({
    description: 'Rooms after move',
    type: [MovedBookingRoomDto]
  })
  rooms: MovedBookingRoomDto[];

  @ApiProperty({ description: 'Number of nights after move' })
  numberOfNights: number;

  @ApiProperty({ description: 'Move confirmation timestamp' })
  movedAt: string;

  @ApiProperty({ description: 'User who moved the booking' })
  movedBy: string;

  @ApiPropertyOptional({ description: 'Reason for the move' })
  moveReason?: string;
}