import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsUUID, IsString, IsEnum, IsDateString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

// Mark notification as read request DTO
export class MarkNotificationAsReadDto {
  @ApiProperty({ 
    description: 'Read status to set',
    example: true
  })
  @IsBoolean()
  isRead: boolean;

  @ApiPropertyOptional({ 
    description: 'Tenant ID (optional, will use user context if not provided)' 
  })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ 
    description: 'Hotel ID (optional, will use user context if not provided)' 
  })
  @IsOptional()
  @IsUUID()
  hotelId?: string;
}

// Mark all notifications as read request DTO
export class MarkAllNotificationsAsReadDto {
  @ApiPropertyOptional({ 
    description: 'Filter by notification type',
    enum: ['INFO', 'WARNING', 'ERROR', 'SUCCESS']
  })
  @IsOptional()
  @IsEnum(['INFO', 'WARNING', 'ERROR', 'SUCCESS'])
  type?: string;

  @ApiPropertyOptional({ 
    description: 'Filter by priority level',
    enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT']
  })
  @IsOptional()
  @IsEnum(['LOW', 'MEDIUM', 'HIGH', 'URGENT'])
  priority?: string;

  @ApiPropertyOptional({ 
    description: 'Mark notifications older than this date' 
  })
  @IsOptional()
  @IsDateString()
  olderThan?: string;

  @ApiPropertyOptional({ 
    description: 'Tenant ID (optional, will use user context if not provided)' 
  })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ 
    description: 'Hotel ID (optional, will use user context if not provided)' 
  })
  @IsOptional()
  @IsUUID()
  hotelId?: string;
}

// Create notification request DTO
export class CreateNotificationRequestDto {
  @ApiProperty({ 
    description: 'Recipient user ID',
    format: 'uuid'
  })
  @IsUUID()
  recipientId: string;

  @ApiProperty({ 
    description: 'Notification title',
    example: 'Room cleaning required'
  })
  @IsString()
  title: string;

  @ApiProperty({ 
    description: 'Notification message content',
    example: 'Room 101 requires cleaning before next guest arrival'
  })
  @IsString()
  message: string;

  @ApiPropertyOptional({ 
    description: 'Notification type',
    enum: ['INFO', 'WARNING', 'ERROR', 'SUCCESS'],
    default: 'INFO'
  })
  @IsOptional()
  @IsEnum(['INFO', 'WARNING', 'ERROR', 'SUCCESS'])
  type?: 'INFO' | 'WARNING' | 'ERROR' | 'SUCCESS';

  @ApiPropertyOptional({ 
    description: 'Priority level',
    enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'],
    default: 'MEDIUM'
  })
  @IsOptional()
  @IsEnum(['LOW', 'MEDIUM', 'HIGH', 'URGENT'])
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

  @ApiPropertyOptional({ 
    description: 'Tenant ID (optional, will use user context if not provided)' 
  })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ 
    description: 'Hotel ID (optional, will use user context if not provided)' 
  })
  @IsOptional()
  @IsUUID()
  hotelId?: string;
}

// Send bulk notifications request DTO
export class SendBulkNotificationsDto {
  @ApiProperty({ 
    description: 'Array of recipient user IDs',
    type: [String],
    format: 'uuid'
  })
  @IsUUID('all', { each: true })
  recipientIds: string[];

  @ApiProperty({ 
    description: 'Notification title',
    example: 'System maintenance scheduled'
  })
  @IsString()
  title: string;

  @ApiProperty({ 
    description: 'Notification message content',
    example: 'System will be under maintenance from 2:00 AM to 4:00 AM'
  })
  @IsString()
  message: string;

  @ApiPropertyOptional({ 
    description: 'Notification type',
    enum: ['INFO', 'WARNING', 'ERROR', 'SUCCESS'],
    default: 'INFO'
  })
  @IsOptional()
  @IsEnum(['INFO', 'WARNING', 'ERROR', 'SUCCESS'])
  type?: 'INFO' | 'WARNING' | 'ERROR' | 'SUCCESS';

  @ApiPropertyOptional({ 
    description: 'Priority level',
    enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'],
    default: 'MEDIUM'
  })
  @IsOptional()
  @IsEnum(['LOW', 'MEDIUM', 'HIGH', 'URGENT'])
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

  @ApiPropertyOptional({ 
    description: 'Tenant ID (optional, will use user context if not provided)' 
  })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ 
    description: 'Hotel ID (optional, will use user context if not provided)' 
  })
  @IsOptional()
  @IsUUID()
  hotelId?: string;
}

// Notification event DTO (for frontend events like check-in notifications)
export class NotificationEventDto {
  @ApiPropertyOptional({ 
    description: 'Tenant ID (optional, will use user context if not provided)' 
  })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ 
    description: 'Hotel ID (optional, will use user context if not provided)' 
  })
  @IsOptional()
  @IsUUID()
  hotelId?: string;

  @ApiProperty({ 
    description: 'Event type',
    example: 'check_in_completed'
  })
  @IsString()
  type: string;

  @ApiPropertyOptional({ 
    description: 'Room number',
    example: '102'
  })
  @IsOptional()
  @IsString()
  roomNumber?: string;

  @ApiPropertyOptional({ 
    description: 'Guest name',
    example: 'John Doe'
  })
  @IsOptional()
  @IsString()
  guestName?: string;

  @ApiProperty({ 
    description: 'Notification message',
    example: 'Guest John Doe checked into room 102'
  })
  @IsString()
  message: string;

  @ApiPropertyOptional({ 
    description: 'Special requests',
    example: ''
  })
  @IsOptional()
  @IsString()
  specialRequests?: string;

  @ApiPropertyOptional({ 
    description: 'Priority level',
    enum: ['low', 'normal', 'medium', 'high', 'urgent'],
    default: 'normal'
  })
  @IsOptional()
  @IsEnum(['low', 'normal', 'medium', 'high', 'urgent'])
  priority?: 'low' | 'normal' | 'medium' | 'high' | 'urgent';

  @ApiPropertyOptional({ 
    description: 'Event creation timestamp',
    format: 'date-time'
  })
  @IsOptional()
  @IsDateString()
  createdAt?: string;

  @ApiPropertyOptional({ 
    description: 'Additional event metadata'
  })
  @IsOptional()
  metadata?: Record<string, unknown>;
}

// Send notification from template request DTO
export class SendNotificationFromTemplateDto {
  @ApiProperty({ 
    description: 'Template ID to use',
    format: 'uuid'
  })
  @IsUUID()
  templateId: string;

  @ApiProperty({ 
    description: 'Recipient user ID',
    format: 'uuid'
  })
  @IsUUID()
  recipientId: string;

  @ApiPropertyOptional({ 
    description: 'Template variables for dynamic content',
    example: { 
      guestName: 'John Doe',
      roomNumber: '101',
      checkOutTime: '11:00 AM'
    }
  })
  @IsOptional()
  variables?: Record<string, unknown>;

  @ApiPropertyOptional({ 
    description: 'Tenant ID (optional, will use user context if not provided)' 
  })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ 
    description: 'Hotel ID (optional, will use user context if not provided)' 
  })
  @IsOptional()
  @IsUUID()
  hotelId?: string;
}