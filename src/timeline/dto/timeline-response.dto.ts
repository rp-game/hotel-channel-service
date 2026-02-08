import { ApiProperty } from '@nestjs/swagger';

export class TimelineBaseResponseDto {
  @ApiProperty({ description: 'Response status' })
  status: string;

  @ApiProperty({ description: 'Response message' })
  message: string;
}

export class TimelineEventDto {
  @ApiProperty({ description: 'Event ID' })
  id: string;

  @ApiProperty({ description: 'Event type' })
  type: string;

  @ApiProperty({ description: 'Event title' })
  title: string;

  @ApiProperty({ description: 'Event description' })
  description: string;

  @ApiProperty({ description: 'Start time' })
  startTime: string;

  @ApiProperty({ description: 'End time' })
  endTime?: string;

  @ApiProperty({ description: 'Duration in minutes' })
  duration?: number;

  @ApiProperty({ description: 'Related entity ID' })
  entityId?: string;

  @ApiProperty({ description: 'Related entity type' })
  entityType?: string;

  @ApiProperty({ description: 'Staff member assigned' })
  assignedStaff?: {
    id: string;
    name: string;
    role: string;
  };

  @ApiProperty({ description: 'Room information' })
  room?: {
    id: string;
    number: string;
    type: string;
  };

  @ApiProperty({ description: 'Guest information' })
  guest?: {
    id: string;
    name: string;
    phone?: string;
  };

  @ApiProperty({ description: 'Event priority' })
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

  @ApiProperty({ description: 'Event status' })
  status: 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'DELAYED';

  @ApiProperty({ description: 'Event category' })
  category: string;

  @ApiProperty({ description: 'Additional metadata' })
  metadata?: Record<string, any>;
}

export class WeeklyTimelineResponseDto extends TimelineBaseResponseDto {
  @ApiProperty({ description: 'Weekly timeline data' })
  data: {
    weekStart: string;
    weekEnd: string;
    timezone: string;
    totalEvents: number;
    dailyBreakdown: Array<{
      date: string;
      dayOfWeek: string;
      events: TimelineEventDto[];
      eventCount: number;
      categories: Array<{
        category: string;
        count: number;
      }>;
    }>;
    summary: {
      completedEvents: number;
      pendingEvents: number;
      cancelledEvents: number;
      highPriorityEvents: number;
      staffUtilization: Array<{
        staffId: string;
        staffName: string;
        assignedEvents: number;
        completedEvents: number;
        utilizationRate: number;
      }>;
    };
  };
}

/**
 * Response for room action operations
 */
export class BookingActionDto {
  @ApiProperty({ description: 'Booking ID' })
  id: string;

  @ApiProperty({ description: 'Booking status' })
  status: string;

  @ApiProperty({ description: 'Booking code', required: false })
  bookingCode?: string;

  @ApiProperty({ description: 'Actual check-in time', required: false })
  actualCheckinTime?: string;

  @ApiProperty({ description: 'Actual check-out time', required: false })
  actualCheckOutTime?: string;
}

export class TimelineActionResponseDto {
  @ApiProperty({ description: 'Whether action was successful' })
  success: boolean;

  @ApiProperty({ description: 'Response message' })
  message: string;

  @ApiProperty({ description: 'Updated booking information', type: BookingActionDto })
  booking: BookingActionDto;
}

/**
 * Timeline block for room details
 */
export class TimelineBlockDto {
  @ApiProperty({ description: 'Block ID' })
  id: string;

  @ApiProperty({ description: 'Start time' })
  startTime: string;

  @ApiProperty({ description: 'End time' })
  endTime: string;

  @ApiProperty({ description: 'Block type' })
  type: string;

  @ApiProperty({ description: 'Associated booking ID', required: false })
  bookingId?: string;

  @ApiProperty({ description: 'Guest name', required: false })
  guestName?: string;

  @ApiProperty({ description: 'Available actions' })
  actions: string[];
}

/**
 * Room metadata
 */
export class RoomMetadataDto {
  @ApiProperty({ description: 'Last cleaned timestamp', required: false })
  lastCleaned?: string;

  @ApiProperty({ description: 'Next maintenance timestamp', required: false })
  nextMaintenance?: string;

  @ApiProperty({ description: 'Cleaning time in minutes', required: false })
  cleaningTime?: number;

  @ApiProperty({ description: 'Additional notes', required: false })
  notes?: string;
}

/**
 * Response for room details in timeline context
 */
export class TimelineRoomDetailsDto {
  @ApiProperty({ description: 'Room ID' })
  roomId: string;

  @ApiProperty({ description: 'Room number' })
  roomNumber: string;

  @ApiProperty({ description: 'Room type' })
  roomType: string;

  @ApiProperty({ description: 'Floor number' })
  floor: number;

  @ApiProperty({ description: 'Room capacity' })
  capacity: number;

  @ApiProperty({ description: 'Current room status' })
  currentStatus: string;

  @ApiProperty({ description: 'Timeline blocks for the room', type: [TimelineBlockDto] })
  blocks: TimelineBlockDto[];

  @ApiProperty({ description: 'Room metadata', type: RoomMetadataDto })
  metadata: RoomMetadataDto;
}

/**
 * Response for current week dates
 */
export class CurrentWeekResponseDto {
  @ApiProperty({ description: 'Week start date (YYYY-MM-DD)' })
  startDate: string;

  @ApiProperty({ description: 'Week end date (YYYY-MM-DD)' })
  endDate: string;
}

/**
 * Response for week by offset
 */
export class WeekOffsetResponseDto {
  @ApiProperty({ description: 'Week start date (YYYY-MM-DD)' })
  startDate: string;

  @ApiProperty({ description: 'Week end date (YYYY-MM-DD)' })
  endDate: string;

  @ApiProperty({ description: 'Week offset that was used' })
  weekOffset: number;
}