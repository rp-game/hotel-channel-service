import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsEmail,
  IsOptional,
  IsEnum,
  IsDateString,
  MaxLength,
  MinLength,
  IsUUID,
  IsNotEmpty,
  IsBoolean,
  IsObject,
  IsArray,
  IsInt,
  Min,
  Max,
  IsNumber,
  ValidateNested,
  ArrayMaxSize,
} from 'class-validator';
import { Type } from 'class-transformer';

// Address DTO
export class AddressDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  street?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  city?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  state?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(20)
  zipCode?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  country?: string;
}

// Communication Preferences DTO
export class CommunicationPreferencesDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  emailMarketing?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  smsMarketing?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  phoneMarketing?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  preferredChannel?: string;
}

// Customer DTOs
export class CreateCustomerDto {
  @ApiProperty({ description: 'Tenant ID' })
  @IsNotEmpty()
  @IsUUID()
  tenantId: string;

  @ApiProperty({ maxLength: 100 })
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  firstName: string;

  @ApiProperty({ maxLength: 100 })
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  lastName: string;

  @ApiPropertyOptional({ enum: ['MALE', 'FEMALE', 'OTHER'] })
  @IsOptional()
  @IsEnum(['MALE', 'FEMALE', 'OTHER'])
  gender?: string;

  @ApiPropertyOptional({ type: String, format: 'date', description: 'YYYY-MM-DD' })
  @IsOptional()
  @IsDateString()
  dateOfBirth?: string;

  @ApiPropertyOptional({ maxLength: 255 })
  @IsOptional()
  @IsEmail()
  @MaxLength(255)
  email?: string;

  @ApiPropertyOptional({ maxLength: 50 })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  phoneNumber?: string;

  @ApiPropertyOptional({ enum: ['PASSPORT', 'NATIONAL_ID', 'DRIVER_LICENSE'] })
  @IsOptional()
  @IsEnum(['PASSPORT', 'NATIONAL_ID', 'DRIVER_LICENSE'])
  nationalIdType?: string;

  @ApiPropertyOptional({ maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  nationalIdNumber?: string;

  @ApiPropertyOptional({ maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  nationality?: string;

  @ApiPropertyOptional({ type: AddressDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => AddressDto)
  address?: AddressDto;

  @ApiPropertyOptional({ type: [String], example: ['vi', 'en'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @ArrayMaxSize(5)
  languagePreferences?: string[];

  @ApiPropertyOptional({ type: CommunicationPreferencesDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => CommunicationPreferencesDto)
  communicationPreferences?: CommunicationPreferencesDto;

  @ApiPropertyOptional({ type: [String], example: ['business_traveler', 'family'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @ArrayMaxSize(10)
  tags?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateCustomerDto {
  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  firstName?: string;

  @ApiPropertyOptional({ maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  lastName?: string;

  @ApiPropertyOptional({ enum: ['MALE', 'FEMALE', 'OTHER'] })
  @IsOptional()
  @IsEnum(['MALE', 'FEMALE', 'OTHER'])
  gender?: string;

  @ApiPropertyOptional({ type: String, format: 'date', description: 'YYYY-MM-DD' })
  @IsOptional()
  @IsDateString()
  dateOfBirth?: string;

  @ApiPropertyOptional({ maxLength: 255 })
  @IsOptional()
  @IsEmail()
  @MaxLength(255)
  email?: string;

  @ApiPropertyOptional({ maxLength: 50 })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  phoneNumber?: string;

  @ApiPropertyOptional({ type: AddressDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => AddressDto)
  address?: AddressDto;

  @ApiPropertyOptional({ type: CommunicationPreferencesDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => CommunicationPreferencesDto)
  communicationPreferences?: CommunicationPreferencesDto;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}

// Interaction DTOs
export class CreateInteractionDto {
  @ApiProperty({ description: 'Tenant ID' })
  @IsNotEmpty()
  @IsUUID()
  tenantId: string;

  @ApiProperty({ description: 'Customer ID associated with this interaction' })
  @IsNotEmpty()
  @IsUUID()
  customerId: string;

  @ApiProperty({ description: 'Type of interaction', enum: ['STAY', 'BOOKING', 'COMPLAINT', 'INQUIRY', 'FEEDBACK', 'SERVICE_REQUEST', 'CANCELLATION'] })
  @IsNotEmpty()
  @IsEnum(['STAY', 'BOOKING', 'COMPLAINT', 'INQUIRY', 'FEEDBACK', 'SERVICE_REQUEST', 'CANCELLATION'])
  interactionType: string;

  @ApiPropertyOptional({ description: 'Channel through which the interaction occurred', enum: ['WEBSITE_BOOKING', 'PHONE_CALL', 'EMAIL', 'IN_PERSON', 'MOBILE_APP', 'SOCIAL_MEDIA'] })
  @IsOptional()
  @IsEnum(['WEBSITE_BOOKING', 'PHONE_CALL', 'EMAIL', 'IN_PERSON', 'MOBILE_APP', 'SOCIAL_MEDIA'])
  interactionChannel?: string;

  @ApiProperty({ description: 'Date and time of the interaction', type: 'string', format: 'date-time' })
  @IsNotEmpty()
  @IsDateString()
  interactionDate: Date;

  @ApiPropertyOptional({ description: 'Detailed content of the interaction' })
  @IsOptional()
  @IsString()
  content?: string;

  @ApiPropertyOptional({ description: 'ID of a related entity (e.g., Booking ID, Service ID)' })
  @IsOptional()
  @IsUUID()
  relatedEntityId?: string;

  @ApiPropertyOptional({ description: 'Type of the related entity', maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  relatedEntityType?: string;

  @ApiPropertyOptional({ description: 'ID of the staff member involved' })
  @IsOptional()
  @IsUUID()
  staffId?: string;

  @ApiPropertyOptional({ description: 'Sentiment score for feedback/complaints (-1.00 to 1.00)', minimum: -1, maximum: 1 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(-1)
  @Max(1)
  sentimentScore?: number;

  @ApiPropertyOptional({ description: 'Tags for custom categorization', type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];
}

export class UpdateInteractionDto {
  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Type of interaction', enum: ['STAY', 'BOOKING', 'COMPLAINT', 'INQUIRY', 'FEEDBACK', 'SERVICE_REQUEST', 'CANCELLATION'] })
  @IsOptional()
  @IsEnum(['STAY', 'BOOKING', 'COMPLAINT', 'INQUIRY', 'FEEDBACK', 'SERVICE_REQUEST', 'CANCELLATION'])
  interactionType?: string;

  @ApiPropertyOptional({ description: 'Channel through which the interaction occurred', enum: ['WEBSITE_BOOKING', 'PHONE_CALL', 'EMAIL', 'IN_PERSON', 'MOBILE_APP', 'SOCIAL_MEDIA'] })
  @IsOptional()
  @IsEnum(['WEBSITE_BOOKING', 'PHONE_CALL', 'EMAIL', 'IN_PERSON', 'MOBILE_APP', 'SOCIAL_MEDIA'])
  interactionChannel?: string;

  @ApiPropertyOptional({ description: 'Detailed content of the interaction' })
  @IsOptional()
  @IsString()
  content?: string;

  @ApiPropertyOptional({ description: 'Sentiment score for feedback/complaints (-1.00 to 1.00)', minimum: -1, maximum: 1 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(-1)
  @Max(1)
  sentimentScore?: number;

  @ApiPropertyOptional({ description: 'Tags for custom categorization', type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];
}

// Loyalty Program DTOs
export class CreateLoyaltyTierDto {
  @ApiProperty({ description: 'Name of the tier', maxLength: 100 })
  @IsNotEmpty()
  @IsString()
  @MaxLength(100)
  name: string;

  @ApiPropertyOptional({ description: 'Description of the tier' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: 'Minimum points required to reach this tier', minimum: 0 })
  @IsNotEmpty()
  @IsInt()
  @Min(0)
  minPoints: number;

  @ApiPropertyOptional({ description: 'Benefits provided by this tier' })
  @IsOptional()
  @IsObject()
  benefits?: any;

  @ApiPropertyOptional({ description: 'Multiplier for earning points in this tier', minimum: 1 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(1)
  multiplier?: number;
}

export class UpdateLoyaltyTierDto {
  @ApiPropertyOptional({ description: 'Name of the tier', maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  name?: string;

  @ApiPropertyOptional({ description: 'Description of the tier' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: 'Minimum points required to reach this tier', minimum: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  minPoints?: number;

  @ApiPropertyOptional({ description: 'Benefits provided by this tier' })
  @IsOptional()
  @IsObject()
  benefits?: any;

  @ApiPropertyOptional({ description: 'Multiplier for earning points in this tier', minimum: 1 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(1)
  multiplier?: number;
}

export class CreateLoyaltyProgramDto {
  @ApiProperty({ description: 'Tenant ID' })
  @IsNotEmpty()
  @IsUUID()
  tenantId: string;

  @ApiProperty({ description: 'Name of the loyalty program', maxLength: 255 })
  @IsNotEmpty()
  @IsString()
  @MaxLength(255)
  name: string;

  @ApiPropertyOptional({ description: 'Description of the loyalty program' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: 'Start date of the program (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  startDate?: Date;

  @ApiPropertyOptional({ description: 'End date of the program (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  endDate?: Date;

  @ApiPropertyOptional({ description: 'Whether the program is active', default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'Rules for earning points' })
  @IsOptional()
  @IsObject()
  earningRules?: any;

  @ApiPropertyOptional({ description: 'Rules for redeeming points' })
  @IsOptional()
  @IsObject()
  redemptionRules?: any;

  @ApiPropertyOptional({ description: 'Points validity period in months' })
  @IsOptional()
  @IsInt()
  @Min(1)
  pointsValidityPeriod?: number;

  @ApiPropertyOptional({ description: 'Tiers associated with this program', type: [CreateLoyaltyTierDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateLoyaltyTierDto)
  tiers?: CreateLoyaltyTierDto[];
}

export class UpdateLoyaltyProgramDto {
  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Name of the loyalty program', maxLength: 255 })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  name?: string;

  @ApiPropertyOptional({ description: 'Description of the loyalty program' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: 'Start date of the program (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  startDate?: Date;

  @ApiPropertyOptional({ description: 'End date of the program (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  endDate?: Date;

  @ApiPropertyOptional({ description: 'Whether the program is active' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'Rules for earning points' })
  @IsOptional()
  @IsObject()
  earningRules?: any;

  @ApiPropertyOptional({ description: 'Rules for redeeming points' })
  @IsOptional()
  @IsObject()
  redemptionRules?: any;

  @ApiPropertyOptional({ description: 'Points validity period in months' })
  @IsOptional()
  @IsInt()
  @Min(1)
  pointsValidityPeriod?: number;
}

export class CreateLoyaltyMemberDto {
  @ApiPropertyOptional({ description: 'Tenant ID - will be set from URL parameter if not provided' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiProperty({ description: 'Customer ID' })
  @IsUUID()
  @IsNotEmpty()
  customerId: string;

  @ApiProperty({ description: 'Loyalty Program ID' })
  @IsUUID()
  @IsNotEmpty()
  programId: string;

  @ApiPropertyOptional({ description: 'Unique membership ID - will be auto-generated if not provided' })
  @IsOptional()
  @IsString()
  membershipId?: string;

  @ApiPropertyOptional({ description: 'Join date - will default to current date if not provided' })
  @IsOptional()
  @IsDateString()
  joinDate?: string;

  @ApiPropertyOptional({ description: 'Whether the membership is active', default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'Initial tier ID' })
  @IsOptional()
  @IsUUID()
  initialTierId?: string;

  // Additional fields that frontend might send
  @ApiPropertyOptional({ description: 'Initial points to award upon enrollment' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  initialPoints?: number;

  @ApiPropertyOptional({ description: 'Channel through which enrollment happened' })
  @IsOptional()
  @IsString()
  enrollmentChannel?: string;

  @ApiPropertyOptional({ description: 'Staff ID who processed the enrollment' })
  @IsOptional()
  @IsUUID()
  staffId?: string;
}

export class UpdateLoyaltyMemberDto {
  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Unique membership ID' })
  @IsOptional()
  @IsString()
  membershipId?: string;

  @ApiPropertyOptional({ description: 'Whether the membership is active' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'Current tier ID' })
  @IsOptional()
  @IsUUID()
  currentTierId?: string;

  @ApiPropertyOptional({ description: 'Current points balance' })
  @IsOptional()
  @IsInt()
  @Min(0)
  pointsBalance?: number;
}

export class CreateLoyaltyTransactionDto {
  @ApiProperty({ description: 'Tenant ID' })
  @IsNotEmpty()
  @IsUUID()
  tenantId: string;

  @ApiProperty({ description: 'Loyalty member ID' })
  @IsNotEmpty()
  @IsUUID()
  memberId: string;

  @ApiProperty({ description: 'Transaction type', enum: ['EARN_POINTS', 'REDEEM_POINTS', 'ADJUST_POINTS', 'EXPIRE_POINTS'] })
  @IsNotEmpty()
  @IsEnum(['EARN_POINTS', 'REDEEM_POINTS', 'ADJUST_POINTS', 'EXPIRE_POINTS'])
  transactionType: string;

  @ApiProperty({ description: 'Points earned (positive) or redeemed (negative)' })
  @IsNotEmpty()
  @IsInt()
  pointsEarned: number;

  @ApiPropertyOptional({ description: 'Points redeemed (positive value)' })
  @IsOptional()
  @IsInt()
  @Min(0)
  pointsRedeemed?: number;

  @ApiProperty({ description: 'Transaction date' })
  @IsNotEmpty()
  @IsDateString()
  transactionDate: Date;

  @ApiPropertyOptional({ description: 'Description of the transaction' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: 'Related entity ID (e.g., booking ID)' })
  @IsOptional()
  @IsUUID()
  relatedEntityId?: string;

  @ApiPropertyOptional({ description: 'Related entity type' })
  @IsOptional()
  @IsString()
  relatedEntityType?: string;

  @ApiPropertyOptional({ description: 'Expiration date for earned points' })
  @IsOptional()
  @IsDateString()
  expirationDate?: Date;
}

// Simple loyalty enrollment DTO for frontend
export class EnrollLoyaltyMemberDto {
  @ApiProperty({ description: 'Loyalty Program ID' })
  @IsUUID()
  @IsNotEmpty()
  programId: string;

  @ApiPropertyOptional({ description: 'Initial points to award', default: 0 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  initialPoints?: number;

  @ApiPropertyOptional({ description: 'Customer ID - if not provided, will create new customer' })
  @IsOptional()
  @IsUUID()
  customerId?: string;

  @ApiPropertyOptional({ description: 'Customer email for new customer creation' })
  @IsOptional()
  @IsEmail()
  customerEmail?: string;

  @ApiPropertyOptional({ description: 'Customer first name for new customer creation' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  customerFirstName?: string;

  @ApiPropertyOptional({ description: 'Customer last name for new customer creation' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  customerLastName?: string;
}