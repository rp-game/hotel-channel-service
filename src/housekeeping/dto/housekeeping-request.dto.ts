import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsUUID, IsOptional, IsBoolean, IsDateString, IsEmail, IsEnum, IsArray, IsNumber, IsObject, Min, Max, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { QualityStandardItem, PhotoDataDto } from '@hotel/contracts/housekeeping/nats';

// Base Request DTO for common fields
export class BaseHousekeepingRequestDto {
  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Hotel ID' })
  @IsOptional()
  @IsUUID()
  hotelId?: string;
}

// Automation Request DTOs
export class CheckoutAutomationDto extends BaseHousekeepingRequestDto {
  @ApiProperty({ description: 'Checkout time' })
  @IsDateString()
  checkoutTime: string;

  @ApiPropertyOptional({ description: 'Automation configuration' })
  @IsOptional()
  @IsObject()
  config?: any;
}

export class CheckinAutomationDto extends BaseHousekeepingRequestDto {
  @ApiProperty({ description: 'Check-in time' })
  @IsDateString()
  checkinTime: string;

  @ApiPropertyOptional({ description: 'Automation configuration' })
  @IsOptional()
  @IsObject()
  config?: any;
}

export class TriggerAutoAssignmentDto extends BaseHousekeepingRequestDto {
  @ApiPropertyOptional({ description: 'Task IDs to auto-assign' })
  @IsOptional()
  @IsArray()
  @IsUUID(4, { each: true })
  taskIds?: string[];

  @ApiPropertyOptional({ description: 'Assignment criteria' })
  @IsOptional()
  @IsObject()
  criteria?: any;

  @ApiPropertyOptional({ description: 'Priority override' })
  @IsOptional()
  @IsEnum(['LOW', 'MEDIUM', 'HIGH', 'URGENT'])
  priorityOverride?: string;
}

export class TriggerAutoTaskCreationDto extends BaseHousekeepingRequestDto {
  @ApiPropertyOptional({ description: 'Room IDs to create tasks for' })
  @IsOptional()
  @IsArray()
  @IsUUID(4, { each: true })
  roomIds?: string[];

  @ApiPropertyOptional({ description: 'Task type to create' })
  @IsOptional()
  @IsEnum(['CLEANING', 'MAINTENANCE', 'INSPECTION', 'DEEP_CLEAN'])
  taskType?: string;

  @ApiPropertyOptional({ description: 'Scheduled date for tasks' })
  @IsOptional()
  @IsDateString()
  scheduledDate?: string;

  @ApiPropertyOptional({ description: 'Task priority' })
  @IsOptional()
  @IsEnum(['LOW', 'MEDIUM', 'HIGH', 'URGENT'])
  priority?: string;
}

export class UpdateAutomationSettingsDto extends BaseHousekeepingRequestDto {
  @ApiPropertyOptional({ description: 'Enable/disable checkout automation' })
  @IsOptional()
  @IsBoolean()
  checkoutAutomationEnabled?: boolean;

  @ApiPropertyOptional({ description: 'Enable/disable checkin automation' })
  @IsOptional()
  @IsBoolean()
  checkinAutomationEnabled?: boolean;

  @ApiPropertyOptional({ description: 'Auto-assignment rules' })
  @IsOptional()
  @IsObject()
  autoAssignmentRules?: any;

  @ApiPropertyOptional({ description: 'Task creation rules' })
  @IsOptional()
  @IsObject()
  taskCreationRules?: any;

  @ApiPropertyOptional({ description: 'Notification preferences' })
  @IsOptional()
  @IsObject()
  notificationPreferences?: any;
}

export class ToggleAutomationDto extends BaseHousekeepingRequestDto {
  @ApiProperty({ description: 'Enable or disable automation' })
  @IsBoolean()
  enabled: boolean;
}

export class ToggleAutomationRuleDto extends BaseHousekeepingRequestDto {
  @ApiProperty({ description: 'Rule key to toggle (e.g., autoAssignment, checkoutAutomation)' })
  @IsString()
  ruleKey: string;

  @ApiProperty({ description: 'Enable or disable rule' })
  @IsBoolean()
  enabled: boolean;

  @ApiPropertyOptional({ description: 'Rule configuration updates' })
  @IsOptional()
  @IsObject()
  config?: any;
}

// Task Photo Management DTOs
export class UploadTaskPhotosDto extends BaseHousekeepingRequestDto {
  @ApiProperty({
    description: 'Array of photo data',
    type: [PhotoDataDto]
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PhotoDataDto)
  photos: PhotoDataDto[];
}

export class UpdateTaskPhotoDto extends BaseHousekeepingRequestDto {
  @ApiPropertyOptional({ description: 'Photo description' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: 'Photo metadata' })
  @IsOptional()
  @IsObject()
  metadata?: any;
}

// Auto-Schedule DTOs
export class AutoScheduleTasksDto extends BaseHousekeepingRequestDto {
  @ApiProperty({ description: 'Date to schedule tasks for' })
  @IsDateString()
  date: string;

  @ApiPropertyOptional({ description: 'Specific room types to schedule' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  roomTypes?: string[];

  @ApiPropertyOptional({ description: 'Task types to auto-schedule' })
  @IsOptional()
  @IsArray()
  @IsEnum(['CLEANING', 'MAINTENANCE', 'INSPECTION', 'DEEP_CLEAN'], { each: true })
  taskTypes?: string[];

  @ApiPropertyOptional({ description: 'Scheduling preferences' })
  @IsOptional()
  @IsObject()
  preferences?: any;
}

// Quality Standards Request DTOs
export class CreateQualityStandardDto extends BaseHousekeepingRequestDto {
  @ApiProperty({ description: 'Quality standard name' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ description: 'Description of the standard' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: 'Room type this standard applies to' })
  @IsString()
  roomType: string;

  @ApiProperty({ description: 'Quality standard items', type: [QualityStandardItem] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QualityStandardItem)
  items: QualityStandardItem[];

  @ApiProperty({ description: 'Minimum passing score' })
  @IsNumber()
  @Min(0)
  passingScore: number;

  @ApiProperty({ description: 'User ID creating this standard' })
  @IsString()
  createdBy: string;

  @ApiPropertyOptional({ description: 'Standard is active' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'Additional configuration' })
  @IsOptional()
  @IsObject()
  configuration?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Effective date' })
  @IsOptional()
  @IsDateString()
  effectiveDate?: string;

  @ApiPropertyOptional({ description: 'Expiry date' })
  @IsOptional()
  @IsDateString()
  expiryDate?: string;
}

export class UpdateQualityStandardDto extends BaseHousekeepingRequestDto {
  @ApiPropertyOptional({ description: 'Quality standard name' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ description: 'Description of the standard' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: 'Room type this standard applies to' })
  @IsOptional()
  @IsString()
  roomType?: string;

  @ApiPropertyOptional({ description: 'Quality standard items', type: [QualityStandardItem] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QualityStandardItem)
  items?: QualityStandardItem[];

  @ApiPropertyOptional({ description: 'Minimum passing score' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  passingScore?: number;

  @ApiPropertyOptional({ description: 'User ID updating this standard' })
  @IsOptional()
  @IsString()
  updatedBy?: string;

  @ApiPropertyOptional({ description: 'Standard is active' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'Additional configuration' })
  @IsOptional()
  @IsObject()
  configuration?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Effective date' })
  @IsOptional()
  @IsDateString()
  effectiveDate?: string;

  @ApiPropertyOptional({ description: 'Expiry date' })
  @IsOptional()
  @IsDateString()
  expiryDate?: string;
}

// Timer Request DTOs
export class StopTaskTimerDto extends BaseHousekeepingRequestDto {
  @ApiProperty({ description: 'Staff ID who stopped the timer' })
  @IsUUID()
  staffId: string;

  @ApiPropertyOptional({ description: 'Completion notes' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ description: 'Task completion data' })
  @IsOptional()
  @IsObject()
  completionData?: any;
}

export class ReviewTimerDto extends BaseHousekeepingRequestDto {
  @ApiProperty({ description: 'ID of user reviewing the timer' })
  @IsUUID()
  reviewedBy: string;

  @ApiProperty({ description: 'Review notes' })
  @IsString()
  reviewNotes: string;

  @ApiPropertyOptional({ description: 'Review data and scores' })
  @IsOptional()
  @IsObject()
  reviewData?: any;
}

// Notification Request DTOs
export class CreateNotificationDto extends BaseHousekeepingRequestDto {
  @ApiProperty({ description: 'Recipient user ID' })
  @IsUUID()
  recipientId: string;

  @ApiProperty({ description: 'Notification title' })
  @IsString()
  title: string;

  @ApiProperty({ description: 'Notification message' })
  @IsString()
  message: string;

  @ApiPropertyOptional({ description: 'Notification type' })
  @IsOptional()
  @IsString()
  type?: string;

  @ApiPropertyOptional({ description: 'Priority level', enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] })
  @IsOptional()
  @IsEnum(['LOW', 'MEDIUM', 'HIGH', 'URGENT'])
  priority?: string;

  @ApiPropertyOptional({ description: 'Additional notification data' })
  @IsOptional()
  @IsObject()
  data?: any;

  @ApiPropertyOptional({ description: 'Send push notification' })
  @IsOptional()
  @IsBoolean()
  sendPush?: boolean;

  @ApiPropertyOptional({ description: 'Send email notification' })
  @IsOptional()
  @IsBoolean()
  sendEmail?: boolean;
}

export class SendNotificationFromTemplateDto extends BaseHousekeepingRequestDto {
  @ApiProperty({ description: 'Template ID to use' })
  @IsUUID()
  templateId: string;

  @ApiProperty({ description: 'Recipient user ID' })
  @IsUUID()
  recipientId: string;

  @ApiPropertyOptional({ description: 'Template variables to populate' })
  @IsOptional()
  @IsObject()
  templateVariables?: any;

  @ApiPropertyOptional({ description: 'Override notification priority' })
  @IsOptional()
  @IsEnum(['LOW', 'MEDIUM', 'HIGH', 'URGENT'])
  priorityOverride?: string;
}

export class SendBulkNotificationsDto extends BaseHousekeepingRequestDto {
  @ApiProperty({ description: 'List of recipient user IDs' })
  @IsArray()
  @IsUUID(4, { each: true })
  recipientIds: string[];

  @ApiProperty({ description: 'Notification title' })
  @IsString()
  title: string;

  @ApiProperty({ description: 'Notification message' })
  @IsString()
  message: string;

  @ApiPropertyOptional({ description: 'Notification type' })
  @IsOptional()
  @IsString()
  type?: string;

  @ApiPropertyOptional({ description: 'Priority level', enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] })
  @IsOptional()
  @IsEnum(['LOW', 'MEDIUM', 'HIGH', 'URGENT'])
  priority?: string;

  @ApiPropertyOptional({ description: 'Schedule delivery time' })
  @IsOptional()
  @IsDateString()
  scheduledAt?: string;
}

// Analytics Request DTOs
export class CalculateMetricDto extends BaseHousekeepingRequestDto {
  @ApiProperty({ description: 'Metric type to calculate', enum: ['PRODUCTIVITY', 'QUALITY', 'EFFICIENCY', 'SATISFACTION'] })
  @IsEnum(['PRODUCTIVITY', 'QUALITY', 'EFFICIENCY', 'SATISFACTION'])
  metricType: string;

  @ApiProperty({ description: 'Start date for metric calculation' })
  @IsDateString()
  startDate: string;

  @ApiProperty({ description: 'End date for metric calculation' })
  @IsDateString()
  endDate: string;

  @ApiPropertyOptional({ description: 'Specific entity IDs to calculate for' })
  @IsOptional()
  @IsArray()
  @IsUUID(4, { each: true })
  entityIds?: string[];

  @ApiPropertyOptional({ description: 'Metric configuration parameters' })
  @IsOptional()
  @IsObject()
  parameters?: any;
}

export class QueryMetricsDto extends BaseHousekeepingRequestDto {
  @ApiProperty({ description: 'Metric query expression' })
  @IsString()
  query: string;

  @ApiProperty({ description: 'Start timestamp for query' })
  @IsDateString()
  startTime: string;

  @ApiProperty({ description: 'End timestamp for query' })
  @IsDateString()
  endTime: string;

  @ApiPropertyOptional({ description: 'Query aggregation step' })
  @IsOptional()
  @IsString()
  step?: string;

  @ApiPropertyOptional({ description: 'Query timeout in seconds' })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(300)
  timeout?: number;
}