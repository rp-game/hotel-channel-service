import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { PlatformSubscriptionsService } from './platform-subscriptions.service';
import {
  GetSubscriptionsQueryDto,
  GetRevenueAnalyticsQueryDto
} from './dto/platform-subscriptions-query.dto';
import {
  CreatePlatformSubscriptionDto,
  UpdatePlatformSubscriptionDto,
  ChangeSubscriptionPlanDto,
  CreatePlanTemplateDto,
  UpdatePlanTemplateDto
} from './dto/platform-subscriptions-request.dto';
import {
  SubscriptionResponseDto,
  SubscriptionListResponseDto,
  PlanTemplateResponseDto,
  SubscriptionAnalyticsDto,
  RevenueAnalyticsDto,
} from '@hotel/contracts/user/nats';

@ApiTags('Platform Subscriptions')
@ApiBearerAuth()
@Controller('platform/subscriptions')
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
export class PlatformSubscriptionsController {
  constructor(private readonly subscriptionsService: PlatformSubscriptionsService) {}

  /**
   * @endpoint GET /platform/subscriptions
   * @summary Get all subscriptions with filtering
   *
   * @swagger_request Query params: GetSubscriptionsQueryDto (tenantId?, status?, planId?, page?, limit?)
   * @swagger_response Array of subscriptions (200)
   *
   * @function_input query: GetSubscriptionsQueryDto (from @Query)
   * @function_output Promise<SubscriptionDto[]>
   *
   * @nats_pattern billing.subscription.list
   * @nats_request { tenantId?, status?, planId?, page?, limit? }
   * @nats_response NatsResponse<SubscriptionDto[]>
   *
   * @contract_match PARTIAL
   * @mismatch_details NATS pattern was documented as 'subscriptions.findAll' but actual is 'billing.subscription.list'; service returns response.data (unwraps NatsResponse)
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Service uses USER_SERVICE client; firstValueFrom + timeout(10000) + error handling
   */
  @Get()
  @ApiOperation({ summary: 'Get all subscriptions with filtering' })
  @ApiResponse({ status: 200, description: 'Subscriptions retrieved successfully', type: () => SubscriptionListResponseDto })
  async getSubscriptions(@Query() query: GetSubscriptionsQueryDto): Promise<SubscriptionListResponseDto | SubscriptionResponseDto[]> {
    return this.subscriptionsService.getSubscriptions(query);
  }

  /**
   * @endpoint GET /platform/subscriptions/:id
   * @summary Get subscription by ID
   *
   * @swagger_request Path param: id
   * @swagger_response Subscription details (200, 404)
   *
   * @function_input id: string (from @Param)
   * @function_output Promise<any>
   *
   * @nats_pattern billing.subscription.get
   * @nats_request { id }
   * @nats_response NatsResponse<any>
   *
   * @contract_match PARTIAL
   * @mismatch_details NATS pattern was documented as 'subscriptions.findById' but actual is 'billing.subscription.get'; service returns response.data
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Service uses USER_SERVICE client; firstValueFrom + timeout(10000)
   */
  @Get(':id')
  @ApiOperation({ summary: 'Get subscription by ID' })
  @ApiResponse({ status: 200, description: 'Subscription retrieved successfully', type: () => SubscriptionResponseDto })
  async getSubscriptionById(@Param('id') id: string): Promise<SubscriptionResponseDto> {
    return this.subscriptionsService.getSubscriptionById(id);
  }

  /**
   * @endpoint POST /platform/subscriptions
   * @summary Create a new subscription
   *
   * @swagger_request CreatePlatformSubscriptionDto
   * @swagger_response Created subscription (201)
   *
   * @function_input createSubscriptionDto: CreatePlatformSubscriptionDto (from @Body)
   * @function_output Promise<any>
   *
   * @nats_pattern billing.subscription.create
   * @nats_request CreatePlatformSubscriptionDto (any type in service)
   * @nats_response NatsResponse<any>
   *
   * @contract_match PARTIAL
   * @mismatch_details NATS pattern was documented as 'subscriptions.create' but actual is 'billing.subscription.create'; service uses any types; returns response.data
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Service uses USER_SERVICE client; firstValueFrom + timeout(10000)
   */
  @Post()
  @ApiOperation({ summary: 'Create a new subscription' })
  @ApiResponse({ status: 201, description: 'Subscription created successfully', type: () => SubscriptionResponseDto })
  async createSubscription(@Body() createSubscriptionDto: CreatePlatformSubscriptionDto): Promise<SubscriptionResponseDto> {
    return this.subscriptionsService.createSubscription(createSubscriptionDto);
  }

  /**
   * @endpoint PUT /platform/subscriptions/:id
   * @summary Update subscription
   *
   * @swagger_request Path param: id; Body: UpdatePlatformSubscriptionDto
   * @swagger_response Updated subscription (200, 404)
   *
   * @function_input id: string (from @Param), updateSubscriptionDto: UpdatePlatformSubscriptionDto (from @Body)
   * @function_output Promise<any>
   *
   * @nats_pattern billing.subscription.update
   * @nats_request { id, ...updateSubscriptionDto }
   * @nats_response NatsResponse<any>
   *
   * @contract_match PARTIAL
   * @mismatch_details NATS pattern was documented as 'subscriptions.update' but actual is 'billing.subscription.update'; service returns response.data
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Service spreads updateSubscriptionDto; uses USER_SERVICE client; firstValueFrom + timeout(10000)
   */
  @Put(':id')
  @ApiOperation({ summary: 'Update subscription' })
  @ApiResponse({ status: 200, description: 'Subscription updated successfully', type: () => SubscriptionResponseDto })
  async updateSubscription(@Param('id') id: string, @Body() updateSubscriptionDto: UpdatePlatformSubscriptionDto): Promise<SubscriptionResponseDto> {
    return this.subscriptionsService.updateSubscription(id, updateSubscriptionDto);
  }

  /**
   * @endpoint DELETE /platform/subscriptions/:id
   * @summary Cancel subscription
   *
   * @swagger_request Path param: id
   * @swagger_response Cancelled subscription (200, 404)
   *
   * @function_input id: string (from @Param)
   * @function_output Promise<any>
   *
   * @nats_pattern billing.subscription.cancel
   * @nats_request { id }
   * @nats_response NatsResponse<any>
   *
   * @contract_match PARTIAL
   * @mismatch_details NATS pattern was documented as 'subscriptions.cancel' but actual is 'billing.subscription.cancel'; service returns response.data
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Service uses USER_SERVICE client; firstValueFrom + timeout(10000)
   */
  @Delete(':id')
  @ApiOperation({ summary: 'Cancel subscription' })
  @ApiResponse({ status: 200, description: 'Subscription cancelled successfully', type: () => SubscriptionResponseDto })
  async cancelSubscription(@Param('id') id: string): Promise<SubscriptionResponseDto> {
    return this.subscriptionsService.cancelSubscription(id);
  }

  /**
   * @endpoint POST /platform/subscriptions/:id/change-plan
   * @summary Change subscription plan
   *
   * @swagger_request Path param: id; Body: ChangeSubscriptionPlanDto
   * @swagger_response Updated subscription (200, 404)
   *
   * @function_input id: string (from @Param), changePlanDto: ChangeSubscriptionPlanDto (from @Body)
   * @function_output Promise<SubscriptionDto>
   *
   * @nats_pattern platform.subscriptions.change-plan
   * @nats_request { id, ...changePlanDto }
   * @nats_response NatsResponse<SubscriptionDto>
   *
   * @contract_match PARTIAL
   * @mismatch_details NATS pattern was documented as 'subscriptions.changePlan' but actual is 'platform.subscriptions.change-plan'; service spreads changePlanDto; returns response.data
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Service uses USER_SERVICE client; firstValueFrom + timeout(10000)
   */
  @Post(':id/change-plan')
  @ApiOperation({ summary: 'Change subscription plan' })
  @ApiResponse({ status: 200, description: 'Plan changed successfully', type: () => SubscriptionResponseDto })
  async changeSubscriptionPlan(@Param('id') id: string, @Body() changePlanDto: ChangeSubscriptionPlanDto): Promise<SubscriptionResponseDto> {
    return this.subscriptionsService.changeSubscriptionPlan(id, changePlanDto);
  }

  /**
   * @endpoint GET /platform/subscriptions/plan-templates
   * @summary Get all plan templates
   *
   * @swagger_request Query param: status? (ACTIVE/ARCHIVED)
   * @swagger_response Array of plan templates (200)
   *
   * @function_input status?: string (from @Query)
   * @function_output Promise<PlanTemplateDto[]>
   *
   * @nats_pattern platform.plan-templates.list
   * @nats_request { status } or {} (if no status)
   * @nats_response NatsResponse<PlanTemplateDto[]>
   *
   * @contract_match PARTIAL
   * @mismatch_details NATS pattern was documented as 'subscriptions.planTemplates.findAll' but actual is 'platform.plan-templates.list'; service conditionally includes status; returns response.data
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Service creates params object: status ? { status } : {}; uses USER_SERVICE client
   */
  @Get('plan-templates')
  @ApiOperation({ summary: 'Get all plan templates' })
  @ApiResponse({ status: 200, description: 'Plan templates retrieved successfully', type: [PlanTemplateResponseDto] })
  async getPlanTemplates(@Query('status') status?: string): Promise<PlanTemplateResponseDto[]> {
    return this.subscriptionsService.getPlanTemplates(status);
  }

  /**
   * @endpoint GET /platform/subscriptions/plan-templates/:id
   * @summary Get plan template by ID
   *
   * @swagger_request Path param: id
   * @swagger_response Plan template details (200, 404)
   *
   * @function_input id: string (from @Param)
   * @function_output Promise<PlanTemplateDto>
   *
   * @nats_pattern platform.plan-templates.findOne
   * @nats_request { id }
   * @nats_response NatsResponse<PlanTemplateDto>
   *
   * @contract_match PARTIAL
   * @mismatch_details NATS pattern was documented as 'subscriptions.planTemplates.findById' but actual is 'platform.plan-templates.findOne'; service returns response.data
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Service uses USER_SERVICE client; firstValueFrom + timeout(10000)
   */
  @Get('plan-templates/:id')
  @ApiOperation({ summary: 'Get plan template by ID' })
  @ApiResponse({ status: 200, description: 'Plan template retrieved successfully', type: () => PlanTemplateResponseDto })
  async getPlanTemplateById(@Param('id') id: string): Promise<PlanTemplateResponseDto> {
    return this.subscriptionsService.getPlanTemplateById(id);
  }

  /**
   * @endpoint POST /platform/subscriptions/plan-templates
   * @summary Create a new plan template
   *
   * @swagger_request CreatePlanTemplateDto
   * @swagger_response Created plan template (201)
   *
   * @function_input createPlanTemplateDto: CreatePlanTemplateDto (from @Body)
   * @function_output Promise<PlanTemplateDto>
   *
   * @nats_pattern platform.plan-templates.create
   * @nats_request createPlanTemplateDto (any type in service)
   * @nats_response NatsResponse<PlanTemplateDto>
   *
   * @contract_match PARTIAL
   * @mismatch_details NATS pattern was documented as 'subscriptions.planTemplates.create' but actual is 'platform.plan-templates.create'; service returns response.data
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Service uses USER_SERVICE client; firstValueFrom + timeout(10000)
   */
  @Post('plan-templates')
  @ApiOperation({ summary: 'Create a new plan template' })
  @ApiResponse({ status: 201, description: 'Plan template created successfully', type: () => PlanTemplateResponseDto })
  async createPlanTemplate(@Body() createPlanTemplateDto: CreatePlanTemplateDto): Promise<PlanTemplateResponseDto> {
    return this.subscriptionsService.createPlanTemplate(createPlanTemplateDto);
  }

  /**
   * @endpoint PUT /platform/subscriptions/plan-templates/:id
   * @summary Update plan template
   *
   * @swagger_request Path param: id; Body: UpdatePlanTemplateDto
   * @swagger_response Updated plan template (200, 404)
   *
   * @function_input id: string (from @Param), updatePlanTemplateDto: UpdatePlanTemplateDto (from @Body)
   * @function_output Promise<PlanTemplateDto>
   *
   * @nats_pattern platform.plan-templates.update
   * @nats_request { id, ...updatePlanTemplateDto }
   * @nats_response NatsResponse<PlanTemplateDto>
   *
   * @contract_match PARTIAL
   * @mismatch_details NATS pattern was documented as 'subscriptions.planTemplates.update' but actual is 'platform.plan-templates.update'; service spreads updatePlanTemplateDto; returns response.data
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Service uses USER_SERVICE client; firstValueFrom + timeout(10000)
   */
  @Put('plan-templates/:id')
  @ApiOperation({ summary: 'Update plan template' })
  @ApiResponse({ status: 200, description: 'Plan template updated successfully', type: () => PlanTemplateResponseDto })
  async updatePlanTemplate(@Param('id') id: string, @Body() updatePlanTemplateDto: UpdatePlanTemplateDto): Promise<PlanTemplateResponseDto> {
    return this.subscriptionsService.updatePlanTemplate(id, updatePlanTemplateDto);
  }

  /**
   * @endpoint DELETE /platform/subscriptions/plan-templates/:id
   * @summary Archive plan template
   *
   * @swagger_request Path param: id
   * @swagger_response Archived plan template (200, 404)
   *
   * @function_input id: string (from @Param)
   * @function_output Promise<any>
   *
   * @nats_pattern platform.plan-templates.archive
   * @nats_request { id }
   * @nats_response NatsResponse<any>
   *
   * @contract_match PARTIAL
   * @mismatch_details NATS pattern was documented as 'subscriptions.planTemplates.archive' but actual is 'platform.plan-templates.archive'; service returns response.data
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Service uses USER_SERVICE client; firstValueFrom + timeout(10000)
   */
  @Delete('plan-templates/:id')
  @ApiOperation({ summary: 'Archive plan template' })
  @ApiResponse({ status: 200, description: 'Plan template archived successfully' })
  async archivePlanTemplate(@Param('id') id: string): Promise<void> {
    return this.subscriptionsService.archivePlanTemplate(id);
  }

  /**
   * @endpoint GET /platform/subscriptions/analytics/overview
   * @summary Get subscription analytics overview
   *
   * @swagger_request none
   * @swagger_response Subscription analytics (200)
   *
   * @function_input none
   * @function_output Promise<any>
   *
   * @nats_pattern platform.subscriptions.analytics.overview
   * @nats_request {} (empty object)
   * @nats_response NatsResponse<any>
   *
   * @contract_match PARTIAL
   * @mismatch_details NATS pattern was documented as 'subscriptions.analytics.overview' but actual is 'platform.subscriptions.analytics.overview'; service sends empty object; returns response.data
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Service uses USER_SERVICE client; firstValueFrom + timeout(10000)
   */
  @Get('analytics/overview')
  @ApiOperation({ summary: 'Get subscription analytics overview' })
  @ApiResponse({ status: 200, description: 'Analytics retrieved successfully', type: () => SubscriptionAnalyticsDto })
  async getSubscriptionAnalytics(): Promise<SubscriptionAnalyticsDto> {
    return this.subscriptionsService.getSubscriptionAnalytics();
  }

  /**
   * @endpoint GET /platform/subscriptions/analytics/revenue
   * @summary Get subscription revenue analytics
   *
   * @swagger_request Query params: GetRevenueAnalyticsQueryDto (dateFrom?, dateTo?, groupBy?)
   * @swagger_response Revenue analytics (200)
   *
   * @function_input query: GetRevenueAnalyticsQueryDto (from @Query)
   * @function_output Promise<any>
   *
   * @nats_pattern platform.subscriptions.analytics.revenue
   * @nats_request query (any type in service)
   * @nats_response NatsResponse<any>
   *
   * @contract_match PARTIAL
   * @mismatch_details NATS pattern was documented as 'subscriptions.analytics.revenue' but actual is 'platform.subscriptions.analytics.revenue'; service returns response.data
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Service uses USER_SERVICE client; firstValueFrom + timeout(10000)
   */
  @Get('analytics/revenue')
  @ApiOperation({ summary: 'Get subscription revenue analytics' })
  @ApiResponse({ status: 200, description: 'Revenue analytics retrieved successfully', type: () => RevenueAnalyticsDto })
  async getRevenueAnalytics(@Query() query: GetRevenueAnalyticsQueryDto): Promise<RevenueAnalyticsDto> {
    return this.subscriptionsService.getRevenueAnalytics(query);
  }

  /**
   * @endpoint GET /platform/subscriptions/tenant/:tenantId
   * @summary Get subscription for specific tenant
   *
   * @swagger_request Path param: tenantId
   * @swagger_response Tenant subscription (200, 404)
   *
   * @function_input tenantId: string (from @Param)
   * @function_output Promise<SubscriptionDto>
   *
   * @nats_pattern platform.subscriptions.tenant.get
   * @nats_request { tenantId }
   * @nats_response NatsResponse<SubscriptionDto>
   *
   * @contract_match PARTIAL
   * @mismatch_details NATS pattern was documented as 'subscriptions.tenant.findByTenantId' but actual is 'platform.subscriptions.tenant.get'; service returns response.data
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Service uses USER_SERVICE client; firstValueFrom + timeout(10000)
   */
  @Get('tenant/:tenantId')
  @ApiOperation({ summary: 'Get subscription for specific tenant' })
  @ApiResponse({ status: 200, description: 'Tenant subscription retrieved successfully', type: () => SubscriptionResponseDto })
  async getTenantSubscription(@Param('tenantId') tenantId: string): Promise<SubscriptionResponseDto> {
    return this.subscriptionsService.getTenantSubscription(tenantId);
  }
}