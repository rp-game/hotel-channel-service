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
} from 'class-validator';
import { Type } from 'class-transformer';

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

// Loyalty Campaign DTOs
export class CreateLoyaltyCampaignDto {
  @ApiProperty({ description: 'Campaign name' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ description: 'Campaign description' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: 'Campaign type', enum: ['POINTS_BONUS', 'TIER_PROMOTION', 'ANNIVERSARY', 'REFERRAL'] })
  @IsEnum(['POINTS_BONUS', 'TIER_PROMOTION', 'ANNIVERSARY', 'REFERRAL'])
  campaignType: string;

  @ApiProperty({ description: 'Start date' })
  @IsDateString()
  startDate: string;

  @ApiProperty({ description: 'End date' })
  @IsDateString()
  endDate: string;

  @ApiProperty({ description: 'Campaign rules and conditions' })
  @IsObject()
  rules: any;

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

  @ApiPropertyOptional({ description: 'Whether the campaign is active', default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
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
    enum: ['POINTS_BONUS', 'TIER_PROMOTION', 'ANNIVERSARY', 'REFERRAL'],
  })
  @IsOptional()
  @IsEnum(['POINTS_BONUS', 'TIER_PROMOTION', 'ANNIVERSARY', 'REFERRAL'])
  campaignType?: string;

  @ApiPropertyOptional({ description: 'Start date' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Campaign rules and conditions' })
  @IsOptional()
  @IsObject()
  rules?: any;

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

  @ApiPropertyOptional({ description: 'Whether the campaign is active' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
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
