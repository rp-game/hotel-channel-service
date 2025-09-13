import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AutomationEventDto {
  @ApiProperty({
    description: 'Automation event ID',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  id: string;

  @ApiProperty({
    description: 'Event type',
    enum: ['task_created', 'task_assigned', 'task_completed', 'rule_triggered', 'system_action'],
    example: 'task_created',
  })
  eventType: string;

  @ApiProperty({
    description: 'Human-readable description of the event',
    example: 'Automatically created cleaning task for Room 101 after guest checkout',
  })
  description: string;

  @ApiProperty({
    description: 'Event status',
    enum: ['success', 'warning', 'error'],
    example: 'success',
  })
  status: string;

  @ApiProperty({
    description: 'Event timestamp in ISO format',
    example: '2025-01-15T14:30:00.000Z',
  })
  timestamp: string;

  @ApiProperty({
    description: 'Tenant ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  tenantId: string;

  @ApiProperty({
    description: 'Hotel ID',
    example: '550e8400-e29b-41d4-a716-446655440002',
  })
  hotelId: string;

  @ApiPropertyOptional({
    description: 'Additional event metadata',
    example: { roomId: '101', taskId: 'task-123', staffId: 'staff-456' },
  })
  metadata?: Record<string, any>;

  @ApiPropertyOptional({
    description: 'Related automation rule key',
    example: 'checkoutAutomation',
  })
  ruleKey?: string;
}

export class AutomationEventsListResponseDto {
  @ApiProperty({
    description: 'Array of automation events',
    type: [AutomationEventDto],
  })
  data: AutomationEventDto[];

  @ApiProperty({
    description: 'Total number of events',
    example: 156,
  })
  total: number;

  @ApiProperty({
    description: 'Current page number',
    example: 1,
  })
  page: number;

  @ApiProperty({
    description: 'Number of events per page',
    example: 10,
  })
  limit: number;
}