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