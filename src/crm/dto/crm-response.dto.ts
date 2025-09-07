import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { BookingDto } from '../../booking/dto/booking-response.dto';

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
  phoneNumber?: string;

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

  @ApiPropertyOptional({ description: 'Total amount spent' })
  totalSpent?: number;

  @ApiPropertyOptional({ description: 'Last booking date' })
  lastBookingDate?: string;
}

export interface CustomerStats {
  overview: {
    totalCustomers: number;
    newCustomersLast30Days: number;
    averageSpent: number;
    totalRevenue: number;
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
    totalSpent: number;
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

  @ApiProperty({ description: 'Average spent per customer' })
  averageSpent: number;

  @ApiProperty({ description: 'Total revenue' })
  totalRevenue: number;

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
    totalSpent: number;
    membershipLevel: string;
  }[];

  @ApiProperty({ description: 'Recent customers' })
  recentCustomers: {
    id: string;
    name: string;
    email: string;
    createdAt: Date;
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
  customers: CustomerDto[];

  @ApiProperty({ description: 'Total number of customers' })
  total: number;

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Number of items per page' })
  limit: number;

  // @ApiProperty({ description: 'Total number of pages' })
  // totalPages: number;
}

// Interaction DTOs
export class InteractionDto {
  @ApiProperty({ description: 'Interaction ID' })
  id: string;

  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Customer ID' })
  customerId: string;

  @ApiProperty({ description: 'Interaction type' })
  interactionType: string;

  @ApiPropertyOptional({ description: 'Interaction channel' })
  interactionChannel?: string;

  @ApiProperty({ description: 'Interaction date' })
  interactionDate: string;

  @ApiPropertyOptional({ description: 'Interaction content' })
  content?: string;

  @ApiPropertyOptional({ description: 'Related entity ID' })
  relatedEntityId?: string;

  @ApiPropertyOptional({ description: 'Related entity type' })
  relatedEntityType?: string;

  @ApiPropertyOptional({ description: 'Staff member ID' })
  staffId?: string;

  @ApiPropertyOptional({ description: 'Sentiment score' })
  sentimentScore?: number;

  @ApiPropertyOptional({ description: 'Tags' })
  tags?: string[];

  @ApiProperty({ description: 'Creation timestamp' })
  createdAt: string;

  @ApiProperty({ description: 'Last update timestamp' })
  updatedAt: string;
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

// Loyalty Program DTOs
export class LoyaltyTierDto {
  @ApiProperty({ description: 'Tier ID' })
  id: string;

  @ApiProperty({ description: 'Tier name' })
  name: string;

  @ApiPropertyOptional({ description: 'Tier description' })
  description?: string;

  @ApiProperty({ description: 'Minimum points required' })
  minPoints: number;

  @ApiPropertyOptional({ description: 'Tier benefits' })
  benefits?: any;

  @ApiPropertyOptional({ description: 'Points multiplier' })
  multiplier?: number;

  @ApiProperty({ description: 'Creation timestamp' })
  createdAt: string;

  @ApiProperty({ description: 'Last update timestamp' })
  updatedAt: string;
}

export class LoyaltyProgramDto {
  @ApiProperty({ description: 'Program ID' })
  id: string;

  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Program name' })
  name: string;

  @ApiPropertyOptional({ description: 'Program description' })
  description?: string;

  @ApiPropertyOptional({ description: 'Start date' })
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date' })
  endDate?: string;

  @ApiProperty({ description: 'Active status' })
  isActive: boolean;

  @ApiPropertyOptional({ description: 'Earning rules' })
  earningRules?: any;

  @ApiPropertyOptional({ description: 'Redemption rules' })
  redemptionRules?: any;

  @ApiPropertyOptional({ description: 'Points validity period' })
  pointsValidityPeriod?: number;

  @ApiPropertyOptional({ description: 'Program tiers', type: [LoyaltyTierDto] })
  tiers?: LoyaltyTierDto[];

  @ApiProperty({ description: 'Creation timestamp' })
  createdAt: string;

  @ApiProperty({ description: 'Last update timestamp' })
  updatedAt: string;

  @ApiPropertyOptional({ description: 'Total members enrolled' })
  totalMembers?: number;

  @ApiPropertyOptional({ description: 'Total points issued' })
  totalPointsIssued?: number;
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
  programs: LoyaltyProgramDto[];

  @ApiProperty({ description: 'Total number of programs' })
  total: number;

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Number of items per page' })
  limit: number;

  @ApiProperty({ description: 'Total number of pages' })
  totalPages: number;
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

  @ApiPropertyOptional({ description: 'Membership ID' })
  membershipId?: string;

  @ApiProperty({ description: 'Join date' })
  joinDate: string;

  @ApiProperty({ description: 'Active status' })
  isActive: boolean;

  @ApiProperty({ description: 'Current points balance' })
  pointsBalance: number;

  @ApiPropertyOptional({ description: 'Current tier ID' })
  currentTierId?: string;

  @ApiPropertyOptional({ description: 'Tier upgrade date' })
  tierUpgradeDate?: string;

  @ApiProperty({ description: 'Creation timestamp' })
  createdAt: string;

  @ApiProperty({ description: 'Last update timestamp' })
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

class MembersByTierDto {
  @ApiProperty({ description: 'Tier ID' })
  tierId: string;

  @ApiProperty({ description: 'Number of members' })
  count: number;
}

class MembersByProgramDto {
  @ApiProperty({ description: 'Program ID' })
  programId: string;

  @ApiProperty({ description: 'Number of members' })
  count: number;
}

export class LoyaltyMemberStatsDto {
  @ApiProperty({ description: 'Total loyalty members' })
  totalMembers: number;

  @ApiProperty({ description: 'Active members' })
  activeMembers: number;

  // @ApiProperty({ description: 'New members this month' })
  // newMembersThisMonth: number;

  @ApiProperty({ description: 'Inactive members' })
  inactiveMembers: number;

  @ApiProperty({ description: 'Average points balance' })
  averagePointsBalance: number;

  @ApiProperty({ description: 'Members by tier breakdown', type: [MembersByTierDto] })
  membersByTier: MembersByTierDto[];

  @ApiProperty({ description: 'Members by program breakdown', type: [MembersByProgramDto] })
  membersByProgram: MembersByProgramDto[];

  // @ApiProperty({ description: 'Total points outstanding' })
  // totalPointsOutstanding: number;

  // @ApiPropertyOptional({ description: 'Member engagement metrics' })
  // engagementMetrics?: any;
}

export class LoyaltyMembersListResponseDto {
  @ApiProperty({ description: 'List of loyalty members', type: [LoyaltyMemberDto] })
  members: LoyaltyMemberDto[];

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

  @ApiProperty({ description: 'Transaction type' })
  transactionType: string;

  @ApiProperty({ description: 'Points earned' })
  pointsEarned: number;

  @ApiPropertyOptional({ description: 'Points redeemed' })
  pointsRedeemed?: number;

  @ApiProperty({ description: 'Transaction date' })
  transactionDate: string;

  @ApiPropertyOptional({ description: 'Transaction description' })
  description?: string;

  @ApiPropertyOptional({ description: 'Related entity ID' })
  relatedEntityId?: string;

  @ApiPropertyOptional({ description: 'Related entity type' })
  relatedEntityType?: string;

  @ApiPropertyOptional({ description: 'Points expiration date' })
  expirationDate?: string;

  @ApiProperty({ description: 'Creation timestamp' })
  createdAt: string;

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

// Marketing DTOs
export class MarketingStatsDto {
  @ApiProperty({ description: 'Total email campaigns sent' })
  totalEmailCampaigns: number;

  @ApiProperty({ description: 'Total SMS campaigns sent' })
  totalSmsCampaigns: number;

  @ApiProperty({ description: 'Average email open rate' })
  avgEmailOpenRate: number;

  @ApiProperty({ description: 'Average email click rate' })
  avgEmailClickRate: number;

  @ApiProperty({ description: 'Average SMS delivery rate' })
  avgSmsDeliveryRate: number;

  @ApiProperty({ description: 'Total customers reached' })
  totalCustomersReached: number;

  @ApiPropertyOptional({ description: 'Campaign performance by month' })
  performanceByMonth?: any[];

  @ApiPropertyOptional({ description: 'Top performing campaigns' })
  topPerformingCampaigns?: any[];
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

export class FeedbackDto {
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
  @ApiProperty({ description: 'List of feedback', type: [FeedbackDto] })
  data: FeedbackDto[];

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

  @ApiProperty({ description: 'Segmentation criteria' })
  criteria: any;

  @ApiProperty({ description: 'Active status' })
  isActive: boolean;

  @ApiProperty({ description: 'Auto-update flag' })
  autoUpdate: boolean;

  @ApiPropertyOptional({ description: 'Update frequency in hours' })
  updateFrequencyHours?: number;

  @ApiProperty({ description: 'Members count' })
  membersCount: number;

  @ApiPropertyOptional({ description: 'Tags' })
  tags?: string[];

  @ApiProperty({ description: 'Last calculated at' })
  lastCalculatedAt: string;

  @ApiProperty({ description: 'Creation timestamp' })
  createdAt: string;

  @ApiProperty({ description: 'Last update timestamp' })
  updatedAt: string;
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
export class LoyaltyAnalyticsDto {
  @ApiProperty({ description: 'Program performance overview' })
  programPerformance: any;

  @ApiProperty({ description: 'Member engagement metrics' })
  memberEngagement: any;

  @ApiProperty({ description: 'Points economics' })
  pointsEconomics: any;

  @ApiProperty({ description: 'Tier distribution' })
  tierDistribution: any;

  @ApiProperty({ description: 'Redemption patterns' })
  redemptionPatterns: any;

  @ApiPropertyOptional({ description: 'ROI metrics' })
  roiMetrics?: any;

  @ApiPropertyOptional({ description: 'Churn analysis' })
  churnAnalysis?: any;
}

// Loyalty Campaign DTOs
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

  @ApiProperty({ description: 'Start date' })
  startDate: string;

  @ApiProperty({ description: 'End date' })
  endDate: string;

  @ApiProperty({ description: 'Campaign rules' })
  rules: any;

  @ApiProperty({ description: 'Campaign status' })
  status: string;

  @ApiProperty({ description: 'Active flag' })
  isActive: boolean;

  @ApiPropertyOptional({ description: 'Campaign budget' })
  budget?: number;

  @ApiPropertyOptional({ description: 'Participants count' })
  participantsCount?: number;

  @ApiProperty({ description: 'Creation timestamp' })
  createdAt: string;

  @ApiProperty({ description: 'Last update timestamp' })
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
  @ApiProperty({ description: 'Total campaigns' })
  totalCampaigns: number;

  @ApiProperty({ description: 'Active campaigns' })
  activeCampaigns: number;

  @ApiProperty({ description: 'Total participants across all campaigns' })
  totalParticipants: number;

  @ApiProperty({ description: 'Total points awarded through campaigns' })
  totalPointsAwarded: number;

  @ApiProperty({ description: 'Campaign performance metrics' })
  performanceMetrics: any[];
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

export class PointsExpirationNotificationResponseDto {
  @ApiProperty({ description: 'Operation success status' })
  success: boolean;

  @ApiProperty({ description: 'Number of notifications sent' })
  notificationsSent: number;

  @ApiProperty({ description: 'Number of members notified' })
  membersNotified: number;

  @ApiProperty({ description: 'Notification details' })
  details: any;

  @ApiProperty({ description: 'Operation message' })
  message: string;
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
