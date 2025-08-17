import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsEmail, IsOptional, IsEnum, IsDateString, IsNumber, IsBoolean, MinLength, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

// ==================== CHANGE PASSWORD DTOs ====================

export class ChangePasswordDto {
  @ApiProperty({ description: 'Current password' })
  @IsString()
  @MinLength(1)
  currentPassword: string;

  @ApiProperty({ description: 'New password' })
  @IsString()
  @MinLength(8)
  newPassword: string;
}

export class ChangePasswordResponseDto {
  @ApiProperty({ description: 'Success message' })
  success: boolean;

  @ApiProperty({ description: 'Response message' })
  message: string;
}

// ==================== AVATAR UPLOAD DTOs ====================

export class AvatarUploadResponseDto {
  @ApiProperty({ description: 'Success status' })
  success: boolean;

  @ApiProperty({ description: 'Uploaded avatar URL' })
  avatarUrl: string;

  @ApiProperty({ description: 'Response message' })
  message: string;
}

// ==================== WORK SCHEDULE DTOs ====================

export enum ShiftType {
  MORNING = 'MORNING',
  AFTERNOON = 'AFTERNOON',
  NIGHT = 'NIGHT',
  FULL_DAY = 'FULL_DAY'
}

export enum ShiftStatus {
  SCHEDULED = 'SCHEDULED',
  CONFIRMED = 'CONFIRMED',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED'
}

export class ShiftScheduleDto {
  @ApiProperty({ description: 'Schedule ID' })
  id: string;

  @ApiProperty({ description: 'Schedule date', example: '2025-08-17' })
  @IsDateString()
  date: string;

  @ApiProperty({ description: 'Start time', example: '08:00' })
  @IsString()
  startTime: string;

  @ApiProperty({ description: 'End time', example: '16:00' })
  @IsString()
  endTime: string;

  @ApiProperty({ description: 'Shift type', enum: ShiftType })
  @IsEnum(ShiftType)
  shiftType: ShiftType;

  @ApiProperty({ description: 'Department' })
  @IsString()
  department: string;

  @ApiProperty({ description: 'Location' })
  @IsString()
  location: string;

  @ApiProperty({ description: 'Shift status', enum: ShiftStatus })
  @IsEnum(ShiftStatus)
  status: ShiftStatus;

  @ApiProperty({ description: 'Additional notes', required: false })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class StaffScheduleRequestDto {
  @ApiProperty({ description: 'Start date for schedule query', example: '2025-08-17' })
  @IsDateString()
  startDate: string;

  @ApiProperty({ description: 'End date for schedule query', example: '2025-08-23' })
  @IsDateString()
  endDate: string;
}

export class StaffScheduleResponseDto {
  @ApiProperty({ description: 'List of shift schedules', type: [ShiftScheduleDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ShiftScheduleDto)
  schedules: ShiftScheduleDto[];

  @ApiProperty({ description: 'Total schedules count' })
  @IsNumber()
  total: number;
}

// ==================== PERFORMANCE DTOs ====================

export class PerformanceMetricsDto {
  @ApiProperty({ description: 'Time period', example: 'current_month' })
  @IsString()
  period: string;

  @ApiProperty({ description: 'Tasks completed count' })
  @IsNumber()
  tasksCompleted: number;

  @ApiProperty({ description: 'Tasks assigned count' })
  @IsNumber()
  tasksAssigned: number;

  @ApiProperty({ description: 'Average completion time in minutes' })
  @IsNumber()
  averageCompletionTime: number;

  @ApiProperty({ description: 'Customer rating out of 5' })
  @IsNumber()
  customerRating: number;

  @ApiProperty({ description: 'Punctuality score percentage' })
  @IsNumber()
  punctualityScore: number;

  @ApiProperty({ description: 'Teamwork score percentage' })
  @IsNumber()
  teamworkScore: number;

  @ApiProperty({ description: 'Overall performance score' })
  @IsNumber()
  overallScore: number;
}

export enum AchievementCategory {
  EFFICIENCY = 'EFFICIENCY',
  QUALITY = 'QUALITY',
  TEAMWORK = 'TEAMWORK',
  PUNCTUALITY = 'PUNCTUALITY'
}

export class AchievementDto {
  @ApiProperty({ description: 'Achievement ID' })
  @IsString()
  id: string;

  @ApiProperty({ description: 'Achievement title' })
  @IsString()
  title: string;

  @ApiProperty({ description: 'Achievement description' })
  @IsString()
  description: string;

  @ApiProperty({ description: 'Date earned' })
  @IsDateString()
  dateEarned: string;

  @ApiProperty({ description: 'Achievement icon' })
  @IsString()
  icon: string;

  @ApiProperty({ description: 'Achievement category', enum: AchievementCategory })
  @IsEnum(AchievementCategory)
  category: AchievementCategory;
}

export class PerformanceRankDto {
  @ApiProperty({ description: 'Current rank position' })
  @IsNumber()
  position: number;

  @ApiProperty({ description: 'Total staff count' })
  @IsNumber()
  totalStaff: number;

  @ApiProperty({ description: 'Department name' })
  @IsString()
  department: string;
}

export class PerformanceDataDto {
  @ApiProperty({ description: 'Current month metrics', type: PerformanceMetricsDto })
  @ValidateNested()
  @Type(() => PerformanceMetricsDto)
  currentMonth: PerformanceMetricsDto;

  @ApiProperty({ description: 'Last month metrics', type: PerformanceMetricsDto })
  @ValidateNested()
  @Type(() => PerformanceMetricsDto)
  lastMonth: PerformanceMetricsDto;

  @ApiProperty({ description: 'Last 3 months metrics', type: PerformanceMetricsDto })
  @ValidateNested()
  @Type(() => PerformanceMetricsDto)
  last3Months: PerformanceMetricsDto;

  @ApiProperty({ description: 'Recent achievements', type: [AchievementDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AchievementDto)
  achievements: AchievementDto[];

  @ApiProperty({ description: 'Staff rank information', type: PerformanceRankDto })
  @ValidateNested()
  @Type(() => PerformanceRankDto)
  rank: PerformanceRankDto;
}

// ==================== FEEDBACK DTOs ====================

export enum FeedbackType {
  BUG = 'BUG',
  FEATURE = 'FEATURE',
  IMPROVEMENT = 'IMPROVEMENT',
  GENERAL = 'GENERAL'
}

export enum FeedbackPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH'
}

export class FeedbackDto {
  @ApiProperty({ description: 'Feedback type', enum: FeedbackType })
  @IsEnum(FeedbackType)
  type: FeedbackType;

  @ApiProperty({ description: 'Feedback subject' })
  @IsString()
  @MinLength(5)
  subject: string;

  @ApiProperty({ description: 'Detailed description' })
  @IsString()
  @MinLength(10)
  description: string;

  @ApiProperty({ description: 'Priority level', enum: FeedbackPriority })
  @IsEnum(FeedbackPriority)
  priority: FeedbackPriority;

  @ApiProperty({ description: 'Contact email' })
  @IsEmail()
  contactEmail: string;

  @ApiProperty({ description: 'User agent/platform' })
  @IsString()
  userAgent: string;

  @ApiProperty({ description: 'App version' })
  @IsString()
  appVersion: string;
}

export class FeedbackResponseDto {
  @ApiProperty({ description: 'Success status' })
  success: boolean;

  @ApiProperty({ description: 'Feedback ID' })
  feedbackId: string;

  @ApiProperty({ description: 'Response message' })
  message: string;
}

// ==================== NOTIFICATION DTOs ====================

export class MarkAllNotificationsReadDto {
  @ApiProperty({ description: 'Mark all as read timestamp' })
  @IsOptional()
  @IsDateString()
  timestamp?: string;
}

export class MarkAllNotificationsResponseDto {
  @ApiProperty({ description: 'Success status' })
  success: boolean;

  @ApiProperty({ description: 'Number of notifications marked as read' })
  markedCount: number;

  @ApiProperty({ description: 'Response message' })
  message: string;
}

export class UnregisterDeviceDto {
  @ApiProperty({ description: 'Device token to unregister' })
  @IsString()
  deviceToken: string;
}

export class UnregisterDeviceResponseDto {
  @ApiProperty({ description: 'Success status' })
  success: boolean;

  @ApiProperty({ description: 'Response message' })
  message: string;
}

// ==================== QUICK COMPLETE TASK DTO ====================

export class QuickCompleteTaskDto {
  @ApiProperty({ description: 'Completion notes', required: false })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiProperty({ description: 'Task quality rating 1-5', required: false })
  @IsOptional()
  @IsNumber()
  qualityRating?: number;

  @ApiProperty({ description: 'Completion photos', required: false })
  @IsOptional()
  @IsArray()
  photos?: string[];

  @ApiProperty({ description: 'Completion timestamp' })
  @IsOptional()
  @IsDateString()
  completedAt?: string;
}

export class QuickCompleteTaskResponseDto {
  @ApiProperty({ description: 'Success status' })
  success: boolean;

  @ApiProperty({ description: 'Completed task ID' })
  taskId: string;

  @ApiProperty({ description: 'Completion timestamp' })
  completedAt: string;

  @ApiProperty({ description: 'Response message' })
  message: string;
}