import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, IsArray, IsNumber, IsBoolean, IsEnum } from 'class-validator';

export enum TaskStatus {
  PENDING = 'PENDING',
  ASSIGNED = 'ASSIGNED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  VERIFIED = 'VERIFIED',
  REJECTED = 'REJECTED',
  OVERDUE = 'OVERDUE'
}

export enum TaskType {
  REGULAR = 'REGULAR',
  REGULAR_CLEANING = 'REGULAR_CLEANING',
  DEEP_CLEANING = 'DEEP_CLEANING',
  CHECKOUT_CLEANING = 'CHECKOUT_CLEANING',
  CHECKOUT_CLEAN = 'CHECKOUT_CLEAN',
  MAINTENANCE_CLEAN = 'MAINTENANCE_CLEAN',
  MAINTENANCE = 'MAINTENANCE',
  INSPECTION = 'INSPECTION',
  TURNOVER = 'TURNOVER'
}

export enum TaskPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  URGENT = 'URGENT'
}

export class MobileTaskDto {
  // Base entity fields
  @ApiProperty({ description: 'Task ID (UUID)' })
  id: string;

  @ApiProperty({ description: 'Tenant ID (UUID)' })
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID (UUID)' })
  hotelId: string;

  @ApiProperty({ description: 'Creation timestamp' })
  createdAt: string;

  @ApiProperty({ description: 'Last update timestamp' })
  updatedAt: string;

  @ApiProperty({ description: 'Deletion timestamp (soft delete)', required: false })
  deletedAt?: string;

  // CleaningTask specific fields
  @ApiProperty({ description: 'Room ID (UUID)' })
  roomId: string;

  @ApiProperty({ description: 'Assigned staff ID (UUID)', required: false })
  assignedToId?: string;

  @ApiProperty({ description: 'Task type', enum: TaskType })
  taskType: TaskType;

  @ApiProperty({ description: 'Task status', enum: TaskStatus })
  status: TaskStatus;

  @ApiProperty({ description: 'Task priority', enum: TaskPriority })
  priority: TaskPriority;

  @ApiProperty({ description: 'Task instructions', required: false })
  instructions?: string;

  @ApiProperty({ description: 'Scheduled date (YYYY-MM-DD)' })
  scheduledDate: string;

  @ApiProperty({ description: 'Scheduled start time', required: false })
  scheduledFor?: string;

  @ApiProperty({ description: 'Task deadline', required: false })
  deadline?: string;

  @ApiProperty({ description: 'Completion timestamp', required: false })
  completedAt?: string;

  @ApiProperty({ description: 'Verified by staff ID/name', required: false })
  verifiedBy?: string;

  @ApiProperty({ description: 'Verification timestamp', required: false })
  verifiedAt?: string;

  @ApiProperty({ description: 'Whether created by automation' })
  isAutomated: boolean;

  @ApiProperty({ description: 'Whether triggered by events' })
  eventTriggered: boolean;

  @ApiProperty({ description: 'Task description', required: false })
  description?: string;

  @ApiProperty({ description: 'Task notes', required: false })
  notes?: string;

  @ApiProperty({ description: 'Estimated duration in minutes' })
  estimatedDuration: number;

  // Enriched fields from NATS controller
  @ApiProperty({ description: 'Assigned staff info', required: false })
  assignedTo?: {
    id: string;
    fullName: string;
  } | null;

  @ApiProperty({ description: 'Room number (extracted from roomId)', required: false })
  roomNumber?: string;

  @ApiProperty({ description: 'Full staff details for backward compatibility', required: false })
  assignedToDetails?: any;
}

export class QuickCompleteTaskDto {
  @ApiProperty({ description: 'Task completion notes', required: false })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiProperty({ description: 'Completion photos', required: false })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  photos?: string[];

  @ApiProperty({ description: 'Task completion status' })
  @IsEnum(TaskStatus)
  status: TaskStatus;

  @ApiProperty({ description: 'GPS location for completion verification', required: false })
  @IsOptional()
  location?: {
    latitude: number;
    longitude: number;
    accuracy: number;
  };
}

export class MobileTaskUpdateDto {
  @ApiProperty({ description: 'Task status', required: false })
  @IsOptional()
  @IsEnum(TaskStatus)
  status?: TaskStatus;

  @ApiProperty({ description: 'Progress percentage (0-100)', required: false })
  @IsOptional()
  @IsNumber()
  progress?: number;

  @ApiProperty({ description: 'Update notes', required: false })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiProperty({ description: 'Photos for this update', required: false })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  photos?: string[];

  @ApiProperty({ description: 'Request help flag', required: false })
  @IsOptional()
  @IsBoolean()
  requestHelp?: boolean;

  @ApiProperty({ description: 'Time spent on task in minutes', required: false })
  @IsOptional()
  @IsNumber()
  timeSpent?: number;
}

export class MobileTaskListResponse {
  @ApiProperty({ description: 'List of tasks' })
  data: MobileTaskDto[];

  @ApiProperty({ description: 'Total count of tasks' })
  total: number;

  @ApiProperty({ description: 'Current page' })
  page: number;

  @ApiProperty({ description: 'Items per page' })
  limit: number;

  @ApiProperty({ description: 'Has next page' })
  hasNext: boolean;

  @ApiProperty({ description: 'Has previous page' })
  hasPrev: boolean;

  @ApiProperty({ description: 'Task summary statistics', required: false })
  summary?: {
    pending: number;
    inProgress: number;
    completed: number;
    overdue: number;
  };
}