import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsUUID, IsOptional, IsEnum, IsNumber, IsArray, IsBoolean, IsDateString, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { OperatingHourSlot, ServiceType } from '@hotel/contracts/crm';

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

/**
 * Create Guest Service DTO (Gateway / frontend-facing)
 *
 * Uses frontend field names (serviceName, category, basePrice) which the
 * gateway service maps to contracts field names (name, serviceType, price)
 * before sending via NATS to the CRM service.
 *
 * @see ServiceType from @hotel/contracts/crm — canonical service type enum
 * @see OperatingHourSlot from @hotel/contracts/crm — operating hours format
 */
export class CreateGuestServiceDto {
  @ApiProperty({ description: 'Hotel ID', example: '550e8400-e29b-41d4-a716-446655440010' })
  @IsString()
  hotelId: string;

  @ApiProperty({ description: 'Service name (mapped to "name" in contracts)', example: 'Deluxe Spa Treatment' })
  @IsString()
  serviceName: string;

  @ApiProperty({ description: 'Service description', example: 'Full body massage with aromatherapy' })
  @IsString()
  description: string;

  @ApiProperty({
    description: 'Service category (mapped to "serviceType" in contracts)',
    enum: ServiceType,
    example: ServiceType.SPA,
  })
  @IsString()
  category: string;

  @ApiProperty({ description: 'Base price (mapped to "price" in contracts)', example: 500000, minimum: 0 })
  @IsNumber()
  @Min(0)
  basePrice: number;

  @ApiPropertyOptional({
    description: 'Service type (direct contracts enum, alternative to category)',
    enum: ServiceType,
  })
  @IsOptional()
  @IsEnum(ServiceType)
  serviceType?: string;

  @ApiPropertyOptional({ description: 'Currency code (ISO 4217)', example: 'VND' })
  @IsOptional()
  @IsString()
  currency?: string;

  @ApiPropertyOptional({ description: 'Default duration in minutes', example: 60, minimum: 1 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  durationMinutes?: number;

  @ApiPropertyOptional({
    description: 'Maximum concurrent bookings for a time slot. Used by time-slot conflict detection to prevent overbooking.',
    example: 3,
    minimum: 1,
  })
  @IsOptional()
  @IsNumber()
  @Min(1)
  maxCapacity?: number;

  @ApiPropertyOptional({ description: 'Whether this service requires advance booking', example: true })
  @IsOptional()
  @IsBoolean()
  requiresBooking?: boolean;

  @ApiPropertyOptional({ description: 'Minimum advance booking in hours', example: 2, minimum: 0 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  advanceBookingHours?: number;

  @ApiPropertyOptional({
    description: 'Operating hours as JSON array of OperatingHourSlot (from @hotel/contracts/crm), or plain text for display only. JSON format enables booking-time validation.',
    type: 'array',
    items: {
      type: 'object',
      properties: {
        dayOfWeek: { type: 'number', description: '0=Sunday, 1=Monday, ..., 6=Saturday', example: 1 },
        openTime: { type: 'string', description: 'Opening time HH:mm', example: '09:00' },
        closeTime: { type: 'string', description: 'Closing time HH:mm (exclusive)', example: '21:00' },
      },
    },
    example: [
      { dayOfWeek: 1, openTime: '09:00', closeTime: '21:00' },
      { dayOfWeek: 2, openTime: '09:00', closeTime: '21:00' },
    ],
  })
  @IsOptional()
  operatingHours?: OperatingHourSlot[] | string;

  @ApiPropertyOptional({ description: 'Service location within the hotel', example: 'Floor 3, Room 301' })
  @IsOptional()
  @IsString()
  location?: string;

  @ApiPropertyOptional({ description: 'Whether service is active', example: true })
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