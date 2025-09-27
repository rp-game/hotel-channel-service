import { IsString, IsUUID, IsOptional, IsBoolean, IsNumber, IsDateString, IsObject, ValidateNested, IsArray, IsEnum, Min, Max } from 'class-validator';
import { Type, Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum FailoverTrigger {
  MANUAL = 'MANUAL',
  AUTOMATIC = 'AUTOMATIC',
  HEALTH_CHECK_FAILED = 'HEALTH_CHECK_FAILED',
  ERROR_RATE_EXCEEDED = 'ERROR_RATE_EXCEEDED',
  RESPONSE_TIME_EXCEEDED = 'RESPONSE_TIME_EXCEEDED'
}

export enum FailoverStatus {
  INITIATED = 'INITIATED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  ROLLED_BACK = 'ROLLED_BACK'
}

export enum ABTestStatus {
  DRAFT = 'DRAFT',
  ACTIVE = 'ACTIVE',
  PAUSED = 'PAUSED',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED'
}

export class ProviderFailoverDto {
  @IsUUID()
  @ApiProperty({ description: 'Failover operation ID' })
  id: string;

  @IsUUID()
  @ApiProperty({ description: 'Source provider ID (failing provider)' })
  sourceProviderId: string;

  @IsString()
  @ApiProperty({ description: 'Source provider name' })
  sourceProviderName: string;

  @IsArray()
  @IsUUID(4, { each: true })
  @ApiProperty({ description: 'Target provider IDs (backup providers)' })
  targetProviderIds: string[];

  @IsArray()
  @ApiProperty({ description: 'Target provider names' })
  targetProviderNames: string[];

  @IsEnum(FailoverTrigger)
  @ApiProperty({ description: 'What triggered the failover', enum: FailoverTrigger })
  trigger: FailoverTrigger;

  @IsEnum(FailoverStatus)
  @ApiProperty({ description: 'Current failover status', enum: FailoverStatus })
  status: FailoverStatus;

  @ApiProperty({ description: 'Failover initiation timestamp' })
  initiatedAt: Date;

  @IsOptional()
  @ApiPropertyOptional({ description: 'Failover completion timestamp' })
  completedAt?: Date;

  @IsOptional()
  @IsNumber()
  @ApiPropertyOptional({ description: 'Failover duration in milliseconds' })
  durationMs?: number;

  @IsArray()
  @ApiProperty({ description: 'Channels moved to backup providers' })
  channelMappings: Array<{
    channelId: string;
    channelName: string;
    fromProvider: string;
    toProvider: string;
  }>;

  @IsNumber()
  @ApiProperty({ description: 'Number of inventory records synchronized' })
  inventoryRecordsSynced: number;

  @IsNumber()
  @ApiProperty({ description: 'Number of rate records synchronized' })
  rateRecordsSynced: number;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Failover reason or error message' })
  reason?: string;

  @IsOptional()
  @IsObject()
  @ApiPropertyOptional({ description: 'Additional failover metadata' })
  metadata?: Record<string, any>;
}

export class ExecuteFailoverDto {
  @IsUUID()
  @ApiProperty({ description: 'Source provider ID to fail over from' })
  sourceProviderId: string;

  @IsArray()
  @IsUUID(4, { each: true })
  @ApiProperty({ description: 'Target provider IDs for failover' })
  targetProviderIds: string[];

  @IsOptional()
  @IsEnum(FailoverTrigger)
  @ApiPropertyOptional({ description: 'Failover trigger reason', enum: FailoverTrigger, default: FailoverTrigger.MANUAL })
  trigger?: FailoverTrigger;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Reason for manual failover' })
  reason?: string;

  @IsOptional()
  @IsArray()
  @ApiPropertyOptional({ description: 'Specific channels to move (empty = all channels)' })
  targetChannels?: string[];

  @IsOptional()
  @IsBoolean()
  @ApiPropertyOptional({ description: 'Whether to perform full inventory resync', default: true })
  performFullResync?: boolean;

  @IsOptional()
  @IsBoolean()
  @ApiPropertyOptional({ description: 'Whether to notify operations team', default: true })
  notifyOperations?: boolean;
}

export class ABTestConfigurationDto {
  @IsUUID()
  @ApiProperty({ description: 'A/B test ID' })
  id: string;

  @IsString()
  @ApiProperty({ description: 'Test name' })
  testName: string;

  @IsString()
  @ApiProperty({ description: 'Test description' })
  description: string;

  @IsEnum(ABTestStatus)
  @ApiProperty({ description: 'Current test status', enum: ABTestStatus })
  status: ABTestStatus;

  @IsDateString()
  @ApiProperty({ description: 'Test start date' })
  startDate: string;

  @IsDateString()
  @ApiProperty({ description: 'Test end date' })
  endDate: string;

  @IsObject()
  @ApiProperty({ description: 'Traffic split configuration' })
  trafficSplit: {
    controlProvider: {
      providerId: string;
      providerName: string;
      percentage: number;
    };
    testProvider: {
      providerId: string;
      providerName: string;
      percentage: number;
    };
  };

  @IsArray()
  @ApiProperty({ description: 'Target market segments for the test' })
  targetSegments: string[];

  @IsArray()
  @ApiProperty({ description: 'Room types included in test' })
  targetRoomTypes: string[];

  @IsArray()
  @ApiProperty({ description: 'Channels included in test' })
  targetChannels: string[];

  @IsArray()
  @ApiProperty({ description: 'Metrics to track during test' })
  trackedMetrics: string[];

  @IsOptional()
  @IsObject()
  @ApiPropertyOptional({ description: 'Success criteria for the test' })
  successCriteria?: {
    primaryMetric: string;
    minimumDetectableEffect: number;
    confidenceLevel: number;
    statisticalPower: number;
  };

  @IsOptional()
  @IsObject()
  @ApiPropertyOptional({ description: 'Current test results' })
  currentResults?: {
    controlMetrics: Record<string, number>;
    testMetrics: Record<string, number>;
    statisticalSignificance: boolean;
    winningVariant?: 'control' | 'test';
  };
}

export class CreateABTestDto {
  @IsString()
  @ApiProperty({ description: 'Test name' })
  testName: string;

  @IsString()
  @ApiProperty({ description: 'Test description' })
  description: string;

  @IsDateString()
  @ApiProperty({ description: 'Test start date (YYYY-MM-DD)' })
  startDate: string;

  @IsDateString()
  @ApiProperty({ description: 'Test end date (YYYY-MM-DD)' })
  endDate: string;

  @IsUUID()
  @ApiProperty({ description: 'Control provider ID' })
  controlProviderId: string;

  @IsUUID()
  @ApiProperty({ description: 'Test provider ID' })
  testProviderId: string;

  @IsNumber()
  @Min(1)
  @Max(99)
  @Transform(({ value }) => parseInt(value))
  @ApiProperty({ description: 'Control group percentage (1-99)', example: 50 })
  controlPercentage: number;

  @IsOptional()
  @IsArray()
  @ApiPropertyOptional({ description: 'Target market segments' })
  targetSegments?: string[];

  @IsOptional()
  @IsArray()
  @ApiPropertyOptional({ description: 'Target room types' })
  targetRoomTypes?: string[];

  @IsOptional()
  @IsArray()
  @ApiPropertyOptional({ description: 'Target channels' })
  targetChannels?: string[];

  @IsArray()
  @ApiProperty({ description: 'Metrics to track', example: ['booking_volume', 'revenue', 'conversion_rate'] })
  trackedMetrics: string[];

  @IsOptional()
  @IsObject()
  @ApiPropertyOptional({ description: 'Success criteria configuration' })
  successCriteria?: {
    primaryMetric: string;
    minimumDetectableEffect: number;
    confidenceLevel: number;
    statisticalPower: number;
  };
}

export class ProviderComparisonDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => Object)
  @ApiProperty({ description: 'Provider performance comparison' })
  providers: Array<{
    providerId: string;
    providerName: string;
    bookingVolume: number;
    revenue: number;
    averageDailyRate: number;
    conversionRate: number;
    responseTime: number;
    errorRate: number;
    marketShare: number;
    customerSatisfaction: number;
    rank: number;
  }>;

  @IsObject()
  @ApiProperty({ description: 'Comparison period information' })
  period: {
    startDate: string;
    endDate: string;
    totalDays: number;
  };

  @IsObject()
  @ApiProperty({ description: 'Overall market statistics' })
  marketSummary: {
    totalBookings: number;
    totalRevenue: number;
    averageADR: number;
    topPerformingProvider: string;
    mostImprovedProvider: string;
  };

  @IsOptional()
  @IsObject()
  @ApiPropertyOptional({ description: 'Trend analysis data' })
  trends?: {
    bookingTrends: Array<{ date: string; provider: string; bookings: number }>;
    revenueTrends: Array<{ date: string; provider: string; revenue: number }>;
    performanceGaps: Array<{ provider: string; metric: string; gap: number }>;
  };
}

export class GetProviderComparisonQueryDto {
  @IsOptional()
  @IsArray()
  @IsUUID(4, { each: true })
  @ApiPropertyOptional({ description: 'Specific providers to compare (empty = all)' })
  providerIds?: string[];

  @IsOptional()
  @IsDateString()
  @ApiPropertyOptional({ description: 'Comparison start date (YYYY-MM-DD)' })
  startDate?: string;

  @IsOptional()
  @IsDateString()
  @ApiPropertyOptional({ description: 'Comparison end date (YYYY-MM-DD)' })
  endDate?: string;

  @IsOptional()
  @IsArray()
  @ApiPropertyOptional({ description: 'Specific metrics to compare' })
  metrics?: string[];

  @IsOptional()
  @IsUUID()
  @ApiPropertyOptional({ description: 'Filter by tenant ID' })
  tenantId?: string;

  @IsOptional()
  @IsUUID()
  @ApiPropertyOptional({ description: 'Filter by hotel ID' })
  hotelId?: string;

  @IsOptional()
  @IsBoolean()
  @ApiPropertyOptional({ description: 'Include trend analysis data', default: false })
  includeTrends?: boolean;
}

export class LoadBalancingConfigDto {
  @IsUUID()
  @ApiProperty({ description: 'Configuration ID' })
  id: string;

  @IsUUID()
  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @IsUUID()
  @ApiProperty({ description: 'Hotel ID' })
  hotelId: string;

  @IsEnum(['ROUND_ROBIN', 'WEIGHTED', 'PERFORMANCE_BASED', 'GEOGRAPHIC'])
  @ApiProperty({ description: 'Load balancing strategy' })
  strategy: 'ROUND_ROBIN' | 'WEIGHTED' | 'PERFORMANCE_BASED' | 'GEOGRAPHIC';

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => Object)
  @ApiProperty({ description: 'Provider weights and priorities' })
  providerConfigs: Array<{
    providerId: string;
    weight: number;
    priority: number;
    maxCapacity: number;
    healthThreshold: number;
    enabled: boolean;
  }>;

  @IsOptional()
  @IsObject()
  @ApiPropertyOptional({ description: 'Strategy-specific settings' })
  strategySettings?: {
    performanceMetrics?: string[];
    geographicRegions?: Record<string, string[]>;
    rebalanceInterval?: number;
    failoverThreshold?: number;
  };

  @IsBoolean()
  @ApiProperty({ description: 'Whether configuration is active' })
  isActive: boolean;

  @ApiProperty({ description: 'Configuration creation timestamp' })
  createdAt: Date;

  @ApiProperty({ description: 'Configuration last update timestamp' })
  updatedAt: Date;
}