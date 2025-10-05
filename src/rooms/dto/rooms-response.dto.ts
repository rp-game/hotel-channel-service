import { ApiProperty } from '@nestjs/swagger';

export class RoomsBaseResponseDto {
  @ApiProperty({ description: 'Response status' })
  status: string;

  @ApiProperty({ description: 'Response message' })
  message: string;
}

export class RoomTimelineDto {
  @ApiProperty({ description: 'Array of room timeline items' })
  rooms: Array<{
    roomId: string;
    roomNumber: string;
    floor: number;
    // OLD STRUCTURE: roomType as string (not object)
    roomType: string;
    status: 'AVAILABLE' | 'OCCUPIED' | 'CLEANING' | 'MAINTENANCE' | 'OUT_OF_ORDER';
    // OLD STRUCTURE: timeBlocks instead of events
    timeBlocks: Array<{
      id: string;
      type: 'booking' | 'maintenance' | 'cleaning' | 'block';
      startTime: string;      // ISO datetime string
      endTime: string;        // ISO datetime string
      title: string;
      description?: string;
      guestName?: string;
      bookingId?: string;
    }>;
    // OLD STRUCTURE: Additional fields that were in the old structure
    cleaningTime: number;
    lastCleaned: string | null;
    nextMaintenance: string | null;
    notes: string | null;
  }>;

  @ApiProperty({ description: 'Array of booking timeline items' })
  bookings: Array<{
    id: string;
    bookingCode: string;
    guestName: string;
    guestEmail?: string;
    roomId: string;
    roomNumber: string;
    checkIn: string;        // ISO datetime string
    checkOut: string;       // ISO datetime string
    status: 'CONFIRMED' | 'CHECKED_IN' | 'CHECKED_OUT' | 'CANCELLED';
    adultCount: number;
    childCount: number;
    specialRequests?: string;
    totalAmount: number;
  }>;

  @ApiProperty({ description: 'Array of maintenance events' })
  maintenanceEvents: Array<{
    id: string;
    roomId: string;
    type: 'ROUTINE' | 'REPAIR' | 'DEEP_CLEAN' | 'INSPECTION';
    scheduledDate: string;  // ISO datetime string
    estimatedDuration: number; // Minutes
    description: string;
    priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
    status: 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
    assignedTechnician?: string;
  }>;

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

export class RoomStatusUpdateResponseDto extends RoomsBaseResponseDto {
  @ApiProperty({ description: 'Room status update result' })
  data: {
    roomId: string;
    roomNumber: string;
    previousStatus: string;
    newStatus: string;
    updatedBy: string;
    updatedAt: string;
    reason?: string;
    estimatedAvailability?: string;
  };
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

export class AvailableRoomDto {
  @ApiProperty({ description: 'Room ID' })
  roomId: string;

  @ApiProperty({ description: 'Room number' })
  roomNumber: string;

  @ApiProperty({ description: 'Floor number' })
  floor: number;

  @ApiProperty({ description: 'Room type details', type: RoomTypeDetailsDto })
  roomType: RoomTypeDetailsDto;

  @ApiProperty({ description: 'Room status', enum: ['AVAILABLE'] })
  status: 'AVAILABLE';

  @ApiProperty({ description: 'Last cleaned timestamp' })
  lastCleaned: string;

  @ApiProperty({ description: 'Assignment optimization score (0-100)' })
  score: number;

  @ApiProperty({ description: 'Reasons for recommendation', type: [String] })
  reasons: string[];
}

// NOTE: This endpoint currently returns array directly, not wrapped in {status, message, data}
// Keeping this as array type to match actual implementation
export class RoomsAvailableRoomsResponseDto {
  @ApiProperty({ type: [AvailableRoomDto], description: 'Available rooms for assignment (returned as direct array)' })
  rooms: AvailableRoomDto[];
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

export class RoomConflictDto {
  @ApiProperty({ description: 'Conflict type', enum: ['booking', 'maintenance', 'cleaning', 'block'] })
  type: 'booking' | 'maintenance' | 'cleaning' | 'block';

  @ApiProperty({ description: 'Conflict start date (ISO datetime)' })
  startDate: string;

  @ApiProperty({ description: 'Conflict end date (ISO datetime)' })
  endDate: string;

  @ApiProperty({ description: 'Conflict description' })
  description: string;

  @ApiProperty({ description: 'Related booking ID', required: false })
  bookingId?: string;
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
