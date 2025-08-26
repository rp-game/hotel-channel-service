import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsEnum, IsString } from 'class-validator';

export enum ShiftStatus {
  NOT_STARTED = 'not_started',
  ACTIVE = 'active',
  BREAK = 'break',
  COMPLETED = 'completed'
}

export class MobileDashboardDto {
  @ApiProperty({ description: 'Staff information from user service' })
  staffInfo: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    role: string;
    status: string;
    avatar?: string;
    tenantId: string;
    hotelId: string;
    permissions?: string[];
  };

  @ApiProperty({ description: 'Task statistics from housekeeping service' })
  taskStats: {
    total: number;
    pending: number;
    inProgress: number;
    completed: number;
    overdue: number;
    todayCompleted: number;
    weekCompleted: number;
    averageCompletionTime?: number; // in minutes
  };

  @ApiProperty({ description: 'Hotel occupancy from booking service' })
  occupancy: {
    totalRooms: number;
    occupiedRooms: number;
    availableRooms: number;
    outOfOrderRooms: number;
    checkoutsToday: number;
    checkinsToday: number;
    occupancyRate: number; // percentage
    date: string; // ISO date
  };

  @ApiProperty({ description: 'Staff performance metrics' })
  performance: {
    tasksCompletedToday: number;
    averageTaskTime: number; // in minutes
    qualityScore?: number; // 0-100
    punctualityScore?: number; // 0-100
    period: string; // 'today', 'week', etc.
  };

  @ApiProperty({ description: 'Current shift information' })
  currentShift: {
    id?: string;
    staffId: string;
    clockInTime?: string; // ISO timestamp
    clockOutTime?: string; // ISO timestamp
    status: ShiftStatus;
    hoursWorked: number; // decimal hours
    breakTime?: number; // minutes
    tenantId: string;
    hotelId: string;
  };
}

export class QuickActionDto {
  @ApiProperty({ description: 'Action ID' })
  id: string;

  @ApiProperty({ description: 'Action title' })
  title: string;

  @ApiProperty({ description: 'Action description' })
  description: string;

  @ApiProperty({ description: 'Action icon' })
  icon: string;

  @ApiProperty({ description: 'Action endpoint URL' })
  actionUrl: string;

  @ApiProperty({ description: 'Action color/theme' })
  color: string;

  @ApiProperty({ description: 'Whether action requires confirmation' })
  requiresConfirmation: boolean;

  @ApiProperty({ description: 'Action order for display' })
  order: number;
}

export class AlertDto {
  @ApiProperty({ description: 'Alert ID' })
  id: string;

  @ApiProperty({ description: 'Alert type' })
  type: 'URGENT_TASK' | 'GUEST_COMPLAINT' | 'SYSTEM_ALERT' | 'MAINTENANCE_ISSUE';

  @ApiProperty({ description: 'Alert title' })
  title: string;

  @ApiProperty({ description: 'Alert message' })
  message: string;

  @ApiProperty({ description: 'Alert priority level' })
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

  @ApiProperty({ description: 'Alert creation time' })
  createdAt: string;

  @ApiProperty({ description: 'Related room number if applicable' })
  roomNumber?: string;

  @ApiProperty({ description: 'Action URL for alert resolution' })
  actionUrl?: string;

  @ApiProperty({ description: 'Whether alert has been acknowledged' })
  acknowledged: boolean;
}

export class ActivityDto {
  @ApiProperty({ description: 'Activity ID' })
  id: string;

  @ApiProperty({ description: 'Activity type' })
  type: 'TASK_COMPLETED' | 'CHECKOUT_PROCESSED' | 'MAINTENANCE_REPORTED' | 'GUEST_SERVICE';

  @ApiProperty({ description: 'Activity description' })
  description: string;

  @ApiProperty({ description: 'Activity timestamp' })
  timestamp: string;

  @ApiProperty({ description: 'Related room number' })
  roomNumber?: string;

  @ApiProperty({ description: 'Related guest name' })
  guestName?: string;

  @ApiProperty({ description: 'Activity status' })
  status: 'SUCCESS' | 'PENDING' | 'FAILED';

  @ApiProperty({ description: 'Activity icon' })
  icon: string;
}

export class QuickActionExecuteDto {
  @ApiProperty({ description: 'Action ID to execute' })
  actionId: string;

  @ApiProperty({ description: 'Additional parameters for action', required: false })
  @IsOptional()
  parameters?: {
    roomNumber?: string;
    guestId?: string;
    taskId?: string;
    notes?: string;
    [key: string]: any;
  };
}

export class QuickActionResponse {
  @ApiProperty({ description: 'Action execution status' })
  success: boolean;

  @ApiProperty({ description: 'Response message' })
  message: string;

  @ApiProperty({ description: 'Result data from action' })
  data?: any;

  @ApiProperty({ description: 'Next suggested action', required: false })
  nextAction?: {
    title: string;
    actionUrl: string;
    icon: string;
  };
}

export class ClockInOutDto {
  @ApiProperty({ description: 'GPS location for verification', required: false })
  @IsOptional()
  location?: {
    latitude: number;
    longitude: number;
    accuracy: number;
    timestamp: string;
  };

  @ApiProperty({ description: 'Additional notes', required: false })
  @IsOptional()
  notes?: string;

  @ApiProperty({ description: 'Clock in/out timestamp' })
  timestamp: string;

  @ApiProperty({ description: 'Device information', required: false })
  @IsOptional()
  deviceInfo?: {
    deviceId: string;
    platform: string;
    appVersion: string;
  };
}

export class QuickActionParametersDto {
  @ApiProperty({ description: 'Room number for room-specific actions', required: false })
  @IsOptional()
  roomNumber?: string;

  @ApiProperty({ description: 'Guest ID for guest-related actions', required: false })
  @IsOptional()
  guestId?: string;

  @ApiProperty({ description: 'Task ID for task-related actions', required: false })
  @IsOptional()
  taskId?: string;

  @ApiProperty({ description: 'Action notes', required: false })
  @IsOptional()
  notes?: string;

  @ApiProperty({ description: 'Priority level for actions', required: false })
  @IsOptional()
  @IsEnum(['LOW', 'MEDIUM', 'HIGH', 'URGENT'])
  priority?: string;

  @ApiProperty({ description: 'Due date for scheduled actions', required: false })
  @IsOptional()
  dueDate?: string;
}