import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID, IsString, IsNumber, IsDateString, IsEnum, IsBoolean, IsNotEmpty, Min, Max, Matches, IsInt, IsIn, ValidateIf } from 'class-validator';
import { Type, Transform } from 'class-transformer';
import { BookingStatus } from '@hotel/contracts/booking';
export { BookingStatus };

export class FindBookingsQueryDto {
  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Hotel ID' })
  @IsOptional()
  @IsUUID()
  hotelId?: string;

  @ApiPropertyOptional({
    description: 'Booking status filter',
    enum: BookingStatus,
    enumName: 'BookingStatus',
    example: BookingStatus.CONFIRMED,
  })
  @IsOptional()
  @IsEnum(BookingStatus)
  status?: BookingStatus;

  @ApiPropertyOptional({ 
    description: 'Page number for pagination',
    minimum: 1,
    default: 1 
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ 
    description: 'Items per page',
    minimum: 1,
    maximum: 100,
    default: 10 
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;

  @ApiPropertyOptional({ description: 'Filter by customer ID' })
  @IsOptional()
  @IsUUID()
  customerId?: string;

  @ApiPropertyOptional({ description: 'Filter by guest ID (alias for customerId)' })
  @IsOptional()
  @IsUUID()
  guestId?: string;

  @ApiPropertyOptional({ description: 'Search by guest name' })
  @IsOptional()
  @IsString()
  guestName?: string;

  @ApiPropertyOptional({ description: 'Search by booking reference' })
  @IsOptional()
  @IsString()
  bookingReference?: string;

  @ApiPropertyOptional({ description: 'Full-text search across bookingCode, guestName, email, phone (OR condition, min 3 chars)' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    description: 'Filter by check-in date (YYYY-MM-DD)',
    example: '2025-08-27'
  })
  @IsOptional()
  @IsDateString()
  checkInDate?: string;

  // ===== ADDED FIELDS (2026-01-25) - Complete controller/DTO alignment =====

  @ApiPropertyOptional({ description: 'Booking source filter (WEB, OTA, PHONE, WALK_IN, AGENT)' })
  @IsOptional()
  @IsString()
  source?: string;

  @ApiPropertyOptional({
    description: 'Payment status filter',
    enum: ['PENDING', 'PARTIAL', 'COMPLETED', 'FAILED', 'CANCELLED', 'REFUNDED']
  })
  @IsOptional()
  @IsEnum(['PENDING', 'PARTIAL', 'COMPLETED', 'FAILED', 'CANCELLED', 'REFUNDED'])
  paymentStatus?: string;

  @ApiPropertyOptional({
    description: 'Check-in date range start (YYYY-MM-DD)',
    example: '2025-08-01'
  })
  @IsOptional()
  @IsDateString()
  checkInDateStart?: string;

  @ApiPropertyOptional({
    description: 'Check-in date range end (YYYY-MM-DD)',
    example: '2025-08-31'
  })
  @IsOptional()
  @IsDateString()
  checkInDateEnd?: string;

  @ApiPropertyOptional({
    description: 'Check-out date range start (YYYY-MM-DD)',
    example: '2025-09-01'
  })
  @IsOptional()
  @IsDateString()
  checkOutDateStart?: string;

  @ApiPropertyOptional({
    description: 'Check-out date range end (YYYY-MM-DD)',
    example: '2025-09-30'
  })
  @IsOptional()
  @IsDateString()
  checkOutDateEnd?: string;

  @ApiPropertyOptional({
    description: 'Room assignment status filter (ASSIGNED, PENDING, UNASSIGNED). CRITICAL for filtering unassigned bookings.',
    enum: ['ASSIGNED', 'PENDING', 'UNASSIGNED']
  })
  @IsOptional()
  @IsEnum(['ASSIGNED', 'PENDING', 'UNASSIGNED'])
  assignmentStatus?: string;

  @ApiPropertyOptional({
    description: 'Booking type filter (OVERNIGHT, HOURLY)',
    enum: ['OVERNIGHT', 'HOURLY']
  })
  @IsOptional()
  @IsEnum(['OVERNIGHT', 'HOURLY'])
  bookingType?: string;

  @ApiPropertyOptional({ description: 'Filter by assigned room ID' })
  @IsOptional()
  @IsUUID()
  roomId?: string;

  @ApiPropertyOptional({ description: 'Filter by room type ID' })
  @IsOptional()
  @IsUUID()
  roomTypeId?: string;

  @ApiPropertyOptional({
    description: 'Sort field',
    enum: ['createdAt', 'checkIn', 'checkOut', 'guestName', 'bookingReference', 'status'],
    default: 'createdAt'
  })
  @IsOptional()
  @IsEnum(['createdAt', 'checkIn', 'checkOut', 'guestName', 'bookingReference', 'status'])
  sortBy?: string;

  @ApiPropertyOptional({
    description: 'Sort order',
    enum: ['ASC', 'DESC'],
    default: 'DESC'
  })
  @IsOptional()
  @IsEnum(['ASC', 'DESC'])
  sortOrder?: string;

  @ApiPropertyOptional({ description: 'Filter by Corporate Account ID' })
  @IsOptional()
  @IsUUID()
  corporateId?: string;
}

export class PendingCheckinsQueryDto {
  @ApiProperty({ description: 'Tenant ID' })
  @IsNotEmpty()
  @IsUUID()
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID' })
  @IsNotEmpty()
  @IsUUID()
  hotelId: string;

  @ApiPropertyOptional({
    description: 'Check-in date (YYYY-MM-DD), defaults to today in hotel timezone',
    example: '2025-01-25'
  })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must be in YYYY-MM-DD format' })
  date?: string;

  @ApiPropertyOptional({
    description: 'Page number for pagination',
    example: 1,
    default: 1
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({
    description: 'Items per page',
    example: 10,
    default: 10
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class BookingConflictsQueryDto {
  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Hotel ID' })
  @IsOptional()
  @IsUUID()
  hotelId?: string;

  @ApiPropertyOptional({ 
    description: 'Conflict status filter',
    enum: ['active', 'resolved', 'ignored'] 
  })
  @IsOptional()
  @IsEnum(['active', 'resolved', 'ignored'])
  status?: string;
}

export class CalendarDataQueryDto {
  @ApiProperty({ 
    description: 'Start date (YYYY-MM-DD)',
    example: '2025-08-01' 
  })
  @IsDateString()
  startDate: string;

  @ApiProperty({ 
    description: 'End date (YYYY-MM-DD)',
    example: '2025-08-31' 
  })
  @IsDateString()
  endDate: string;

  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Hotel ID' })
  @IsOptional()
  @IsUUID()
  hotelId?: string;

  @ApiPropertyOptional({ description: 'Filter by specific room type ID' })
  @IsOptional()
  @IsUUID()
  roomTypeId?: string;

  @ApiPropertyOptional({ description: 'Filter by specific room ID' })
  @IsOptional()
  @IsUUID()
  roomId?: string;

  @ApiPropertyOptional({
    description: 'Filter by booking status',
    enum: ['PENDING', 'CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT', 'CANCELLED'],
    example: 'CONFIRMED'
  })
  @IsOptional()
  @IsIn(['PENDING', 'CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT', 'CANCELLED'])
  status?: 'PENDING' | 'CONFIRMED' | 'CHECKED_IN' | 'CHECKED_OUT' | 'CANCELLED';
}

export class BookingByIdQueryDto {
  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Hotel ID' })
  @IsOptional()
  @IsUUID()
  hotelId?: string;
}

export class RoomAssignmentHistoryQueryDto {
  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Hotel ID' })
  @IsOptional()
  @IsUUID()
  hotelId?: string;
}

export class RecentActivitiesQueryDto {
  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Hotel ID' })
  @IsOptional()
  @IsUUID()
  hotelId?: string;

  @ApiPropertyOptional({ 
    description: 'Number of activities to return',
    minimum: 1,
    maximum: 100,
    default: 10 
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class SearchGuestsQueryDto {
  @ApiProperty({ description: 'Tenant ID' })
  @IsUUID()
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID' })
  @IsUUID()
  hotelId: string;

  @ApiProperty({ description: 'Phone number to search' })
  @IsString()
  phone: string;
}

export class CancelBookingQueryDto {
  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Hotel ID' })
  @IsOptional()
  @IsUUID()
  hotelId?: string;

  @ApiPropertyOptional({ description: 'Cancellation reason' })
  @IsOptional()
  @IsString()
  reason?: string;

  @ApiPropertyOptional({ description: 'User ID who cancelled the booking' })
  @IsOptional()
  @IsUUID()
  cancelledBy?: string;
}

export class SendBookingConfirmationQueryDto {
  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Hotel ID' })
  @IsOptional()
  @IsUUID()
  hotelId?: string;

  @ApiPropertyOptional({ description: 'Email template to use' })
  @IsOptional()
  @IsString()
  template?: string;

  @ApiPropertyOptional({ description: 'Language for email' })
  @IsOptional()
  @IsEnum(['en', 'vi', 'fr', 'de'])
  language?: string;
}

export class GetAvailabilityQueryDto {
  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Hotel ID' })
  @IsOptional()
  @IsUUID()
  hotelId?: string;

  @ApiPropertyOptional({ description: 'Check-in date' })
  @IsOptional()
  @IsDateString()
  checkIn?: string;

  @ApiPropertyOptional({ description: 'Check-out date' })
  @IsOptional()
  @IsDateString()
  checkOut?: string;

  @ApiPropertyOptional({ description: 'Room type filter' })
  @IsOptional()
  @IsString()
  roomType?: string;

  @ApiPropertyOptional({ description: 'Number of guests' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  guests?: number;
}

export class UpdateBookingStatusQueryDto {
  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Hotel ID' })
  @IsOptional()
  @IsUUID()
  hotelId?: string;

  @ApiPropertyOptional({ description: 'Notification preferences' })
  @IsOptional()
  @IsBoolean()
  sendNotification?: boolean;

  @ApiPropertyOptional({ description: 'Reason for status change' })
  @IsOptional()
  @IsString()
  reason?: string;
}

export class GuestEmailQueryDto {
  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Hotel ID' })
  @IsOptional()
  @IsUUID()
  hotelId?: string;

  @ApiProperty({ description: 'Guest name' })
  @IsNotEmpty({ message: 'Guest name is required' })
  @IsString()
  guestName: string;

  @ApiProperty({ description: 'Room number' })
  @IsNotEmpty({ message: 'Room number is required' })
  @IsString()
  roomNumber: string;

  @ApiProperty({ description: 'Check-in date (YYYY-MM-DD)' })
  @IsNotEmpty({ message: 'Check-in date is required' })
  @IsDateString()
  checkInDate: string;
}