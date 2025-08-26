import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, IsArray, IsNumber, IsBoolean, IsEnum, IsDateString } from 'class-validator';

export enum RoomCondition {
  GOOD = 'GOOD',
  DAMAGED = 'DAMAGED', 
  NEEDS_ATTENTION = 'NEEDS_ATTENTION'
}

export enum CheckoutStatus {
  PENDING = 'PENDING',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED'
}

export class DamageReportDto {
  @ApiProperty({ description: 'Item or area damaged' })
  @IsString()
  @IsNotEmpty()
  item: string;

  @ApiProperty({ description: 'Description of damage' })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty({ description: 'Severity level (1-5)' })
  @IsNumber()
  severity: number;

  @ApiProperty({ description: 'Estimated repair cost', required: false })
  @IsOptional()
  @IsNumber()
  estimatedCost?: number;

  @ApiProperty({ description: 'Photos of damage', required: false })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  photos?: string[];
}

export class RoomInspectionDto {
  @ApiProperty({ description: 'Guest has departed' })
  @IsBoolean()
  guestDeparted: boolean;

  @ApiProperty({ description: 'Number of key cards returned' })
  @IsNumber()
  keyCardsReturned: number;

  @ApiProperty({ description: 'Room condition', enum: RoomCondition })
  @IsEnum(RoomCondition)
  roomCondition: RoomCondition;

  @ApiProperty({ description: 'List of damages found', required: false })
  @IsOptional()
  @IsArray()
  damages?: DamageReportDto[];

  @ApiProperty({ description: 'List of missing items', required: false })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  missingItems?: string[];

  @ApiProperty({ description: 'Inspection photos', required: false })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  photos?: string[];

  @ApiProperty({ description: 'Inspection notes', required: false })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class MobileCheckoutDto {
  @ApiProperty({ description: 'Room number' })
  @IsString()
  @IsNotEmpty()
  roomNumber: string;

  @ApiProperty({ description: 'Guest name verification' })
  @IsString()
  @IsNotEmpty()
  guestName: string;

  @ApiProperty({ description: 'Expected checkout time' })
  @IsDateString()
  expectedCheckoutTime: string;

  @ApiProperty({ description: 'Actual checkout time' })
  @IsDateString()
  actualCheckoutTime: string;

  @ApiProperty({ description: 'Room inspection details' })
  inspection: RoomInspectionDto;

  @ApiProperty({ description: 'GPS location for verification', required: false })
  @IsOptional()
  location?: {
    latitude: number;
    longitude: number;
    accuracy: number;
    timestamp: string;
  };

  @ApiProperty({ description: 'Additional notes', required: false })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class QRCheckoutDto {
  @ApiProperty({ description: 'QR code data scanned from room' })
  @IsString()
  @IsNotEmpty()
  qrCodeData: string;

  @ApiProperty({ description: 'Room inspection details' })
  inspection: RoomInspectionDto;

  @ApiProperty({ description: 'GPS location for verification' })
  location: {
    latitude: number;
    longitude: number;
    accuracy: number;
    timestamp: string;
  };
}

export class CheckoutInfoDto {
  @ApiProperty({ description: 'Booking ID' })
  id: string;

  @ApiProperty({ description: 'Room number' })
  roomNumber: string;

  @ApiProperty({ description: 'Guest name' })
  guestName: string;

  @ApiProperty({ description: 'Guest phone' })
  guestPhone: string;

  @ApiProperty({ description: 'Expected checkout time' })
  expectedCheckoutTime: string;

  @ApiProperty({ description: 'Check-in time' })
  checkInTime: string;

  @ApiProperty({ description: 'Total amount' })
  totalAmount: string;

  @ApiProperty({ description: 'Paid amount' })
  paidAmount: string;

  @ApiProperty({ description: 'Outstanding balance' })
  balance: string;

  @ApiProperty({ description: 'Number of adults' })
  adults: number;

  @ApiProperty({ description: 'Number of children' })
  children: number;

  @ApiProperty({ description: 'Additional services', required: false })
  additionalServices?: any[];

  @ApiProperty({ description: 'Checkout status' })
  status: CheckoutStatus;

  @ApiProperty({ description: 'Whether checkout is overdue' })
  isOverdue: boolean;
}

export class CompleteCheckoutDto {
  @ApiProperty({ description: 'Final checkout notes', required: false })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiProperty({ description: 'Final damage assessment', required: false })
  @IsOptional()
  @IsArray()
  damages?: DamageReportDto[];

  @ApiProperty({ description: 'Any additional charges', required: false })
  @IsOptional()
  @IsNumber()
  additionalCharges?: number;

  @ApiProperty({ description: 'Staff verification signature', required: false })
  @IsOptional()
  @IsString()
  staffSignature?: string;

  @ApiProperty({ description: 'Completion timestamp' })
  @IsDateString()
  completedAt: string;
}

export class MobileCheckoutResponse {
  @ApiProperty({ description: 'Checkout operation status' })
  success: boolean;

  @ApiProperty({ description: 'Checkout ID' })
  checkoutId: string;

  @ApiProperty({ description: 'Response message' })
  message: string;

  @ApiProperty({ description: 'Updated booking status' })
  bookingStatus: string;

  @ApiProperty({ description: 'Room status after checkout' })
  roomStatus: string;

  @ApiProperty({ description: 'Generated housekeeping task ID', required: false })
  housekeepingTaskId?: string;

  @ApiProperty({ description: 'Timestamp of checkout completion' })
  completedAt: string;
}