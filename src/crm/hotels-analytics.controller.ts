import {
  Controller,
  Inject,
  Get,
  Post,
  Param,
  Query,
  Req,
  UseGuards,
  HttpStatus,
  ParseUUIDPipe,
  BadRequestException,
} from '@nestjs/common';
import { Response } from 'express';
import { handleNatsResponse, NatsResponse } from '../common/utils/nats-response.util';
import { ClientProxy } from '@nestjs/microservices';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiBearerAuth,
  ApiOkResponse,
} from '@nestjs/swagger';
import { firstValueFrom } from 'rxjs';
import { NATS_SERVICE } from '../config/services';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Permissions } from '../casbin/decorators/permissions.decorator';
import {
  GetHotelCustomerAnalyticsNatsRequest,
  GetHotelCustomerAnalyticsNatsResponse,
  GetAggregatedCustomerAnalyticsNatsRequest,
  GetAggregatedCustomerAnalyticsNatsResponse,
  GetHotelCustomerSegmentsNatsRequest,
  GetHotelCustomerSegmentsNatsResponse,
  GetHotelLoyaltyPerformanceNatsRequest,
  GetHotelLoyaltyPerformanceNatsResponse,
  GetCustomerSatisfactionMetricsNatsRequest,
  GetCustomerSatisfactionMetricsNatsResponse,
  GetCustomerRetentionAnalyticsNatsRequest,
  GetCustomerRetentionAnalyticsNatsResponse,
  SyncLoyaltyProgramsAcrossChainNatsRequest,
  SyncLoyaltyProgramsAcrossChainNatsResponse,
  LoyaltyProgramSyncData,
  GetCustomerDemographicsNatsRequest,
  GetCustomerDemographicsNatsResponse,
  GetCustomerJourneyAnalyticsNatsRequest,
  GetCustomerJourneyAnalyticsNatsResponse,
  GetMarketingCampaignPerformanceNatsRequest,
  GetMarketingCampaignPerformanceNatsResponse,
} from '@hotel/contracts/crm/nats';
import {
  HotelCustomerAnalyticsDto,
  AggregatedCustomerAnalyticsDto,
  HotelCustomerSegmentsDto,
  HotelLoyaltyPerformanceDto,
  CustomerSatisfactionMetricsDto,
  CustomerRetentionAnalyticsDto,
  CustomerDemographicsDto,
  CustomerJourneyAnalyticsDto,
  MarketingCampaignPerformanceDto,
} from './dto/hotels-analytics-response.dto';

@ApiTags('Hotels Analytics')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('crm/hotels')
export class HotelsAnalyticsController {
  constructor(@Inject(NATS_SERVICE) private readonly client: ClientProxy) {}

  @Get(':hotelId/analytics/customers')
  @Permissions('crm.hotels.analytics.read')
  @ApiOperation({
    summary: 'Get customer analytics for a specific hotel',
    description: 'Retrieve comprehensive customer analytics for a hotel including demographics, retention, and spending patterns',
  })
  @ApiParam({ name: 'hotelId', description: 'Hotel ID' })
  @ApiQuery({ name: 'period', required: false, description: 'Analytics period (e.g., monthly, yearly)' })
  @ApiOkResponse({
    description: 'Customer analytics retrieved successfully',
    type: HotelCustomerAnalyticsDto,
  })
  async getHotelCustomerAnalytics(
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Query('period') period: string = 'monthly',
  ): Promise<HotelCustomerAnalyticsDto> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<HotelCustomerAnalyticsDto>, GetHotelCustomerAnalyticsNatsRequest>(
        'hotels.analytics.customers',
        { hotelId, period },
      ),
    );
    return handleNatsResponse(result, 'Error getting customer analytics', HttpStatus.BAD_REQUEST);
  }

  @Get(':hotelId/analytics/customers/aggregated')
  @Permissions('crm.hotels.analytics.read')
  @ApiOperation({
    summary: 'Get aggregated customer analytics across multiple hotels',
    description: 'Retrieve aggregated analytics across a set of hotels for comparative analysis',
  })
  @ApiParam({ name: 'hotelId', description: 'Primary hotel ID' })
  @ApiQuery({ name: 'hotelIds', required: false, description: 'Comma-separated hotel IDs to aggregate' })
  @ApiQuery({ name: 'period', required: false, description: 'Analytics period' })
  @ApiOkResponse({
    description: 'Aggregated analytics retrieved successfully',
    type: AggregatedCustomerAnalyticsDto,
  })
  async getAggregatedCustomerAnalytics(
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Query('hotelIds') hotelIdsParam?: string,
    @Query('period') period: string = 'monthly',
  ): Promise<AggregatedCustomerAnalyticsDto> {
    const hotelIds = hotelIdsParam ? hotelIdsParam.split(',') : [hotelId];
    const result = await firstValueFrom(
      this.client.send<NatsResponse<AggregatedCustomerAnalyticsDto>, GetAggregatedCustomerAnalyticsNatsRequest>(
        'hotels.analytics.customers.aggregate',
        { hotelIds, period },
      ),
    );
    return handleNatsResponse(result, 'Error getting aggregated analytics', HttpStatus.BAD_REQUEST);
  }

  @Get(':hotelId/analytics/segments')
  @Permissions('crm.hotels.analytics.read')
  @ApiOperation({
    summary: 'Get customer segments for a hotel',
    description: 'Retrieve customer segmentation data (VIP, High-value, Frequent, Occasional, At-risk)',
  })
  @ApiParam({ name: 'hotelId', description: 'Hotel ID' })
  @ApiOkResponse({
    description: 'Customer segments retrieved successfully',
    type: HotelCustomerSegmentsDto,
  })
  async getHotelCustomerSegments(
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
  ): Promise<HotelCustomerSegmentsDto> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<HotelCustomerSegmentsDto>, GetHotelCustomerSegmentsNatsRequest>(
        'hotels.customer.segments',
        { hotelId },
      ),
    );
    return handleNatsResponse(result, 'Error getting customer segments', HttpStatus.BAD_REQUEST);
  }

  @Get(':hotelId/analytics/loyalty')
  @Permissions('crm.hotels.analytics.read')
  @ApiOperation({
    summary: 'Get loyalty program performance for a hotel',
    description: 'Retrieve loyalty program metrics including member retention, points issued/redeemed, and tier distribution',
  })
  @ApiParam({ name: 'hotelId', description: 'Hotel ID' })
  @ApiQuery({ name: 'period', required: false, description: 'Analytics period' })
  @ApiOkResponse({
    description: 'Loyalty performance retrieved successfully',
    type: HotelLoyaltyPerformanceDto,
  })
  async getHotelLoyaltyPerformance(
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Query('period') period: string = 'monthly',
  ): Promise<HotelLoyaltyPerformanceDto> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<HotelLoyaltyPerformanceDto>, GetHotelLoyaltyPerformanceNatsRequest>(
        'hotels.loyalty.performance',
        { hotelId, period },
      ),
    );
    return handleNatsResponse(result, 'Error getting loyalty performance', HttpStatus.BAD_REQUEST);
  }

  @Get(':hotelId/analytics/satisfaction')
  @Permissions('crm.hotels.analytics.read')
  @ApiOperation({
    summary: 'Get customer satisfaction metrics for a hotel',
    description: 'Retrieve satisfaction scores by category, sentiment analysis, and review breakdown',
  })
  @ApiParam({ name: 'hotelId', description: 'Hotel ID' })
  @ApiQuery({ name: 'period', required: false, description: 'Analytics period' })
  @ApiOkResponse({
    description: 'Satisfaction metrics retrieved successfully',
    type: CustomerSatisfactionMetricsDto,
  })
  async getCustomerSatisfactionMetrics(
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Query('period') period: string = 'monthly',
  ): Promise<CustomerSatisfactionMetricsDto> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<CustomerSatisfactionMetricsDto>, GetCustomerSatisfactionMetricsNatsRequest>(
        'hotels.customer.satisfaction',
        { hotelId, period },
      ),
    );
    return handleNatsResponse(result, 'Error getting satisfaction metrics', HttpStatus.BAD_REQUEST);
  }

  @Get(':hotelId/analytics/retention')
  @Permissions('crm.hotels.analytics.read')
  @ApiOperation({
    summary: 'Get customer retention analytics for a hotel',
    description: 'Retrieve retention rates, churn analysis, cohort analysis, and retention by customer segment',
  })
  @ApiParam({ name: 'hotelId', description: 'Hotel ID' })
  @ApiQuery({ name: 'period', required: false, description: 'Analytics period' })
  @ApiOkResponse({
    description: 'Retention analytics retrieved successfully',
    type: CustomerRetentionAnalyticsDto,
  })
  async getCustomerRetentionAnalytics(
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Query('period') period: string = 'monthly',
  ): Promise<CustomerRetentionAnalyticsDto> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<CustomerRetentionAnalyticsDto>, GetCustomerRetentionAnalyticsNatsRequest>(
        'hotels.customer.retention',
        { hotelId, period },
      ),
    );
    return handleNatsResponse(result, 'Error getting retention analytics', HttpStatus.BAD_REQUEST);
  }

  @Post('analytics/loyalty-sync')
  @Permissions('crm.hotels.analytics.manage')
  @ApiOperation({
    summary: 'Sync loyalty programs across a hotel chain',
    description: 'Synchronize loyalty program data across multiple hotels in a chain',
  })
  @ApiQuery({ name: 'chainId', required: true, description: 'Hotel chain ID' })
  @ApiQuery({ name: 'hotelIds', required: true, description: 'Comma-separated hotel IDs to sync' })
  @ApiOkResponse({
    description: 'Loyalty programs synced successfully',
    type: LoyaltyProgramSyncData,
  })
  async syncLoyaltyProgramsAcrossChain(
    @Query('chainId', ParseUUIDPipe) chainId: string,
    @Query('hotelIds') hotelIdsParam: string,
    @Req() req: { user?: { tenantId?: string } },
  ): Promise<LoyaltyProgramSyncData> {
    const hotelIds = hotelIdsParam.split(',');
    const tenantId = req.user?.tenantId;
    if (!tenantId) throw new BadRequestException('tenantId is required');
    const result = await firstValueFrom(
      this.client.send<NatsResponse<LoyaltyProgramSyncData>, SyncLoyaltyProgramsAcrossChainNatsRequest>(
        'loyalty.sync.chain',
        { tenantId, chainId, hotelIds },
      ),
    );
    return handleNatsResponse(result, 'Error syncing loyalty programs', HttpStatus.BAD_REQUEST);
  }

  @Get(':hotelId/analytics/demographics')
  @Permissions('crm.hotels.analytics.read')
  @ApiOperation({
    summary: 'Get customer demographics for a hotel',
    description: 'Retrieve demographic distribution including age, nationality, gender, language, and occupation',
  })
  @ApiParam({ name: 'hotelId', description: 'Hotel ID' })
  @ApiQuery({ name: 'period', required: false, description: 'Analytics period (optional)' })
  @ApiOkResponse({
    description: 'Customer demographics retrieved successfully',
    type: CustomerDemographicsDto,
  })
  async getCustomerDemographics(
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Query('period') period?: string,
  ): Promise<CustomerDemographicsDto> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<CustomerDemographicsDto>, GetCustomerDemographicsNatsRequest>(
        'hotels.customer.demographics',
        { hotelId, period },
      ),
    );
    return handleNatsResponse(result, 'Error getting demographics', HttpStatus.BAD_REQUEST);
  }

  @Get(':hotelId/analytics/customer-journey')
  @Permissions('crm.hotels.analytics.read')
  @ApiOperation({
    summary: 'Get customer journey analytics for a hotel',
    description: 'Retrieve journey stages, touchpoint analysis, conversion funnels, and success paths',
  })
  @ApiParam({ name: 'hotelId', description: 'Hotel ID' })
  @ApiQuery({ name: 'customerId', required: false, description: 'Optional specific customer ID' })
  @ApiOkResponse({
    description: 'Customer journey analytics retrieved successfully',
    type: CustomerJourneyAnalyticsDto,
  })
  async getCustomerJourneyAnalytics(
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Query('customerId') customerId?: string,
  ): Promise<CustomerJourneyAnalyticsDto> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<CustomerJourneyAnalyticsDto>, GetCustomerJourneyAnalyticsNatsRequest>(
        'hotels.customer.journey',
        { hotelId, customerId },
      ),
    );
    return handleNatsResponse(result, 'Error getting journey analytics', HttpStatus.BAD_REQUEST);
  }

  @Get(':hotelId/analytics/marketing-campaigns')
  @Permissions('crm.hotels.analytics.read')
  @ApiOperation({
    summary: 'Get marketing campaign performance for a hotel',
    description: 'Retrieve campaign metrics including budget, revenue, ROI, reach, engagement, and conversions',
  })
  @ApiParam({ name: 'hotelId', description: 'Hotel ID' })
  @ApiQuery({ name: 'campaignId', required: false, description: 'Optional specific campaign ID' })
  @ApiOkResponse({
    description: 'Marketing campaign performance retrieved successfully',
    type: MarketingCampaignPerformanceDto,
  })
  async getMarketingCampaignPerformance(
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Query('campaignId') campaignId?: string,
  ): Promise<MarketingCampaignPerformanceDto> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<MarketingCampaignPerformanceDto>, GetMarketingCampaignPerformanceNatsRequest>(
        'hotels.marketing.campaigns.performance',
        { hotelId, campaignId },
      ),
    );
    return handleNatsResponse(result, 'Error getting campaign performance', HttpStatus.BAD_REQUEST);
  }
}
