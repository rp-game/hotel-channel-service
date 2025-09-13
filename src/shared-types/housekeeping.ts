// Shared Type Definitions for Housekeeping System
// Used across API Gateway, NATS Services, and Frontend

export enum CleaningTaskType {
  CLEANING = 'CLEANING',
  MAINTENANCE = 'MAINTENANCE',
  INSPECTION = 'INSPECTION',
  DEEP_CLEAN = 'DEEP_CLEAN'
}

export enum CleaningTaskStatus {
  PENDING = 'PENDING',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED'
}

export enum CleaningTaskPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  URGENT = 'URGENT'
}

// Base interfaces for cleaning task data
export interface AssignedStaff {
  id: string;
  fullName: string;
  avatar?: string;
}

export interface CleaningTaskBase {
  id: string;
  roomId: string;
  roomNumber?: string;
  taskType: CleaningTaskType;
  status: CleaningTaskStatus;
  priority: CleaningTaskPriority;
  description: string;
  notes?: string;
  estimatedDuration: number; // in minutes
  scheduledFor: string; // ISO datetime string
  assignedToId?: string;
  assignedStaff?: AssignedStaff;
  createdAt: string; // ISO datetime string
  updatedAt: string; // ISO datetime string
}

// Extended interface with completion details
export interface CleaningTask extends CleaningTaskBase {
  completedAt?: string; // ISO datetime string
  actualDuration?: number; // in minutes
}

// Request interfaces
export interface CreateCleaningTaskRequest {
  roomId: string;
  taskType: CleaningTaskType;
  priority: CleaningTaskPriority;
  description: string;
  estimatedDuration: number;
  scheduledFor: string;
  assignedToId?: string;
  notes?: string;
  tenantId: string;
  hotelId: string;
}

export interface UpdateCleaningTaskRequest {
  taskType?: CleaningTaskType;
  status?: CleaningTaskStatus;
  priority?: CleaningTaskPriority;
  description?: string;
  notes?: string;
  estimatedDuration?: number;
  scheduledFor?: string;
  assignedToId?: string;
  completedAt?: string;
}

// Response interfaces
export interface CleaningTaskResponse {
  success: boolean;
  data: CleaningTask;
  message?: string;
  error?: string;
}

export interface CleaningTasksListResponse {
  success: boolean;
  data: CleaningTask[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  message?: string;
  error?: string;
}

// NATS Message Interfaces
export interface CreateCleaningTaskPayload extends CreateCleaningTaskRequest {}

export interface UpdateCleaningTaskPayload {
  id: string;
  tenantId: string;
  hotelId: string;
  updates: UpdateCleaningTaskRequest;
}

export interface GetCleaningTasksPayload {
  tenantId: string;
  hotelId: string;
  page?: number;
  limit?: number;
  status?: CleaningTaskStatus;
  priority?: CleaningTaskPriority;
  assignedToId?: string;
  roomId?: string;
  taskType?: CleaningTaskType;
  dateFrom?: string;
  dateTo?: string;
}

export interface NatsResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  error?: string;
}

// Query parameters for filtering
export interface CleaningTaskFilters {
  page?: number;
  limit?: number;
  status?: CleaningTaskStatus;
  priority?: CleaningTaskPriority;
  assignedTo?: string;
  roomId?: string;
  taskType?: CleaningTaskType;
  dateFrom?: string;
  dateTo?: string;
}