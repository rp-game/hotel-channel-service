import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsUUID, IsString, IsNumber, IsDateString, IsOptional, IsEnum, IsArray, ValidateNested, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { BookingStatus } from './booking-query.dto';

export class CreateBookingDto {
  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Hotel ID' })
  @IsOptional()
  @IsUUID()
  hotelId?: string;

  @ApiProperty({ description: 'Guest name' })
  @IsString()
  guestName: string;

  @ApiProperty({ description: 'Guest email' })
  @IsString()
  guestEmail: string;

  @ApiProperty({ description: 'Guest phone number' })
  @IsString()
  guestPhone: string;

  @ApiProperty({ description: 'Check-in date', example: '2025-08-26' })
  @IsDateString()
  checkInDate: string;

  @ApiProperty({ description: 'Check-out date', example: '2025-08-28' })
  @IsDateString()
  checkOutDate: string;

  @ApiProperty({ description: 'Room type ID' })
  @IsUUID()
  roomTypeId: string;

  @ApiPropertyOptional({ description: 'Specific room ID' })
  @IsOptional()
  @IsUUID()
  roomId?: string;

  @ApiProperty({ description: 'Number of guests', minimum: 1 })
  @IsNumber()
  @Min(1)
  guestCount: number;

  @ApiPropertyOptional({ description: 'Special requests from guest' })
  @IsOptional()
  @IsString()
  specialRequests?: string;

  @ApiPropertyOptional({ description: 'Total amount for booking' })
  @IsOptional()
  @IsNumber()
  totalAmount?: number;

  @ApiPropertyOptional({ description: 'User ID who created the booking' })
  @IsOptional()
  @IsUUID()
  createdBy?: string;
}

export class UpdateBookingDto {
  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Guest name' })
  @IsOptional()
  @IsString()
  guestName?: string;

  @ApiPropertyOptional({ description: 'Guest email' })
  @IsOptional()
  @IsString()
  guestEmail?: string;

  @ApiPropertyOptional({ description: 'Guest phone number' })
  @IsOptional()
  @IsString()
  guestPhone?: string;

  @ApiPropertyOptional({ description: 'Check-in date' })
  @IsOptional()
  @IsDateString()
  checkInDate?: string;

  @ApiPropertyOptional({ description: 'Check-out date' })
  @IsOptional()
  @IsDateString()
  checkOutDate?: string;

  @ApiPropertyOptional({ description: 'Room type ID' })
  @IsOptional()
  @IsUUID()
  roomTypeId?: string;

  @ApiPropertyOptional({ description: 'Number of guests' })
  @IsOptional()
  @IsNumber()
  @Min(1)
  guestCount?: number;

  @ApiPropertyOptional({ description: 'Special requests from guest' })
  @IsOptional()
  @IsString()
  specialRequests?: string;

  @ApiPropertyOptional({ description: 'Total amount for booking' })
  @IsOptional()
  @IsNumber()
  totalAmount?: number;

  @ApiPropertyOptional({ 
    description: 'Booking status',
    enum: BookingStatus 
  })
  @IsOptional()
  @IsEnum(BookingStatus)
  status?: BookingStatus;

  @ApiPropertyOptional({ description: 'User ID who updated the booking' })
  @IsOptional()
  @IsUUID()
  updatedBy?: string;
}

export class CheckInBookingDto {
  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Room ID for check-in' })
  @IsOptional()
  @IsUUID()
  roomId?: string;

  @ApiPropertyOptional({ description: 'Special notes for check-in' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ description: 'User ID who processed check-in' })
  @IsOptional()
  @IsUUID()
  checkedInBy?: string;

  @ApiPropertyOptional({ description: 'Actual check-in time' })
  @IsOptional()
  @IsDateString()
  actualCheckInTime?: string;
}

export class CheckOutBookingDto {
  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Special notes for check-out' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ description: 'User ID who processed check-out' })
  @IsOptional()
  @IsUUID()
  checkedOutBy?: string;

  @ApiPropertyOptional({ description: 'Actual check-out time' })
  @IsOptional()
  @IsDateString()
  actualCheckOutTime?: string;

  @ApiPropertyOptional({ description: 'Final bill amount' })
  @IsOptional()
  @IsNumber()
  finalAmount?: number;
}

export class AddServiceDto {
  @ApiProperty({ description: 'Service ID' })
  @IsUUID()
  serviceId: string;

  @ApiProperty({ description: 'Quantity of service', minimum: 1 })
  @IsNumber()
  @Min(1)
  quantity: number;

  @ApiPropertyOptional({ description: 'Unit price for service' })
  @IsOptional()
  @IsNumber()
  unitPrice?: number;

  @ApiPropertyOptional({ description: 'Special notes for service' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'User ID who added the service' })
  @IsOptional()
  @IsUUID()
  addedBy?: string;
}

export class AddPaymentDto {
  @ApiProperty({ description: 'Payment amount' })
  @IsNumber()
  amount: number;

  @ApiProperty({ 
    description: 'Payment method',
    enum: ['CASH', 'CREDIT_CARD', 'DEBIT_CARD', 'BANK_TRANSFER', 'OTHER'] 
  })
  @IsEnum(['CASH', 'CREDIT_CARD', 'DEBIT_CARD', 'BANK_TRANSFER', 'OTHER'])
  method: string;

  @ApiPropertyOptional({ description: 'Payment reference or transaction ID' })
  @IsOptional()
  @IsString()
  reference?: string;

  @ApiPropertyOptional({ description: 'Payment notes' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'User ID who processed the payment' })
  @IsOptional()
  @IsUUID()
  addedBy?: string;
}

export class RoomReassignDto {
  @ApiProperty({ description: 'Booking ID', format: 'uuid' })
  @IsUUID()
  bookingId: string;

  @ApiProperty({ description: 'New room ID', format: 'uuid' })
  @IsUUID()
  newRoomId: string;

  @ApiProperty({ description: 'User who assigned the room', format: 'uuid' })
  @IsUUID()
  assignedBy: string;

  @ApiPropertyOptional({ description: 'Reason for reassignment' })
  @IsOptional()
  @IsString()
  reason?: string;

  @ApiPropertyOptional({ description: 'Tenant ID', format: 'uuid' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Hotel ID', format: 'uuid' })
  @IsOptional()
  @IsUUID()
  hotelId?: string;
}

export class BookingMoveDto {
  @ApiPropertyOptional({ description: 'New check-in date' })
  @IsOptional()
  @IsDateString()
  newCheckInDate?: string;

  @ApiPropertyOptional({ description: 'New check-out date' })
  @IsOptional()
  @IsDateString()
  newCheckOutDate?: string;

  @ApiPropertyOptional({ description: 'New room ID' })
  @IsOptional()
  @IsUUID()
  newRoomId?: string;

  @ApiPropertyOptional({ description: 'Reason for move' })
  @IsOptional()
  @IsString()
  reason?: string;

  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'User ID who updated the booking' })
  @IsOptional()
  @IsUUID()
  updatedBy?: string;
}

export class ConflictResolutionDto {
  @ApiProperty({ description: 'Resolution action', enum: ['reassign', 'modify', 'cancel'] })
  @IsEnum(['reassign', 'modify', 'cancel'])
  action: string;

  @ApiPropertyOptional({ description: 'New room ID for reassignment' })
  @IsOptional()
  @IsUUID()
  newRoomId?: string;

  @ApiPropertyOptional({ description: 'New dates for modification' })
  @IsOptional()
  @IsDateString()
  newCheckInDate?: string;

  @ApiPropertyOptional({ description: 'New check-out date for modification' })
  @IsOptional()
  @IsDateString()
  newCheckOutDate?: string;

  @ApiPropertyOptional({ description: 'Resolution notes' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'User ID who resolved the conflict' })
  @IsOptional()
  @IsUUID()
  resolvedBy?: string;
}

export class SmartSearchDto {
  @ApiProperty({ description: 'Search criteria or natural language query' })
  @IsString()
  query: string;

  @ApiPropertyOptional({ description: 'Check-in date preference' })
  @IsOptional()
  @IsDateString()
  checkInDate?: string;

  @ApiPropertyOptional({ description: 'Check-out date preference' })
  @IsOptional()
  @IsDateString()
  checkOutDate?: string;

  @ApiPropertyOptional({ description: 'Guest count preference' })
  @IsOptional()
  @IsNumber()
  guestCount?: number;

  @ApiPropertyOptional({ description: 'Budget range maximum' })
  @IsOptional()
  @IsNumber()
  maxBudget?: number;

  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Hotel ID' })
  @IsOptional()
  @IsUUID()
  hotelId?: string;
}