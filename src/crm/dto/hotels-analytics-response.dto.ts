import { ApiProperty } from '@nestjs/swagger';

// ============================================================================
// DATA DTOs
// ============================================================================

export class NationalityDataDto {
  @ApiProperty({ example: 'United States' })
  country: string;

  @ApiProperty({ example: 25.5 })
  percentage: number;
}

export class AgeGroupDataDto {
  @ApiProperty({ example: '18-25' })
  range: string;

  @ApiProperty({ example: 150 })
  count: number;

  @ApiProperty({ example: 15.2 })
  percentage: number;
}

export class BookingChannelDataDto {
  @ApiProperty({ example: 400 })
  direct: number;

  @ApiProperty({ example: 600 })
  online: number;

  @ApiProperty({ example: 200 })
  agent: number;
}

export class HotelCustomerAnalyticsDto {
  @ApiProperty()
  hotelId: string;

  @ApiProperty({ example: 'monthly' })
  period: string;

  @ApiProperty({ example: 1500 })
  totalCustomers: number;

  @ApiProperty({ example: 250 })
  newCustomers: number;

  @ApiProperty({ example: 1250 })
  returningCustomers: number;

  @ApiProperty({ example: 83.33 })
  customerRetentionRate: number;

  @ApiProperty({ example: 3.2 })
  averageStayDuration: number;

  @ApiProperty({ example: 4.5 })
  customerSatisfactionScore: number;

  @ApiProperty({ example: 45.5 })
  loyaltyMemberPercentage: number;

  @ApiProperty({ example: 450.75 })
  averageCustomerValue: number;

  @ApiProperty({ type: [NationalityDataDto] })
  topNationalities: NationalityDataDto[];

  @ApiProperty({ type: [AgeGroupDataDto] })
  ageGroups: AgeGroupDataDto[];

  @ApiProperty({ type: BookingChannelDataDto })
  bookingChannels: BookingChannelDataDto;

  @ApiProperty()
  lastUpdated: string;
}

export class HotelBreakdownDataDto {
  @ApiProperty()
  hotelId: string;

  @ApiProperty()
  totalCustomers: number;

  @ApiProperty()
  newCustomers: number;

  @ApiProperty()
  returningCustomers: number;

  @ApiProperty()
  customerRetentionRate: number;

  @ApiProperty()
  customerSatisfactionScore: number;

  @ApiProperty()
  loyaltyMemberPercentage: number;

  @ApiProperty()
  averageCustomerValue: number;
}

export class AggregatedCustomerAnalyticsDto {
  @ApiProperty({ type: [String] })
  hotelIds: string[];

  @ApiProperty()
  period: string;

  @ApiProperty()
  totalHotels: number;

  @ApiProperty()
  totalCustomers: number;

  @ApiProperty()
  totalNewCustomers: number;

  @ApiProperty()
  totalReturningCustomers: number;

  @ApiProperty()
  averageRetentionRate: number;

  @ApiProperty()
  averageSatisfactionScore: number;

  @ApiProperty()
  averageLoyaltyPercentage: number;

  @ApiProperty({ type: [HotelBreakdownDataDto] })
  hotelBreakdown: HotelBreakdownDataDto[];
}

export class CustomerSegmentDataDto {
  @ApiProperty({ example: 'VIP' })
  name: string;

  @ApiProperty({ example: 50 })
  count: number;

  @ApiProperty({ example: 3.33 })
  percentage: number;

  @ApiProperty({ example: 1250.5 })
  averageSpend: number;

  @ApiProperty({ example: 'High-value customers with frequent stays' })
  description: string;
}

export class HotelCustomerSegmentsDto {
  @ApiProperty()
  hotelId: string;

  @ApiProperty({ type: [CustomerSegmentDataDto] })
  segments: CustomerSegmentDataDto[];

  @ApiProperty()
  lastUpdated: string;
}

export class TierDistributionDataDto {
  @ApiProperty({ example: 'Gold' })
  tierName: string;

  @ApiProperty()
  memberCount: number;

  @ApiProperty()
  percentage: number;

  @ApiProperty()
  averagePoints: number;
}

export class MemberSpendDataDto {
  @ApiProperty()
  memberSpend: number;

  @ApiProperty()
  nonMemberSpend: number;

  @ApiProperty()
  spendDifference: number;

  @ApiProperty()
  percentageDifference: number;
}

export class LoyaltyActivityDataDto {
  @ApiProperty({ example: 'Points Redeemed' })
  activityType: string;

  @ApiProperty()
  count: number;

  @ApiProperty()
  percentage: number;
}

export class HotelLoyaltyPerformanceDto {
  @ApiProperty()
  hotelId: string;

  @ApiProperty()
  period: string;

  @ApiProperty()
  totalLoyaltyMembers: number;

  @ApiProperty()
  newMembersThisPeriod: number;

  @ApiProperty()
  memberRetentionRate: number;

  @ApiProperty()
  pointsIssued: number;

  @ApiProperty()
  pointsRedeemed: number;

  @ApiProperty()
  redemptionRate: number;

  @ApiProperty()
  averagePointsPerMember: number;

  @ApiProperty({ type: [TierDistributionDataDto] })
  tierDistribution: TierDistributionDataDto[];

  @ApiProperty({ type: MemberSpendDataDto })
  memberSpendVsNonMember: MemberSpendDataDto;

  @ApiProperty({ type: [LoyaltyActivityDataDto] })
  topLoyaltyActivities: LoyaltyActivityDataDto[];

  @ApiProperty()
  lastUpdated: string;
}

export class CategoryScoresDataDto {
  @ApiProperty()
  cleanliness: number;

  @ApiProperty()
  service: number;

  @ApiProperty()
  location: number;

  @ApiProperty()
  amenities: number;

  @ApiProperty()
  valueForMoney: number;
}

export class SatisfactionBreakdownDataDto {
  @ApiProperty()
  '5': number;

  @ApiProperty()
  '4': number;

  @ApiProperty()
  '3': number;

  @ApiProperty()
  '2': number;

  @ApiProperty()
  '1': number;
}

export class SentimentAnalysisDataDto {
  @ApiProperty()
  positive: number;

  @ApiProperty()
  neutral: number;

  @ApiProperty()
  negative: number;
}

export class CustomerSatisfactionMetricsDto {
  @ApiProperty()
  hotelId: string;

  @ApiProperty()
  period: string;

  @ApiProperty()
  overallSatisfactionScore: number;

  @ApiProperty()
  totalReviews: number;

  @ApiProperty({ type: SatisfactionBreakdownDataDto })
  satisfactionBreakdown: SatisfactionBreakdownDataDto;

  @ApiProperty({ type: CategoryScoresDataDto })
  categoryScores: CategoryScoresDataDto;

  @ApiProperty({ type: SentimentAnalysisDataDto })
  sentimentAnalysis: SentimentAnalysisDataDto;

  @ApiProperty()
  lastUpdated: string;
}

export class CohortAnalysisDataDto {
  @ApiProperty()
  cohortPeriod: string;

  @ApiProperty()
  cohortSize: number;

  @ApiProperty()
  retentionPercentage: number;
}

export class RetentionBySegmentDataDto {
  @ApiProperty()
  segment: string;

  @ApiProperty()
  retentionRate: number;

  @ApiProperty()
  customerCount: number;
}

export class ChurnAnalysisDataDto {
  @ApiProperty()
  totalChurnedCustomers: number;

  @ApiProperty()
  churnRate: number;

  @ApiProperty({ type: [String] })
  topChurnReasons: string[];

  @ApiProperty({ type: [String] })
  churningCustomers: string[];
}

export class CustomerRetentionAnalyticsDto {
  @ApiProperty()
  hotelId: string;

  @ApiProperty()
  period: string;

  @ApiProperty()
  totalCustomers: number;

  @ApiProperty()
  retainedCustomers: number;

  @ApiProperty()
  retentionRate: number;

  @ApiProperty()
  churnRate: number;

  @ApiProperty({ type: [CohortAnalysisDataDto] })
  cohortAnalysis: CohortAnalysisDataDto[];

  @ApiProperty({ type: Object })
  retentionBySegment: Record<string, RetentionBySegmentDataDto>;

  @ApiProperty({ type: ChurnAnalysisDataDto })
  churnAnalysis: ChurnAnalysisDataDto;

  @ApiProperty()
  lastUpdated: string;
}

export class ProgramDetailDataDto {
  @ApiProperty()
  programId: string;

  @ApiProperty()
  hotelId: string;

  @ApiProperty()
  programName: string;

  @ApiProperty()
  syncStatus: string;

  @ApiProperty()
  memberCount: number;

  @ApiProperty()
  syncTimestamp: string;
}

export class SyncErrorDataDto {
  @ApiProperty()
  hotelId: string;

  @ApiProperty()
  errorMessage: string;

  @ApiProperty()
  timestamp: string;
}

export class LoyaltyProgramSyncDataDto {
  @ApiProperty()
  chainId: string;

  @ApiProperty({ type: [String] })
  hotelIds: string[];

  @ApiProperty()
  syncStatus: string;

  @ApiProperty()
  totalProgramsSynced: number;

  @ApiProperty({ type: [ProgramDetailDataDto] })
  programDetails: ProgramDetailDataDto[];

  @ApiProperty()
  syncTimestamp: string;

  @ApiProperty({ type: [SyncErrorDataDto] })
  errors: SyncErrorDataDto[];
}

export class DemographicDistributionDataDto {
  @ApiProperty()
  category: string;

  @ApiProperty()
  count: number;

  @ApiProperty()
  percentage: number;
}

export class GenderDistributionDataDto {
  @ApiProperty()
  male: number;

  @ApiProperty()
  female: number;

  @ApiProperty()
  other: number;

  @ApiProperty()
  unknown: number;
}

export class CustomerDemographicsDto {
  @ApiProperty()
  hotelId: string;

  @ApiProperty({ required: false })
  period?: string;

  @ApiProperty({ type: [DemographicDistributionDataDto] })
  ageDistribution: DemographicDistributionDataDto[];

  @ApiProperty({ type: [DemographicDistributionDataDto] })
  nationalityDistribution: DemographicDistributionDataDto[];

  @ApiProperty({ type: GenderDistributionDataDto })
  genderDistribution: GenderDistributionDataDto;

  @ApiProperty({ type: [DemographicDistributionDataDto] })
  languagePreferences: DemographicDistributionDataDto[];

  @ApiProperty({ type: [DemographicDistributionDataDto] })
  occupationProfiles: DemographicDistributionDataDto[];

  @ApiProperty()
  lastUpdated: string;
}

export class JourneyStageDataDto {
  @ApiProperty()
  stage: string;

  @ApiProperty()
  percentage: number;

  @ApiProperty()
  averageTimeSpent: number;
}

export class TouchpointAnalysisDataDto {
  @ApiProperty()
  touchpointType: string;

  @ApiProperty()
  count: number;

  @ApiProperty()
  conversionRate: number;

  @ApiProperty()
  averageValue: number;
}

export class ConversionFunnelDataDto {
  @ApiProperty()
  stage: string;

  @ApiProperty()
  entries: number;

  @ApiProperty()
  exits: number;

  @ApiProperty()
  conversionRate: number;
}

export class AbandonmentPointDataDto {
  @ApiProperty()
  point: string;

  @ApiProperty()
  abandonmentRate: number;

  @ApiProperty()
  customersAffected: number;
}

export class SuccessPathDataDto {
  @ApiProperty()
  pathName: string;

  @ApiProperty()
  frequency: number;

  @ApiProperty()
  conversionRate: number;
}

export class CustomerJourneyAnalyticsDto {
  @ApiProperty()
  hotelId: string;

  @ApiProperty({ required: false })
  customerId?: string;

  @ApiProperty({ type: [JourneyStageDataDto] })
  journeyStages: JourneyStageDataDto[];

  @ApiProperty({ type: [TouchpointAnalysisDataDto] })
  touchpointAnalysis: TouchpointAnalysisDataDto[];

  @ApiProperty({ type: [ConversionFunnelDataDto] })
  conversionFunnels: ConversionFunnelDataDto[];

  @ApiProperty()
  avgTimeSpent: number;

  @ApiProperty({ type: [AbandonmentPointDataDto] })
  abandonmentPoints: AbandonmentPointDataDto[];

  @ApiProperty({ type: [SuccessPathDataDto] })
  successPaths: SuccessPathDataDto[];

  @ApiProperty()
  lastUpdated: string;
}

export class CampaignMetricsDataDto {
  @ApiProperty()
  campaignId: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  startDate: string;

  @ApiProperty()
  endDate: string;

  @ApiProperty()
  budget: number;

  @ApiProperty()
  revenue: number;

  @ApiProperty()
  roi: number;

  @ApiProperty()
  reach: number;

  @ApiProperty()
  engagement: number;

  @ApiProperty()
  conversions: number;

  @ApiProperty()
  conversionRate: number;
}

export class AggregatedMarketingMetricsDataDto {
  @ApiProperty()
  totalBudget: number;

  @ApiProperty()
  totalRevenue: number;

  @ApiProperty()
  averageRoi: number;

  @ApiProperty()
  totalReach: number;

  @ApiProperty()
  totalEngagement: number;

  @ApiProperty()
  totalConversions: number;
}

export class MarketingCampaignPerformanceDto {
  @ApiProperty()
  hotelId: string;

  @ApiProperty({ required: false })
  campaignId?: string;

  @ApiProperty({ type: [CampaignMetricsDataDto] })
  campaignsList: CampaignMetricsDataDto[];

  @ApiProperty({ type: AggregatedMarketingMetricsDataDto })
  aggregatedMetrics: AggregatedMarketingMetricsDataDto;

  @ApiProperty()
  lastUpdated: string;
}
