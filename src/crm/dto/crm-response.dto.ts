import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { BookingDto } from '../../booking/dto/booking-response.dto';
import { IsOptional, IsString, IsNumber, IsArray, ValidateNested, IsDateString, Matches, ArrayMaxSize, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

// Customer DTOs
export class CustomerDto {
  @ApiProperty({ description: 'Customer ID' })
  id: string;

  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'First name' })
  firstName: string;

  @ApiProperty({ description: 'Last name' })
  lastName: string;

  @ApiPropertyOptional({ description: 'Gender' })
  gender?: string;

  @ApiPropertyOptional({ description: 'Date of birth' })
  dateOfBirth?: string;

  @ApiPropertyOptional({ description: 'Email address' })
  email?: string;

  @ApiPropertyOptional({ description: 'Phone number' })
  phone?: string;

  @ApiPropertyOptional({ description: 'National ID type' })
  nationalIdType?: string;

  @ApiPropertyOptional({ description: 'National ID number' })
  nationalIdNumber?: string;

  @ApiPropertyOptional({ description: 'Nationality' })
  nationality?: string;

  @ApiPropertyOptional({ description: 'Address information' })
  address?: any;

  @ApiPropertyOptional({ description: 'Language preferences' })
  languagePreferences?: string[];

  @ApiPropertyOptional({ description: 'Communication preferences' })
  communicationPreferences?: any;

  @ApiPropertyOptional({ description: 'Customer tags' })
  tags?: string[];

  @ApiPropertyOptional({ description: 'Customer notes' })
  notes?: string;

  @ApiProperty({ description: 'Creation timestamp' })
  createdAt: string;

  @ApiProperty({ description: 'Last update timestamp' })
  updatedAt: string;

  @ApiPropertyOptional({ description: 'Total bookings count' })
  totalBookings?: number;

  @ApiPropertyOptional({ description: 'Total amount spent in VND as decimal string' })
  totalSpent?: string;

  @ApiPropertyOptional({ description: 'Last booking date' })
  lastBookingDate?: string;

  @ApiPropertyOptional({
    enum: ['BRONZE', 'SILVER', 'GOLD', 'PLATINUM'],
    description: 'Customer membership level based on spending'
  })
  membershipLevel?: 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM';

  @ApiProperty({ default: 0, description: 'Current loyalty points balance' })
  loyaltyPoints: number;

  @ApiPropertyOptional({
    type: 'array',
    description: 'Loyalty program memberships for this customer'
  })
  loyaltyMembers?: any[];
}

export interface CustomerStats {
  overview: {
    totalCustomers: number;
    newCustomersLast30Days: number;
    averageSpent: string;
    totalRevenue: string;
    averageBookings: number;
  };
  membershipDistribution: {
    bronze: number;
    silver: number;
    gold: number;
    platinum: number;
  };
  topCustomers: {
    id: string;
    name: string;
    email: string;
    totalSpent: string;
    membershipLevel: string;
  }[];
  recentCustomers: {
    id: string;
    name: string;
    email: string;
    createdAt: Date;
  }[];
}

class CustomerStatsOverviewDto {
  @ApiProperty({ description: 'Total number of customers' })
  totalCustomers: number;

  @ApiProperty({ description: 'New customers last 30 days' })
  newCustomersLast30Days: number;

  @ApiProperty({ description: 'Average spent per customer', example: '2500000.50' })
  averageSpent: string;

  @ApiProperty({ description: 'Total revenue', example: '150000000.75' })
  totalRevenue: string;

  @ApiProperty({ description: 'Average bookings per customer' })
  averageBookings: number;
}

export class CustomerStatsDto {
  @ApiProperty({ description: 'Overview statistics' })
  overview: CustomerStatsOverviewDto;

  @ApiProperty({ description: 'Membership distribution' })
  membershipDistribution: {
    bronze: number;
    silver: number;
    gold: number;
    platinum: number;
  };

  @ApiProperty({ description: 'Top customers' })
  topCustomers: {
    id: string;
    name: string;
    email: string;
    totalSpent: string;
    membershipLevel: string;
  }[];

  @ApiProperty({ description: 'Recent customers' })
  recentCustomers: {
    id: string;
    name: string;
    email: string;
    createdAt: string;
  }[];

  // @ApiProperty({ description: 'Total number of customers' })
  // totalCustomers: number;

  // @ApiProperty({ description: 'New customers this month' })
  // newCustomersThisMonth: number;

  // @ApiProperty({ description: 'Active customers (with bookings in last 12 months)' })
  // activeCustomers: number;

  // @ApiProperty({ description: 'Repeat customers percentage' })
  // repeatCustomersPercentage: number;

  // @ApiProperty({ description: 'Average customer lifetime value' })
  // averageLifetimeValue: number;

  // @ApiProperty({ description: 'Top nationality' })
  // topNationality: string;

  // @ApiPropertyOptional({ description: 'Customer acquisition trends by month' })
  // acquisitionTrends?: any[];

  // @ApiPropertyOptional({ description: 'Customer segmentation breakdown' })
  // segmentationBreakdown?: any;
}

export class CustomersListResponseDto {
  @ApiProperty({ description: 'List of customers', type: [CustomerDto] })
  data: CustomerDto[];

  @ApiProperty({ description: 'Total number of customers' })
  total: number;

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Number of items per page' })
  limit: number;

  // @ApiProperty({ description: 'Total number of pages' })
  // totalPages: number;
}

// Attachment DTO
export class AttachmentDto {
  @ApiProperty({ description: 'Attachment ID' })
  id: string;

  @ApiProperty({ description: 'Original filename' })
  filename: string;

  @ApiProperty({ description: 'File URL or path' })
  url: string;

  @ApiProperty({ description: 'File MIME type' })
  mimeType: string;

  @ApiProperty({ description: 'File size in bytes' })
  size: number;

  @ApiPropertyOptional({ description: 'File description' })
  description?: string;

  @ApiProperty({ description: 'Upload timestamp' })
  uploadedAt: string;
}

// Enhanced Interaction DTO
export class InteractionDto {
  @ApiProperty({ description: 'Interaction ID' })
  id: string;

  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID' })
  hotelId: string;

  @ApiProperty({ description: 'Customer ID' })
  customerId: string;

  @ApiProperty({ 
    description: 'Interaction type',
    enum: ['INQUIRY', 'COMPLAINT', 'COMPLIMENT', 'BOOKING', 'CANCELLATION', 'SUPPORT', 'FEEDBACK', 'FOLLOW_UP']
  })
  interactionType: string;

  @ApiProperty({ 
    description: 'Interaction channel',
    enum: ['EMAIL', 'PHONE', 'IN_PERSON', 'WEBSITE', 'SOCIAL_MEDIA', 'CHAT', 'MOBILE_APP']
  })
  channel: string;

  @ApiProperty({ description: 'Interaction date (ISO string)' })
  interactionDate: string;

  @ApiProperty({ description: 'Interaction subject' })
  subject: string;

  @ApiPropertyOptional({ description: 'Detailed notes about the interaction' })
  notes?: string;

  @ApiPropertyOptional({ description: 'Staff member ID who handled the interaction' })
  staffId?: string;

  @ApiPropertyOptional({ description: 'Staff member name' })
  staffName?: string;

  @ApiPropertyOptional({ 
    description: 'Customer satisfaction rating (1-5 scale)',
    minimum: 1,
    maximum: 5
  })
  satisfactionRating?: number;

  @ApiProperty({ description: 'Whether follow-up is required' })
  followUpRequired: boolean;

  @ApiPropertyOptional({ description: 'Follow-up date (ISO string)' })
  followUpDate?: string;

  @ApiProperty({ 
    description: 'Resolution status',
    enum: ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'],
    default: 'OPEN'
  })
  resolutionStatus: string;

  @ApiPropertyOptional({ description: 'Resolution notes' })
  resolutionNotes?: string;

  @ApiPropertyOptional({ description: 'Tags associated with the interaction', type: [String] })
  tags?: string[];

  @ApiPropertyOptional({ description: 'File attachments', type: [AttachmentDto] })
  attachments?: AttachmentDto[];

  @ApiProperty({ description: 'Creation timestamp (ISO string)' })
  createdAt: string;

  @ApiProperty({ description: 'Last update timestamp (ISO string)' })
  updatedAt: string;

  @ApiPropertyOptional({ description: 'Created by user ID' })
  createdBy?: string;

  @ApiPropertyOptional({ description: 'Updated by user ID' })
  updatedBy?: string;
}

export class InteractionsListResponseDto {
  @ApiProperty({ description: 'List of interactions', type: [InteractionDto] })
  interactions: InteractionDto[];

  @ApiProperty({ description: 'Total number of interactions' })
  total: number;

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Number of items per page' })
  limit: number;

  // @ApiProperty({ description: 'Total number of pages' })
  // totalPages: number;
}

// Loyalty Program DTOs - Benefits structure defined first to avoid circular reference
export class TierBenefitsDto {
  @ApiPropertyOptional({ description: 'Free room upgrades available', example: true })
  @IsOptional()
  roomUpgrade?: boolean;

  @ApiPropertyOptional({ description: 'Late checkout privilege', example: true })
  @IsOptional()
  lateCheckout?: boolean;

  @ApiPropertyOptional({ 
    description: 'Discount percentage (decimal string for precision)', 
    example: '10.50',
    type: 'string',
    pattern: '^\\d+(\\.\\d{1,2})?$',
    minimum: 0,
    maximum: 100
  })
  @IsOptional()
  @IsString()
  @Matches(/^(0|[1-9]\d?)(\.\d{1,2})?$|^100(\.00)?$/, {
    message: 'Discount percentage must be a valid decimal between 0.00 and 100.00'
  })
  discountPercentage?: string;

  @ApiPropertyOptional({ 
    description: 'Free services included', 
    type: [String],
    example: ['WIFI', 'BREAKFAST', 'PARKING', 'SPA_ACCESS']
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @ArrayMaxSize(50, { message: 'Maximum 50 free services allowed' })
  freeServices?: string[];

  @ApiPropertyOptional({ description: 'Priority support access', example: true })
  @IsOptional()
  prioritySupport?: boolean;

  @ApiPropertyOptional({ description: 'Welcome gift included', example: true })
  @IsOptional()
  welcomeGift?: boolean;

  @ApiPropertyOptional({ description: 'Complimentary airport transfer', example: false })
  @IsOptional()
  airportTransfer?: boolean;

  @ApiPropertyOptional({ 
    description: 'Maximum number of guests for complimentary services',
    example: 2,
    minimum: 1,
    maximum: 10
  })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 0 })
  @Min(1)
  @Max(10)
  maxGuests?: number;
}

export class LoyaltyTierDto {
  @ApiProperty({ description: 'Tier ID' })
  id: string;

  @ApiProperty({ description: 'Tier name' })
  name: string;

  @ApiPropertyOptional({ description: 'Tier description' })
  description?: string;

  @ApiProperty({ description: 'Minimum points required' })
  minPoints: number;

  @ApiPropertyOptional({ description: 'Tier benefits structure' })
  @IsOptional()
  @ValidateNested()
  @Type(() => TierBenefitsDto)
  benefits?: TierBenefitsDto;

  @ApiPropertyOptional({ description: 'Points multiplier for earning in this tier', example: 1.5 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  multiplier?: number;

  @ApiProperty({ description: 'Creation timestamp' })
  createdAt: string;

  @ApiProperty({ description: 'Last update timestamp' })
  updatedAt: string;
}

// Loyalty Tier Response DTO (from NATS contract)
export class LoyaltyTierResponseDto {
  @ApiProperty({ description: 'Tier ID' })
  id: string;

  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Program ID' })
  programId: string;

  @ApiProperty({ description: 'Tier name' })
  name: string;

  @ApiProperty({ description: 'Minimum points required for this tier', example: 1000 })
  minimumPoints: number;

  @ApiProperty({ description: 'Points multiplier for this tier', example: 1.5 })
  pointsMultiplier: number;

  @ApiPropertyOptional({ description: 'Points multiplier (alternative field name)', example: 1.5 })
  @IsOptional()
  multiplier?: number;

  @ApiPropertyOptional({ description: 'Tier benefits' })
  @IsOptional()
  @ValidateNested()
  @Type(() => TierBenefitsDto)
  benefits?: TierBenefitsDto;

  @ApiProperty({ description: 'Display order for this tier', example: 1 })
  order: number;

  @ApiProperty({ description: 'Whether this tier is active', example: true })
  isActive: boolean;

  @ApiProperty({ description: 'Creation timestamp (ISO 8601 string)' })
  createdAt: string;

  @ApiProperty({ description: 'Last update timestamp (ISO 8601 string)' })
  updatedAt: string;
}

export class EarningRulesDto {
  @ApiPropertyOptional({ 
    description: 'Points per dollar spent (decimal string for precision)', 
    example: '2.50',
    type: 'string',
    pattern: '^\\d+(\\.\\d{1,2})?$'
  })
  @IsOptional()
  @IsString()
  @Matches(/^\d+(\.\d{1,2})?$/, {
    message: 'Points per dollar must be a valid decimal number with up to 2 decimal places'
  })
  pointsPerDollar?: string;

  @ApiPropertyOptional({ description: 'Points per visit', example: 100 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 0 })
  pointsPerVisit?: number;

  @ApiPropertyOptional({ 
    description: 'Minimum spend required for points (decimal string for precision)', 
    example: '50.00',
    type: 'string',
    pattern: '^\\d+(\\.\\d{1,2})?$'
  })
  @IsOptional()
  @IsString()
  @Matches(/^\d+(\.\d{1,2})?$/, {
    message: 'Minimum spend must be a valid decimal number with up to 2 decimal places'
  })
  minimumSpendForPoints?: string;

  @ApiPropertyOptional({ description: 'Referral bonus points', example: 500 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 0 })
  referralBonus?: number;

  @ApiPropertyOptional({ 
    description: 'Bonus multiplier for special events (decimal string for precision)', 
    example: '2.00',
    type: 'string',
    pattern: '^\\d+(\\.\\d{1,2})?$'
  })
  @IsOptional()
  @IsString()
  @Matches(/^\d+(\.\d{1,2})?$/, {
    message: 'Bonus multiplier must be a valid decimal number with up to 2 decimal places'
  })
  bonusMultiplier?: string;
}

export class RedemptionRulesDto {
  @ApiPropertyOptional({ description: 'Minimum points required for redemption', example: 1000 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 0 })
  minimumPointsForRedemption?: number;

  @ApiPropertyOptional({ 
    description: 'Point value in currency (decimal string for precision)', 
    example: '0.0100',
    type: 'string',
    pattern: '^\\d+(\\.\\d{1,4})?$'
  })
  @IsOptional()
  @IsString()
  @Matches(/^\d+(\.\d{1,4})?$/, {
    message: 'Point value must be a valid decimal number with up to 4 decimal places'
  })
  pointValue?: string;

  @ApiPropertyOptional({ 
    description: 'Maximum percentage of bill that can be paid with points (decimal string for precision)', 
    example: '75.00',
    type: 'string',
    pattern: '^\\d+(\\.\\d{1,2})?$'
  })
  @IsOptional()
  @IsString()
  @Matches(/^\d+(\.\d{1,2})?$/, {
    message: 'Max redemption percentage must be a valid decimal number with up to 2 decimal places'
  })
  maxRedemptionPercentage?: string;

  @ApiPropertyOptional({ 
    description: 'Available redemption categories', 
    type: [String],
    example: ['ROOM_DISCOUNT', 'SERVICE_CREDIT', 'GIFT_CARDS', 'EXPERIENCES']
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @ArrayMaxSize(20, { message: 'Maximum 20 redemption categories allowed' })
  redemptionCategories?: string[];
}

export class LoyaltyProgramStatsOptionalDto {
  @ApiPropertyOptional({ description: 'Total members enrolled in program', example: 1250 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 0 })
  totalMembers?: number;

  @ApiPropertyOptional({ description: 'Active members in last 90 days', example: 980 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 0 })
  activeMembers?: number;

  @ApiPropertyOptional({ description: 'Total points awarded to date', example: 2500000 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 0 })
  totalPointsAwarded?: number;

  @ApiPropertyOptional({ description: 'Total points redeemed to date', example: 750000 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 0 })
  totalPointsRedeemed?: number;

  @ApiPropertyOptional({ description: 'Average points per member', example: 2040.8 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  averagePointsPerMember?: number;
}

export class LoyaltyProgramDto {
  @ApiProperty({ description: 'Program ID' })
  id: string;

  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiPropertyOptional({ description: 'Hotel ID (optional, null if program is tenant-level)' })
  hotelId?: string;

  @ApiProperty({ description: 'Program name' })
  name: string;

  @ApiPropertyOptional({ description: 'Program description' })
  description?: string;

  @ApiPropertyOptional({ description: 'Program start date (ISO date string)', example: '2024-01-01T00:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'Program end date (ISO date string)', example: '2024-12-31T23:59:59.999Z' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiProperty({ description: 'Active status' })
  isActive: boolean;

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

  @ApiPropertyOptional({ description: 'Points validity period' })
  pointsValidityPeriod?: number;

  @ApiPropertyOptional({ description: 'Program tiers', type: [LoyaltyTierDto] })
  tiers?: LoyaltyTierDto[];

  @ApiProperty({ description: 'Creation timestamp' })
  createdAt: string;

  @ApiProperty({ description: 'Last update timestamp' })
  updatedAt: string;

  @ApiPropertyOptional({ description: 'Program statistics (null if not requested)' })
  @IsOptional()
  @ValidateNested()
  @Type(() => LoyaltyProgramStatsOptionalDto)
  stats?: LoyaltyProgramStatsOptionalDto | null;
}

class LoyaltyProgramStatsProgramDto {
  @ApiProperty({ description: 'Program ID' })
  id: string;

  @ApiProperty({ description: 'Program name' })
  name: string;

  @ApiProperty({ description: 'Active status' })
  isActive: boolean;

  @ApiProperty({ description: 'Total members enrolled' })
  totalMembers: number;

  @ApiProperty({ description: 'Total points issued' })
  totalPointsIssued: number;
}

export class LoyaltyProgramStatsDto {
  @ApiProperty({ description: 'Total loyalty programs' })
  totalPrograms: number;

  @ApiProperty({ description: 'Active programs' })
  activePrograms: number;

  // @ApiProperty({ description: 'Total enrolled members across all programs' })
  // totalMembers: number;

  // @ApiProperty({ description: 'Total points issued' })
  // totalPointsIssued: number;

  // @ApiProperty({ description: 'Total points redeemed' })
  // totalPointsRedeemed: number;

  // @ApiProperty({ description: 'Average member lifetime value' })
  // averageMemberValue: number;

  @ApiPropertyOptional({ description: 'Program performance metrics', type: [LoyaltyProgramStatsProgramDto] })
  programMetrics?: LoyaltyProgramStatsProgramDto[];
}

export class LoyaltyProgramsListResponseDto {
  @ApiProperty({ description: 'List of loyalty programs', type: [LoyaltyProgramDto] })
  data: LoyaltyProgramDto[];

  @ApiProperty({ description: 'Total number of programs' })
  total: number;

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Number of items per page' })
  limit: number;
}

export class LoyaltyTiersListResponseDto {
  @ApiProperty({ description: 'List of loyalty tiers', type: [LoyaltyTierDto] })
  tiers: LoyaltyTierDto[];

  @ApiProperty({ description: 'Total number of tiers' })
  total: number;
}

// Loyalty Member DTOs
export class LoyaltyMemberDto {
  @ApiProperty({ description: 'Member ID' })
  id: string;

  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Customer ID' })
  customerId: string;

  @ApiProperty({ description: 'Program ID' })
  programId: string;

  @ApiProperty({ description: 'Membership ID' })
  membershipId: string;

  @ApiPropertyOptional({ description: 'Current tier ID' })
  currentTierId?: string;

  @ApiProperty({ description: 'Current points balance' })
  pointsBalance: number;

  @ApiProperty({ description: 'Lifetime points accumulated' })
  lifetimePoints: number;

  @ApiProperty({ description: 'Join date (ISO string)' })
  joinDate: string;

  @ApiPropertyOptional({ description: 'Tier achieved date (ISO string)' })
  tierAchievedDate?: string;

  @ApiPropertyOptional({ description: 'Tier expiration date (ISO string)' })
  tierExpirationDate?: string;

  @ApiPropertyOptional({ description: 'Last activity date (ISO string)' })
  lastActivityDate?: string;

  @ApiProperty({ description: 'Active status' })
  isActive: boolean;

  @ApiProperty({ description: 'Creation timestamp (ISO string)' })
  createdAt: string;

  @ApiProperty({ description: 'Last update timestamp (ISO string)' })
  updatedAt: string;

  @ApiPropertyOptional({ description: 'Customer details' })
  customer?: CustomerDto;

  @ApiPropertyOptional({ description: 'Program details' })
  program?: LoyaltyProgramDto;

  @ApiPropertyOptional({ description: 'Current tier details' })
  currentTier?: LoyaltyTierDto;

  @ApiPropertyOptional({ description: 'Total points earned' })
  totalPointsEarned?: number;

  @ApiPropertyOptional({ description: 'Total points redeemed' })
  totalPointsRedeemed?: number;
}

export class MembersByTierDto {
  @ApiProperty({ description: 'Tier ID' })
  tierId: string;

  @ApiProperty({ description: 'Tier name' })
  tierName: string;

  @ApiProperty({ description: 'Number of members' })
  memberCount: number;

  @ApiProperty({ description: 'Average points per member' })
  averagePoints: number;
}

export class MembersByProgramDto {
  @ApiProperty({ description: 'Program ID' })
  programId: string;

  @ApiProperty({ description: 'Program name' })
  programName: string;

  @ApiProperty({ description: 'Number of members' })
  memberCount: number;
}

export class LoyaltyMemberStatsDto {
  @ApiProperty({ description: 'Total loyalty members' })
  totalMembers: number;

  @ApiProperty({ description: 'Active members (isActive = true)' })
  activeMembers: number;

  @ApiProperty({ description: 'Inactive members (isActive = false)' })
  inactiveMembers: number;

  @ApiProperty({ description: 'Total points distributed across all members' })
  totalPoints: number;

  @ApiProperty({ description: 'Average points per member' })
  averagePointsPerMember: number;

  @ApiProperty({
    description: 'Members breakdown by tier',
    type: [MembersByTierDto]
  })
  membersByTier: MembersByTierDto[];

  @ApiProperty({
    description: 'Members breakdown by program',
    type: [MembersByProgramDto]
  })
  membersByProgram: MembersByProgramDto[];
}

export class LoyaltyMembersListResponseDto {
  @ApiProperty({ description: 'List of loyalty members', type: [LoyaltyMemberDto] })
  data: LoyaltyMemberDto[];

  @ApiProperty({ description: 'Total number of members' })
  total: number;

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Number of items per page' })
  limit: number;

  // @ApiProperty({ description: 'Total number of pages' })
  // totalPages: number;
}

// Loyalty Transaction DTOs
export class LoyaltyTransactionDto {
  @ApiProperty({ description: 'Transaction ID' })
  id: string;

  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Member ID' })
  memberId: string;

  @ApiProperty({ description: 'Program ID' })
  programId: string;

  @ApiProperty({ description: 'Customer ID' })
  customerId: string;

  @ApiProperty({ description: 'Transaction type (EARN, REDEEM, ADJUST, EXPIRE, BONUS)' })
  type: string;

  @ApiProperty({ description: 'Points amount changed (positive or negative)' })
  pointsAmount: number;

  @ApiPropertyOptional({ description: 'Transaction description' })
  description?: string;

  @ApiPropertyOptional({ description: 'Reference ID for the transaction' })
  referenceId?: string;

  @ApiPropertyOptional({ description: 'Reference type for the transaction' })
  referenceType?: string;

  @ApiProperty({ description: 'Current member points balance' })
  balance: number;

  @ApiProperty({ description: 'Points balance before this transaction' })
  balanceBefore: number;

  @ApiProperty({ description: 'Points balance after this transaction' })
  balanceAfter: number;

  @ApiPropertyOptional({ description: 'Additional metadata' })
  metadata?: Record<string, any>;

  @ApiProperty({ description: 'Transaction date' })
  transactionDate: string;

  @ApiPropertyOptional({ description: 'Points expiration date' })
  pointsExpirationDate?: string;

  @ApiPropertyOptional({ description: 'Related interaction ID (e.g., booking, service)' })
  relatedInteractionId?: string;

  @ApiPropertyOptional({ description: 'Staff member ID who processed the transaction' })
  staffId?: string;

  @ApiProperty({ description: 'Creation timestamp' })
  createdAt: string;

  @ApiProperty({ description: 'Last update timestamp' })
  updatedAt: string;

  @ApiPropertyOptional({ description: 'Member details' })
  member?: LoyaltyMemberDto;
}

export class LoyaltyTransactionsListResponseDto {
  @ApiProperty({ description: 'List of loyalty transactions', type: [LoyaltyTransactionDto] })
  transactions: LoyaltyTransactionDto[];

  @ApiProperty({ description: 'Total number of transactions' })
  total: number;

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Number of items per page' })
  limit: number;

  // @ApiProperty({ description: 'Total number of pages' })
  // totalPages: number;
}

// Marketing Performance DTOs
export class MarketingPerformanceMonthDto {
  @ApiProperty({ description: 'Month (YYYY-MM format)' })
  month: string;

  @ApiProperty({ description: 'Email campaigns sent in this month' })
  emailCampaigns: number;

  @ApiProperty({ description: 'SMS campaigns sent in this month' })
  smsCampaigns: number;

  @ApiProperty({ 
    description: 'Total revenue generated from marketing (decimal string for precision)',
    example: '125000.75'
  })
  totalRevenue: string;

  @ApiProperty({ 
    description: 'Average open rate for the month (decimal string)',
    example: '24.50'
  })
  avgOpenRate: string;

  @ApiProperty({ description: 'Total customers reached in this month' })
  customersReached: number;
}

export class TopPerformingCampaignDto {
  @ApiProperty({ description: 'Campaign ID' })
  id: string;

  @ApiProperty({ description: 'Campaign name' })
  name: string;

  @ApiProperty({ description: 'Campaign type' })
  type: string;

  @ApiProperty({ 
    description: 'Open rate (decimal string for precision)',
    example: '45.75'
  })
  openRate: string;

  @ApiProperty({ 
    description: 'Click rate (decimal string for precision)',
    example: '12.30'
  })
  clickRate: string;

  @ApiProperty({ 
    description: 'Revenue generated (decimal string for precision)',
    example: '25000.50'
  })
  revenueGenerated: string;

  @ApiProperty({ description: 'Number of recipients' })
  recipients: number;

  @ApiProperty({ description: 'Campaign sent date' })
  sentAt: string;
}

// Enhanced Marketing DTOs
export class MarketingStatsDto {
  @ApiProperty({ description: 'Total email campaigns sent' })
  totalEmailCampaigns: number;

  @ApiProperty({ description: 'Total SMS campaigns sent' })
  totalSmsCampaigns: number;

  @ApiProperty({ description: 'Total automation rules configured' })
  totalAutomationRules: number;

  @ApiProperty({ description: 'Number of active automation rules' })
  activeAutomationRules: number;

  @ApiProperty({ 
    description: 'Average email open rate (decimal string for precision)', 
    example: '23.45',
    type: 'string',
    pattern: '^\\d+(\\.\\d{1,2})?$'
  })
  avgEmailOpenRate: string;

  @ApiProperty({ 
    description: 'Average email click rate (decimal string for precision)', 
    example: '8.75',
    type: 'string',
    pattern: '^\\d+(\\.\\d{1,2})?$'
  })
  avgEmailClickRate: string;

  @ApiProperty({ 
    description: 'Average SMS delivery rate (decimal string for precision)', 
    example: '97.80',
    type: 'string',
    pattern: '^\\d+(\\.\\d{1,2})?$'
  })
  avgSmsDeliveryRate: string;

  @ApiProperty({ 
    description: 'Total revenue generated from marketing campaigns (decimal string for precision)',
    example: '1250000.75',
    type: 'string',
    pattern: '^\\d+(\\.\\d{1,2})?$'
  })
  totalRevenue: string;

  @ApiProperty({ description: 'Total customers reached across all campaigns' })
  totalCustomersReached: number;

  @ApiProperty({ description: 'Emails sent in current month' })
  emailsSentThisMonth: number;

  @ApiProperty({ description: 'SMS sent in current month' })
  smseSentThisMonth: number;

  @ApiPropertyOptional({ 
    description: 'Campaign performance breakdown by month', 
    type: [MarketingPerformanceMonthDto]
  })
  performanceByMonth?: MarketingPerformanceMonthDto[];

  @ApiPropertyOptional({ 
    description: 'Top performing campaigns with metrics', 
    type: [TopPerformingCampaignDto]
  })
  topPerformingCampaigns?: TopPerformingCampaignDto[];
}

export class EmailCampaignDto {
  @ApiProperty({ description: 'Campaign ID' })
  id: string;

  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Campaign name' })
  name: string;

  @ApiPropertyOptional({ description: 'Campaign description' })
  description?: string;

  @ApiProperty({ description: 'Email subject' })
  subject: string;

  @ApiProperty({ description: 'Email content' })
  content: string;

  @ApiProperty({ description: 'Campaign type', enum: ['promotional', 'transactional', 'loyalty', 'newsletter'] })
  type: string;

  @ApiProperty({ description: 'Campaign status', enum: ['draft', 'scheduled', 'active', 'paused', 'completed'] })
  status: string;

  @ApiPropertyOptional({ description: 'Template ID reference' })
  templateId?: string;

  @ApiPropertyOptional({ description: 'Target segment ID reference' })
  targetSegmentId?: string;

  @ApiPropertyOptional({ description: 'Scheduled send time (ISO string)' })
  scheduledAt?: string;

  @ApiPropertyOptional({ description: 'Actual sent time (ISO string)' })
  sentAt?: string;

  @ApiProperty({ description: 'Recipients count' })
  recipientsCount: number;

  @ApiPropertyOptional({ description: 'Campaign statistics with decimal precision', type: 'object', additionalProperties: true })
  stats?: {
    totalRecipients: number;
    delivered: number;
    opened: number;
    clicked: number;
    unsubscribed: number;
    bounced: number;
    openRate: string; // Decimal string for precision
    clickRate: string; // Decimal string for precision
    unsubscribeRate: string; // Decimal string for precision
    bounceRate: string; // Decimal string for precision
  };

  @ApiProperty({ description: 'Creation timestamp (ISO string)' })
  createdAt: string;

  @ApiProperty({ description: 'Last update timestamp (ISO string)' })
  updatedAt: string;

  @ApiPropertyOptional({ description: 'Created by user ID' })
  createdBy?: string;
}

export class EmailCampaignStatsDto {
  @ApiProperty({ description: 'Total recipients count' })
  totalRecipients: number;

  @ApiProperty({ description: 'Successfully delivered count' })
  delivered: number;

  @ApiProperty({ description: 'Email opens count' })
  opened: number;

  @ApiProperty({ description: 'Email clicks count' })
  clicked: number;

  @ApiProperty({ description: 'Unsubscribe count' })
  unsubscribed: number;

  @ApiProperty({ description: 'Bounce count' })
  bounced: number;

  @ApiProperty({ 
    description: 'Open rate as decimal string for precision', 
    example: '23.45',
    type: 'string',
    pattern: '^\\d+(\\.\\d{1,2})?$'
  })
  openRate: string;

  @ApiProperty({ 
    description: 'Click rate as decimal string for precision', 
    example: '5.67',
    type: 'string',
    pattern: '^\\d+(\\.\\d{1,2})?$'
  })
  clickRate: string;

  @ApiProperty({ 
    description: 'Unsubscribe rate as decimal string for precision', 
    example: '0.12',
    type: 'string',
    pattern: '^\\d+(\\.\\d{1,2})?$'
  })
  unsubscribeRate: string;

  @ApiProperty({ 
    description: 'Bounce rate as decimal string for precision', 
    example: '1.23',
    type: 'string',
    pattern: '^\\d+(\\.\\d{1,2})?$'
  })
  bounceRate: string;
}

export class EmailCampaignsListResponseDto {
  @ApiProperty({ description: 'List of email campaigns', type: [EmailCampaignDto] })
  campaigns: EmailCampaignDto[];

  @ApiProperty({ description: 'Total number of campaigns' })
  total: number;

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Number of items per page' })
  limit: number;

  // @ApiProperty({ description: 'Total number of pages' })
  // totalPages: number;
}

export class SMSCampaignDto {
  @ApiProperty({ description: 'Campaign ID' })
  id: string;

  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Campaign name' })
  name: string;

  @ApiPropertyOptional({ description: 'Campaign description' })
  description?: string;

  @ApiProperty({ description: 'SMS message' })
  message: string;

  @ApiProperty({ description: 'Campaign status' })
  status: string;

  @ApiPropertyOptional({ description: 'Scheduled send time' })
  scheduledAt?: string;

  @ApiPropertyOptional({ description: 'Actual sent time' })
  sentAt?: string;

  @ApiProperty({ description: 'Recipients count' })
  recipientsCount: number;

  @ApiPropertyOptional({ description: 'Delivery stats' })
  deliveryStats?: any;

  @ApiProperty({ description: 'Creation timestamp' })
  createdAt: string;

  @ApiProperty({ description: 'Last update timestamp' })
  updatedAt: string;
}

export class SMSCampaignsListResponseDto {
  @ApiProperty({ description: 'List of SMS campaigns', type: [SMSCampaignDto] })
  campaigns: SMSCampaignDto[];

  @ApiProperty({ description: 'Total number of campaigns' })
  total: number;

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Number of items per page' })
  limit: number;

  // @ApiProperty({ description: 'Total number of pages' })
  // totalPages: number;
}

export class AutomationRuleDto {
  @ApiProperty({ description: 'Rule ID' })
  id: string;

  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Rule name' })
  name: string;

  @ApiPropertyOptional({ description: 'Rule description' })
  description?: string;

  @ApiProperty({ description: 'Rule type' })
  ruleType: string;

  @ApiProperty({ description: 'Trigger conditions' })
  triggerConditions: any;

  @ApiProperty({ description: 'Actions to execute' })
  actions: any;

  @ApiProperty({ description: 'Active status' })
  isActive: boolean;

  @ApiPropertyOptional({ description: 'Rule priority' })
  priority?: number;

  @ApiProperty({ description: 'Execution count' })
  executionCount: number;

  @ApiProperty({ description: 'Creation timestamp' })
  createdAt: string;

  @ApiProperty({ description: 'Last update timestamp' })
  updatedAt: string;
}

export class AutomationRulesListResponseDto {
  @ApiProperty({ description: 'List of automation rules', type: [AutomationRuleDto] })
  rules: AutomationRuleDto[];

  @ApiProperty({ description: 'Total number of rules' })
  total: number;

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Number of items per page' })
  limit: number;

  // @ApiProperty({ description: 'Total number of pages' })
  // totalPages: number;
}

// Feedback DTOs
export class FeedbackStatsDto {
  @ApiProperty({ description: 'Total feedback received' })
  totalFeedback: number;

  @ApiProperty({ description: 'Pending feedback count' })
  pendingCount: number;

  @ApiProperty({ description: 'Average rating' })
  averageRating: number;

  @ApiProperty({ description: 'NPS Score' })
  npsScore: number;

  @ApiProperty({ description: 'Response time' })
  responseTime: number;

  @ApiProperty({ description: 'Satisfaction' })
  satisfaction: Record<string, number>;

  // @ApiProperty({ description: 'Response rate percentage' })
  // responseRate: number;

  // @ApiProperty({ description: 'Feedback by rating breakdown' })
  // ratingBreakdown: any;

  // @ApiProperty({ description: 'Feedback trends by month' })
  // trendsbyMonth: any[];

  // @ApiPropertyOptional({ description: 'Top feedback categories' })
  // topCategories?: any[];
}

export class CustomerFeedbackDto {
  @ApiProperty({ description: 'Feedback ID' })
  id: string;

  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Customer ID' })
  customerId: string;

  @ApiProperty({ description: 'Feedback rating' })
  rating: number;

  @ApiPropertyOptional({ description: 'Feedback comment' })
  comment?: string;

  @ApiPropertyOptional({ description: 'Feedback category' })
  category?: string;

  @ApiProperty({ description: 'Feedback date' })
  feedbackDate: string;

  @ApiPropertyOptional({ description: 'Response message' })
  response?: string;

  @ApiPropertyOptional({ description: 'Response date' })
  responseDate?: string;

  @ApiPropertyOptional({ description: 'Staff who responded' })
  respondedBy?: string;

  @ApiProperty({ description: 'Creation timestamp' })
  createdAt: string;

  @ApiPropertyOptional({ description: 'Customer details' })
  customer?: CustomerDto;
}

export class FeedbackListResponseDto {
  @ApiProperty({ description: 'List of feedback', type: [CustomerFeedbackDto] })
  data: CustomerFeedbackDto[];

  @ApiProperty({ description: 'Total number of feedback items' })
  total: number;

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Number of items per page' })
  limit: number;

  // @ApiProperty({ description: 'Total number of pages' })
  // totalPages: number;
}

export class NPSResponseDto {
  @ApiProperty({ description: 'NPS Response ID' })
  id: string;

  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Customer ID' })
  customerId: string;

  @ApiProperty({ description: 'NPS score (0-10)' })
  score: number;

  @ApiProperty({ description: 'NPS category' })
  category: string;

  @ApiPropertyOptional({ description: 'Additional comments' })
  comment?: string;

  @ApiProperty({ description: 'Response date' })
  responseDate: string;

  @ApiProperty({ description: 'Creation timestamp' })
  createdAt: string;

  @ApiPropertyOptional({ description: 'Customer details' })
  customer?: CustomerDto;
}

export class NPSResponsesListResponseDto {
  @ApiProperty({ description: 'List of NPS responses', type: [NPSResponseDto] })
  data: NPSResponseDto[];

  @ApiProperty({ description: 'Total number of NPS responses' })
  total: number;

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Number of items per page' })
  limit: number;

  // @ApiProperty({ description: 'Total number of pages' })
  // totalPages: number;
}

// Segmentation DTOs
export class CustomerSegmentationStatsDto {
  @ApiProperty({ description: 'Total customer segments' })
  totalSegments: number;

  @ApiProperty({ description: 'Active segments' })
  activeSegments: number;

  @ApiProperty({ description: 'Total segmented customers' })
  totalSegmentedCustomers: number;

  @ApiProperty({ description: 'Average segment size' })
  averageSegmentSize: number;

  @ApiProperty({ description: 'Segment performance metrics' })
  segmentPerformance: any[];
}

export class CustomerSegmentDto {
  @ApiProperty({ description: 'Segment ID' })
  id: string;

  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Segment name' })
  name: string;

  @ApiPropertyOptional({ description: 'Segment description' })
  description?: string;

  @ApiProperty({ enum: ['RFM', 'BEHAVIORAL', 'DEMOGRAPHIC', 'VALUE_BASED'], description: 'Type of segmentation' })
  segmentType: string;

  @ApiProperty({ enum: ['ACTIVE', 'INACTIVE', 'ARCHIVED'], description: 'Segment status' })
  status: string;

  @ApiPropertyOptional({ description: 'Segmentation criteria' })
  criteria?: any;

  @ApiPropertyOptional({ description: 'RFM segmentation rules' })
  rfmRules?: {
    recencyMin?: number;
    recencyMax?: number;
    frequencyMin?: number;
    frequencyMax?: number;
    monetaryMin?: number;
    monetaryMax?: number;
  };

  @ApiPropertyOptional({ description: 'Behavioral segmentation rules' })
  behavioralRules?: {
    bookingFrequency?: string;
    lastBookingDays?: number;
    preferredSeasons?: string[];
    roomPreferences?: string[];
    servicePreferences?: string[];
  };

  @ApiPropertyOptional({ description: 'Demographic segmentation rules' })
  demographicRules?: {
    ageMin?: number;
    ageMax?: number;
    gender?: string;
    nationality?: string[];
    languagePreferences?: string[];
  };

  @ApiPropertyOptional({ description: 'Value-based segmentation rules' })
  valueRules?: {
    clvMin?: number;
    clvMax?: number;
    avgBookingValueMin?: number;
    avgBookingValueMax?: number;
    totalSpentMin?: number;
    totalSpentMax?: number;
  };

  @ApiProperty({ description: 'Customer count in segment' })
  customerCount: number;

  @ApiPropertyOptional({ description: 'Last calculated timestamp' })
  lastCalculatedAt?: Date;

  @ApiProperty({ description: 'Whether to automatically update segment membership' })
  autoUpdate: boolean;

  @ApiPropertyOptional({ description: 'Update frequency for auto-updates' })
  updateFrequency?: string;

  @ApiPropertyOptional({ description: 'Created by user ID' })
  createdBy?: string;

  @ApiProperty({ description: 'Creation timestamp' })
  createdAt: Date;

  @ApiProperty({ description: 'Last update timestamp' })
  updatedAt: Date;
}

export class CustomerSegmentsListResponseDto {
  @ApiProperty({ description: 'List of customer segments', type: [CustomerSegmentDto] })
  data: CustomerSegmentDto[];

  @ApiProperty({ description: 'Total number of segments' })
  total: number;

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Number of items per page' })
  limit: number;

  // @ApiProperty({ description: 'Total number of pages' })
  // totalPages: number;
}

export class SegmentMembersListResponseDto {
  @ApiProperty({ description: 'List of segment members', type: [CustomerDto] })
  data: CustomerDto[];

  @ApiProperty({ description: 'Total number of members' })
  total: number;

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Number of items per page' })
  limit: number;

  // @ApiProperty({ description: 'Total number of pages' })
  // totalPages: number;
}

export class MessageResponseDto {
  @ApiProperty({ description: 'Response message' })
  message: string;
}

// Customer Relationship DTOs
export class CustomerBookingsResponseDto {
  @ApiProperty({ description: 'List of customer bookings', type: [BookingDto] })
  data: BookingDto[];

  @ApiProperty({ description: 'Total number of bookings' })
  total: number;

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Number of items per page' })
  limit: number;

  // @ApiProperty({ description: 'Total number of pages' })
  // totalPages: number;
}

export class CustomerInteractionsResponseDto {
  @ApiProperty({ description: 'List of customer interactions', type: [InteractionDto] })
  data: InteractionDto[];

  @ApiProperty({ description: 'Total number of interactions' })
  total: number;

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Number of items per page' })
  limit: number;

  // @ApiProperty({ description: 'Total number of pages' })
  // totalPages: number;
}

// Analytics DTOs
export class CustomerAnalyticsDto {
  @ApiProperty({ description: 'Total customers analyzed' })
  totalCustomers: number;

  @ApiProperty({ description: 'Customer acquisition metrics' })
  acquisitionMetrics: any;

  @ApiProperty({ description: 'Customer retention metrics' })
  retentionMetrics: any;

  @ApiProperty({ description: 'Customer lifetime value metrics' })
  lifetimeValueMetrics: any;

  @ApiProperty({ description: 'Customer behavior patterns' })
  behaviorPatterns: any;

  @ApiProperty({ description: 'Segmentation insights' })
  segmentationInsights: any;

  @ApiPropertyOptional({ description: 'Regional performance' })
  regionalPerformance?: any;

  @ApiPropertyOptional({ description: 'Channel performance' })
  channelPerformance?: any;
}

// Loyalty Analytics DTOs
class LoyaltyOverviewDto {
  @ApiProperty({ description: 'Total members', example: 5000 })
  totalMembers: number;

  @ApiProperty({ description: 'Active members (90-day activity)', example: 3500 })
  activeMembers: number;

  @ApiProperty({ description: 'New members in period', example: 250 })
  newMembersThisPeriod: number;

  @ApiProperty({ description: 'Total points earned', example: 150000 })
  totalPointsEarned: number;

  @ApiProperty({ description: 'Total points redeemed', example: 45000 })
  totalPointsRedeemed: number;

  @ApiProperty({ description: 'Outstanding points balance', example: 105000 })
  pointsOutstanding: number;

  @ApiProperty({ description: 'Average points per member', example: 21 })
  averagePointsPerMember: number;

  @ApiProperty({ description: 'Member retention rate (%)', example: 78.5 })
  memberRetentionRate: number;

  @ApiProperty({ description: 'Program engagement rate (%)', example: 68.2 })
  programEngagementRate: number;
}

class MembershipGrowthDto {
  @ApiProperty({ description: 'Date (ISO 8601)', example: '2024-01-01' })
  date: string;

  @ApiProperty({ description: 'New members on this date', example: 45 })
  newMembers: number;

  @ApiProperty({ description: 'Total members cumulative', example: 5000 })
  totalMembers: number;
}

class TierDistributionItemDto {
  @ApiProperty({ description: 'Tier name', example: 'Gold' })
  tier: string;

  @ApiProperty({ description: 'Member count', example: 1250 })
  members: number;

  @ApiProperty({ description: 'Percentage of total', example: 25.0 })
  percentage: number;

  @ApiProperty({ description: 'Average spend (VND)', example: 5000000 })
  averageSpend: number;
}

class PopularRedemptionDto {
  @ApiProperty({ description: 'Reward item name', example: 'Free Night Upgrade' })
  item: string;

  @ApiProperty({ description: 'Redemption count', example: 450 })
  count: number;

  @ApiProperty({ description: 'Points required', example: 1000 })
  points: number;
}

class PointsActivityDto {
  @ApiProperty({ description: 'Total earned', example: 150000 })
  totalEarned: number;

  @ApiProperty({ description: 'Total redeemed', example: 45000 })
  totalRedeemed: number;

  @ApiProperty({ description: 'Redemption rate (%)', example: 30.0 })
  redemptionRate: number;

  @ApiProperty({ description: 'Average earn per transaction', example: 125 })
  averageEarnPerTransaction: number;

  @ApiProperty({ description: 'Average redemption per transaction', example: 380 })
  averageRedemptionPerTransaction: number;

  @ApiProperty({
    description: 'Popular redemptions',
    type: [PopularRedemptionDto],
  })
  popularRedemptions: PopularRedemptionDto[];
}

class MemberVsNonMemberSpendDto {
  @ApiProperty({ description: 'Member average spend', example: 3500000 })
  memberAverage: number;

  @ApiProperty({ description: 'Non-member average spend', example: 2000000 })
  nonMemberAverage: number;

  @ApiProperty({ description: 'Uplift percentage', example: 75.0 })
  uplift: number;
}

class RevenueImpactDto {
  @ApiProperty({
    description: 'Total revenue from members',
    example: 175000000,
  })
  totalRevenueFromMembers: number;

  @ApiProperty({ description: 'Average revenue per member', example: 3500000 })
  averageRevenuePerMember: number;

  @ApiProperty({ description: 'Incremental revenue', example: 52500000 })
  incrementalRevenue: number;

  @ApiProperty({
    description: 'Member vs non-member comparison',
    type: MemberVsNonMemberSpendDto,
  })
  memberVsNonMemberSpend: MemberVsNonMemberSpendDto;
}

export class LoyaltyAnalyticsDto {
  @ApiProperty({
    description: 'Program overview metrics',
    type: LoyaltyOverviewDto,
  })
  overview: LoyaltyOverviewDto;

  @ApiProperty({
    description: 'Membership growth over time',
    type: [MembershipGrowthDto],
  })
  membershipGrowth: MembershipGrowthDto[];

  @ApiProperty({
    description: 'Tier distribution',
    type: [TierDistributionItemDto],
  })
  tierDistribution: TierDistributionItemDto[];

  @ApiProperty({ description: 'Points activity metrics', type: PointsActivityDto })
  pointsActivity: PointsActivityDto;

  @ApiProperty({
    description: 'Revenue impact analysis',
    type: RevenueImpactDto,
  })
  revenueImpact: RevenueImpactDto;
}

// Loyalty Campaign DTOs
export class CampaignRulesDto {
  @ApiPropertyOptional({ description: 'Points multiplier (e.g., 2x, 3x)' })
  multiplier?: number;

  @ApiPropertyOptional({ description: 'Fixed bonus points to award' })
  bonus_points?: number;

  @ApiPropertyOptional({ description: 'Minimum spend requirement (VND)' })
  min_spend?: number;

  @ApiPropertyOptional({ description: 'Maximum bonus points cap' })
  max_bonus?: number;

  @ApiPropertyOptional({ description: 'Eligible tier IDs', type: [String] })
  eligible_tiers?: string[];

  @ApiPropertyOptional({ description: 'Eligible service types', type: [String] })
  eligible_services?: string[];

  @ApiPropertyOptional({ description: 'Maximum uses per customer' })
  max_uses_per_customer?: number;

  @ApiPropertyOptional({ description: 'Total campaign budget (VND)' })
  total_budget?: number;
}

export class CampaignConditionsDto {
  @ApiPropertyOptional({ description: 'Target customer segment IDs', type: [String] })
  customer_segments?: string[];

  @ApiPropertyOptional({ description: 'Qualifying booking types', type: [String] })
  booking_types?: string[];

  @ApiPropertyOptional({ description: 'Qualifying room categories', type: [String] })
  room_categories?: string[];

  @ApiPropertyOptional({ description: 'Minimum nights stay requirement' })
  minimum_nights?: number;

  @ApiPropertyOptional({ description: 'Advance booking days required' })
  advance_booking_days?: number;

  @ApiPropertyOptional({ description: 'Exclude corporate bookings' })
  exclude_corporate?: boolean;
}

export class CampaignPerformanceMetricDto {
  @ApiProperty({ description: 'Campaign ID' })
  campaignId: string;

  @ApiProperty({ description: 'Campaign name' })
  campaignName: string;

  @ApiProperty({ description: 'Total participants' })
  participants: number;

  @ApiProperty({ description: 'Total points awarded' })
  pointsAwarded: number;

  @ApiProperty({ description: 'Cost to date (VND)' })
  costToDate: number;

  @ApiProperty({ description: 'Conversion rate (%)' })
  conversionRate: number;

  @ApiProperty({ description: 'ROI percentage' })
  roi: number;
}

export class LoyaltyCampaignDto {
  @ApiProperty({ description: 'Campaign ID' })
  id: string;

  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Campaign name' })
  name: string;

  @ApiPropertyOptional({ description: 'Campaign description' })
  description?: string;

  @ApiProperty({ description: 'Campaign type' })
  campaignType: string;

  @ApiProperty({ description: 'Start date (ISO 8601)' })
  startDate: string;

  @ApiProperty({ description: 'End date (ISO 8601)' })
  endDate: string;

  @ApiProperty({ description: 'Campaign rules configuration', type: CampaignRulesDto })
  @ValidateNested()
  @Type(() => CampaignRulesDto)
  rules: CampaignRulesDto;

  @ApiPropertyOptional({ description: 'Campaign conditions', type: CampaignConditionsDto })
  @ValidateNested()
  @Type(() => CampaignConditionsDto)
  conditions?: CampaignConditionsDto;

  @ApiProperty({ description: 'Campaign status' })
  status: string;

  @ApiPropertyOptional({ description: 'Active flag' })
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'Campaign budget (VND)' })
  budget?: number;

  @ApiPropertyOptional({ description: 'Participants count' })
  participantsCount?: number;

  @ApiPropertyOptional({ description: 'Participation count' })
  participationCount?: number;

  @ApiPropertyOptional({ description: 'Points awarded through this campaign' })
  pointsAwarded?: number;

  @ApiPropertyOptional({ description: 'Cost to date (VND)' })
  costToDate?: number;

  @ApiPropertyOptional({ description: 'Created by user ID' })
  createdBy?: string;

  @ApiProperty({ description: 'Creation timestamp (ISO 8601)' })
  createdAt: string;

  @ApiProperty({ description: 'Last update timestamp (ISO 8601)' })
  updatedAt: string;
}

export class LoyaltyCampaignsListResponseDto {
  @ApiProperty({ description: 'List of loyalty campaigns', type: [LoyaltyCampaignDto] })
  data: LoyaltyCampaignDto[];

  @ApiProperty({ description: 'Total number of campaigns' })
  total: number;

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Number of items per page' })
  limit: number;

  // @ApiProperty({ description: 'Total number of pages' })
  // totalPages: number;
}

export class LoyaltyCampaignStatsDto {
  @ApiProperty({ description: 'Campaign statistics overview' })
  totalCampaigns?: number;

  @ApiProperty({ description: 'Active campaigns count' })
  activeCampaigns?: number;

  @ApiProperty({ description: 'Total members impacted' })
  totalMembersImpacted?: number;

  @ApiProperty({ description: 'Total points awarded' })
  totalPointsAwarded?: number;

  @ApiProperty({ description: 'Average redemption rate' })
  averageRedemptionRate?: number;

  @ApiProperty({
    description: 'Top campaigns',
    type: [Object]
  })
  topCampaigns?: Array<{
    id: string;
    name: string;
    membersImpacted: number;
    pointsAwarded: number;
  }>;
}

// Dashboard Campaign Performance DTO
export class DashboardCampaignPerformanceDto {
  @ApiProperty({ description: 'Campaign ID' })
  campaignId: string;

  @ApiProperty({ description: 'Campaign name' })
  name: string;

  @ApiProperty({ description: 'Engagement rate (0-100)' })
  engagement: number;

  @ApiProperty({ description: 'Return on investment (ROI) percentage' })
  roi: number;
}

// Campaign Dashboard DTO
export class CampaignDashboardDto {
  @ApiProperty({ description: 'Number of active campaigns' })
  activeCampaigns: number;

  @ApiProperty({ description: 'Number of upcoming campaigns' })
  upcomingCampaigns: number;

  @ApiProperty({ description: 'Total members enrolled in campaigns' })
  totalMembersEnrolled: number;

  @ApiProperty({ description: 'Total points distributed through campaigns' })
  totalPointsDistributed: number;

  @ApiProperty({
    description: 'Campaign performance metrics',
    type: [DashboardCampaignPerformanceDto]
  })
  @Type(() => DashboardCampaignPerformanceDto)
  campaignPerformance: DashboardCampaignPerformanceDto[];
}

// Campaign Template DTO
export class CampaignTemplateDto {
  @ApiProperty({ description: 'Template ID' })
  id: string;

  @ApiProperty({ description: 'Template name' })
  name: string;

  @ApiProperty({ description: 'Campaign type' })
  type: string;

  @ApiProperty({ description: 'Template description' })
  description: string;

  @ApiProperty({ description: 'Campaign rules', type: CampaignRulesDto })
  @ValidateNested()
  @Type(() => CampaignRulesDto)
  rules: CampaignRulesDto;

  @ApiPropertyOptional({ description: 'Campaign conditions', type: CampaignConditionsDto })
  @ValidateNested()
  @Type(() => CampaignConditionsDto)
  conditions?: CampaignConditionsDto;
}

// Campaign Analytics DTO
export class CampaignAnalyticsDto {
  @ApiProperty({ description: 'Campaign ID' })
  campaignId: string;

  @ApiProperty({ description: 'Campaign name' })
  name: string;

  @ApiProperty({ description: 'Total members in the program' })
  totalMembers: number;

  @ApiProperty({ description: 'Total participants in the campaign' })
  totalParticipants: number;

  @ApiProperty({ description: 'Conversion rate (0-100)' })
  conversionRate: number;

  @ApiProperty({ description: 'Total points awarded through this campaign' })
  totalPointsAwarded: number;

  @ApiProperty({ description: 'Average points per member' })
  averagePointsPerMember: number;

  @ApiProperty({ description: 'Return on investment (ROI) percentage' })
  roi: number;

  @ApiProperty({ description: 'Engagement rate (0-100)' })
  engagement: number;
}

// Active Campaigns List DTO
export class CampaignActiveDashboardDto {
  @ApiProperty({ description: 'List of active campaigns', type: [LoyaltyCampaignDto] })
  data: LoyaltyCampaignDto[];

  @ApiProperty({ description: 'Total number of active campaigns' })
  total: number;
}

// Points Expiration DTOs
export class PointsExpirationStatsDto {
  @ApiProperty({ description: 'Total points expiring in next 30 days' })
  pointsExpiringNext30Days: number;

  @ApiProperty({ description: 'Total points expiring in next 60 days' })
  pointsExpiringNext60Days: number;

  @ApiProperty({ description: 'Total points expiring in next 90 days' })
  pointsExpiringNext90Days: number;

  @ApiProperty({ description: 'Members affected by expiration' })
  membersAffected: number;

  @ApiProperty({ description: 'Average points per member expiring' })
  avgPointsPerMember: number;

  @ApiProperty({ description: 'Potential revenue impact' })
  potentialRevenueImpact: number;

  @ApiPropertyOptional({ description: 'Expiration breakdown by program' })
  expirationByProgram?: any[];

  @ApiPropertyOptional({ description: 'Historical expiration trends' })
  historicalTrends?: any[];
}

export class ExpirationScheduleItemDto {
  @ApiProperty({ description: 'Period identifier (e.g., "30 days", "60 days")' })
  period: string;

  @ApiProperty({ description: 'Total points expiring in this period' })
  points: number;

  @ApiProperty({ description: 'Number of members affected in this period' })
  members: number;

  @ApiProperty({ description: 'Monetary value of expiring points' })
  value: number;
}

export class NotificationDetailsDto {
  @ApiPropertyOptional({ description: 'Breakdown of notifications by status' })
  byStatus?: {
    pending?: number;
    sent?: number;
    failed?: number;
    opened?: number;
    clicked?: number;
  };

  @ApiPropertyOptional({ description: 'Breakdown of notifications by type' })
  byType?: {
    [key: string]: number;
  };

  @ApiPropertyOptional({ description: 'Failed notification details' })
  failedNotifications?: Array<{
    memberId: string;
    reason: string;
    timestamp: string;
  }>;

  @ApiPropertyOptional({ description: 'Processing summary' })
  summary?: {
    totalProcessed: number;
    successfulNotifications: number;
    failedNotifications: number;
    averageResponseTime: number;
    processedAt: string;
  };

  @ApiPropertyOptional({ description: 'Retry information for failed notifications' })
  retryInfo?: {
    retryCount: number;
    nextRetryAt: string;
    retrySchedule: string[];
  };
}

export class PointsExpirationNotificationResponseDto {
  @ApiProperty({ description: 'Operation success status' })
  success: boolean;

  @ApiProperty({ description: 'Number of notifications sent' })
  notificationsSent: number;

  @ApiProperty({ description: 'Number of members notified' })
  membersNotified: number;

  @ApiProperty({ description: 'Notification details', type: NotificationDetailsDto })
  details: NotificationDetailsDto;

  @ApiPropertyOptional({ description: 'Operation message (bilingual)' })
  message?: { en: string; vi: string; [key: string]: string };
}

export class PointsExpirationBatchDto {
  @ApiProperty({ description: 'Batch ID' })
  id: string | number;

  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Batch name/description' })
  batchName: string;

  @ApiProperty({ description: 'Type of batch operation', enum: ['EXPIRATION_PROCESSING', 'NOTIFICATION_SENDING', 'STATS_CALCULATION'] })
  batchType: string;

  @ApiProperty({ description: 'Batch status', enum: ['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED'] })
  status: string;

  @ApiProperty({ description: 'When processing started', type: String, format: 'date-time' })
  processingDate: string;

  @ApiProperty({ description: 'When batch started', type: String, format: 'date-time' })
  startedAt: string;

  @ApiPropertyOptional({ description: 'When batch completed', type: String, format: 'date-time' })
  completedAt?: string;

  @ApiProperty({ description: 'Total records in batch' })
  totalRecords: number;

  @ApiProperty({ description: 'Records successfully processed' })
  processedRecords: number;

  @ApiProperty({ description: 'Records processed successfully' })
  successfulRecords: number;

  @ApiProperty({ description: 'Records that failed' })
  failedRecords: number;

  @ApiPropertyOptional({ description: 'Records skipped' })
  skippedRecords?: number;

  @ApiPropertyOptional({ description: 'Processing duration in seconds' })
  durationSeconds?: number;

  @ApiProperty({ description: 'Source of batch trigger', enum: ['SCHEDULED_JOB', 'MANUAL', 'API_CALL', 'EVENT_TRIGGER'] })
  triggerSource: string;

  @ApiPropertyOptional({ description: 'User/system who triggered batch' })
  triggeredBy?: string;

  @ApiPropertyOptional({ description: 'Processing parameters' })
  processingParameters?: any;

  @ApiPropertyOptional({ description: 'Processing summary/statistics' })
  processingSummary?: any;

  @ApiPropertyOptional({ description: 'Error summary with details' })
  errorSummary?: any;

  @ApiPropertyOptional({ description: 'Additional error details' })
  errorDetails?: any;

  @ApiPropertyOptional({ description: 'Path to batch log file' })
  logFilePath?: string;

  @ApiProperty({ description: 'When batch was created', type: String, format: 'date-time' })
  createdAt: string;
}

// Guest Preferences DTOs
export class GuestPreferencesDto {
  @ApiProperty({ description: 'Guest email' })
  email: string;

  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiPropertyOptional({ description: 'Guest preferences data' })
  preferences?: any;

  @ApiPropertyOptional({ description: 'Room preferences' })
  roomPreferences?: any;

  @ApiPropertyOptional({ description: 'Service preferences' })
  servicePreferences?: any;

  @ApiPropertyOptional({ description: 'Dietary restrictions' })
  dietaryRestrictions?: string[];

  @ApiPropertyOptional({ description: 'Special occasions' })
  specialOccasions?: string[];

  @ApiPropertyOptional({ description: 'Communication preferences' })
  communicationPreferences?: any;

  @ApiPropertyOptional({ description: 'Accessibility requirements' })
  accessibilityRequirements?: string[];

  @ApiProperty({ description: 'Last updated timestamp' })
  updatedAt: string;
}

export class CustomerAnalyticsOverviewDto {
  @ApiProperty({ description: 'Total customers' })
  totalCustomers: number;

  @ApiProperty({ description: 'New customers' })
  newCustomers: number;

  @ApiProperty({ description: 'Active customers' })
  activeCustomers: number;

  @ApiProperty({ description: 'Churned customers' })
  churnedCustomers: number;

  @ApiProperty({ description: 'Customer growth rate' })
  customerGrowthRate: number;

  @ApiProperty({ description: 'Retention rate' })
  retentionRate: number;

  @ApiProperty({ description: 'Average lifetime value' })
  averageLifetimeValue: number;

  @ApiProperty({ description: 'Average booking value' })
  averageBookingValue: number;
}

export class GroupDto {
  @ApiProperty({ description: 'Group name' })
  name: string;

  @ApiProperty({ description: 'Group description' })
  description: string;
}

export class CustomerAnalyticsDemographicsDto {
  @ApiProperty({ description: 'Age groups', type: [GroupDto] })
  ageGroups: GroupDto[];

  @ApiProperty({ description: 'Gender distribution', type: [GroupDto] })
  genderDistribution: GroupDto[];

  @ApiProperty({ description: 'Location distribution', type: [GroupDto] })
  locationDistribution: GroupDto[];
}

export class CustomerAnalyticsBehaviorAnalysisDto {
  @ApiProperty({ description: 'Booking frequency', type: [GroupDto] })
  bookingFrequency: GroupDto[];

  @ApiProperty({ description: 'Preferred room types', type: [GroupDto] })
  preferredRoomTypes: GroupDto[];

  @ApiProperty({ description: 'Seasonal trends', type: [GroupDto] })
  seasonalTrends: GroupDto[];
}

export class CustomerAnalyticsCustomerSegmentDto {
  @ApiProperty({ description: 'Segment name' })
  segmentName: string;

  @ApiProperty({ description: 'Customer count' })
  customerCount: number;

  @ApiProperty({ description: 'Average spend' })
  avgSpend: number;

  @ApiProperty({ description: 'Average booking frequency' })
  avgBookingFrequency: number;

  @ApiProperty({ description: 'Loyalty score' })
  loyaltyScore: number;

  @ApiProperty({ description: 'Churn rate' })
  churnRate: number;

  @ApiProperty({ description: 'Description' })
  description: string;
}

export class CustomerAnalyticsTopCustomerDto {
  @ApiProperty({ description: 'Customer ID' })
  customerId: string;

  @ApiProperty({ description: 'Customer name' })
  customerName: string;

  @ApiProperty({ description: 'Email' })
  email: string;

  @ApiProperty({ description: 'Total bookings' })
  totalBookings: number;

  @ApiProperty({ description: 'Total spend' })
  totalSpend: number;

  @ApiProperty({ description: 'Last booking' })
  lastBooking: string;

  @ApiProperty({ description: 'Loyalty tier' })
  loyaltyTier: string;

  @ApiProperty({ description: 'Average booking value' })
  avgBookingValue: number;

  @ApiProperty({ description: 'Member since' })
  memberSince: string;
}

export class CustomerAnalyticsChurnAnalysisDto {
  @ApiProperty({ description: 'Churn rate' })
  churnRate: number;

  @ApiProperty({ description: 'Churn reasons', type: [GroupDto] })
  churnReasons: GroupDto[];

  @ApiProperty({ description: 'At risk customers' })
  atRiskCustomers: number;

  @ApiProperty({ description: 'Churn predictions', type: [GroupDto] })
  churnPredictions: GroupDto[];
}

export class CustomerAnalyticsResponseDto {
  @ApiProperty({ description: 'Overview', type: CustomerAnalyticsOverviewDto })
  overview: CustomerAnalyticsOverviewDto;

  @ApiProperty({ description: 'Demographics', type: CustomerAnalyticsDemographicsDto })
  demographics: CustomerAnalyticsDemographicsDto;

  @ApiProperty({ description: 'Behavior analysis', type: CustomerAnalyticsBehaviorAnalysisDto })
  behaviorAnalysis: CustomerAnalyticsBehaviorAnalysisDto;

  @ApiProperty({ description: 'Customer segments', type: [CustomerAnalyticsCustomerSegmentDto] })
  customerSegments: CustomerAnalyticsCustomerSegmentDto[];

  @ApiProperty({ description: 'Top customers', type: [CustomerAnalyticsTopCustomerDto] })
  topCustomers: CustomerAnalyticsTopCustomerDto[];

  @ApiProperty({ description: 'Churn analysis' })
  churnAnalysis: {
    churnRate: number;
    churnReasons: {
      reason: string;
      count: number;
      percentage: number;
    }[];
    atRiskCustomers: number;
    churnPredictions: {
      customerId: string;
      customerName: string;
      churnProbability: number;
      lastActivity: string;
      riskFactors: string[];
    }[];
  };
}

// Customer Analytics DTOs with decimal precision
export class CustomerAnalyticsDecimalDto {
  @ApiProperty({ description: 'Analytics period information' })
  period: {
    startDate: string;
    endDate: string;
    groupBy: string;
  };

  @ApiProperty({ description: 'Customer overview with decimal precision for monetary values' })
  overview: {
    totalCustomers: number;
    newCustomers: number;
    returningCustomers: number;
    churnedCustomers: number;
    averageLifetimeValue: string; // Decimal string for precision
    customerAcquisitionCost: string; // Decimal string for precision
    retentionRate: string; // Decimal string for precision
  };

  @ApiProperty({ description: 'Customer acquisition analytics' })
  acquisition: {
    timeline: {
      date: string;
      newCustomers: number;
      acquisitionCost: string; // Decimal string for precision
    }[];
    bySource: {
      source: string;
      customers: number;
      percentage: string; // Decimal string for precision
    }[];
  };

  @ApiProperty({ description: 'Customer spending analytics with decimal precision' })
  spending: {
    timeline: {
      date: string;
      totalSpent: string; // Decimal string for precision
      averageOrderValue: string; // Decimal string for precision
      customersWhoSpent: number;
    }[];
    distribution: {
      range: string;
      customerCount: number;
      percentage: string; // Decimal string for precision
    }[];
  };

  @ApiProperty({ description: 'Loyalty program analytics' })
  loyalty: {
    tierDistribution: {
      tier: string;
      memberCount: number;
      percentage: string; // Decimal string for precision
    }[];
    membershipGrowth: {
      date: string;
      totalMembers: number;
      newEnrollments: number;
    }[];
  };

  @ApiProperty({ description: 'Customer satisfaction metrics' })
  satisfaction: {
    averageRating: string; // Decimal string for precision
    npsScore: string; // Decimal string for precision
    feedbackTrend: {
      date: string;
      averageRating: string; // Decimal string for precision
      responseCount: number;
    }[];
  };
}

export class CustomerAnalyticsDecimalResponseDto {
  @ApiProperty({ description: 'Customer analytics data', type: CustomerAnalyticsDecimalDto })
  data: CustomerAnalyticsDecimalDto;

  @ApiProperty({ description: 'Success status' })
  success: boolean;

  @ApiProperty({ description: 'Response message' })
  message: string;
}

// Loyalty Analytics DTOs (matching contract types)

export class LoyaltyAnalyticsNatsResponseDto {
  @ApiProperty({ description: 'Total number of loyalty members' })
  totalMembers: number;

  @ApiProperty({ description: 'Number of active members' })
  activeMembers: number;

  @ApiProperty({ description: 'Total points in the program' })
  totalPoints: number;

  @ApiProperty({ description: 'Total points redeemed' })
  redeemedPoints: number;

  @ApiProperty({ description: 'Average points per member' })
  avgPointsPerMember: number;
}

export class LoyaltyTierDataNatsResponseDto {
  @ApiProperty({ description: 'Tier ID' })
  id: string;

  @ApiProperty({ description: 'Tier name' })
  name: string;

  @ApiProperty({ description: 'Number of members in this tier' })
  memberCount: number;

  @ApiProperty({ description: 'Points required for this tier' })
  requiredPoints: number;

  @ApiProperty({ description: 'Benefits of this tier', type: [String] })
  benefits: string[];
}

export class LoyaltyMemberDataNatsResponseDto {
  @ApiProperty({ description: 'Member ID' })
  id: string;

  @ApiProperty({ description: 'First name' })
  firstName: string;

  @ApiProperty({ description: 'Last name' })
  lastName: string;

  @ApiProperty({ description: 'Email address' })
  email: string;

  @ApiProperty({ description: 'Phone number' })
  phone: string;

  @ApiProperty({ description: 'Current tier' })
  tier: string;

  @ApiProperty({ description: 'Member status' })
  status: string;

  @ApiProperty({ description: 'Join date (ISO format)' })
  joinDate: string;

  @ApiProperty({ description: 'Current points balance' })
  points: number;

  @ApiProperty({ description: 'Lifetime spending (estimated)' })
  lifetimeSpend: number;

  @ApiProperty({ description: 'Last activity date (ISO format)' })
  lastActivity: string;

  @ApiProperty({ description: 'Number of bookings' })
  bookings: number;

  @ApiProperty({ description: 'Average spend per booking' })
  averageSpend: number;
}

export class PaginationInfoDto {
  @ApiProperty({ description: 'Current page' })
  page: number;

  @ApiProperty({ description: 'Page limit' })
  limit: number;

  @ApiProperty({ description: 'Total records' })
  total: number;

  @ApiProperty({ description: 'Total pages' })
  pages: number;
}

export class PaginatedMembersNatsResponseDto {
  @ApiProperty({ description: 'Array of loyalty members', type: [LoyaltyMemberDataNatsResponseDto] })
  members: LoyaltyMemberDataNatsResponseDto[];

  @ApiProperty({ description: 'Total count of members' })
  totalCount: number;

  @ApiProperty({ description: 'Pagination information', type: PaginationInfoDto })
  pagination: PaginationInfoDto;
}
