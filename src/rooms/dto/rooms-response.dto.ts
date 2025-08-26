import { ApiProperty } from '@nestjs/swagger';

export class RoomsBaseResponseDto {
  @ApiProperty({ description: 'Response status' })
  status: string;

  @ApiProperty({ description: 'Response message' })
  message: string;
}

export class RoomTimelineDto {
  @ApiProperty({ description: 'Room ID' })
  roomId: string;

  @ApiProperty({ description: 'Room number' })
  roomNumber: string;

  @ApiProperty({ description: 'Room type' })
  roomType: string;

  @ApiProperty({ description: 'Current status' })
  currentStatus: 'AVAILABLE' | 'OCCUPIED' | 'MAINTENANCE' | 'OUT_OF_ORDER' | 'BLOCKED';

  @ApiProperty({ description: 'Timeline events' })
  events: Array<{
    id: string;
    eventType: 'CHECK_IN' | 'CHECK_OUT' | 'CLEANING' | 'MAINTENANCE' | 'INSPECTION';
    startTime: string;
    endTime?: string;
    duration?: number;
    status: 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
    assignedStaff?: {
      id: string;
      name: string;
      role: string;
    };
    booking?: {
      id: string;
      guestName: string;
      checkIn: string;
      checkOut: string;
    };
  }>;

  @ApiProperty({ description: 'Utilization metrics' })
  utilization: {
    occupancyRate: number;
    cleaningTime: number;
    maintenanceTime: number;
    availabilityRate: number;
  };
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