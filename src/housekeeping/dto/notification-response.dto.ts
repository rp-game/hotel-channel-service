import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

// Notification entity DTO for responses
export class NotificationDto {
  @ApiProperty({ 
    description: 'Notification ID',
    format: 'uuid'
  })
  id: string;

  @ApiProperty({ 
    description: 'Recipient user ID',
    format: 'uuid'
  })
  recipientId: string;

  @ApiProperty({ 
    description: 'Notification title',
    example: 'Room cleaning required'
  })
  title: string;

  @ApiProperty({ 
    description: 'Notification message content',
    example: 'Room 101 requires cleaning before next guest arrival'
  })
  message: string;

  @ApiProperty({ 
    description: 'Notification type',
    enum: ['info', 'warning', 'error', 'success'],
    example: 'info'
  })
  type: 'info' | 'warning' | 'error' | 'success';

  @ApiProperty({ 
    description: 'Priority level',
    enum: ['low', 'medium', 'high', 'urgent'],
    example: 'medium'
  })
  priority: 'low' | 'medium' | 'high' | 'urgent';

  @ApiProperty({ 
    description: 'Read status',
    example: false
  })
  isRead: boolean;

  @ApiProperty({ 
    description: 'Creation timestamp',
    format: 'date-time',
    example: '2025-09-02T10:30:00.000Z'
  })
  createdAt: string;

  @ApiPropertyOptional({ 
    description: 'Read timestamp',
    format: 'date-time'
  })
  readAt?: string;

  @ApiPropertyOptional({ 
    description: 'Related task information'
  })
  relatedTask?: {
    id: string;
    roomNumber: string;
    taskType: string;
  };

  @ApiPropertyOptional({ 
    description: 'Additional notification data'
  })
  data?: Record<string, unknown>;
}

// Get notifications list response DTO
export class GetNotificationsResponseDto {
  @ApiProperty({ 
    description: 'Array of notifications',
    type: [NotificationDto]
  })
  notifications: NotificationDto[];

  @ApiProperty({ 
    description: 'Total number of notifications',
    example: 25
  })
  total: number;

  @ApiProperty({ 
    description: 'Current page number',
    example: 1
  })
  page: number;

  @ApiProperty({ 
    description: 'Number of items per page',
    example: 10
  })
  limit: number;

  @ApiProperty({ 
    description: 'Total number of pages',
    example: 3
  })
  totalPages: number;

  @ApiProperty({ 
    description: 'Total count (alias for total - frontend compatibility)',
    example: 25
  })
  totalCount: number;

  @ApiProperty({ 
    description: 'Current page (alias for page - frontend compatibility)',
    example: 1
  })
  currentPage: number;
}

// Single notification response DTO
export class NotificationResponseDto {
  @ApiProperty({ 
    description: 'Notification details',
    type: NotificationDto
  })
  notification: NotificationDto;

  @ApiPropertyOptional({ 
    description: 'Success message'
  })
  message?: string;
}

// Notification operation response DTO
export class NotificationOperationResponseDto {
  @ApiProperty({ 
    description: 'Operation success status',
    example: true
  })
  success: boolean;

  @ApiProperty({ 
    description: 'Operation result message',
    example: 'Notification marked as read successfully'
  })
  message: string;

  @ApiPropertyOptional({ 
    description: 'Updated notification data',
    type: NotificationDto
  })
  notification?: NotificationDto;

  @ApiPropertyOptional({ 
    description: 'Additional operation data'
  })
  data?: any;
}

// Mark all as read response DTO
export class MarkAllAsReadResponseDto {
  @ApiProperty({ 
    description: 'Operation success status',
    example: true
  })
  success: boolean;

  @ApiProperty({ 
    description: 'Number of notifications marked as read',
    example: 5
  })
  updatedCount: number;

  @ApiProperty({ 
    description: 'Operation result message',
    example: 'All notifications marked as read successfully'
  })
  message: string;
}

// Unread count response DTO
export class UnreadCountResponseDto {
  @ApiProperty({ 
    description: 'Number of unread notifications',
    example: 3
  })
  unreadCount: number;

  @ApiProperty({ 
    description: 'Recipient user ID',
    format: 'uuid'
  })
  recipientId: string;
}

// Notification statistics response DTO
export class NotificationStatsResponseDto {
  @ApiProperty({ 
    description: 'Total notifications',
    example: 50
  })
  total: number;

  @ApiProperty({ 
    description: 'Unread notifications',
    example: 5
  })
  unread: number;

  @ApiProperty({ 
    description: 'Read notifications',
    example: 45
  })
  read: number;

  @ApiProperty({ 
    description: 'Statistics by type'
  })
  byType: {
    info: number;
    warning: number;
    error: number;
    success: number;
  };

  @ApiProperty({ 
    description: 'Statistics by priority'
  })
  byPriority: {
    low: number;
    medium: number;
    high: number;
    urgent: number;
  };

  @ApiPropertyOptional({ 
    description: 'Date range for statistics'
  })
  dateRange?: {
    startDate: string;
    endDate: string;
  };
}

// Delete notification response DTO
export class HousekeepingDeleteNotificationResponseDto {
  @ApiProperty({ 
    description: 'Operation success status',
    example: true
  })
  success: boolean;

  @ApiProperty({ 
    description: 'Operation result message',
    example: 'Notification deleted successfully'
  })
  message: string;
}