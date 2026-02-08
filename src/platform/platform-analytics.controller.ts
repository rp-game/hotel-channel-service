import { Controller, Get, Query, Logger } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { PlatformAnalyticsService } from './platform-analytics.service';
import {
  PlatformKPIDto,
  CrossTenantMetricDto,
  TimeSeriesMetricDto,
  TenantPerformanceDto,
  PlatformAnalyticsOverviewDto,
  GetAnalyticsQueryDto,
  TimeRange,
  MetricType
} from './dto/platform-analytics.dto';

@ApiTags('Platform Analytics')
@Controller('platform/analytics')
export class PlatformAnalyticsController {
  private readonly logger = new Logger(PlatformAnalyticsController.name);

  constructor(private readonly platformAnalyticsService: PlatformAnalyticsService) {}

  /**
   * @endpoint GET /platform/analytics/kpis
   * @summary Get platform-wide KPIs
   *
   * @swagger_request Query param: timeRange? (enum: TimeRange)
   * @swagger_response Array of PlatformKPIDto (200)
   *
   * @function_input timeRange?: TimeRange (from @Query)
   * @function_output Promise<PlatformKPIDto[]>
   *
   * @nats_pattern analytics.kpis
   * @nats_request { timeRange? }
   * @nats_response NatsResponse<KPIs array>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Returns platform-wide KPIs with time range filtering; includes revenue, bookings, occupancy, growth metrics
   */
  @Get('kpis')
  @ApiOperation({ summary: 'Get platform-wide KPIs' })
  @ApiQuery({ name: 'timeRange', enum: TimeRange, required: false, description: 'Time range for KPIs' })
  @ApiResponse({ status: 200, description: 'Platform KPIs retrieved successfully', type: [PlatformKPIDto] })
  async getPlatformKPIs(@Query('timeRange') timeRange?: TimeRange): Promise<PlatformKPIDto[]> {
    this.logger.log(`Getting platform KPIs for time range: ${timeRange || 'default'}`);
    return await this.platformAnalyticsService.getPlatformKPIs(timeRange);
  }

  /**
   * @endpoint GET /platform/analytics/cross-tenant
   * @summary Get cross-tenant metrics and comparisons
   *
   * @swagger_request Query param: tenantIds? (comma-separated)
   * @swagger_response Array of CrossTenantMetricDto (200)
   *
   * @function_input tenantIds?: string (from @Query)
   * @function_output Promise<CrossTenantMetricDto[]>
   *
   * @nats_pattern analytics.crossTenant
   * @nats_request { tenantIds?: string[] }
   * @nats_response NatsResponse<cross-tenant metrics>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Cross-tenant comparison metrics; optional tenant filtering; includes revenue, occupancy, subscription tier
   */
  @Get('cross-tenant')
  @ApiOperation({ summary: 'Get cross-tenant metrics and comparisons' })
  @ApiQuery({ name: 'tenantIds', required: false, description: 'Comma-separated tenant IDs to filter', type: String })
  @ApiResponse({ status: 200, description: 'Cross-tenant metrics retrieved successfully', type: [CrossTenantMetricDto] })
  async getCrossTenantMetrics(@Query('tenantIds') tenantIds?: string): Promise<CrossTenantMetricDto[]> {
    this.logger.log(`Getting cross-tenant metrics${tenantIds ? ` for tenants: ${tenantIds}` : ''}`);
    const tenantIdArray = tenantIds ? tenantIds.split(',').map(id => id.trim()) : undefined;
    return await this.platformAnalyticsService.getCrossTenantMetrics(tenantIdArray);
  }

  /**
   * @endpoint GET /platform/analytics/time-series
   * @summary Get time series analytics data
   *
   * @swagger_request Query params: timeRange?, metrics?, tenantIds?, startDate?, endDate?, includeBreakdown?
   * @swagger_response Array of TimeSeriesMetricDto (200)
   *
   * @function_input timeRange?: TimeRange, metrics?: MetricType | MetricType[], tenantIds?: string, startDate?: string, endDate?: string, includeBreakdown?: boolean (from @Query)
   * @function_output Promise<TimeSeriesMetricDto[]>
   *
   * @nats_pattern analytics.timeSeries
   * @nats_request GetAnalyticsQueryDto
   * @nats_response NatsResponse<time series data>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Time series analytics with flexible filtering; supports multiple metrics, custom date ranges, breakdown details
   */
  @Get('time-series')
  @ApiOperation({ summary: 'Get time series analytics data' })
  @ApiQuery({ name: 'timeRange', enum: TimeRange, required: false, description: 'Time range for metrics' })
  @ApiQuery({ name: 'metrics', enum: MetricType, required: false, isArray: true, description: 'Specific metrics to include' })
  @ApiQuery({ name: 'tenantIds', required: false, description: 'Comma-separated tenant IDs to filter', type: String })
  @ApiQuery({ name: 'startDate', required: false, description: 'Custom start date (ISO format)', type: String })
  @ApiQuery({ name: 'endDate', required: false, description: 'Custom end date (ISO format)', type: String })
  @ApiQuery({ name: 'includeBreakdown', required: false, description: 'Include detailed breakdown', type: Boolean })
  @ApiResponse({ status: 200, description: 'Time series metrics retrieved successfully', type: [TimeSeriesMetricDto] })
  async getTimeSeriesMetrics(
    @Query('timeRange') timeRange?: TimeRange,
    @Query('metrics') metrics?: MetricType | MetricType[],
    @Query('tenantIds') tenantIds?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('includeBreakdown') includeBreakdown?: boolean
  ): Promise<TimeSeriesMetricDto[]> {
    const query: GetAnalyticsQueryDto = {
      timeRange: timeRange || TimeRange.MONTH,
      metrics: Array.isArray(metrics) ? metrics : metrics ? [metrics] : undefined,
      tenantIds: tenantIds ? tenantIds.split(',').map(id => id.trim()) : undefined,
      startDate,
      endDate,
      includeBreakdown: includeBreakdown || false
    };

    this.logger.log(`Getting time series metrics with query: ${JSON.stringify(query)}`);
    return await this.platformAnalyticsService.getTimeSeriesMetrics(query);
  }

  /**
   * @endpoint GET /platform/analytics/tenant-performance
   * @summary Get tenant performance rankings and analysis
   *
   * @swagger_request none
   * @swagger_response Array of TenantPerformanceDto (200)
   *
   * @function_input none
   * @function_output Promise<TenantPerformanceDto[]>
   *
   * @nats_pattern analytics.tenantPerformance
   * @nats_request none
   * @nats_response NatsResponse<tenant performance array>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Returns tenant performance rankings with scores, metrics, and comparative analysis
   */
  @Get('tenant-performance')
  @ApiOperation({ summary: 'Get tenant performance rankings and analysis' })
  @ApiResponse({ status: 200, description: 'Tenant performance retrieved successfully', type: [TenantPerformanceDto] })
  async getTenantPerformance(): Promise<TenantPerformanceDto[]> {
    this.logger.log('Getting tenant performance rankings');
    return await this.platformAnalyticsService.getTenantPerformance();
  }

  /**
   * @endpoint GET /platform/analytics/overview
   * @summary Get comprehensive platform analytics overview
   *
   * @swagger_request Query params: timeRange?, metrics?, tenantIds?, includeBreakdown?
   * @swagger_response PlatformAnalyticsOverviewDto (200)
   *
   * @function_input timeRange?: TimeRange, metrics?: MetricType | MetricType[], tenantIds?: string, includeBreakdown?: boolean (from @Query)
   * @function_output Promise<PlatformAnalyticsOverviewDto>
   *
   * @nats_pattern analytics.overview
   * @nats_request GetAnalyticsQueryDto
   * @nats_response NatsResponse<comprehensive analytics>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Comprehensive analytics overview; aggregates KPIs, trends, performance, with flexible filtering
   */
  @Get('overview')
  @ApiOperation({ summary: 'Get comprehensive platform analytics overview' })
  @ApiQuery({ name: 'timeRange', enum: TimeRange, required: false, description: 'Time range for analytics' })
  @ApiQuery({ name: 'metrics', enum: MetricType, required: false, isArray: true, description: 'Specific metrics to include' })
  @ApiQuery({ name: 'tenantIds', required: false, description: 'Comma-separated tenant IDs to filter', type: String })
  @ApiQuery({ name: 'includeBreakdown', required: false, description: 'Include detailed breakdown', type: Boolean })
  @ApiResponse({ status: 200, description: 'Platform analytics overview retrieved successfully', type: PlatformAnalyticsOverviewDto })
  async getAnalyticsOverview(
    @Query('timeRange') timeRange?: TimeRange,
    @Query('metrics') metrics?: MetricType | MetricType[],
    @Query('tenantIds') tenantIds?: string,
    @Query('includeBreakdown') includeBreakdown?: boolean
  ): Promise<PlatformAnalyticsOverviewDto> {
    const query: GetAnalyticsQueryDto = {
      timeRange: timeRange || TimeRange.MONTH,
      metrics: Array.isArray(metrics) ? metrics : metrics ? [metrics] : undefined,
      tenantIds: tenantIds ? tenantIds.split(',').map(id => id.trim()) : undefined,
      includeBreakdown: includeBreakdown || false
    };

    this.logger.log(`Getting platform analytics overview with query: ${JSON.stringify(query)}`);
    return await this.platformAnalyticsService.getAllAnalytics(query);
  }

  /**
   * @endpoint GET /platform/analytics/revenue-trends
   * @summary Get platform revenue trends
   *
   * @swagger_request Query param: timeRange? (enum: TimeRange)
   * @swagger_response Array of TimeSeriesMetricDto (200)
   *
   * @function_input timeRange?: TimeRange (from @Query)
   * @function_output Promise<TimeSeriesMetricDto[]>
   *
   * @nats_pattern analytics.timeSeries (with REVENUE metric)
   * @nats_request { timeRange?, metrics: [REVENUE] }
   * @nats_response NatsResponse<revenue time series>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Specialized endpoint for revenue trends; time series data filtered to REVENUE metric only
   */
  // Specialized endpoints for common use cases
  @Get('revenue-trends')
  @ApiOperation({ summary: 'Get platform revenue trends' })
  @ApiQuery({ name: 'timeRange', enum: TimeRange, required: false, description: 'Time range for trends' })
  @ApiResponse({ status: 200, description: 'Revenue trends retrieved successfully', type: [TimeSeriesMetricDto] })
  async getRevenueTrends(@Query('timeRange') timeRange?: TimeRange): Promise<TimeSeriesMetricDto[]> {
    this.logger.log(`Getting revenue trends for time range: ${timeRange || 'default'}`);
    const query: GetAnalyticsQueryDto = {
      timeRange: timeRange || TimeRange.MONTH,
      metrics: [MetricType.REVENUE]
    };
    return await this.platformAnalyticsService.getTimeSeriesMetrics(query);
  }

  /**
   * @endpoint GET /platform/analytics/occupancy-trends
   * @summary Get platform occupancy trends
   *
   * @swagger_request Query param: timeRange? (enum: TimeRange)
   * @swagger_response Array of TimeSeriesMetricDto (200)
   *
   * @function_input timeRange?: TimeRange (from @Query)
   * @function_output Promise<TimeSeriesMetricDto[]>
   *
   * @nats_pattern analytics.timeSeries (with OCCUPANCY metric)
   * @nats_request { timeRange?, metrics: [OCCUPANCY] }
   * @nats_response NatsResponse<occupancy time series>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Specialized endpoint for occupancy trends; time series data filtered to OCCUPANCY metric only
   */
  @Get('occupancy-trends')
  @ApiOperation({ summary: 'Get platform occupancy trends' })
  @ApiQuery({ name: 'timeRange', enum: TimeRange, required: false, description: 'Time range for trends' })
  @ApiResponse({ status: 200, description: 'Occupancy trends retrieved successfully', type: [TimeSeriesMetricDto] })
  async getOccupancyTrends(@Query('timeRange') timeRange?: TimeRange): Promise<TimeSeriesMetricDto[]> {
    this.logger.log(`Getting occupancy trends for time range: ${timeRange || 'default'}`);
    const query: GetAnalyticsQueryDto = {
      timeRange: timeRange || TimeRange.MONTH,
      metrics: [MetricType.OCCUPANCY]
    };
    return await this.platformAnalyticsService.getTimeSeriesMetrics(query);
  }

  /**
   * @endpoint GET /platform/analytics/top-performers
   * @summary Get top performing tenants
   *
   * @swagger_request Query param: limit? (number, defaults to 10)
   * @swagger_response Array of TenantPerformanceDto (200)
   *
   * @function_input limit?: number (from @Query)
   * @function_output Promise<TenantPerformanceDto[]>
   *
   * @nats_pattern analytics.tenantPerformance (with local sorting/limiting)
   * @nats_request none (fetches all, sorts locally)
   * @nats_response NatsResponse<tenant performance> (sorted and limited)
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Returns top N performers sorted by performance score; local sorting after NATS fetch
   */
  @Get('top-performers')
  @ApiOperation({ summary: 'Get top performing tenants' })
  @ApiQuery({ name: 'limit', required: false, description: 'Number of top performers to return', type: Number })
  @ApiResponse({ status: 200, description: 'Top performers retrieved successfully', type: [TenantPerformanceDto] })
  async getTopPerformers(@Query('limit') limit?: number): Promise<TenantPerformanceDto[]> {
    this.logger.log(`Getting top ${limit || 10} performers`);
    const allPerformance = await this.platformAnalyticsService.getTenantPerformance();
    const topLimit = limit && limit > 0 ? Math.min(limit, allPerformance.length) : 10;
    
    return allPerformance
      .sort((a, b) => b.performanceScore - a.performanceScore)
      .slice(0, topLimit);
  }

  /**
   * @endpoint GET /platform/analytics/growth-analysis
   * @summary Get platform growth analysis
   *
   * @swagger_request Query param: timeRange? (enum: TimeRange)
   * @swagger_response Growth analysis object (200)
   *
   * @function_input timeRange?: TimeRange (from @Query)
   * @function_output Promise<any>
   *
   * @nats_pattern multiple (aggregated from KPIs, cross-tenant, time series)
   * @nats_request various analytics calls
   * @nats_response NatsResponse<aggregated growth data>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Comprehensive growth analysis; includes revenue/bookings growth, tenant activity, tier distribution, performance quartiles
   */
  @Get('growth-analysis')
  @ApiOperation({ summary: 'Get platform growth analysis' })
  @ApiQuery({ name: 'timeRange', enum: TimeRange, required: false, description: 'Time range for growth analysis' })
  @ApiResponse({ status: 200, description: 'Growth analysis retrieved successfully' })
  async getGrowthAnalysis(@Query('timeRange') timeRange?: TimeRange): Promise<any> {
    this.logger.log(`Getting growth analysis for time range: ${timeRange || 'default'}`);
    
    const [kpis, crossTenant, timeSeries] = await Promise.all([
      this.platformAnalyticsService.getPlatformKPIs(timeRange),
      this.platformAnalyticsService.getCrossTenantMetrics(),
      this.platformAnalyticsService.getTimeSeriesMetrics({
        timeRange: timeRange || TimeRange.MONTH,
        metrics: [MetricType.REVENUE, MetricType.BOOKINGS]
      })
    ]);

    // Calculate growth metrics
    const revenueKPI = kpis.find(kpi => kpi.name.includes('Revenue'));
    const bookingsKPI = kpis.find(kpi => kpi.name.includes('Bookings'));
    
    const totalTenants = crossTenant.length;
    const activeTenants = crossTenant.filter(t => t.lastActivity > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()).length;
    
    return {
      overall: {
        revenueGrowth: revenueKPI?.changePercent || 0,
        bookingsGrowth: bookingsKPI?.changePercent || 0,
        totalTenants,
        activeTenants,
        activityRate: totalTenants > 0 ? (activeTenants / totalTenants * 100) : 0
      },
      trends: timeSeries,
      tenantDistribution: {
        byTier: this.analyzeTenantsByTier(crossTenant),
        byPerformance: this.analyzeTenantsByPerformance(crossTenant)
      },
      generatedAt: new Date().toISOString()
    };
  }

  // Helper methods for analysis
  private analyzeTenantsByTier(tenants: CrossTenantMetricDto[]): any {
    const tierGroups = tenants.reduce((acc, tenant) => {
      const tier = tenant.subscriptionTier || 'BASIC';
      if (!acc[tier]) {
        acc[tier] = { count: 0, totalRevenue: 0, avgOccupancy: 0 };
      }
      acc[tier].count++;
      acc[tier].totalRevenue += tenant.revenue;
      acc[tier].avgOccupancy += tenant.occupancyRate;
      return acc;
    }, {} as any);

    // Calculate averages
    Object.keys(tierGroups).forEach(tier => {
      tierGroups[tier].avgOccupancy = tierGroups[tier].avgOccupancy / tierGroups[tier].count;
      tierGroups[tier].avgRevenue = tierGroups[tier].totalRevenue / tierGroups[tier].count;
    });

    return tierGroups;
  }

  private analyzeTenantsByPerformance(tenants: CrossTenantMetricDto[]): any {
    const sorted = tenants.sort((a, b) => b.revenue - a.revenue);
    const total = sorted.length;
    
    const topQuartile = sorted.slice(0, Math.ceil(total * 0.25));
    const bottomQuartile = sorted.slice(Math.floor(total * 0.75));
    
    return {
      topPerformers: {
        count: topQuartile.length,
        avgRevenue: topQuartile.reduce((sum, t) => sum + t.revenue, 0) / topQuartile.length,
        avgOccupancy: topQuartile.reduce((sum, t) => sum + t.occupancyRate, 0) / topQuartile.length
      },
      underPerformers: {
        count: bottomQuartile.length,
        avgRevenue: bottomQuartile.reduce((sum, t) => sum + t.revenue, 0) / bottomQuartile.length,
        avgOccupancy: bottomQuartile.reduce((sum, t) => sum + t.occupancyRate, 0) / bottomQuartile.length
      }
    };
  }
}