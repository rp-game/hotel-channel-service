import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsUUID, IsOptional, IsEnum, IsNumber, IsArray, IsBoolean, IsDateString, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateAmenityRequestDto {
  @ApiProperty({ description: 'Tenant ID' })
  @IsUUID()
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID' })
  @IsUUID()
  hotelId: string;

  @ApiProperty({ description: 'Room ID' })
  @IsUUID()
  roomId: string;

  @ApiProperty({ description: 'Guest ID' })
  @IsUUID()
  guestId: string;

  @ApiProperty({ description: 'Amenity type requested' })
  @IsString()
  amenityType: string;

  @ApiProperty({ description: 'Request description' })
  @IsString()
  description: string;

  @ApiPropertyOptional({ description: 'Priority level', enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] })
  @IsOptional()
  @IsEnum(['LOW', 'MEDIUM', 'HIGH', 'URGENT'])
  priority?: string;

  @ApiPropertyOptional({ description: 'Requested delivery time' })
  @IsOptional()
  @IsDateString()
  requestedTime?: string;

  @ApiPropertyOptional({ description: 'Special instructions' })
  @IsOptional()
  @IsString()
  specialInstructions?: string;

  @ApiPropertyOptional({ description: 'Estimated cost' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  estimatedCost?: number;
}

export class UpdateAmenityRequestDto {
  @ApiPropertyOptional({ description: 'Request status' })
  @IsOptional()
  @IsEnum(['PENDING', 'ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'])
  status?: string;

  @ApiPropertyOptional({ description: 'Updated description' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: 'Priority level' })
  @IsOptional()
  @IsEnum(['LOW', 'MEDIUM', 'HIGH', 'URGENT'])
  priority?: string;

  @ApiPropertyOptional({ description: 'Update notes' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ description: 'Estimated cost' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  estimatedCost?: number;
}

export class AssignAmenityRequestDto {
  @ApiProperty({ description: 'Staff member ID to assign to' })
  @IsUUID()
  assignedTo: string;

  @ApiPropertyOptional({ description: 'Assignment notes' })
  @IsOptional()
  @IsString()
  assignmentNotes?: string;

  @ApiPropertyOptional({ description: 'Estimated completion time' })
  @IsOptional()
  @IsDateString()
  estimatedCompletionTime?: string;
}

export class CompleteAmenityRequestDto {
  @ApiPropertyOptional({ description: 'Completion notes' })
  @IsOptional()
  @IsString()
  completionNotes?: string;

  @ApiPropertyOptional({ description: 'Actual cost' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  actualCost?: number;

  @ApiPropertyOptional({ description: 'Quality rating' })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(5)
  qualityRating?: number;
}

export class CancelAmenityRequestDto {
  @ApiProperty({ description: 'Cancellation reason' })
  @IsString()
  reason: string;

  @ApiPropertyOptional({ description: 'Refund amount' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  refundAmount?: number;
}

export class AssessFeasibilityDto {
  @ApiProperty({ description: 'Feasibility assessment', enum: ['FEASIBLE', 'NOT_FEASIBLE', 'NEEDS_APPROVAL'] })
  @IsEnum(['FEASIBLE', 'NOT_FEASIBLE', 'NEEDS_APPROVAL'])
  assessment: string;

  @ApiPropertyOptional({ description: 'Assessment notes' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ description: 'Estimated cost' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  estimatedCost?: number;

  @ApiPropertyOptional({ description: 'Estimated time (minutes)' })
  @IsOptional()
  @IsNumber()
  @Min(1)
  estimatedTime?: number;
}

export class PerformQualityCheckDto {
  @ApiProperty({ description: 'Quality check result', enum: ['PASSED', 'FAILED', 'NEEDS_REVISION'] })
  @IsEnum(['PASSED', 'FAILED', 'NEEDS_REVISION'])
  result: string;

  @ApiPropertyOptional({ description: 'Quality score' })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(10)
  qualityScore?: number;

  @ApiPropertyOptional({ description: 'Quality notes' })
  @IsOptional()
  @IsString()
  qualityNotes?: string;

  @ApiPropertyOptional({ description: 'Required improvements' })
  @IsOptional()
  @IsArray()
  improvementsRequired?: string[];
}

export class RequestGuestApprovalDto {
  @ApiProperty({ description: 'Approval request message' })
  @IsString()
  approvalMessage: string;

  @ApiPropertyOptional({ description: 'Approval options' })
  @IsOptional()
  @IsArray()
  approvalOptions?: string[];

  @ApiPropertyOptional({ description: 'Approval deadline' })
  @IsOptional()
  @IsDateString()
  approvalDeadline?: string;
}

export class CoordinateDepartmentsDto {
  @ApiProperty({ description: 'Departments to coordinate' })
  @IsArray()
  departments: string[];

  @ApiProperty({ description: 'Coordination message' })
  @IsString()
  coordinationMessage: string;

  @ApiPropertyOptional({ description: 'Coordination deadline' })
  @IsOptional()
  @IsDateString()
  coordinationDeadline?: string;
}

export class CreateBookingServiceDto {
  @ApiProperty({ description: 'Tenant ID' })
  @IsUUID()
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID' })
  @IsUUID()
  hotelId: string;

  @ApiProperty({ description: 'Service name' })
  @IsString()
  serviceName: string;

  @ApiProperty({ description: 'Service description' })
  @IsString()
  description: string;

  @ApiProperty({ description: 'Service category' })
  @IsString()
  category: string;

  @ApiProperty({ description: 'Base price' })
  @IsNumber()
  @Min(0)
  basePrice: number;

  @ApiPropertyOptional({ description: 'Service duration in minutes' })
  @IsOptional()
  @IsNumber()
  @Min(1)
  duration?: number;

  @ApiPropertyOptional({ description: 'Maximum capacity' })
  @IsOptional()
  @IsNumber()
  @Min(1)
  maxCapacity?: number;

  @ApiPropertyOptional({ description: 'Available time slots' })
  @IsOptional()
  @IsArray()
  availableSlots?: string[];

  @ApiPropertyOptional({ description: 'Required equipment' })
  @IsOptional()
  @IsArray()
  requiredEquipment?: string[];

  @ApiPropertyOptional({ description: 'Is active' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateBookingServiceDto {
  @ApiPropertyOptional({ description: 'Service name' })
  @IsOptional()
  @IsString()
  serviceName?: string;

  @ApiPropertyOptional({ description: 'Service description' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: 'Service category' })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({ description: 'Base price' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  basePrice?: number;

  @ApiPropertyOptional({ description: 'Service duration in minutes' })
  @IsOptional()
  @IsNumber()
  @Min(1)
  duration?: number;

  @ApiPropertyOptional({ description: 'Maximum capacity' })
  @IsOptional()
  @IsNumber()
  @Min(1)
  maxCapacity?: number;

  @ApiPropertyOptional({ description: 'Available time slots' })
  @IsOptional()
  @IsArray()
  availableSlots?: string[];

  @ApiPropertyOptional({ description: 'Is active' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class CreateGuestServiceBookingDto {
  @ApiProperty({ description: 'Tenant ID' })
  @IsUUID()
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID' })
  @IsUUID()
  hotelId: string;

  @ApiProperty({ description: 'Service ID' })
  @IsUUID()
  serviceId: string;

  @ApiProperty({ description: 'Guest ID' })
  @IsUUID()
  guestId: string;

  @ApiProperty({ description: 'Room ID' })
  @IsUUID()
  roomId: string;

  @ApiProperty({ description: 'Booking date and time' })
  @IsDateString()
  bookingDateTime: string;

  @ApiPropertyOptional({ description: 'Number of guests' })
  @IsOptional()
  @IsNumber()
  @Min(1)
  numberOfGuests?: number;

  @ApiPropertyOptional({ description: 'Special requests' })
  @IsOptional()
  @IsString()
  specialRequests?: string;

  @ApiPropertyOptional({ description: 'Additional notes' })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateServiceBookingDto {
  @ApiPropertyOptional({ description: 'Booking status' })
  @IsOptional()
  @IsEnum(['PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'])
  status?: string;

  @ApiPropertyOptional({ description: 'Booking date and time' })
  @IsOptional()
  @IsDateString()
  bookingDateTime?: string;

  @ApiPropertyOptional({ description: 'Number of guests' })
  @IsOptional()
  @IsNumber()
  @Min(1)
  numberOfGuests?: number;

  @ApiPropertyOptional({ description: 'Special requests' })
  @IsOptional()
  @IsString()
  specialRequests?: string;

  @ApiPropertyOptional({ description: 'Update notes' })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class CreateGuestServiceDto {
  @ApiProperty({ description: 'Service name' })
  @IsString()
  serviceName: string;

  @ApiProperty({ description: 'Service description' })
  @IsString()
  description: string;

  @ApiProperty({ description: 'Service category' })
  @IsString()
  category: string;

  @ApiProperty({ description: 'Base price' })
  @IsNumber()
  @Min(0)
  basePrice: number;

  @ApiPropertyOptional({ description: 'Service type' })
  @IsOptional()
  @IsEnum(['ROOM_SERVICE', 'CONCIERGE', 'TRANSPORTATION', 'WELLNESS', 'DINING', 'ENTERTAINMENT'])
  serviceType?: string;

  @ApiPropertyOptional({ description: 'Is active' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateGuestServiceDto {
  @ApiPropertyOptional({ description: 'Service name' })
  @IsOptional()
  @IsString()
  serviceName?: string;

  @ApiPropertyOptional({ description: 'Service description' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: 'Service category' })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({ description: 'Base price' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  basePrice?: number;

  @ApiPropertyOptional({ description: 'Service type' })
  @IsOptional()
  @IsEnum(['ROOM_SERVICE', 'CONCIERGE', 'TRANSPORTATION', 'WELLNESS', 'DINING', 'ENTERTAINMENT'])
  serviceType?: string;

  @ApiPropertyOptional({ description: 'Is active' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}