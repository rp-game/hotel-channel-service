import { ApiProperty } from '@nestjs/swagger';

// Overview DTOs
export class AnalyticsOverviewDto {
  @ApiProperty({ description: 'Total customers', example: 1000 })
  totalCustomers: number;

  @ApiProperty({ description: 'New customers in period', example: 150 })
  newCustomers: number;

  @ApiProperty({ description: 'Active customers in period', example: 750 })
  activeCustomers: number;

  @ApiProperty({ description: 'Churned customers', example: 50 })
  churnedCustomers: number;

  @ApiProperty({
    description: 'Customer growth rate as decimal string',
    example: '15.50',
  })
  customerGrowthRate: string;

  @ApiProperty({
    description: 'Retention rate as decimal string',
    example: '82.30',
  })
  retentionRate: string;

  @ApiProperty({
    description: 'Average lifetime value as decimal string',
    example: '12500000.50',
  })
  averageLifetimeValue: string;

  @ApiProperty({
    description: 'Average booking value as decimal string',
    example: '2500000.25',
  })
  averageBookingValue: string;
}

// Demographics DTOs
export class AgeGroupDto {
  @ApiProperty({ description: 'Age range', example: '26-35' })
  ageRange: string;

  @ApiProperty({ description: 'Number of customers', example: 320 })
  count: number;

  @ApiProperty({
    description: 'Percentage of total as decimal string',
    example: '32.50',
  })
  percentage: string;

  @ApiProperty({
    description: 'Average spend as decimal string',
    example: '5000000.50',
  })
  avgSpend: string;
}

export class GenderDistributionDto {
  @ApiProperty({ description: 'Gender', example: 'Male' })
  gender: string;

  @ApiProperty({ description: 'Number of customers', example: 523 })
  count: number;

  @ApiProperty({
    description: 'Percentage as decimal string',
    example: '52.30',
  })
  percentage: string;
}

export class LocationDistributionDto {
  @ApiProperty({ description: 'City name', example: 'Hanoi' })
  city: string;

  @ApiProperty({ description: 'Country name', example: 'Vietnam' })
  country: string;

  @ApiProperty({ description: 'Number of customers', example: 371 })
  count: number;

  @ApiProperty({
    description: 'Percentage as decimal string',
    example: '37.10',
  })
  percentage: string;
}

export class DemographicsDto {
  @ApiProperty({ description: 'Age groups distribution', type: [AgeGroupDto] })
  ageGroups: AgeGroupDto[];

  @ApiProperty({
    description: 'Gender distribution',
    type: [GenderDistributionDto],
  })
  genderDistribution: GenderDistributionDto[];

  @ApiProperty({
    description: 'Location distribution',
    type: [LocationDistributionDto],
  })
  locationDistribution: LocationDistributionDto[];
}

// Behavior Analysis DTOs
export class BookingFrequencyDto {
  @ApiProperty({
    description: 'Booking frequency',
    example: '3-5 times/year',
  })
  frequency: string;

  @ApiProperty({
    description: 'Number of customers in this frequency group',
    example: 258,
  })
  customerCount: number;

  @ApiProperty({
    description: 'Percentage as decimal string',
    example: '25.80',
  })
  percentage: string;

  @ApiProperty({
    description: 'Total revenue as decimal string',
    example: '125000000.00',
  })
  revenue: string;
}

export class PreferredRoomTypeDto {
  @ApiProperty({ description: 'Room type name', example: 'Deluxe Double' })
  roomType: string;

  @ApiProperty({ description: 'Number of bookings', example: 85 })
  bookings: number;

  @ApiProperty({
    description: 'Total revenue as decimal string',
    example: '300000000.00',
  })
  revenue: string;

  @ApiProperty({
    description: 'Average stay duration in days',
    example: 2.8,
  })
  avgStayDuration: number;
}

export class SeasonalTrendDto {
  @ApiProperty({ description: 'Month', example: 'January' })
  month: string;

  @ApiProperty({ description: 'Number of bookings', example: 45 })
  bookings: number;

  @ApiProperty({
    description: 'Total revenue as decimal string',
    example: '450000000.00',
  })
  revenue: string;

  @ApiProperty({
    description: 'Unique customers count',
    example: 32,
  })
  uniqueCustomers: number;
}

export class BehaviorAnalysisDto {
  @ApiProperty({
    description: 'Booking frequency distribution',
    type: [BookingFrequencyDto],
  })
  bookingFrequency: BookingFrequencyDto[];

  @ApiProperty({
    description: 'Preferred room types',
    type: [PreferredRoomTypeDto],
  })
  preferredRoomTypes: PreferredRoomTypeDto[];

  @ApiProperty({
    description: 'Seasonal booking trends',
    type: [SeasonalTrendDto],
  })
  seasonalTrends: SeasonalTrendDto[];
}

// Customer Segments DTOs
export class CustomerAnalyticsSegmentDto {
  @ApiProperty({
    description: 'Segment name',
    example: 'High-Value Frequent',
  })
  segmentName: string;

  @ApiProperty({
    description: 'Number of customers in segment',
    example: 180,
  })
  customerCount: number;

  @ApiProperty({
    description: 'Average spend as decimal string',
    example: '15000000.00',
  })
  avgSpend: string;

  @ApiProperty({
    description: 'Average booking frequency as decimal string',
    example: '4.50',
  })
  avgBookingFrequency: string;

  @ApiProperty({
    description: 'Loyalty score 0-100',
    example: 85,
  })
  loyaltyScore: number;

  @ApiProperty({
    description: 'Churn rate as decimal string',
    example: '8.50',
  })
  churnRate: string;

  @ApiProperty({
    description: 'Segment description',
    example: 'High-value customers with premium membership levels',
  })
  description: string;
}

// Top Customers DTOs
export class TopCustomerDto {
  @ApiProperty({
    description: 'Customer ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  customerId: string;

  @ApiProperty({ description: 'Full customer name', example: 'John Smith' })
  customerName: string;

  @ApiProperty({
    description: 'Email address',
    example: 'john.smith@example.com',
  })
  email: string;

  @ApiProperty({
    description: 'Total number of bookings',
    example: 25,
  })
  totalBookings: number;

  @ApiProperty({
    description: 'Total spend as decimal string',
    example: '25000000.50',
  })
  totalSpend: string;

  @ApiProperty({
    description: 'Last booking date ISO string',
    example: '2025-12-20T10:30:00Z',
  })
  lastBooking: string;

  @ApiProperty({
    description: 'Loyalty tier',
    example: 'PLATINUM',
  })
  loyaltyTier: string;

  @ApiProperty({
    description: 'Average booking value as decimal string',
    example: '5000000.00',
  })
  avgBookingValue: string;

  @ApiProperty({
    description: 'Member since date ISO string',
    example: '2020-01-15T00:00:00Z',
  })
  memberSince: string;
}

// Churn Analysis DTOs
export class ChurnReasonDto {
  @ApiProperty({
    description: 'Churn reason',
    example: 'Price too high',
  })
  reason: string;

  @ApiProperty({
    description: 'Number of customers',
    example: 45,
  })
  count: number;

  @ApiProperty({
    description: 'Percentage as decimal string',
    example: '35.20',
  })
  percentage: string;
}

export class ChurnPredictionDto {
  @ApiProperty({
    description: 'Customer ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  customerId: string;

  @ApiProperty({
    description: 'Customer name',
    example: 'Jane Doe',
  })
  customerName: string;

  @ApiProperty({
    description: 'Churn probability 0-100',
    example: 75,
  })
  churnProbability: number;

  @ApiProperty({
    description: 'Last activity date ISO string',
    example: '2025-11-20T14:20:00Z',
  })
  lastActivity: string;

  @ApiProperty({
    description: 'Risk factors list',
    example: ['No bookings in 3 months', 'Multiple complaint records'],
    type: [String],
  })
  riskFactors: string[];
}

export class ChurnAnalysisDto {
  @ApiProperty({
    description: 'Overall churn rate as decimal string',
    example: '12.50',
  })
  churnRate: string;

  @ApiProperty({
    description: 'Churn reasons breakdown',
    type: [ChurnReasonDto],
  })
  churnReasons: ChurnReasonDto[];

  @ApiProperty({
    description: 'Number of at-risk customers',
    example: 85,
  })
  atRiskCustomers: number;

  @ApiProperty({
    description: 'Churn predictions for at-risk customers',
    type: [ChurnPredictionDto],
  })
  churnPredictions: ChurnPredictionDto[];
}

// Single Customer Analytics DTO
export class SingleCustomerAnalyticsDto {
  @ApiProperty({
    description: 'Customer ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  customerId: string;

  @ApiProperty({
    description: 'Tenant ID',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  tenantId: string;

  @ApiProperty({
    description: 'Total amount spent as decimal string',
    example: '5000000.50',
  })
  totalSpent: string;

  @ApiProperty({
    description: 'Total number of bookings',
    example: 15,
  })
  totalBookings: number;

  @ApiProperty({
    description: 'Average booking value as decimal string',
    example: '333333.33',
  })
  averageBookingValue: string;

  @ApiProperty({
    description: 'Churn probability (0-1)',
    example: 0.25,
  })
  churnProbability: number;

  @ApiProperty({
    description: 'Customer segment type',
    example: 'HIGH_VALUE',
  })
  segmentType: string;

  @ApiProperty({
    description: 'Loyalty status',
    example: 'PLATINUM',
  })
  loyaltyStatus: string;
}

// Main Response DTO
export class CustomerAnalyticsResponseDto {
  @ApiProperty({
    description: 'Overview statistics',
    type: AnalyticsOverviewDto,
  })
  overview: AnalyticsOverviewDto;

  @ApiProperty({
    description: 'Demographics analysis',
    type: DemographicsDto,
  })
  demographics: DemographicsDto;

  @ApiProperty({
    description: 'Behavior analysis',
    type: BehaviorAnalysisDto,
  })
  behaviorAnalysis: BehaviorAnalysisDto;

  @ApiProperty({
    description: 'Customer segments',
    type: [CustomerAnalyticsSegmentDto],
  })
  customerSegments: CustomerAnalyticsSegmentDto[];

  @ApiProperty({
    description: 'Top customers list (up to 50)',
    type: [TopCustomerDto],
  })
  topCustomers: TopCustomerDto[];

  @ApiProperty({
    description: 'Churn analysis',
    type: ChurnAnalysisDto,
  })
  churnAnalysis: ChurnAnalysisDto;
}
