import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TierBasis } from '@hotel/contracts/crm';
import {
  IsString,
  IsEmail,
  IsOptional,
  IsEnum,
  IsDateString,
  IsDate,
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
  Matches,
  Validate,
  ValidatorConstraint,
  ValidatorConstraintInterface,
  ValidationArguments,
} from 'class-validator';
import { Type } from 'class-transformer';
import { EarningRulesDto, RedemptionRulesDto, LoyaltyTierResponseDto } from './crm-response.dto';

// Custom validator for future dates
@ValidatorConstraint({ name: 'futureDate', async: false })
export class FutureDateValidator implements ValidatorConstraintInterface {
  validate(value: any, args: ValidationArguments) {
    if (!value) return true; // Optional field
    const inputDate = new Date(value);
    const now = new Date();
    now.setHours(0, 0, 0, 0); // Start of today
    return inputDate > now;
  }

  defaultMessage(args: ValidationArguments) {
    return 'Follow-up date must be in the future';
  }
}

// Custom validator for date ranges (start date < end date)
@ValidatorConstraint({ name: 'dateRange', async: false })
export class DateRangeValidator implements ValidatorConstraintInterface {
  validate(value: any, args: ValidationArguments) {
    const [relatedPropertyName] = args.constraints;
    const relatedValue = (args.object as any)[relatedPropertyName];
    
    if (!value || !relatedValue) return true; // Both dates must be provided for validation
    
    const startDate = new Date(relatedPropertyName === 'startDate' ? relatedValue : value);
    const endDate = new Date(relatedPropertyName === 'startDate' ? value : relatedValue);
    
    return startDate < endDate;
  }

  defaultMessage(args: ValidationArguments) {
    return 'End date must be after start date';
  }
}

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
  stateProvince?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(20)
  postalCode?: string;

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
  allowEmailMarketing?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  allowSmsMarketing?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  preferredChannel?: string;
}

// Customer DTOs
export class CreateCustomerDto {
  @ApiProperty({ description: 'Tenant ID' })
  @IsOptional()  // Will be injected from URL param
  @IsUUID()
  tenantId?: string;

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

  @ApiPropertyOptional({ enum: ['PASSPORT', 'CITIZEN_ID', 'DRIVING_LICENSE'] })
  @IsOptional()
  @IsEnum(['PASSPORT', 'CITIZEN_ID', 'DRIVING_LICENSE'])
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

  @ApiPropertyOptional({ enum: ['PASSPORT', 'CITIZEN_ID', 'DRIVING_LICENSE'] })
  @IsOptional()
  @IsEnum(['PASSPORT', 'CITIZEN_ID', 'DRIVING_LICENSE'])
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

  @ApiPropertyOptional({ type: CommunicationPreferencesDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => CommunicationPreferencesDto)
  communicationPreferences?: CommunicationPreferencesDto;

  @ApiPropertyOptional({ type: [String], example: ['vi', 'en'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @ArrayMaxSize(5)
  languagePreferences?: string[];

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

  @ApiPropertyOptional({ description: 'Hotel ID (injected from JWT if not provided)' })
  @IsOptional()
  @IsUUID()
  hotelId?: string;

  @ApiProperty({
    description: 'Type of interaction',
    enum: ['NOTE', 'INQUIRY', 'COMPLAINT', 'FEEDBACK', 'STAY', 'SERVICE_USAGE', 'LOYALTY_ACTION', 'MARKETING_ENGAGEMENT'],
    example: 'NOTE'
  })
  @IsNotEmpty()
  @IsEnum(['NOTE', 'INQUIRY', 'COMPLAINT', 'FEEDBACK', 'STAY', 'SERVICE_USAGE', 'LOYALTY_ACTION', 'MARKETING_ENGAGEMENT'])
  interactionType: string;

  @ApiProperty({
    description: 'Channel through which the interaction occurred',
    enum: ['PHONE_CALL', 'EMAIL', 'WALK_IN', 'IN_PERSON', 'CHAT', 'SOCIAL_MEDIA', 'SMS'],
    example: 'PHONE_CALL'
  })
  @IsNotEmpty()
  @IsEnum(['PHONE_CALL', 'EMAIL', 'WALK_IN', 'IN_PERSON', 'CHAT', 'SOCIAL_MEDIA', 'SMS'])
  channel: string;

  @ApiProperty({ description: 'Date and time of the interaction', type: 'string', format: 'date-time' })
  @IsNotEmpty()
  @IsDateString()
  interactionDate: string;

  @ApiProperty({ description: 'Subject/title of the interaction', maxLength: 200 })
  @IsNotEmpty()
  @IsString()
  @MaxLength(200)
  subject: string;

  @ApiPropertyOptional({ description: 'Detailed notes about the interaction', maxLength: 2000 })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;

  @ApiPropertyOptional({ description: 'ID of the staff member assigned to handle this interaction' })
  @IsOptional()
  @IsUUID()
  assignedTo?: string;

  @ApiPropertyOptional({ description: 'ID of the staff member who logged this interaction' })
  @IsOptional()
  @IsUUID()
  staffId?: string;

  @ApiPropertyOptional({ 
    description: 'Customer satisfaction rating (1-5 scale)', 
    minimum: 1, 
    maximum: 5,
    example: 4 
  })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 0 })
  @Min(1)
  @Max(5)
  satisfactionRating?: number;

  @ApiProperty({ 
    description: 'Resolution status of the interaction', 
    enum: ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'],
    example: 'OPEN'
  })
  @IsNotEmpty()
  @IsEnum(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'])
  resolutionStatus: string;

  @ApiPropertyOptional({ description: 'Notes about how the interaction was resolved', maxLength: 1000 })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  resolutionNotes?: string;

  @ApiPropertyOptional({ description: 'Whether this interaction requires follow-up' })
  @IsOptional()
  @IsBoolean()
  followUpRequired?: boolean;

  @ApiPropertyOptional({ 
    description: 'Date when follow-up is required (must be future date)', 
    type: 'string', 
    format: 'date' 
  })
  @IsOptional()
  @IsDateString()
  @Validate(FutureDateValidator, { message: 'Follow-up date must be in the future' })
  followUpDate?: string;

  @ApiPropertyOptional({ 
    description: 'Tags for categorization (max 10 tags, each max 50 chars)', 
    type: [String],
    example: ['urgent', 'vip-customer']
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @MaxLength(50, { each: true })
  @Matches(/^[a-zA-Z0-9\-_\s]+$/, { each: true, message: 'Tags can only contain letters, numbers, hyphens, underscores, and spaces' })
  tags?: string[];

  @ApiPropertyOptional({ description: 'Priority level based on satisfaction rating', enum: ['low', 'medium', 'high', 'urgent'] })
  @IsOptional()
  @IsEnum(['low', 'medium', 'high', 'urgent'])
  priority?: string;
}

export class UpdateInteractionDto {
  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({
    description: 'Type of interaction',
    enum: ['NOTE', 'INQUIRY', 'COMPLAINT', 'FEEDBACK', 'STAY', 'SERVICE_USAGE', 'LOYALTY_ACTION', 'MARKETING_ENGAGEMENT'],
  })
  @IsOptional()
  @IsEnum(['NOTE', 'INQUIRY', 'COMPLAINT', 'FEEDBACK', 'STAY', 'SERVICE_USAGE', 'LOYALTY_ACTION', 'MARKETING_ENGAGEMENT'])
  interactionType?: string;

  @ApiPropertyOptional({
    description: 'Channel through which the interaction occurred',
    enum: ['PHONE_CALL', 'EMAIL', 'WALK_IN', 'IN_PERSON', 'CHAT', 'SOCIAL_MEDIA', 'SMS'],
  })
  @IsOptional()
  @IsEnum(['PHONE_CALL', 'EMAIL', 'WALK_IN', 'IN_PERSON', 'CHAT', 'SOCIAL_MEDIA', 'SMS'])
  channel?: string;

  @ApiPropertyOptional({ description: 'Subject/title of the interaction', maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  subject?: string;

  @ApiPropertyOptional({ description: 'Detailed notes about the interaction' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ description: 'Customer satisfaction rating (1-5)', minimum: 1, maximum: 5 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 0 })
  @Min(1)
  @Max(5)
  satisfactionRating?: number;

  @ApiPropertyOptional({
    description: 'Resolution status',
    enum: ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'],
  })
  @IsOptional()
  @IsEnum(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'])
  resolutionStatus?: string;

  @ApiPropertyOptional({ description: 'Resolution notes' })
  @IsOptional()
  @IsString()
  resolutionNotes?: string;

  @ApiPropertyOptional({ description: 'Whether follow-up is required' })
  @IsOptional()
  @IsBoolean()
  followUpRequired?: boolean;

  @ApiPropertyOptional({ description: 'Follow-up date', type: 'string', format: 'date' })
  @IsOptional()
  @IsDateString()
  followUpDate?: string;

  @ApiPropertyOptional({ description: 'Tags for categorization', type: [String] })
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

  @ApiPropertyOptional({ description: 'Display order of the tier', minimum: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  order?: number;

  @ApiPropertyOptional({ description: 'Whether the tier is active (default: true)', default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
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

  @ApiPropertyOptional({ description: 'Display order of the tier', minimum: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  order?: number;

  @ApiPropertyOptional({ description: 'Whether the tier is active' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class CreateLoyaltyProgramDto {
  @ApiProperty({ description: 'Tenant ID' })
  @IsNotEmpty()
  @IsUUID()
  tenantId: string;

  @ApiPropertyOptional({ description: 'Hotel ID (optional, can be provided from frontend context)' })
  @IsOptional()
  @IsUUID()
  hotelId?: string;

  @ApiProperty({ description: 'Name of the loyalty program', maxLength: 255 })
  @IsNotEmpty()
  @IsString()
  @MaxLength(255)
  name: string;

  @ApiPropertyOptional({ description: 'Description of the loyalty program' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ 
    description: 'Start date of the program (ISO date string)', 
    example: '2024-01-01T00:00:00.000Z',
    format: 'date-time'
  })
  @IsOptional()
  @IsDateString({}, { message: 'Start date must be a valid ISO date string' })
  startDate?: string;

  @ApiPropertyOptional({ 
    description: 'End date of the program (ISO date string)', 
    example: '2024-12-31T23:59:59.999Z',
    format: 'date-time'
  })
  @IsOptional()
  @IsDateString({}, { message: 'End date must be a valid ISO date string' })
  @Validate(DateRangeValidator, ['startDate'], {
    message: 'End date must be after start date'
  })
  endDate?: string;

  @ApiPropertyOptional({ description: 'Whether the program is active', default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'Point earning rules configuration' })
  @IsOptional()
  @ValidateNested()
  @Type(() => EarningRulesDto)
  earningRules?: EarningRulesDto;

  @ApiPropertyOptional({ description: 'Point redemption rules configuration' })
  @IsOptional()
  @ValidateNested()
  @Type(() => RedemptionRulesDto)
  redemptionRules?: RedemptionRulesDto;

  @ApiPropertyOptional({ description: 'Points validity period in months' })
  @IsOptional()
  @IsInt()
  @Min(1)
  pointsValidityPeriod?: number;

  @ApiPropertyOptional({
    description: 'Which points metric qualifies members for tier advancement',
    enum: TierBasis,
    default: TierBasis.LIFETIME_POINTS,
  })
  @IsOptional()
  @IsEnum(TierBasis)
  tierBasis?: TierBasis;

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

  @ApiPropertyOptional({ description: 'Hotel ID' })
  @IsOptional()
  @IsUUID()
  hotelId?: string;

  @ApiPropertyOptional({ description: 'Name of the loyalty program', maxLength: 255 })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  name?: string;

  @ApiPropertyOptional({ description: 'Description of the loyalty program' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ 
    description: 'Start date of the program (ISO date string)', 
    example: '2024-01-01T00:00:00.000Z',
    format: 'date-time'
  })
  @IsOptional()
  @IsDateString({}, { message: 'Start date must be a valid ISO date string' })
  startDate?: string;

  @ApiPropertyOptional({ 
    description: 'End date of the program (ISO date string)', 
    example: '2024-12-31T23:59:59.999Z',
    format: 'date-time'
  })
  @IsOptional()
  @IsDateString({}, { message: 'End date must be a valid ISO date string' })
  @Validate(DateRangeValidator, ['startDate'], {
    message: 'End date must be after start date'
  })
  endDate?: string;

  @ApiPropertyOptional({ description: 'Whether the program is active' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'Point earning rules configuration' })
  @IsOptional()
  @ValidateNested()
  @Type(() => EarningRulesDto)
  earningRules?: EarningRulesDto;

  @ApiPropertyOptional({ description: 'Point redemption rules configuration' })
  @IsOptional()
  @ValidateNested()
  @Type(() => RedemptionRulesDto)
  redemptionRules?: RedemptionRulesDto;

  @ApiPropertyOptional({ description: 'Points validity period in months' })
  @IsOptional()
  @IsInt()
  @Min(1)
  pointsValidityPeriod?: number;

  @ApiPropertyOptional({
    description: 'Which points metric qualifies members for tier advancement',
    enum: TierBasis,
  })
  @IsOptional()
  @IsEnum(TierBasis)
  tierBasis?: TierBasis;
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

  @ApiProperty({ description: 'Transaction type', enum: ['EARN_POINTS', 'REDEEM_POINTS', 'ADJUST_POINTS', 'ADJUSTMENT_ADD', 'ADJUSTMENT_DEDUCT', 'EXPIRE_POINTS', 'TIER_UPGRADE', 'TIER_DOWNGRADE', 'JOIN_PROGRAM'] })
  @IsNotEmpty()
  @IsEnum(['EARN_POINTS', 'REDEEM_POINTS', 'ADJUST_POINTS', 'ADJUSTMENT_ADD', 'ADJUSTMENT_DEDUCT', 'EXPIRE_POINTS', 'TIER_UPGRADE', 'TIER_DOWNGRADE', 'JOIN_PROGRAM'])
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
  @IsDate()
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

// Re-export response DTOs
export { LoyaltyTierResponseDto } from './crm-response.dto';