import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsUUID, IsString, IsNumber, IsDateString, IsOptional, IsEnum, IsArray, ValidateNested, Min, IsNumberString, IsNotEmpty, ValidateIf, Matches, IsEmail } from 'class-validator';
import { Type } from 'class-transformer';
import { BookingStatus } from './booking-query.dto';
import { BookingType, BookingSource, BillItem, UpdateBookingDto as ContractUpdateBookingDto, ServiceCategory } from '@hotel/contracts/booking';

// Re-export unified UpdateBookingDto from contracts (single source of truth for both REST and NATS)
export { UpdateBookingDto } from '@hotel/contracts/booking';

// Nested DTOs for consistent structure with frontend and NATS handlers
export class GuestInfoDto {
  @ApiProperty({ description: 'Guest first name' })
  @IsString()
  firstName: string;

  @ApiProperty({ description: 'Guest last name' })
  @IsString()
  lastName: string;

  @ApiProperty({ description: 'Guest email' })
  @IsString()
  email: string;

  @ApiProperty({ description: 'Guest phone number' })
  @IsString()
  phone: string;

  @ApiPropertyOptional({ description: 'Guest nationality' })
  @IsOptional()
  @IsString()
  nationality?: string;

  @ApiPropertyOptional({ description: 'ID type' })
  @IsOptional()
  @IsString()
  idType?: string;

  @ApiPropertyOptional({ description: 'ID number' })
  @IsOptional()
  @IsString()
  idNumber?: string;

  @ApiPropertyOptional({ description: 'Guest special requests' })
  @IsOptional()
  @IsString()
  specialRequests?: string;
}

export class BookingRoomDto {
  @ApiProperty({ description: 'Room type ID' })
  @IsUUID()
  roomTypeId: string;

  @ApiProperty({ description: 'Room type name' })
  @IsString()
  roomTypeName: string;

  @ApiProperty({ description: 'Number of rooms' })
  @IsNumber()
  quantity: number;

  @ApiProperty({ description: 'Price per unit (night or hour)' })
  @IsNumber()
  @IsNotEmpty()
  pricePerUnit: number;

  @ApiProperty({ description: 'Number of adults' })
  @IsNumber()
  adultCount: number;

  @ApiProperty({ description: 'Number of children' })
  @IsNumber()
  childCount: number;

  @ApiProperty({ description: 'Total units (nights for OVERNIGHT, hours for HOURLY)' })
  @IsNumber()
  totalUnits: number;

  @ApiPropertyOptional({ description: 'Rate plan ID for this room' })
  @IsOptional()
  @IsUUID()
  ratePlanId?: string;
}

export class BookingDetailsDto {
  @ApiProperty({ description: 'Check-in date', example: '2025-08-26' })
  @IsDateString()
  checkInDate: string;

  @ApiProperty({ description: 'Check-out date', example: '2025-08-28' })
  @IsDateString()
  checkOutDate: string;

  @ApiProperty({ description: 'Booking type (OVERNIGHT for nights, HOURLY for hours)', enum: [BookingType.OVERNIGHT, BookingType.HOURLY] })
  @IsEnum(BookingType)
  bookingType: BookingType;

  @ApiPropertyOptional({ description: 'Start time for hourly bookings (HH:00 format)', example: '09:00' })
  @IsOptional()
  @Matches(/^([0-1][0-9]|2[0-3]):00$/, { message: 'Start time must be in HH:00 format' })
  @ValidateIf((o) => o.bookingType === BookingType.HOURLY)
  startTime?: string;

  @ApiPropertyOptional({ description: 'End time for hourly bookings (HH:00 format)', example: '14:00' })
  @IsOptional()
  @Matches(/^([0-1][0-9]|2[0-3]):00$/, { message: 'End time must be in HH:00 format' })
  @ValidateIf((o) => o.bookingType === BookingType.HOURLY)
  endTime?: string;

  @ApiProperty({ description: 'Total amount for booking' })
  @IsNumber()
  totalAmount: number;

  @ApiPropertyOptional({ description: 'Currency code (USD, EUR, VND, etc.). Defaults to VND if not provided.', example: 'VND', default: 'VND' })
  @IsOptional()
  @IsString()
  currency?: string;

  @ApiProperty({ description: 'Booking source', enum: BookingSource })
  @IsEnum(BookingSource)
  source: BookingSource;

  @ApiProperty({ description: 'User ID who created the booking' })
  @IsString()
  @IsNotEmpty()
  createdBy: string;

  @ApiProperty({ description: 'Room booking details', type: [BookingRoomDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BookingRoomDto)
  rooms: BookingRoomDto[];
}

export class PaymentInfoDto {
  @ApiPropertyOptional({ description: 'Payment method ID' })
  @IsOptional()
  @IsString()
  paymentMethodId?: string;

  @ApiPropertyOptional({ description: 'Deposit amount' })
  @IsOptional()
  @IsNumber()
  depositAmount?: number;

  @ApiProperty({ description: 'Payment status', enum: ['PENDING', 'COMPLETED', 'FAILED', 'REFUNDED'] })
  @IsEnum(['PENDING', 'COMPLETED', 'FAILED', 'REFUNDED'])
  paymentStatus: string;
}

export class CreateBookingDto {
  @ApiProperty({ description: 'Tenant ID' })
  @IsNotEmpty()
  @IsUUID()
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID' })
  @IsNotEmpty()
  @IsUUID()
  hotelId: string;

  @ApiPropertyOptional({ description: 'Guest ID if existing guest' })
  @IsOptional()
  @IsUUID()
  guestId?: string;

  @ApiProperty({ description: 'Guest information' })
  @ValidateNested()
  @Type(() => GuestInfoDto)
  guestInfo: GuestInfoDto;

  @ApiProperty({ description: 'Booking details' })
  @ValidateNested()
  @Type(() => BookingDetailsDto)
  bookingDetails: BookingDetailsDto;

  @ApiPropertyOptional({ description: 'Payment information' })
  @IsOptional()
  @ValidateNested()
  @Type(() => PaymentInfoDto)
  paymentInfo?: PaymentInfoDto;

  @ApiPropertyOptional({
    description: 'Rate plan ID to apply (snapshot stored in pricingBreakdown)',
    example: '123e4567-e89b-12d3-a456-426614174010',
  })
  @IsOptional()
  @IsUUID()
  ratePlanId?: string;

  @ApiPropertyOptional({
    description: 'Promotion/voucher code to apply discount',
    example: 'SUMMER20',
  })
  @IsOptional()
  @IsString()
  promoCode?: string;

  @ApiPropertyOptional({
    description: 'Corporate account ID — links this booking to a corporate account',
  })
  @IsOptional()
  @IsUUID()
  corporateId?: string;

  @ApiPropertyOptional({
    description: 'Travel agent ID — links this booking to a travel agent',
  })
  @IsOptional()
  @IsUUID()
  travelAgentId?: string;

  @ApiPropertyOptional({
    description: 'Agent reference number',
  })
  @IsOptional()
  @IsString()
  agentReference?: string;

  @ApiPropertyOptional({
    description: 'Refer code for travel agent or corporate account lookup',
  })
  @IsOptional()
  @IsString()
  referCode?: string;

  @ApiPropertyOptional({
    description: 'Group block ID — links this booking to a group block (for group pickup)',
  })
  @IsOptional()
  @IsUUID()
  groupBlockId?: string;

  @ApiPropertyOptional({
    description: 'Block allocation ID — tracks which allocation this pickup came from',
  })
  @IsOptional()
  @IsUUID()
  blockAllocationId?: string;
}

// UpdateBookingDto now imported/re-exported from @hotel/contracts/booking
// This ensures single source of truth for both REST and NATS uses
// @deprecated Use import from this file's re-export instead: `import { UpdateBookingDto } from './booking-request.dto'`

// Primary guest information for check-in
export class PrimaryGuestDto {
  @ApiProperty({ description: 'Guest full name' })
  @IsString()
  fullName: string;

  @ApiPropertyOptional({ description: 'Guest email' })
  @IsOptional()
  @IsString()
  email?: string;

  @ApiPropertyOptional({ description: 'Guest phone' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({ description: 'Guest nationality' })
  @IsOptional()
  @IsString()
  nationality?: string;

  @ApiPropertyOptional({ description: 'Guest address' })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional({ description: 'ID type' })
  @IsOptional()
  @IsString()
  idType?: string;

  @ApiPropertyOptional({ description: 'ID number' })
  @IsOptional()
  @IsString()
  idNumber?: string;

  @ApiPropertyOptional({ description: 'Date of birth' })
  @IsOptional()
  @IsDateString()
  dateOfBirth?: string;
}

export class CheckInBookingDto {
  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Hotel ID' })
  @IsOptional()
  @IsUUID()
  hotelId?: string;

  @ApiPropertyOptional({ description: 'Actual check-in time' })
  @IsOptional()
  @IsDateString()
  actualCheckInTime?: string;

  @ApiPropertyOptional({ description: 'Primary guest information', type: PrimaryGuestDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => PrimaryGuestDto)
  primaryGuest?: PrimaryGuestDto;

  @ApiPropertyOptional({ description: 'Additional guests', type: [Object] })
  @IsOptional()
  @IsArray()
  additionalGuests?: any[];

  @ApiPropertyOptional({ description: 'Key card numbers issued' })
  @IsOptional()
  @IsString()
  keyCardNumbers?: string;

  @ApiPropertyOptional({ description: 'Deposit amount collected' })
  @IsOptional()
  @IsNumber()
  depositAmount?: number;

  @ApiPropertyOptional({ description: 'Check-in notes' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ description: 'User ID who processed check-in' })
  @IsOptional()
  @IsUUID()
  checkedInBy?: string;
}

export class CheckOutBookingDto {
  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Hotel ID' })
  @IsOptional()
  @IsUUID()
  hotelId?: string;

  @ApiPropertyOptional({ description: 'Booking ID' })
  @IsOptional()
  @IsUUID()
  bookingId?: string;

  @ApiPropertyOptional({ description: 'Actual check-out time' })
  @IsOptional()
  @IsString()
  actualCheckOutTime?: string;

  @ApiPropertyOptional({ description: 'Additional charges' })
  @IsOptional()
  @IsNumber()
  additionalCharges?: number;

  @ApiPropertyOptional({ description: 'Special notes for check-out' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ description: 'User ID who processed check-out' })
  @IsOptional()
  @IsUUID()
  checkedOutBy?: string;

  @ApiPropertyOptional({ description: 'Final bill amount' })
  @IsOptional()
  @IsNumber()
  finalAmount?: number;

  @ApiPropertyOptional({ description: 'Final bill amount from frontend calculation', type: String })
  @IsOptional()
  @IsNumberString()
  finalBillAmount?: string | number;

  @ApiPropertyOptional({ description: 'Payment method for checkout' })
  @IsOptional()
  @IsString()
  paymentMethod?: string;

  @ApiPropertyOptional({ description: 'Payment amount collected at checkout' })
  @IsOptional()
  @IsNumber()
  paymentAmount?: number;

  @ApiPropertyOptional({ description: 'Corporate account ID (required when paymentMethod = COMPANY_ACCOUNT)' })
  @IsOptional()
  @IsUUID()
  corporateAccountId?: string;

  @ApiPropertyOptional({ description: 'Bill items breakdown', type: [BillItem] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BillItem)
  billItems?: BillItem[];

  @ApiPropertyOptional({ description: 'Room inspection notes from frontend' })
  @IsOptional()
  @IsString()
  roomInspectionNotes?: string;
}

export class AddServiceDto {
  @ApiPropertyOptional({ description: 'Service ID (omit for ad-hoc charges like early check-in/late check-out)' })
  @IsOptional()
  @IsUUID()
  serviceId?: string;

  @ApiPropertyOptional({ description: 'Service category (for ad-hoc charges without serviceId)', enum: ServiceCategory })
  @IsOptional()
  @IsEnum(ServiceCategory)
  serviceCategory?: ServiceCategory;

  @ApiPropertyOptional({ description: 'Service name (required when serviceId is not provided)' })
  @IsOptional()
  @IsString()
  serviceName?: string;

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

  @ApiPropertyOptional({ description: 'Hotel ID' })
  @IsOptional()
  @IsUUID()
  hotelId?: string;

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
  paymentMethod: string;

  @ApiPropertyOptional({ description: 'Payment reference or transaction ID' })
  @IsOptional()
  @IsString()
  transactionId?: string;

  @ApiPropertyOptional({ description: 'Payment notes' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Hotel ID' })
  @IsOptional()
  @IsUUID()
  hotelId?: string;

  @ApiPropertyOptional({ description: 'User ID who processed the payment' })
  @IsOptional()
  @IsUUID()
  addedBy?: string;

  @ApiPropertyOptional({ description: 'Payer display name (auto-injected from JWT)' })
  @IsOptional()
  @IsString()
  payerName?: string;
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