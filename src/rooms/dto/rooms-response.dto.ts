import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class RoomsBaseResponseDto {
  @ApiProperty({ description: 'Response status' })
  status: string;

  @ApiProperty({ description: 'Response message' })
  message: string;
}

// Timeline Block DTO
export class TimelineBlockDto {
  @ApiProperty({ description: 'Block ID' })
  id: string;

  @ApiProperty({ description: 'Block type', enum: ['booking', 'maintenance', 'cleaning', 'block'] })
  type: 'booking' | 'maintenance' | 'cleaning' | 'block';

  @ApiProperty({ description: 'Start time (ISO datetime string)' })
  startTime: string;

  @ApiProperty({ description: 'End time (ISO datetime string)' })
  endTime: string;

  @ApiProperty({ description: 'Block title' })
  title: string;

  @ApiPropertyOptional({ description: 'Block description' })
  description?: string;

  @ApiPropertyOptional({ description: 'Guest name (for bookings)' })
  guestName?: string;

  @ApiPropertyOptional({ description: 'Booking ID (for bookings)' })
  bookingId?: string;
}

// Room Timeline Item DTO
export class RoomTimelineItemDto {
  @ApiProperty({ description: 'Room ID' })
  roomId: string;

  @ApiProperty({ description: 'Room number' })
  roomNumber: string;

  @ApiProperty({ description: 'Floor number' })
  floor: number;

  @ApiProperty({ description: 'Room type (string or object)' })
  roomType: string;

  @ApiPropertyOptional({ description: 'Room type ID' })
  roomTypeId?: string;

  @ApiProperty({ description: 'Room status', enum: ['AVAILABLE', 'OCCUPIED', 'CLEANING', 'MAINTENANCE', 'OUT_OF_ORDER'] })
  status: 'AVAILABLE' | 'OCCUPIED' | 'CLEANING' | 'MAINTENANCE' | 'OUT_OF_ORDER';

  @ApiProperty({ description: 'Time blocks for this room', type: [TimelineBlockDto] })
  timeBlocks: TimelineBlockDto[];

  @ApiProperty({ description: 'Cleaning time in minutes' })
  cleaningTime: number;

  @ApiProperty({ description: 'Last cleaned timestamp (ISO datetime or null)', nullable: true })
  lastCleaned: string | null;

  @ApiProperty({ description: 'Next maintenance timestamp (ISO datetime or null)', nullable: true })
  nextMaintenance: string | null;

  @ApiProperty({ description: 'Additional notes', nullable: true })
  notes: string | null;
}

// Booking Timeline Item DTO
export class BookingTimelineItemDto {
  @ApiProperty({ description: 'Booking ID' })
  id: string;

  @ApiProperty({ description: 'Booking code' })
  bookingCode: string;

  @ApiProperty({ description: 'Guest name' })
  guestName: string;

  @ApiPropertyOptional({ description: 'Guest email' })
  guestEmail?: string;

  @ApiProperty({ description: 'Room ID' })
  roomId: string;

  @ApiProperty({ description: 'Room number' })
  roomNumber: string;

  @ApiProperty({ description: 'Check-in time (ISO datetime string)' })
  checkIn: string;

  @ApiProperty({ description: 'Check-out time (ISO datetime string)' })
  checkOut: string;

  @ApiProperty({ description: 'Booking status', enum: ['CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT', 'CANCELLED'] })
  status: 'CONFIRMED' | 'CHECKED_IN' | 'CHECKED_OUT' | 'CANCELLED';

  @ApiProperty({ description: 'Number of adults' })
  adultCount: number;

  @ApiProperty({ description: 'Number of children' })
  childCount: number;

  @ApiPropertyOptional({ description: 'Special requests' })
  specialRequests?: string;

  @ApiProperty({ description: 'Total amount' })
  totalAmount: number;
}

// Maintenance Event DTO
export class MaintenanceEventDto {
  @ApiProperty({ description: 'Maintenance event ID' })
  id: string;

  @ApiProperty({ description: 'Room ID' })
  roomId: string;

  @ApiProperty({ description: 'Maintenance type', enum: ['ROUTINE', 'REPAIR', 'DEEP_CLEAN', 'INSPECTION'] })
  type: 'ROUTINE' | 'REPAIR' | 'DEEP_CLEAN' | 'INSPECTION';

  @ApiProperty({ description: 'Scheduled date (ISO datetime string)' })
  scheduledDate: string;

  @ApiProperty({ description: 'Estimated duration in minutes' })
  estimatedDuration: number;

  @ApiProperty({ description: 'Maintenance description' })
  description: string;

  @ApiProperty({ description: 'Priority level', enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] })
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

  @ApiProperty({ description: 'Maintenance status', enum: ['SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'] })
  status: 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

  @ApiPropertyOptional({ description: 'Assigned technician ID' })
  assignedTechnician?: string;
}

export class RoomTimelineDto {
  @ApiProperty({ description: 'Array of room timeline items', type: [RoomTimelineItemDto] })
  rooms: RoomTimelineItemDto[];

  @ApiProperty({ description: 'Array of booking timeline items', type: [BookingTimelineItemDto] })
  bookings: BookingTimelineItemDto[];

  @ApiProperty({ description: 'Array of maintenance events', type: [MaintenanceEventDto] })
  maintenanceEvents: MaintenanceEventDto[];

  @ApiProperty({ description: 'Date range for the timeline view' })
  dateRange: {
    startDate: string;    // ISO date string
    endDate: string;      // ISO date string
  };

  @ApiProperty({ description: 'Timeline summary statistics' })
  summary: {
    totalRooms: number;
    assignedBookings: number;
    unassignedBookings: number;
    occupancyRate: number;
    availableRooms: number;
  };

  @ApiProperty({ description: 'Timeline settings and configuration' })
  settings: {
    defaultCleaningTime: number;
    workingHours: { start: string; end: string; };
    statusColors: Record<string, string>;
    viewPreferences: {
      defaultView: string;
      showGuestNames: boolean;
      showCleaningTimes: boolean;
      showUnassignedBookings: boolean;
      showRoomTypeCapacity: boolean;
    };
    autoStatusTransitions?: {
      enabled: boolean;
      checkoutToCleaningDelay: number;
      cleaningToAvailableAuto: boolean;
    };
  };

  @ApiProperty({ description: 'Room type capacity information' })
  roomTypeCapacities: Array<{
    roomTypeId: string;
    roomTypeName: string;
    totalRooms: number;
    timeSlots: Array<{
      startTime: string;
      endTime: string;
      totalRooms: number;
      assignedRooms: number;
      reservedUnassigned: number;
      availableRooms: number;
    }>;
  }>;
}

export class RoomTimelineResponseDto extends RoomsBaseResponseDto {
  @ApiProperty({ type: RoomTimelineDto, description: 'Room timeline data' })
  data: RoomTimelineDto;
}

/**
 * Unwrapped DTO for Room Status Update (used in Swagger @ApiResponse)
 * Note: This matches the NATS contract return type after handleNatsResponse unwraps it
 */
export class RoomStatusUpdateDto {
  @ApiProperty({ description: 'Room ID' })
  roomId: string;

  @ApiProperty({ description: 'Room number (e.g., "101", "A-205")' })
  roomNumber: string;

  @ApiProperty({ description: 'Previous status before update' })
  oldStatus: string;

  @ApiProperty({ description: 'New status after update' })
  newStatus: string;

  @ApiProperty({ description: 'User ID who updated the status' })
  updatedBy: string;

  @ApiProperty({ description: 'Timestamp of status update (ISO format)' })
  updatedAt: string;

  @ApiProperty({ description: 'Reason for status change', required: false })
  reason?: string;

  @ApiProperty({ description: 'Estimated availability time (ISO timestamp)', required: false })
  estimatedAvailability?: string;
}

/**
 * Wrapped DTO for Room Status Update (kept for backward compatibility)
 * @deprecated Use RoomStatusUpdateDto directly with handleNatsResponse
 */
export class RoomStatusUpdateResponseDto extends RoomsBaseResponseDto {
  @ApiProperty({ type: RoomStatusUpdateDto, description: 'Room status update result' })
  data: RoomStatusUpdateDto;
}

/**
 * Status History Item DTO
 * Represents a single status change in room history
 */
export class StatusHistoryItemDto {
  @ApiProperty({ description: 'Room status at this point' })
  status: string;

  @ApiProperty({ description: 'When status changed (ISO timestamp)' })
  changedAt: string;

  @ApiProperty({ description: 'User who changed status', required: false })
  changedBy?: string;

  @ApiProperty({ description: 'Reason for status change', required: false })
  reason?: string;

  @ApiProperty({ description: 'Duration in this status (minutes)' })
  duration: number;
}

/**
 * Unwrapped DTO for Room Status History (used in Swagger @ApiResponse)
 * Note: This matches the NATS contract return type after handleNatsResponse unwraps it
 */
export class RoomStatusHistoryDto {
  @ApiProperty({ description: 'Room ID' })
  roomId: string;

  @ApiProperty({
    type: [StatusHistoryItemDto],
    description: 'List of status changes over time'
  })
  statusChanges: StatusHistoryItemDto[];
}

export class RoomStatusDetailDto {
  @ApiProperty({ description: 'Room ID' })
  roomId: string;

  @ApiProperty({ description: 'Room number' })
  roomNumber: string;

  @ApiProperty({ description: 'Floor number' })
  floor: number;

  @ApiProperty({ description: 'Room type name' })
  roomType: string;

  @ApiProperty({ description: 'Current room status', enum: ['AVAILABLE', 'OCCUPIED', 'CLEANING', 'MAINTENANCE', 'OUT_OF_ORDER'] })
  status: 'AVAILABLE' | 'OCCUPIED' | 'CLEANING' | 'MAINTENANCE' | 'OUT_OF_ORDER';

  @ApiProperty({ description: 'Current booking information', required: false })
  currentBooking?: {
    bookingId: string;
    guestName: string;
    checkIn: string;
    checkOut: string;
  };

  @ApiProperty({ description: 'Next booking information', required: false })
  nextBooking?: {
    bookingId: string;
    guestName: string;
    checkIn: string;
    checkOut: string;
  };

  @ApiProperty({ description: 'Cleaning status', enum: ['CLEAN', 'DIRTY', 'IN_PROGRESS'], required: false })
  cleaningStatus?: 'CLEAN' | 'DIRTY' | 'IN_PROGRESS';

  @ApiProperty({ description: 'Whether maintenance is scheduled' })
  maintenanceScheduled: boolean;
}

export class RoomStatusOverviewDto {
  @ApiProperty({ description: 'Date for the overview' })
  date: string;

  @ApiProperty({ description: 'Hotel ID' })
  hotelId: string;

  @ApiProperty({ description: 'Room status summary' })
  summary: {
    totalRooms: number;
    available: number;
    occupied: number;
    outOfOrder: number;
    cleaning: number;
    maintenance: number;
  };

  @ApiProperty({ type: [RoomStatusDetailDto], description: 'Detailed room status information' })
  roomsByStatus: RoomStatusDetailDto[];
}

export class RoomStatusOverviewResponseDto extends RoomsBaseResponseDto {
  @ApiProperty({ type: RoomStatusOverviewDto, description: 'Room status overview data' })
  data: RoomStatusOverviewDto;
}

export class QuickBookingDataDto {
  @ApiProperty({ description: 'Booking ID' })
  bookingId: string;

  @ApiProperty({ description: 'Booking number' })
  bookingNumber: string;

  @ApiProperty({ description: 'Booking status', enum: ['CONFIRMED', 'PENDING'] })
  status: 'CONFIRMED' | 'PENDING';

  @ApiProperty({ description: 'Room assignment information' })
  roomAssignment: {
    roomId: string;
    roomNumber: string;
  };

  @ApiProperty({ description: 'Total booking amount' })
  totalAmount: number;

  @ApiProperty({ description: 'Booking creation timestamp' })
  createdAt: string;
}

export class QuickBookingResponseDto extends RoomsBaseResponseDto {
  @ApiProperty({ type: QuickBookingDataDto, description: 'Quick booking result data' })
  data: QuickBookingDataDto;
}

export class RoomTypeDetailsDto {
  @ApiProperty({ description: 'Room type ID' })
  id: string;

  @ApiProperty({ description: 'Room type name' })
  name: string;

  @ApiProperty({ description: 'Room type capacity' })
  capacity: number;

  @ApiProperty({ description: 'Room type amenities', type: [String] })
  amenities: string[];
}

/**
 * Available Room DTO
 * Matches NATS handler response from inventory-service (room-assignment.controller.ts:251-256)
 * Handler returns: { roomId, roomNumber, floor, status }
 */
export class AvailableRoomDto {
  @ApiProperty({ description: 'Room ID' })
  roomId: string;

  @ApiProperty({ description: 'Room number' })
  roomNumber: string;

  @ApiProperty({ description: 'Floor number' })
  floor: number;

  @ApiProperty({ description: 'Room status' })
  status: string;
}

export class OptimizedRoomAssignmentResponseDto extends RoomsBaseResponseDto {
  @ApiProperty({ description: 'Optimized room assignment result' })
  data: {
    recommendedRooms: Array<{
      roomId: string;
      roomNumber: string;
      roomType: string;
      floor: number;
      distance: number;
      score: number;
      reasoning: string[];
      amenities: string[];
    }>;
    algorithm: string;
    optimizationCriteria: string[];
    processingTime: number;
  };
}

export class MaintenanceResponseDto extends RoomsBaseResponseDto {
  @ApiProperty({ description: 'Maintenance operation result' })
  data: {
    maintenanceId: string;
    roomId: string;
    roomNumber: string;
    maintenanceType: 'PREVENTIVE' | 'CORRECTIVE' | 'EMERGENCY';
    status: 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
    priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
    assignedStaff?: string[];
    estimatedDuration: number;
    actualDuration?: number;
    scheduledStart: string;
    actualStart?: string;
    completionDate?: string;
  };
}

export class RoomAssignmentResponseDto extends RoomsBaseResponseDto {
  @ApiProperty({ description: 'Room assignment result' })
  data: {
    assignmentId: string;
    roomId: string;
    roomNumber: string;
    bookingId: string;
    guestName: string;
    assignedAt: string;
    assignedBy: string;
    checkInDate: string;
    checkOutDate: string;
    specialRequests?: string[];
    roomPreferences?: Record<string, any>;
  };
}

export class AutoAssignmentResponseDto extends RoomsBaseResponseDto {
  @ApiProperty({ description: 'Auto assignment result' })
  data: {
    processedBookings: number;
    successfulAssignments: number;
    failedAssignments: number;
    assignments: Array<{
      bookingId: string;
      roomId: string;
      roomNumber: string;
      guestName: string;
      assignmentScore: number;
    }>;
    unassignedBookings: Array<{
      bookingId: string;
      guestName: string;
      reason: string;
      suggestions: string[];
    }>;
  };
}

export class RoomUnassignmentResponseDto extends RoomsBaseResponseDto {
  @ApiProperty({ description: 'Room unassignment result' })
  data: {
    roomId: string;
    roomNumber: string;
    bookingId: string;
    unassignedAt: string;
    unassignedBy: string;
    reason: string;
    newStatus: string;
  };
}

export class CleaningConfigurationResponseDto extends RoomsBaseResponseDto {
  @ApiProperty({ description: 'Cleaning configuration' })
  data: {
    roomId: string;
    roomNumber: string;
    roomType: string;
    cleaningStandards: {
      standardCleaningTime: number;
      deepCleaningTime: number;
      inspectionTime: number;
      requiredSupplies: string[];
      checklistItems: string[];
    };
    staffAssignment: {
      preferredStaff: string[];
      requiredSkills: string[];
      teamSize: number;
    };
    schedule: {
      cleaningFrequency: 'AFTER_CHECKOUT' | 'DAILY' | 'WEEKLY';
      deepCleaningFrequency: 'WEEKLY' | 'MONTHLY';
      maintenanceSchedule: string;
    };
  };
}

export class UpdateCleaningConfigurationResponseDto extends RoomsBaseResponseDto {
  @ApiProperty({ type: CleaningConfigurationResponseDto['data'], description: 'Updated cleaning configuration' })
  data: CleaningConfigurationResponseDto['data'];
}

export class RoomSettingsDto {
  @ApiProperty({ description: 'Room ID' })
  roomId: string;

  @ApiProperty({ description: 'Room number' })
  roomNumber: string;

  @ApiProperty({ description: 'Room settings' })
  settings: {
    temperature: {
      default: number;
      min: number;
      max: number;
      unit: 'CELSIUS' | 'FAHRENHEIT';
    };
    lighting: {
      defaultLevel: number;
      autoMode: boolean;
      motionSensors: boolean;
    };
    amenities: {
      wifi: boolean;
      tv: boolean;
      minibar: boolean;
      safe: boolean;
      airConditioning: boolean;
      heater: boolean;
    };
    access: {
      keyCardType: string;
      mobileAccess: boolean;
      biometricAccess: boolean;
    };
    housekeeping: {
      cleaningNotifications: boolean;
      maintenanceAlerts: boolean;
      restockingAlerts: boolean;
    };
  };
}

export class RoomSettingsResponseDto extends RoomsBaseResponseDto {
  @ApiProperty({ type: RoomSettingsDto, description: 'Room settings data' })
  data: RoomSettingsDto;
}

export class UpdateRoomSettingsResponseDto extends RoomsBaseResponseDto {
  @ApiProperty({ type: RoomSettingsDto, description: 'Updated room settings' })
  data: RoomSettingsDto;
}

/**
 * Timeline Preferences DTO (matches NATS contract TimelinePreferences)
 * Defines hotel-wide timeline management settings
 */
export class TimelinePreferencesDto {
  @ApiPropertyOptional({
    description: 'Cleaning times configuration in minutes',
    type: 'object',
    properties: {
      default: { type: 'number', description: 'Default cleaning time in minutes' },
      checkout: { type: 'number', description: 'Checkout cleaning time in minutes' },
      maintenance: { type: 'number', description: 'Maintenance cleaning time in minutes' },
      deep: { type: 'number', description: 'Deep cleaning time in minutes' },
      inspection: { type: 'number', description: 'Inspection time in minutes' },
    }
  })
  cleaningTimes?: {
    default?: number;
    checkout?: number;
    maintenance?: number;
    deep?: number;
    inspection?: number;
  };

  @ApiPropertyOptional({
    description: 'Status colors mapping (e.g., AVAILABLE: #10b981)',
    type: 'object',
    additionalProperties: { type: 'string' },
    example: { AVAILABLE: '#10b981', OCCUPIED: '#ef4444', CLEANING: '#f59e0b', MAINTENANCE: '#6366f1' }
  })
  statusColors?: Record<string, string>;

  @ApiPropertyOptional({
    description: 'Working hours for main reception',
    type: 'object',
    properties: {
      start: { type: 'string', example: '06:00' },
      end: { type: 'string', example: '23:00' },
    }
  })
  workingHours?: {
    start: string;
    end: string;
  };

  @ApiPropertyOptional({
    description: 'Working hours by department',
    type: 'object',
    properties: {
      reception: { type: 'object', properties: { start: { type: 'string' }, end: { type: 'string' } } },
      housekeeping: { type: 'object', properties: { start: { type: 'string' }, end: { type: 'string' } } },
      maintenance: { type: 'object', properties: { start: { type: 'string' }, end: { type: 'string' } } },
    }
  })
  workingHoursByDepartment?: {
    reception?: { start: string; end: string };
    housekeeping?: { start: string; end: string };
    maintenance?: { start: string; end: string };
  };

  @ApiPropertyOptional({
    description: 'View preferences for timeline display',
    type: 'object',
    additionalProperties: true
  })
  viewPreferences?: Record<string, any>;

  @ApiPropertyOptional({
    description: 'Notification settings for timeline events',
    type: 'object',
    additionalProperties: true
  })
  notificationSettings?: Record<string, any>;

  @ApiPropertyOptional({
    description: 'Auto status transition rules',
    type: 'object',
    additionalProperties: true
  })
  autoStatusTransitions?: Record<string, any>;
}

/**
 * Hotel Timeline Settings Data DTO (matches NATS contract RoomSettings)
 * Response format for hotel-wide timeline settings
 */
export class HotelTimelineSettingsDataDto {
  @ApiProperty({ description: 'Hotel ID', format: 'uuid' })
  hotelId: string;

  @ApiProperty({ description: 'Enable automatic room assignment' })
  autoAssignment: boolean;

  @ApiProperty({ description: 'Cleaning buffer time in minutes' })
  cleaningBuffer: number;

  @ApiProperty({ description: 'Maintenance buffer time in minutes' })
  maintenanceBuffer: number;

  @ApiProperty({ description: 'Overbooking policy setting' })
  overbookingPolicy: string;

  @ApiProperty({ type: TimelinePreferencesDto, description: 'Timeline preferences configuration' })
  preferences: TimelinePreferencesDto;
}

/**
 * GET Response: Unwrapped hotel timeline settings
 * This is the direct response from GET /api/rooms/settings/:hotelId
 * (handleNatsResponse extracts data from the NatsResponse wrapper)
 */
export class HotelTimelineSettingsResponseDto extends HotelTimelineSettingsDataDto {
  // Inherits all fields from HotelTimelineSettingsDataDto
  // This is the UNWRAPPED response format
}

/**
 * POST Response: Unwrapped updated hotel timeline settings
 * This is the direct response from POST /api/rooms/settings
 * (handleNatsResponse extracts data from the NatsResponse wrapper)
 */
export class UpdateHotelTimelineSettingsResponseDto extends HotelTimelineSettingsDataDto {
  // Inherits all fields from HotelTimelineSettingsDataDto
  // This is the UNWRAPPED response format
}

/**
 * Update Room Settings Request DTO (matches NATS contract UpdateRoomSettingsRequest)
 * Request body for POST /api/rooms/settings
 * Accepts nested TimelinePreferences structure to match actual implementation
 */
export class UpdateRoomSettingsDto {
  @ApiProperty({ description: 'Hotel ID', format: 'uuid' })
  hotelId: string;

  @ApiProperty({ type: TimelinePreferencesDto, description: 'Timeline preferences configuration' })
  settings: TimelinePreferencesDto;
}

export class RoomConflictDto {
  @ApiProperty({ description: 'Conflict type', enum: ['booking', 'maintenance', 'cleaning', 'block'] })
  type: 'booking' | 'maintenance' | 'cleaning' | 'block';

  @ApiProperty({ description: 'Conflict start date (ISO datetime)' })
  startDate: string;

  @ApiProperty({ description: 'Conflict end date (ISO datetime)' })
  endDate: string;

  @ApiProperty({ description: 'Conflict description' })
  description: string;
}

export class RoomAvailabilityDto {
  @ApiProperty({ description: 'Room ID' })
  roomId: string;

  @ApiProperty({ description: 'Whether room is available' })
  available: boolean;

  @ApiProperty({ type: [RoomConflictDto], description: 'List of conflicts preventing availability' })
  conflicts: RoomConflictDto[];
}

export class RoomsAvailabilityResponseDto extends RoomsBaseResponseDto {
  @ApiProperty({ type: RoomAvailabilityDto, description: 'Room availability data' })
  data: RoomAvailabilityDto;
}

/**
 * Assignment Data DTO - Single assignment result
 * Represents a booking assigned to a room
 */
export class AssignmentDataDto {
  @ApiProperty({ description: 'Booking ID', format: 'uuid' })
  bookingId: string;

  @ApiProperty({ description: 'Room ID', format: 'uuid' })
  roomId: string;

  @ApiPropertyOptional({ description: 'Room number for display purposes' })
  roomNumber?: string;

  @ApiProperty({ description: 'Timestamp when assignment was created (ISO format)' })
  assignedAt: string;
}

/**
 * Auto Assignment Summary DTO
 * Statistics about auto assignment operation
 */
export class AutoAssignmentSummaryDto {
  @ApiProperty({ description: 'Total number of bookings processed' })
  total: number;

  @ApiProperty({ description: 'Number of successfully assigned bookings' })
  assigned: number;

  @ApiProperty({ description: 'Number of failed assignments' })
  failed: number;
}

/**
 * Auto Assignment Unassigned Item DTO
 * Information about a booking that failed to assign
 */
export class AutoAssignmentUnassignedItemDto {
  @ApiProperty({ description: 'Booking ID that could not be assigned', format: 'uuid' })
  bookingId: string;

  @ApiProperty({ description: 'Reason why the booking could not be assigned' })
  reason: string;
}

/**
 * Auto Assignment Response DTO - UNWRAPPED
 * Response from POST /api/rooms/assignment/auto
 * This is the unwrapped response after handleNatsResponse processes the NATS message
 */
export class AutoAssignmentResponseDataDto {
  @ApiProperty({
    type: [AssignmentDataDto],
    description: 'Array of successfully assigned bookings'
  })
  assigned: AssignmentDataDto[];

  @ApiProperty({
    type: [AutoAssignmentUnassignedItemDto],
    description: 'Array of bookings that could not be assigned'
  })
  unassigned: AutoAssignmentUnassignedItemDto[];

  @ApiProperty({
    type: AutoAssignmentSummaryDto,
    description: 'Summary statistics of the auto assignment operation'
  })
  summary: AutoAssignmentSummaryDto;
}

/**
 * Unassigned Booking Item DTO
 * Represents a single unassigned booking
 */
export class UnassignedBookingItemDto {
  @ApiProperty({ description: 'Booking ID', format: 'uuid' })
  bookingId: string;

  @ApiProperty({ description: 'Guest name' })
  guestName: string;

  @ApiProperty({ description: 'Room type name' })
  roomType: string;

  @ApiProperty({ description: 'Room type ID', format: 'uuid' })
  roomTypeId: string;

  @ApiProperty({ description: 'Check-in date/time (ISO format)' })
  checkIn: string | Date;

  @ApiProperty({ description: 'Check-out date/time (ISO format)' })
  checkOut: string | Date;

  @ApiProperty({ description: 'Duration of stay in days' })
  duration: number;

  @ApiProperty({ description: 'Number of guests' })
  guestCount: number;

  @ApiPropertyOptional({ description: 'Special requests from the guest' })
  specialRequests?: string;

  @ApiProperty({ description: 'Assignment status (e.g., UNASSIGNED, PENDING, CANCELLED)' })
  assignmentStatus: string;

  @ApiProperty({ description: 'Type of booking (e.g., DIRECT, ONLINE, AGENCY, etc.)' })
  bookingType: string;
}

/**
 * Hotel Operation Settings DTO
 * Contains operational configuration for a hotel
 */
export class HotelOperationSettingsResponseDto {
  @ApiProperty({ description: 'Hotel ID', format: 'uuid' })
  hotelId: string;

  @ApiPropertyOptional({ description: 'Default check-in time (HH:mm format)' })
  defaultCheckInTime?: string;

  @ApiPropertyOptional({ description: 'Default check-out time (HH:mm format)' })
  defaultCheckOutTime?: string;

  @ApiPropertyOptional({ description: 'Early check-in allowed' })
  earlyCheckInAllowed?: boolean;

  @ApiPropertyOptional({ description: 'Early check-in fee in currency units' })
  earlyCheckInFee?: number;

  @ApiPropertyOptional({ description: 'Late check-out allowed' })
  lateCheckOutAllowed?: boolean;

  @ApiPropertyOptional({ description: 'Late check-out fee in currency units' })
  lateCheckOutFee?: number;

  @ApiPropertyOptional({ description: 'Default cleaning time in minutes' })
  defaultCleaningTime?: number;

  @ApiPropertyOptional({ description: 'Default maintenance buffer in minutes' })
  defaultMaintenanceBuffer?: number;

  @ApiPropertyOptional({ description: 'Currency code (e.g., USD, EUR, VND)' })
  currency?: string;

  @ApiPropertyOptional({ description: 'Language code for the hotel' })
  language?: string;

  @ApiPropertyOptional({ description: 'Timezone for the hotel' })
  timezone?: string;

  @ApiPropertyOptional({ description: 'Additional custom settings', type: 'object', additionalProperties: true })
  customSettings?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Timestamp when settings were last updated' })
  updatedAt?: string;
}

// ============================================================
// DTOs for endpoints missing Swagger documentation
// Added based on 3-view verification (Handler → Contract → Swagger)
// ============================================================

/**
 * Timeline Stats Response DTO
 * Matches NATS contract: TimelineStats
 * Pattern: rooms.timeline.stats
 */
export class TimelineStatsResponseDto {
  @ApiProperty({ description: 'Total number of rooms' })
  totalRooms: number;

  @ApiProperty({ description: 'Current occupancy rate (percentage)' })
  occupancyRate: number;

  @ApiProperty({ description: 'Number of available rooms' })
  availableRooms: number;

  @ApiProperty({ description: 'Number of occupied rooms' })
  occupiedRooms: number;

  @ApiProperty({ description: 'Number of rooms under maintenance' })
  maintenanceRooms: number;

  @ApiProperty({ description: 'Number of rooms being cleaned' })
  cleaningRooms: number;
}

/**
 * Cleaning Config Response DTO
 * Matches NATS contract: CleaningConfig
 * Pattern: rooms.cleaning.config.get
 */
export class CleaningConfigResponseDto {
  @ApiProperty({ description: 'Hotel ID' })
  hotelId: string;

  @ApiProperty({ description: 'Standard cleaning time in minutes' })
  standardCleaningTime: number;

  @ApiProperty({ description: 'Deep cleaning time in minutes' })
  deepCleaningTime: number;

  @ApiProperty({ description: 'Checkout cleaning time in minutes' })
  checkoutCleaningTime: number;

  @ApiProperty({ description: 'Auto-assign cleaning tasks' })
  autoAssignCleaning: boolean;

  @ApiProperty({ description: 'Cleaning priority order', type: [String] })
  cleaningPriority: string[];
}

/**
 * Optimized Assignment Response DTO
 * Matches NATS contract: OptimizedAssignment
 * Pattern: rooms.assignment.optimize
 */
export class OptimizedAssignmentResponseDto {
  @ApiProperty({
    description: 'Recommended room assignments',
    type: 'array',
    items: {
      type: 'object',
      properties: {
        bookingId: { type: 'string' },
        recommendedRoomId: { type: 'string' },
        score: { type: 'number' },
        reasons: { type: 'array', items: { type: 'string' } }
      }
    }
  })
  recommendations: {
    bookingId: string;
    recommendedRoomId: string;
    score: number;
    reasons: string[];
  }[];

  @ApiProperty({
    description: 'Assignment optimization summary',
    type: 'object',
    properties: {
      totalBookings: { type: 'number' },
      optimizedAssignments: { type: 'number' },
      improvementPercentage: { type: 'number' }
    }
  })
  summary: {
    totalBookings: number;
    optimizedAssignments: number;
    improvementPercentage: number;
  };
}

/**
 * Room Maintenance Response DTO
 * Matches NATS contract: RoomMaintenance
 * Pattern: rooms.maintenance.get
 */
export class RoomMaintenanceResponseDto {
  @ApiProperty({ description: 'Room ID' })
  roomId: string;

  @ApiProperty({
    description: 'Maintenance history',
    type: 'array',
    items: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        type: { type: 'string' },
        scheduledDate: { type: 'string' },
        completedDate: { type: 'string' },
        status: { type: 'string' },
        description: { type: 'string' }
      }
    }
  })
  maintenanceHistory: {
    id: string;
    type: string;
    scheduledDate: string;
    completedDate?: string;
    status: string;
    description: string;
  }[];

  @ApiProperty({
    description: 'Upcoming maintenance tasks',
    type: 'array',
    items: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        type: { type: 'string' },
        scheduledDate: { type: 'string' },
        description: { type: 'string' }
      }
    }
  })
  upcomingMaintenance: {
    id: string;
    type: string;
    scheduledDate: string;
    description: string;
  }[];
}

/**
 * Schedule Maintenance Response DTO
 * Matches NATS contract: MaintenanceScheduleResponse
 * Pattern: rooms.maintenance.schedule
 */
export class ScheduleMaintenanceResponseDto {
  @ApiProperty({ description: 'Whether scheduling was successful' })
  success: boolean;

  @ApiProperty({ description: 'Status message' })
  message: string;
}

/**
 * Occupancy Analytics Response DTO
 * Matches NATS contract: TimelineOccupancyAnalytics
 * Pattern: rooms.analytics.occupancy
 */
export class OccupancyAnalyticsResponseDto {
  @ApiProperty({
    description: 'Analytics period',
    type: 'object',
    properties: {
      from: { type: 'string' },
      to: { type: 'string' },
      groupBy: { type: 'string' }
    }
  })
  period: {
    from: string;
    to: string;
    groupBy: string;
  };

  @ApiProperty({
    description: 'Occupancy data points',
    type: 'array',
    items: {
      type: 'object',
      properties: {
        date: { type: 'string' },
        occupancyRate: { type: 'number' },
        totalRooms: { type: 'number' },
        occupiedRooms: { type: 'number' }
      }
    }
  })
  data: {
    date: string;
    occupancyRate: number;
    totalRooms: number;
    occupiedRooms: number;
  }[];

  @ApiProperty({
    description: 'Occupancy summary statistics',
    type: 'object',
    properties: {
      averageOccupancy: { type: 'number' },
      peakOccupancy: { type: 'number' },
      lowestOccupancy: { type: 'number' }
    }
  })
  summary: {
    averageOccupancy: number;
    peakOccupancy: number;
    lowestOccupancy: number;
  };
}

/**
 * Turnover Analytics Response DTO
 * Matches NATS contract: TurnoverAnalytics
 * Pattern: rooms.analytics.turnover
 */
export class TurnoverAnalyticsResponseDto {
  @ApiProperty({
    description: 'Analytics period',
    type: 'object',
    properties: {
      from: { type: 'string' },
      to: { type: 'string' }
    }
  })
  period: {
    from: string;
    to: string;
  };

  @ApiProperty({
    description: 'Turnover data per room',
    type: 'array',
    items: {
      type: 'object',
      properties: {
        roomId: { type: 'string' },
        roomNumber: { type: 'string' },
        checkouts: { type: 'number' },
        checkins: { type: 'number' },
        turnoverTime: { type: 'number' }
      }
    }
  })
  turnoverData: {
    roomId: string;
    roomNumber: string;
    checkouts: number;
    checkins: number;
    turnoverTime: number;
  }[];

  @ApiProperty({
    description: 'Turnover summary statistics',
    type: 'object',
    properties: {
      averageTurnoverTime: { type: 'number' },
      fastestTurnover: { type: 'number' },
      slowestTurnover: { type: 'number' }
    }
  })
  summary: {
    averageTurnoverTime: number;
    fastestTurnover: number;
    slowestTurnover: number;
  };
}

/**
 * Assign Room Response DTO
 * Matches NATS contract: AssignRoomResponse
 * Pattern: rooms.assignment.assign
 */
export class AssignRoomResponseDto {
  @ApiProperty({ description: 'Whether assignment was successful' })
  success: boolean;

  @ApiProperty({ description: 'Status message' })
  message: string;

  @ApiPropertyOptional({
    description: 'Assignment details (only present on success)',
    type: 'object',
    properties: {
      bookingId: { type: 'string' },
      roomId: { type: 'string' },
      assignedAt: { type: 'string' }
    }
  })
  assignment?: {
    bookingId: string;
    roomId: string;
    assignedAt: string;
  };
}

/**
 * Unassign Room Response DTO
 * Matches NATS contract: UnassignRoomResponse
 * Pattern: rooms.assignment.unassign
 */
export class UnassignRoomResponseDto {
  @ApiProperty({ description: 'Whether unassignment was successful' })
  success: boolean;

  @ApiProperty({ description: 'Booking ID that was unassigned' })
  bookingId: string;

  @ApiPropertyOptional({ description: 'Status message' })
  message?: string;

  @ApiPropertyOptional({ description: 'Error message if failed' })
  error?: string;
}
