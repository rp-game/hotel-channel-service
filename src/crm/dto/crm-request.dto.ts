import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsUUID,
  IsOptional,
  IsBoolean,
  IsDateString,
  IsEmail,
  IsEnum,
  IsArray,
  IsNumber,
  IsObject,
  Min,
  Max,
  ValidateNested,
  IsDecimal,
  IsPositive,
  Matches,
  Length,
} from 'class-validator';
import { Type } from 'class-transformer';
import { CampaignType, CampaignStatus } from '@hotel/contracts/crm/nats';

// Marketing DTOs
export class CreateEmailCampaignDto {
  @ApiProperty({ description: 'Campaign name' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ description: 'Campaign description' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: 'Email subject line' })
  @IsString()
  subject: string;

  @ApiProperty({ description: 'Email content/template' })
  @IsString()
  content: string;

  @ApiPropertyOptional({ description: 'Template ID reference - must be valid UUID if provided' })
  @IsOptional()
  @IsUUID()
  templateId?: string;

  @ApiPropertyOptional({ description: 'Target customer segment ID' })
  @IsOptional()
  @IsUUID()
  targetSegmentId?: string;

  @ApiPropertyOptional({ description: 'Target customer IDs', type: [String] })
  @IsOptional()
  @IsArray()
  @IsUUID(4, { each: true })
  targetCustomerIds?: string[];

  @ApiPropertyOptional({ description: 'Scheduled send time' })
  @IsOptional()
  @IsDateString()
  scheduledAt?: string;

  @ApiPropertyOptional({ description: 'Campaign status', enum: ['DRAFT', 'SCHEDULED', 'SENT'] })
  @IsOptional()
  @IsEnum(['DRAFT', 'SCHEDULED', 'SENT'])
  status?: string;

  @ApiPropertyOptional({ description: 'Sender email' })
  @IsOptional()
  @IsEmail()
  senderEmail?: string;

  @ApiPropertyOptional({ description: 'Sender name' })
  @IsOptional()
  @IsString()
  senderName?: string;
}

export class EmailCampaignDto extends CreateEmailCampaignDto {
  @ApiProperty({ description: 'Campaign ID' })
  @IsString()
  id: string;
}
export class CreateSMSCampaignDto {
  @ApiProperty({ description: 'Campaign name' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ description: 'Campaign description' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: 'SMS message content' })
  @IsString()
  message: string;

  @ApiPropertyOptional({ description: 'Target customer segment ID' })
  @IsOptional()
  @IsUUID()
  targetSegmentId?: string;

  @ApiPropertyOptional({ description: 'Target customer IDs', type: [String] })
  @IsOptional()
  @IsArray()
  @IsUUID(4, { each: true })
  targetCustomerIds?: string[];

  @ApiPropertyOptional({ description: 'Scheduled send time' })
  @IsOptional()
  @IsDateString()
  scheduledAt?: string;

  @ApiPropertyOptional({ description: 'Campaign status', enum: ['DRAFT', 'SCHEDULED', 'SENT'] })
  @IsOptional()
  @IsEnum(['DRAFT', 'SCHEDULED', 'SENT'])
  status?: string;
}

export class CreateAutomationRuleDto {
  @ApiProperty({ description: 'Rule name' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ description: 'Rule description' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: 'Rule type', enum: ['WELCOME', 'BIRTHDAY', 'ANNIVERSARY', 'INACTIVITY', 'LOYALTY'] })
  @IsEnum(['WELCOME', 'BIRTHDAY', 'ANNIVERSARY', 'INACTIVITY', 'LOYALTY'])
  ruleType: string;

  @ApiProperty({ description: 'Trigger conditions' })
  @IsObject()
  triggerConditions: any;

  @ApiProperty({ description: 'Actions to execute' })
  @IsObject()
  actions: any;

  @ApiPropertyOptional({ description: 'Whether the rule is active', default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'Rule priority (1-10)', minimum: 1, maximum: 10 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(10)
  priority?: number;
}

// Feedback DTOs
export class RespondToFeedbackDto {
  @ApiProperty({ description: 'Response message to the feedback' })
  @IsString()
  response: string;

  @ApiPropertyOptional({ description: 'Staff member ID responding' })
  @IsOptional()
  @IsUUID()
  respondedBy?: string;

  @ApiPropertyOptional({ description: 'Response date' })
  @IsOptional()
  @IsDateString()
  responseDate?: string;

  @ApiPropertyOptional({ description: 'Internal notes' })
  @IsOptional()
  @IsString()
  internalNotes?: string;

  @ApiPropertyOptional({ description: 'Follow-up required flag' })
  @IsOptional()
  @IsBoolean()
  followUpRequired?: boolean;
}

// Segmentation DTOs
export class CreateCustomerSegmentDto {
  @ApiProperty({ description: 'Segment name' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ description: 'Segment description' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: 'Segmentation criteria' })
  @IsObject()
  criteria: any;

  @ApiPropertyOptional({ description: 'Whether the segment is active', default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'Auto-update flag' })
  @IsOptional()
  @IsBoolean()
  autoUpdate?: boolean;

  @ApiPropertyOptional({ description: 'Update frequency in hours' })
  @IsOptional()
  @IsNumber()
  @Min(1)
  updateFrequencyHours?: number;

  @ApiPropertyOptional({ description: 'Tags for segment', type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];
}

export class UpdateCustomerSegmentDto {
  @ApiPropertyOptional({ description: 'Segment name' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ description: 'Segment description' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: 'Segmentation criteria' })
  @IsOptional()
  @IsObject()
  criteria?: any;

  @ApiPropertyOptional({ description: 'Whether the segment is active' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'Auto-update flag' })
  @IsOptional()
  @IsBoolean()
  autoUpdate?: boolean;

  @ApiPropertyOptional({ description: 'Update frequency in hours' })
  @IsOptional()
  @IsNumber()
  @Min(1)
  updateFrequencyHours?: number;

  @ApiPropertyOptional({ description: 'Tags for segment', type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];
}

// Campaign Rules DTO
export class CampaignRulesDto {
  @ApiPropertyOptional({ description: 'Points multiplier' })
  @IsOptional()
  @IsNumber()
  multiplier?: number;

  @ApiPropertyOptional({ description: 'Bonus points' })
  @IsOptional()
  @IsNumber()
  bonus_points?: number;

  @ApiPropertyOptional({ description: 'Minimum spend threshold' })
  @IsOptional()
  @IsNumber()
  min_spend?: number;

  @ApiPropertyOptional({ description: 'Maximum bonus' })
  @IsOptional()
  @IsNumber()
  max_bonus?: number;

  @ApiPropertyOptional({ description: 'Eligible tier IDs' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  eligible_tiers?: string[];

  @ApiPropertyOptional({ description: 'Eligible service types' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  eligible_services?: string[];

  @ApiPropertyOptional({ description: 'Maximum uses per customer' })
  @IsOptional()
  @IsNumber()
  max_uses_per_customer?: number;

  @ApiPropertyOptional({ description: 'Total budget' })
  @IsOptional()
  @IsNumber()
  total_budget?: number;
}

// Campaign Conditions DTO
export class CampaignConditionsDto {
  @ApiPropertyOptional({ description: 'Target customer segments', type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  customer_segments?: string[];

  @ApiPropertyOptional({ description: 'Target booking types', type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  booking_types?: string[];

  @ApiPropertyOptional({ description: 'Target room categories', type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  room_categories?: string[];

  @ApiPropertyOptional({ description: 'Minimum nights requirement' })
  @IsOptional()
  @IsNumber()
  minimum_nights?: number;

  @ApiPropertyOptional({ description: 'Advance booking days requirement' })
  @IsOptional()
  @IsNumber()
  advance_booking_days?: number;

  @ApiPropertyOptional({ description: 'Exclude corporate bookings' })
  @IsOptional()
  @IsBoolean()
  exclude_corporate?: boolean;
}

// Loyalty Campaign DTOs
export class CreateLoyaltyCampaignDto {
  @ApiProperty({ description: 'Campaign name' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ description: 'Campaign description' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: 'Campaign type', enum: CampaignType })
  @IsEnum(CampaignType)
  campaignType: CampaignType;

  @ApiProperty({ description: 'Start date' })
  @IsDateString()
  startDate: string;

  @ApiProperty({ description: 'End date' })
  @IsDateString()
  endDate: string;

  @ApiProperty({ description: 'Campaign rules and mechanics' })
  @ValidateNested()
  @Type(() => CampaignRulesDto)
  rules: CampaignRulesDto;

  @ApiPropertyOptional({ description: 'Campaign conditions and targeting' })
  @IsOptional()
  @ValidateNested()
  @Type(() => CampaignConditionsDto)
  conditions?: CampaignConditionsDto;

  @ApiPropertyOptional({ description: 'Target loyalty program ID' })
  @IsOptional()
  @IsUUID()
  targetProgramId?: string;

  @ApiPropertyOptional({ description: 'Target tier IDs', type: [String] })
  @IsOptional()
  @IsArray()
  @IsUUID(4, { each: true })
  targetTierIds?: string[];

  @ApiPropertyOptional({ description: 'Campaign budget' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  budget?: number;

  @ApiPropertyOptional({ description: 'Auto-apply when conditions are met' })
  @IsOptional()
  @IsBoolean()
  isAutoApply?: boolean;

  @ApiPropertyOptional({ description: 'Promotion code for the campaign' })
  @IsOptional()
  @IsString()
  promotionCode?: string;
}

export class UpdateLoyaltyCampaignDto {
  @ApiPropertyOptional({ description: 'Campaign name' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ description: 'Campaign description' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    description: 'Campaign type',
    enum: CampaignType,
  })
  @IsOptional()
  @IsEnum(CampaignType)
  campaignType?: CampaignType;

  @ApiPropertyOptional({
    description: 'Campaign status',
    enum: CampaignStatus,
  })
  @IsOptional()
  @IsEnum(CampaignStatus)
  status?: CampaignStatus;

  @ApiPropertyOptional({ description: 'Start date' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Campaign rules and mechanics' })
  @IsOptional()
  @ValidateNested()
  @Type(() => CampaignRulesDto)
  rules?: CampaignRulesDto;

  @ApiPropertyOptional({ description: 'Campaign conditions and targeting' })
  @IsOptional()
  @ValidateNested()
  @Type(() => CampaignConditionsDto)
  conditions?: CampaignConditionsDto;

  @ApiPropertyOptional({ description: 'Target loyalty program ID' })
  @IsOptional()
  @IsUUID()
  targetProgramId?: string;

  @ApiPropertyOptional({ description: 'Target tier IDs', type: [String] })
  @IsOptional()
  @IsArray()
  @IsUUID(4, { each: true })
  targetTierIds?: string[];

  @ApiPropertyOptional({ description: 'Campaign budget' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  budget?: number;

  @ApiPropertyOptional({ description: 'Auto-apply when conditions are met' })
  @IsOptional()
  @IsBoolean()
  isAutoApply?: boolean;
}

export class ApplyCampaignDto {
  @ApiProperty({ description: 'Member ID', format: 'uuid' })
  @IsUUID()
  memberId: string;

  @ApiProperty({ description: 'Transaction amount in VND', minimum: 0 })
  @IsNumber()
  @Min(0)
  transactionAmount: number;
}

// Points Expiration DTOs
export class SendPointsExpirationNotificationDto {
  @ApiPropertyOptional({ description: 'Days before expiration to send notification', minimum: 1, default: 30 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  daysBefore?: number;

  @ApiPropertyOptional({ description: 'Notification type', enum: ['EMAIL', 'SMS', 'PUSH', 'ALL'], default: 'EMAIL' })
  @IsOptional()
  @IsEnum(['EMAIL', 'SMS', 'PUSH', 'ALL'])
  notificationType?: string;

  @ApiPropertyOptional({ description: 'Custom message template' })
  @IsOptional()
  @IsString()
  customMessage?: string;

  @ApiPropertyOptional({ description: 'Target specific member IDs', type: [String] })
  @IsOptional()
  @IsArray()
  @IsUUID(4, { each: true })
  targetMemberIds?: string[];

  @ApiPropertyOptional({ description: 'Target specific program ID' })
  @IsOptional()
  @IsUUID()
  programId?: string;

  @ApiPropertyOptional({ description: 'Minimum points threshold to trigger notification' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  minPointsThreshold?: number;
}

// Guest Preferences DTOs
export class SaveGuestPreferencesDto {
  @ApiProperty({ description: 'Tenant ID' })
  @IsUUID()
  tenantId: string;

  @ApiProperty({ description: 'Guest email address' })
  @IsEmail()
  email: string;

  @ApiPropertyOptional({ description: 'Guest preferences data' })
  @IsOptional()
  @IsObject()
  preferences?: any;

  @ApiPropertyOptional({ description: 'Room preferences' })
  @IsOptional()
  @IsObject()
  roomPreferences?: any;

  @ApiPropertyOptional({ description: 'Service preferences' })
  @IsOptional()
  @IsObject()
  servicePreferences?: any;

  @ApiPropertyOptional({ description: 'Dietary restrictions' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  dietaryRestrictions?: string[];

  @ApiPropertyOptional({ description: 'Special occasions' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  specialOccasions?: string[];

  @ApiPropertyOptional({ description: 'Communication preferences' })
  @IsOptional()
  @IsObject()
  communicationPreferences?: any;

  @ApiPropertyOptional({ description: 'Accessibility requirements' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  accessibilityRequirements?: string[];
}

// Customer Stats Update DTO
export class UpdateCustomerStatsRequestDto {
  @ApiProperty({ 
    description: 'Booking amount to add to customer total spent (decimal as string)',
    example: '2500000.50',
    type: 'string'
  })
  @IsString()
  @Matches(/^\d+(\.\d{1,2})?$/, {
    message: 'Booking amount must be a valid decimal number with up to 2 decimal places'
  })
  @IsPositive({ message: 'Booking amount must be positive' })
  bookingAmount: string;

  @ApiPropertyOptional({ 
    description: 'Last booking date (ISO date string)',
    example: '2024-09-09T10:30:00.000Z',
    type: 'string'
  })
  @IsOptional()
  @IsDateString({}, { message: 'Last booking date must be a valid ISO date string' })
  lastBookingDate?: string;

  @ApiPropertyOptional({ 
    description: 'Reason for stats update (for audit purposes)',
    example: 'Manual adjustment after booking completion',
    maxLength: 500
  })
  @IsOptional()
  @IsString()
  @Length(1, 500, { message: 'Reason must be between 1 and 500 characters' })
  reason?: string;

  @ApiPropertyOptional({ 
    description: 'Additional notes for the stats update',
    example: 'Booking #12345 - Premium suite upgrade included',
    maxLength: 1000
  })
  @IsOptional()
  @IsString()
  @Length(1, 1000, { message: 'Notes must be between 1 and 1000 characters' })
  notes?: string;
}

// Customer Interactions Query DTO
export class GetCustomerInteractionsQueryDto {
  @ApiPropertyOptional({
    description: 'Filter by interaction type',
    enum: ['email', 'phone', 'chat', 'meeting', 'booking', 'complaint', 'feedback'],
    example: 'email'
  })
  @IsOptional()
  @IsEnum(['email', 'phone', 'chat', 'meeting', 'booking', 'complaint', 'feedback'], {
    message: 'Type must be one of: email, phone, chat, meeting, booking, complaint, feedback'
  })
  type?: string;

  @ApiPropertyOptional({
    description: 'Filter by resolution status',
    enum: ['open', 'in_progress', 'resolved', 'closed'],
    example: 'open'
  })
  @IsOptional()
  @IsEnum(['open', 'in_progress', 'resolved', 'closed'], {
    message: 'Status must be one of: open, in_progress, resolved, closed'
  })
  status?: string;

  @ApiPropertyOptional({
    description: 'Filter by priority level',
    enum: ['low', 'medium', 'high', 'urgent'],
    example: 'high'
  })
  @IsOptional()
  @IsEnum(['low', 'medium', 'high', 'urgent'], {
    message: 'Priority must be one of: low, medium, high, urgent'
  })
  priority?: string;

  @ApiPropertyOptional({
    description: 'Filter by assigned staff member ID',
    example: 'staff-uuid-123'
  })
  @IsOptional()
  @IsUUID(4, { message: 'AssignedTo must be a valid UUID' })
  assignedTo?: string;

  @ApiPropertyOptional({
    description: 'Start date for filtering interactions (ISO date string)',
    example: '2024-01-01T00:00:00.000Z'
  })
  @IsOptional()
  @IsDateString({}, { message: 'Start date must be a valid ISO date string' })
  startDate?: string;

  @ApiPropertyOptional({
    description: 'End date for filtering interactions (ISO date string)',
    example: '2024-12-31T23:59:59.999Z'
  })
  @IsOptional()
  @IsDateString({}, { message: 'End date must be a valid ISO date string' })
  endDate?: string;

  @ApiPropertyOptional({
    description: 'Page number for pagination',
    example: 1,
    minimum: 1
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: 'Page must be a number' })
  @Min(1, { message: 'Page must be at least 1' })
  page?: number = 1;

  @ApiPropertyOptional({
    description: 'Number of items per page',
    example: 10,
    minimum: 1,
    maximum: 100
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: 'Limit must be a number' })
  @Min(1, { message: 'Limit must be at least 1' })
  @Max(100, { message: 'Limit must be at most 100' })
  limit?: number = 10;

  @ApiPropertyOptional({
    description: 'Sort field for ordering results',
    enum: ['createdAt', 'updatedAt', 'interactionDate', 'priority'],
    example: 'createdAt'
  })
  @IsOptional()
  @IsEnum(['createdAt', 'updatedAt', 'interactionDate', 'priority'], {
    message: 'Sort field must be one of: createdAt, updatedAt, interactionDate, priority'
  })
  sortBy?: string = 'createdAt';

  @ApiPropertyOptional({
    description: 'Sort order',
    enum: ['ASC', 'DESC'],
    example: 'DESC'
  })
  @IsOptional()
  @IsEnum(['ASC', 'DESC'], { message: 'Sort order must be ASC or DESC' })
  sortOrder?: string = 'DESC';
}

// Customer Preferences DTOs
export class SaveCustomerPreferenceDto {
  @ApiProperty({ description: 'Tenant ID' })
  @IsUUID()
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID' })
  @IsUUID()
  hotelId: string;

  @ApiProperty({ description: 'Customer ID' })
  @IsUUID()
  customerId: string;

  @ApiProperty({ description: 'Preference type' })
  @IsString()
  preferenceType: string;

  @ApiProperty({ description: 'Preference value' })
  @IsString()
  preferenceValue: string;

  @ApiPropertyOptional({ description: 'Preference description' })
  @IsOptional()
  @IsString()
  preferenceDescription?: string;

  @ApiPropertyOptional({ description: 'Priority level (1-10)' })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(10)
  priority?: number;

  @ApiPropertyOptional({ description: 'Is preference active' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'Source of preference' })
  @IsOptional()
  @IsString()
  source?: string;

  @ApiPropertyOptional({ description: 'Created by user ID' })
  @IsOptional()
  @IsString()
  createdBy?: string;
}

export class ApplyPreferencesToRequestDto {
  @ApiProperty({ description: 'Tenant ID' })
  @IsUUID()
  tenantId: string;

  @ApiProperty({ description: 'Customer ID' })
  @IsUUID()
  customerId: string;

  @ApiPropertyOptional({ description: 'Hotel ID filter' })
  @IsOptional()
  @IsUUID()
  hotelId?: string;

  @ApiProperty({ description: 'Request category' })
  @IsString()
  requestCategory: string;
}
