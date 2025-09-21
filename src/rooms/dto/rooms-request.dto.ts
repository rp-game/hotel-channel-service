import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsUUID, IsOptional, IsNumber, IsDateString, IsBoolean, IsEnum, IsArray, IsObject, Min, Max } from 'class-validator';

// Base room request DTO
export class RoomRequestBaseDto {
  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Hotel ID' })
  @IsOptional()
  @IsUUID()
  hotelId?: string;
}

// Room assignment optimization request
export class RoomAssignmentOptimizationDto extends RoomRequestBaseDto {
  @ApiProperty({ description: 'Array of booking IDs to assign' })
  @IsArray()
  @IsUUID(undefined, { each: true })
  bookingIds: string[];

  @ApiPropertyOptional({ description: 'Preferred room types in priority order' })
  @IsOptional()
  @IsArray()
  @IsUUID(undefined, { each: true })
  preferredRoomTypes?: string[];

  @ApiPropertyOptional({ description: 'Optimization criteria', enum: ['revenue', 'guest_preference', 'occupancy', 'maintenance'] })
  @IsOptional()
  @IsEnum(['revenue', 'guest_preference', 'occupancy', 'maintenance'])
  optimizationCriteria?: string;

  @ApiPropertyOptional({ description: 'Check-in date range start' })
  @IsOptional()
  @IsDateString()
  checkInDateStart?: string;

  @ApiPropertyOptional({ description: 'Check-in date range end' })
  @IsOptional()
  @IsDateString()
  checkInDateEnd?: string;

  @ApiPropertyOptional({ description: 'Special requirements' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  specialRequirements?: string[];
}

// Room maintenance request
export class RoomMaintenanceDto extends RoomRequestBaseDto {
  @ApiProperty({ description: 'Room ID' })
  @IsUUID()
  roomId: string;

  @ApiProperty({ description: 'Maintenance type', enum: ['cleaning', 'repair', 'inspection', 'renovation'] })
  @IsEnum(['cleaning', 'repair', 'inspection', 'renovation'])
  maintenanceType: string;

  @ApiProperty({ description: 'Priority level', enum: ['low', 'medium', 'high', 'urgent'] })
  @IsEnum(['low', 'medium', 'high', 'urgent'])
  priority: string;

  @ApiProperty({ description: 'Maintenance description' })
  @IsString()
  description: string;

  @ApiPropertyOptional({ description: 'Assigned staff ID' })
  @IsOptional()
  @IsUUID()
  assignedStaffId?: string;

  @ApiPropertyOptional({ description: 'Scheduled start time' })
  @IsOptional()
  @IsDateString()
  scheduledStartTime?: string;

  @ApiPropertyOptional({ description: 'Estimated completion time' })
  @IsOptional()
  @IsDateString()
  estimatedCompletionTime?: string;

  @ApiPropertyOptional({ description: 'Special instructions' })
  @IsOptional()
  @IsString()
  specialInstructions?: string;

  @ApiPropertyOptional({ description: 'Required supplies' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  requiredSupplies?: string[];

  @ApiPropertyOptional({ description: 'Estimated cost' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  estimatedCost?: number;
}

// Room assignment request
export class RoomAssignmentDto extends RoomRequestBaseDto {
  @ApiProperty({ description: 'Booking ID' })
  @IsUUID()
  bookingId: string;

  @ApiProperty({ description: 'Room ID to assign' })
  @IsUUID()
  roomId: string;

  @ApiPropertyOptional({ description: 'Assignment reason' })
  @IsOptional()
  @IsString()
  reason?: string;

  @ApiPropertyOptional({ description: 'Assignment notes' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ description: 'Override existing assignment' })
  @IsOptional()
  @IsBoolean()
  overrideExisting?: boolean;

  @ApiPropertyOptional({ description: 'Assignment effective date' })
  @IsOptional()
  @IsDateString()
  effectiveDate?: string;
}

// Auto assignment request
export class AutoAssignmentDto extends RoomRequestBaseDto {
  @ApiProperty({ description: 'Array of booking IDs for auto assignment' })
  @IsArray()
  @IsUUID(undefined, { each: true })
  bookings: string[];

  @ApiPropertyOptional({ description: 'Assignment strategy', enum: ['first_available', 'best_match', 'revenue_optimize', 'guest_preference'] })
  @IsOptional()
  @IsEnum(['first_available', 'best_match', 'revenue_optimize', 'guest_preference'])
  strategy?: string;

  @ApiPropertyOptional({ description: 'Consider guest preferences' })
  @IsOptional()
  @IsBoolean()
  considerGuestPreferences?: boolean;

  @ApiPropertyOptional({ description: 'Avoid maintenance rooms' })
  @IsOptional()
  @IsBoolean()
  avoidMaintenanceRooms?: boolean;

  @ApiPropertyOptional({ description: 'Maximum rooms to assign in batch' })
  @IsOptional()
  @IsNumber()
  @Min(1)
  maxBatchSize?: number;
}

// Room unassignment request
export class RoomUnassignmentDto extends RoomRequestBaseDto {
  @ApiProperty({ description: 'Booking ID to unassign' })
  @IsUUID()
  bookingId: string;

  @ApiPropertyOptional({ description: 'Unassignment reason' })
  @IsOptional()
  @IsString()
  reason?: string;

  @ApiPropertyOptional({ description: 'Reassign to another room immediately' })
  @IsOptional()
  @IsUUID()
  reassignToRoomId?: string;

  @ApiPropertyOptional({ description: 'Notify guest about change' })
  @IsOptional()
  @IsBoolean()
  notifyGuest?: boolean;

  @ApiPropertyOptional({ description: 'Unassignment effective date' })
  @IsOptional()
  @IsDateString()
  effectiveDate?: string;
}

// Room settings update request
export class RoomSettingsDto extends RoomRequestBaseDto {
  @ApiProperty({ description: 'Room ID' })
  @IsUUID()
  roomId: string;

  @ApiPropertyOptional({ description: 'Room amenities' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  amenities?: string[];

  @ApiPropertyOptional({ description: 'Room features' })
  @IsOptional()
  @IsObject()
  features?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Base room rate' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  baseRate?: number;

  @ApiPropertyOptional({ description: 'Maximum occupancy' })
  @IsOptional()
  @IsNumber()
  @Min(1)
  maxOccupancy?: number;

  @ApiPropertyOptional({ description: 'Room accessibility features' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  accessibilityFeatures?: string[];

  @ApiPropertyOptional({ description: 'Maintenance schedule' })
  @IsOptional()
  @IsObject()
  maintenanceSchedule?: {
    frequency: string;
    lastMaintenance?: string;
    nextMaintenance?: string;
  };

  @ApiPropertyOptional({ description: 'Room policies' })
  @IsOptional()
  @IsObject()
  policies?: {
    smoking?: boolean;
    pets?: boolean;
    lateCheckout?: boolean;
    earlyCheckin?: boolean;
  };

  @ApiPropertyOptional({ description: 'Special instructions for housekeeping' })
  @IsOptional()
  @IsString()
  housekeepingInstructions?: string;
}

export class HotelTimelineSettingsDto {
  @ApiProperty({ description: 'Hotel ID' })
  @IsUUID()
  hotelId: string;

  @ApiPropertyOptional({ description: 'Default cleaning time in minutes' })
  @IsOptional()
  @IsNumber()
  @Min(5)
  @Max(480)
  defaultCleaningTime?: number;

  @ApiPropertyOptional({ description: 'Checkout cleaning time in minutes' })
  @IsOptional()
  @IsNumber()
  @Min(5)
  @Max(480)
  checkoutCleanTime?: number;

  @ApiPropertyOptional({ description: 'Maintenance cleaning time in minutes' })
  @IsOptional()
  @IsNumber()
  @Min(5)
  @Max(480)
  maintenanceCleanTime?: number;

  @ApiPropertyOptional({ description: 'Deep cleaning time in minutes' })
  @IsOptional()
  @IsNumber()
  @Min(15)
  @Max(480)
  deepCleanTime?: number;

  @ApiPropertyOptional({ description: 'Inspection time in minutes' })
  @IsOptional()
  @IsNumber()
  @Min(5)
  @Max(120)
  inspectionTime?: number;

  @ApiPropertyOptional({ description: 'Buffer time between bookings in minutes' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(240)
  bufferTime?: number;

  @ApiPropertyOptional({ description: 'Working hours configuration' })
  @IsOptional()
  @IsObject()
  workingHours?: {
    start: string;
    end: string;
  };

  @ApiPropertyOptional({ description: 'Status colors configuration' })
  @IsOptional()
  @IsObject()
  statusColors?: Record<string, string>;

  @ApiPropertyOptional({ description: 'View preferences' })
  @IsOptional()
  @IsObject()
  viewPreferences?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Notification settings' })
  @IsOptional()
  @IsObject()
  notificationSettings?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Auto status transitions settings' })
  @IsOptional()
  @IsObject()
  autoStatusTransitions?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Working hours by department' })
  @IsOptional()
  @IsObject()
  workingHoursByDepartment?: Record<string, any>;
}