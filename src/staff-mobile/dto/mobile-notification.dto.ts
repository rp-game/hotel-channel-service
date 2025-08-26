import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, IsEnum, IsBoolean, IsDateString, IsObject } from 'class-validator';

export interface NatsResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    vi: string;
    en: string;
  };
}

export enum NotificationType {
  TASK_ASSIGNMENT = 'TASK_ASSIGNMENT',
  URGENT_REQUEST = 'URGENT_REQUEST',
  SCHEDULE_CHANGE = 'SCHEDULE_CHANGE',
  SYSTEM_ALERT = 'SYSTEM_ALERT',
  TEAM_MESSAGE = 'TEAM_MESSAGE',
  CHECKOUT_REMINDER = 'CHECKOUT_REMINDER',
  MAINTENANCE_ALERT = 'MAINTENANCE_ALERT'
}

export enum NotificationPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  URGENT = 'URGENT'
}

export enum DevicePlatform {
  IOS = 'ios',
  ANDROID = 'android'
}

export class RegisterDeviceDto {
  @ApiProperty({ description: 'FCM device token' })
  @IsString()
  @IsNotEmpty()
  deviceToken: string;

  @ApiProperty({ description: 'Device platform', enum: DevicePlatform })
  @IsEnum(DevicePlatform)
  platform: DevicePlatform;

  @ApiProperty({ description: 'Device model/name', required: false })
  @IsOptional()
  @IsString()
  deviceModel?: string;

  @ApiProperty({ description: 'App version', required: false })
  @IsOptional()
  @IsString()
  appVersion?: string;

  @ApiProperty({ description: 'Device OS version', required: false })
  @IsOptional()
  @IsString()
  osVersion?: string;
}

export class MobileNotificationDto {
  @ApiProperty({ description: 'Notification ID' })
  id: string;

  @ApiProperty({ description: 'Notification type', enum: NotificationType })
  type: NotificationType;

  @ApiProperty({ description: 'Notification title' })
  title: string;

  @ApiProperty({ description: 'Notification message body' })
  body: string;

  @ApiProperty({ description: 'Notification priority', enum: NotificationPriority })
  priority: NotificationPriority;

  @ApiProperty({ description: 'Whether notification is read' })
  isRead: boolean;

  @ApiProperty({ description: 'Notification creation time' })
  createdAt: string;

  @ApiProperty({ description: 'Time when notification was read', required: false })
  readAt?: string;

  @ApiProperty({ description: 'Additional data payload', required: false })
  data?: {
    taskId?: string;
    roomNumber?: string;
    bookingId?: string;
    actionUrl?: string;
    [key: string]: any;
  };

  @ApiProperty({ description: 'Notification icon', required: false })
  icon?: string;

  @ApiProperty({ description: 'Notification image URL', required: false })
  imageUrl?: string;

  @ApiProperty({ description: 'Staff ID this notification is for' })
  staffId: string;

  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID' })
  hotelId: string;
}

export class SendNotificationDto {
  @ApiProperty({ description: 'Staff ID to send notification to (or "all" for broadcast)' })
  @IsString()
  @IsNotEmpty()
  staffId: string;

  @ApiProperty({ description: 'Notification type', enum: NotificationType })
  @IsEnum(NotificationType)
  type: NotificationType;

  @ApiProperty({ description: 'Notification title' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({ description: 'Notification message body' })
  @IsString()
  @IsNotEmpty()
  body: string;

  @ApiProperty({ description: 'Notification priority', enum: NotificationPriority })
  @IsEnum(NotificationPriority)
  priority: NotificationPriority;

  @ApiProperty({ description: 'Additional data payload', required: false })
  @IsOptional()
  @IsObject()
  data?: {
    taskId?: string;
    roomNumber?: string;
    bookingId?: string;
    actionUrl?: string;
    [key: string]: any;
  };

  @ApiProperty({ description: 'Notification icon', required: false })
  @IsOptional()
  @IsString()
  icon?: string;

  @ApiProperty({ description: 'Notification image URL', required: false })
  @IsOptional()
  @IsString()
  imageUrl?: string;

  @ApiProperty({ description: 'Schedule notification for later', required: false })
  @IsOptional()
  @IsDateString()
  scheduleFor?: string;
}

export class MarkNotificationReadDto {
  @ApiProperty({ description: 'Notification IDs to mark as read' })
  @IsString({ each: true })
  notificationIds: string[];
}

export class NotificationListResponse {
  @ApiProperty({ description: 'List of notifications' })
  notifications: MobileNotificationDto[];

  @ApiProperty({ description: 'Total count of notifications' })
  total: number;

  @ApiProperty({ description: 'Count of unread notifications' })
  unreadCount: number;

  @ApiProperty({ description: 'Current page' })
  page: number;

  @ApiProperty({ description: 'Items per page' })
  limit: number;
}

export class NotificationSettingsDto {
  @ApiProperty({ description: 'Enable push notifications' })
  @IsBoolean()
  pushEnabled: boolean;

  @ApiProperty({ description: 'Enable email notifications' })
  @IsBoolean()
  emailEnabled: boolean;

  @ApiProperty({ description: 'Enable SMS notifications' })
  @IsBoolean()
  smsEnabled: boolean;

  @ApiProperty({ description: 'Task assignment notifications' })
  @IsBoolean()
  taskAssignments: boolean;

  @ApiProperty({ description: 'Urgent request notifications' })
  @IsBoolean()
  urgentRequests: boolean;

  @ApiProperty({ description: 'Schedule change notifications' })
  @IsBoolean()
  scheduleChanges: boolean;

  @ApiProperty({ description: 'System alert notifications' })
  @IsBoolean()
  systemAlerts: boolean;

  @ApiProperty({ description: 'Team message notifications' })
  @IsBoolean()
  teamMessages: boolean;

  @ApiProperty({ description: 'Checkout reminder notifications' })
  @IsBoolean()
  checkoutReminders: boolean;

  @ApiProperty({ description: 'Maintenance alert notifications' })
  @IsBoolean()
  maintenanceAlerts: boolean;

  @ApiProperty({ description: 'Notification sound enabled' })
  @IsBoolean()
  soundEnabled: boolean;

  @ApiProperty({ description: 'Notification vibration enabled' })
  @IsBoolean()
  vibrationEnabled: boolean;

  @ApiProperty({ description: 'Quiet hours start time (24h format)', required: false })
  @IsOptional()
  @IsString()
  quietHoursStart?: string;

  @ApiProperty({ description: 'Quiet hours end time (24h format)', required: false })
  @IsOptional()
  @IsString()
  quietHoursEnd?: string;
}

export class DeviceRegistrationResponse {
  @ApiProperty({ description: 'Device registration status' })
  success: boolean;

  @ApiProperty({ description: 'Device registration ID' })
  deviceId: string;

  @ApiProperty({ description: 'Response message' })
  message: string;

  @ApiProperty({ description: 'Registration timestamp' })
  registeredAt: string;
}