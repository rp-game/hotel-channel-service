import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsUUID, IsOptional, IsEnum, IsNumber, IsArray, IsBoolean, IsDateString, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

/**
 * Re-export standardized DTOs from contracts
 * These are shared between NATS messaging and REST API
 */
export {
  CreateAmenityRequestDto,
  UpdateAmenityRequestDto
} from '@hotel/contracts/booking/nats';

export class AssignAmenityRequestDto {
  @ApiProperty({ description: 'Staff member ID to assign to' })
  @IsString()
  assignedTo: string;

  @ApiPropertyOptional({ description: 'Estimated time in minutes' })
  @IsOptional()
  @IsNumber()
  @Min(1)
  estimatedTime?: number;
}

export class CompleteAmenityRequestDto {
  @ApiPropertyOptional({ description: 'Actual time in minutes' })
  @IsOptional()
  @IsNumber()
  @Min(1)
  actualTime?: number;

  @ApiPropertyOptional({ description: 'Guest rating (1-5)' })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(5)
  guestRating?: number;

  @ApiPropertyOptional({ description: 'Guest feedback' })
  @IsOptional()
  @IsString()
  guestFeedback?: string;
}

export class CancelAmenityRequestDto {
  @ApiPropertyOptional({ description: 'Cancellation reason' })
  @IsOptional()
  @IsString()
  reason?: string;
}

export class AssessFeasibilityDto {
  @ApiProperty({ description: 'Feasibility status', enum: ['PENDING', 'APPROVED', 'REJECTED', 'NEEDS_ASSESSMENT'] })
  @IsString()
  feasibilityStatus: string;

  @ApiPropertyOptional({ description: 'Estimated cost' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  estimatedCost?: number;

  @ApiPropertyOptional({ description: 'Feasibility notes' })
  @IsOptional()
  @IsString()
  feasibilityNotes?: string;

  @ApiPropertyOptional({ description: 'Assessed by' })
  @IsOptional()
  @IsString()
  assessedBy?: string;
}

export class PerformQualityCheckDto {
  @ApiProperty({ description: 'Quality check status', enum: ['NOT_STARTED', 'IN_PROGRESS', 'PASSED', 'FAILED', 'GUEST_CONFIRMATION_PENDING'] })
  @IsString()
  qualityCheckStatus: string;

  @ApiPropertyOptional({ description: 'Quality notes' })
  @IsOptional()
  @IsString()
  qualityNotes?: string;

  @ApiPropertyOptional({ description: 'Checked by' })
  @IsOptional()
  @IsString()
  checkedBy?: string;
}

export class RequestGuestApprovalDto {
  @ApiPropertyOptional({ description: 'Approval request message' })
  @IsOptional()
  @IsString()
  approvalMessage?: string;
}

export class CoordinateDepartmentsDto {
  @ApiProperty({ description: 'Departments to coordinate' })
  @IsArray()
  departments: string[];

  @ApiPropertyOptional({ description: 'Coordination notes' })
  @IsOptional()
  @IsString()
  coordinationNotes?: string;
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

/**
 * Alias for CreateServiceBookingDto from contracts
 * Re-exported here for Swagger documentation generation
 *
 * @deprecated Use CreateServiceBookingDto from @hotel/contracts/crm instead
 */
export { CreateServiceBookingDto as CreateGuestServiceBookingDto } from '@hotel/contracts/crm';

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