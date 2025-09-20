import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID, IsString, IsNumber, IsDateString, IsEnum, Min, Max, MinLength } from 'class-validator';
import { Type } from 'class-transformer';

export class ListCustomersQueryDto {
  @ApiPropertyOptional({ description: 'Page number for pagination', minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ description: 'Items per page', minimum: 1, maximum: 100, default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;

  @ApiPropertyOptional({ description: 'Search by customer name' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ description: 'Filter by nationality' })
  @IsOptional()
  @IsString()
  nationality?: string;

  @ApiPropertyOptional({ description: 'Filter by membership level', enum: ['BRONZE', 'SILVER', 'GOLD', 'PLATINUM'] })
  @IsOptional()
  @IsString()
  membershipLevel?: string;
}

export class CustomerStatsQueryDto {
  @ApiPropertyOptional({ description: 'Start date for stats calculation (ISO date string)' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for stats calculation (ISO date string)' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Include detailed breakdowns', default: false })
  @IsOptional()
  @Type(() => Boolean)
  includeDetails?: boolean;
}

export class SearchCustomersQueryDto {
  @ApiPropertyOptional({ description: 'General search term for customer name or phone (min 3 chars)', minLength: 3 })
  @IsOptional()
  @IsString()
  @MinLength(3)
  q?: string;

  @ApiPropertyOptional({ description: 'Search by exact phone number' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({ description: 'Search by exact email address' })
  @IsOptional()
  @IsString()
  email?: string;

  @ApiPropertyOptional({ description: 'Limit number of results', minimum: 1, maximum: 50, default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(50)
  limit?: number;
}

export class ListInteractionsQueryDto {
  @ApiPropertyOptional({ description: 'Filter by customer ID' })
  @IsOptional()
  @IsUUID()
  customerId?: string;

  @ApiPropertyOptional({
    description: 'Filter by interaction type',
    enum: ['STAY', 'BOOKING', 'COMPLAINT', 'INQUIRY', 'FEEDBACK', 'SERVICE_REQUEST', 'CANCELLATION'],
  })
  @IsOptional()
  @IsEnum(['STAY', 'BOOKING', 'COMPLAINT', 'INQUIRY', 'FEEDBACK', 'SERVICE_REQUEST', 'CANCELLATION'])
  interactionType?: string;

  @ApiPropertyOptional({
    description: 'Filter by channel',
    enum: ['WEBSITE_BOOKING', 'PHONE_CALL', 'EMAIL', 'IN_PERSON', 'MOBILE_APP', 'SOCIAL_MEDIA'],
  })
  @IsOptional()
  @IsEnum(['WEBSITE_BOOKING', 'PHONE_CALL', 'EMAIL', 'IN_PERSON', 'MOBILE_APP', 'SOCIAL_MEDIA'])
  interactionChannel?: string;

  @ApiPropertyOptional({ description: 'Start date for date range filter' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for date range filter' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Page number for pagination', minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ description: 'Items per page', minimum: 1, maximum: 100, default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class ListLoyaltyProgramsQueryDto {
  @ApiPropertyOptional({ description: 'Filter by active status' })
  @IsOptional()
  @IsString()
  isActive?: string;

  @ApiPropertyOptional({ description: 'Page number for pagination', minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ description: 'Items per page', minimum: 1, maximum: 100, default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class ListLoyaltyMembersQueryDto {
  @ApiPropertyOptional({ description: 'Search by customer name, email, or membership ID' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ description: 'Filter by program ID' })
  @IsOptional()
  @IsUUID()
  programId?: string;

  @ApiPropertyOptional({ description: 'Filter by active status' })
  @IsOptional()
  @IsString()
  isActive?: string;

  @ApiPropertyOptional({ description: 'Filter by tier ID' })
  @IsOptional()
  @IsUUID()
  tierId?: string;

  @ApiPropertyOptional({ description: 'Page number for pagination', minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ description: 'Items per page', minimum: 1, maximum: 100, default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class ListLoyaltyTransactionsQueryDto {
  @ApiPropertyOptional({ description: 'Filter by member ID' })
  @IsOptional()
  @IsUUID()
  memberId?: string;

  @ApiPropertyOptional({
    description: 'Filter by transaction type',
    enum: ['EARN_POINTS', 'REDEEM_POINTS', 'ADJUST_POINTS', 'EXPIRE_POINTS'],
  })
  @IsOptional()
  @IsEnum(['EARN_POINTS', 'REDEEM_POINTS', 'ADJUST_POINTS', 'EXPIRE_POINTS'])
  transactionType?: string;

  @ApiPropertyOptional({ description: 'Start date for date range filter' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for date range filter' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Page number for pagination', minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ description: 'Items per page', minimum: 1, maximum: 100, default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class ListEmailCampaignsQueryDto {
  @ApiPropertyOptional({ description: 'Filter by status', enum: ['DRAFT', 'SCHEDULED', 'SENT', 'CANCELLED'] })
  @IsOptional()
  @IsEnum(['DRAFT', 'SCHEDULED', 'SENT', 'CANCELLED'])
  status?: string;

  @ApiPropertyOptional({ description: 'Page number for pagination', minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ description: 'Items per page', minimum: 1, maximum: 100, default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class ListSMSCampaignsQueryDto {
  @ApiPropertyOptional({ description: 'Filter by status', enum: ['DRAFT', 'SCHEDULED', 'SENT', 'CANCELLED'] })
  @IsOptional()
  @IsEnum(['DRAFT', 'SCHEDULED', 'SENT', 'CANCELLED'])
  status?: string;

  @ApiPropertyOptional({ description: 'Page number for pagination', minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ description: 'Items per page', minimum: 1, maximum: 100, default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class ListAutomationRulesQueryDto {
  @ApiPropertyOptional({ description: 'Filter by active status' })
  @IsOptional()
  @IsString()
  isActive?: string;

  @ApiPropertyOptional({ description: 'Filter by rule type' })
  @IsOptional()
  @IsString()
  ruleType?: string;

  @ApiPropertyOptional({ description: 'Page number for pagination', minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ description: 'Items per page', minimum: 1, maximum: 100, default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class ListFeedbackQueryDto {
  @ApiPropertyOptional({ description: 'Filter by rating', minimum: 1, maximum: 5 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(5)
  rating?: number;

  @ApiPropertyOptional({ description: 'Filter by feedback type' })
  @IsOptional()
  @IsString()
  feedbackType?: string;

  @ApiPropertyOptional({ description: 'Filter by response status' })
  @IsOptional()
  @IsString()
  hasResponse?: string;

  @ApiPropertyOptional({ description: 'Start date for date range filter' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for date range filter' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Page number for pagination', minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ description: 'Items per page', minimum: 1, maximum: 100, default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class ListNPSResponsesQueryDto {
  @ApiPropertyOptional({ description: 'Filter by NPS score', minimum: 0, maximum: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(10)
  score?: number;

  @ApiPropertyOptional({ description: 'Filter by response category', enum: ['DETRACTOR', 'PASSIVE', 'PROMOTER'] })
  @IsOptional()
  @IsEnum(['DETRACTOR', 'PASSIVE', 'PROMOTER'])
  category?: string;

  @ApiPropertyOptional({ description: 'Start date for date range filter' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for date range filter' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Page number for pagination', minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ description: 'Items per page', minimum: 1, maximum: 100, default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class ListCustomerSegmentsQueryDto {
  @ApiPropertyOptional({ description: 'Filter by active status' })
  @IsOptional()
  @IsString()
  isActive?: string;

  @ApiPropertyOptional({ description: 'Page number for pagination', minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ description: 'Items per page', minimum: 1, maximum: 100, default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class ListSegmentMembersQueryDto {
  @ApiPropertyOptional({ description: 'Page number for pagination', minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ description: 'Items per page', minimum: 1, maximum: 100, default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class GetCustomerBookingsQueryDto {
  @ApiPropertyOptional({ description: 'Filter by booking status' })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional({ description: 'Start date for date range filter' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for date range filter' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Page number for pagination', minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ description: 'Items per page', minimum: 1, maximum: 100, default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class GetCustomerInteractionsQueryDto {
  @ApiPropertyOptional({ description: 'Filter by interaction type' })
  @IsOptional()
  @IsString()
  interactionType?: string;

  @ApiPropertyOptional({ description: 'Start date for date range filter' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for date range filter' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Page number for pagination', minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ description: 'Items per page', minimum: 1, maximum: 100, default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class GetCustomerAnalyticsQueryDto {
  @ApiPropertyOptional({ description: 'Start date for analytics period' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for analytics period' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Metrics to include', type: [String] })
  @IsOptional()
  @IsString()
  metrics?: string;

  @ApiPropertyOptional({ description: 'Segment ID for filtering' })
  @IsOptional()
  @IsUUID()
  segmentId?: string;
}

export class ExportCustomerAnalyticsQueryDto {
  @ApiPropertyOptional({ description: 'Export format', enum: ['CSV', 'EXCEL', 'PDF'], default: 'CSV' })
  @IsOptional()
  @IsEnum(['CSV', 'EXCEL', 'PDF'])
  format?: string;

  @ApiPropertyOptional({ description: 'Start date for export period' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for export period' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Metrics to include in export', type: [String] })
  @IsOptional()
  @IsString()
  metrics?: string;
}

export class ListLoyaltyCampaignsQueryDto {
  @ApiPropertyOptional({ description: 'Filter by campaign status' })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional({ description: 'Filter by campaign type' })
  @IsOptional()
  @IsString()
  campaignType?: string;

  @ApiPropertyOptional({ description: 'Page number for pagination', minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ description: 'Items per page', minimum: 1, maximum: 100, default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class GetLoyaltyAnalyticsQueryDto {
  @ApiPropertyOptional({ description: 'Start date for analytics period' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for analytics period' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Program ID to filter by' })
  @IsOptional()
  @IsUUID()
  programId?: string;

  @ApiPropertyOptional({ description: 'Metrics to include', type: [String] })
  @IsOptional()
  @IsString()
  metrics?: string;
}

export class GetGuestPreferencesQueryDto {
  @ApiProperty({ description: 'Guest email address' })
  @IsString()
  email: string;
}

export class ManageLoyaltyCampaignQueryDto {
  @ApiProperty({ description: 'Action to perform', enum: ['activate', 'pause', 'complete', 'cancel'] })
  @IsEnum(['activate', 'pause', 'complete', 'cancel'])
  action: string;
}
