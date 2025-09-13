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

@ApiTags('Platform Subscriptions')
@ApiBearerAuth()
@Controller('platform/subscriptions')
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
export class PlatformSubscriptionsController {
  constructor(private readonly subscriptionsService: PlatformSubscriptionsService) {}

  @Get()
  @ApiOperation({ summary: 'Get all subscriptions with filtering' })
  @ApiResponse({ status: 200, description: 'Subscriptions retrieved successfully' })
  async getSubscriptions(@Query() query: GetSubscriptionsQueryDto) {
    return this.subscriptionsService.getSubscriptions(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get subscription by ID' })
  @ApiResponse({ status: 200, description: 'Subscription retrieved successfully' })
  async getSubscriptionById(@Param('id') id: string) {
    return this.subscriptionsService.getSubscriptionById(id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new subscription' })
  @ApiResponse({ status: 201, description: 'Subscription created successfully' })
  async createSubscription(@Body() createSubscriptionDto: CreatePlatformSubscriptionDto) {
    return this.subscriptionsService.createSubscription(createSubscriptionDto);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update subscription' })
  @ApiResponse({ status: 200, description: 'Subscription updated successfully' })
  async updateSubscription(@Param('id') id: string, @Body() updateSubscriptionDto: UpdatePlatformSubscriptionDto) {
    return this.subscriptionsService.updateSubscription(id, updateSubscriptionDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Cancel subscription' })
  @ApiResponse({ status: 200, description: 'Subscription cancelled successfully' })
  async cancelSubscription(@Param('id') id: string) {
    return this.subscriptionsService.cancelSubscription(id);
  }

  @Post(':id/change-plan')
  @ApiOperation({ summary: 'Change subscription plan' })
  @ApiResponse({ status: 200, description: 'Plan changed successfully' })
  async changeSubscriptionPlan(@Param('id') id: string, @Body() changePlanDto: ChangeSubscriptionPlanDto) {
    return this.subscriptionsService.changeSubscriptionPlan(id, changePlanDto);
  }

  @Get('plan-templates')
  @ApiOperation({ summary: 'Get all plan templates' })
  @ApiResponse({ status: 200, description: 'Plan templates retrieved successfully' })
  async getPlanTemplates(@Query('status') status?: string) {
    return this.subscriptionsService.getPlanTemplates(status);
  }

  @Get('plan-templates/:id')
  @ApiOperation({ summary: 'Get plan template by ID' })
  @ApiResponse({ status: 200, description: 'Plan template retrieved successfully' })
  async getPlanTemplateById(@Param('id') id: string) {
    return this.subscriptionsService.getPlanTemplateById(id);
  }

  @Post('plan-templates')
  @ApiOperation({ summary: 'Create a new plan template' })
  @ApiResponse({ status: 201, description: 'Plan template created successfully' })
  async createPlanTemplate(@Body() createPlanTemplateDto: CreatePlanTemplateDto) {
    return this.subscriptionsService.createPlanTemplate(createPlanTemplateDto);
  }

  @Put('plan-templates/:id')
  @ApiOperation({ summary: 'Update plan template' })
  @ApiResponse({ status: 200, description: 'Plan template updated successfully' })
  async updatePlanTemplate(@Param('id') id: string, @Body() updatePlanTemplateDto: UpdatePlanTemplateDto) {
    return this.subscriptionsService.updatePlanTemplate(id, updatePlanTemplateDto);
  }

  @Delete('plan-templates/:id')
  @ApiOperation({ summary: 'Archive plan template' })
  @ApiResponse({ status: 200, description: 'Plan template archived successfully' })
  async archivePlanTemplate(@Param('id') id: string) {
    return this.subscriptionsService.archivePlanTemplate(id);
  }

  @Get('analytics/overview')
  @ApiOperation({ summary: 'Get subscription analytics overview' })
  @ApiResponse({ status: 200, description: 'Analytics retrieved successfully' })
  async getSubscriptionAnalytics() {
    return this.subscriptionsService.getSubscriptionAnalytics();
  }

  @Get('analytics/revenue')
  @ApiOperation({ summary: 'Get subscription revenue analytics' })
  @ApiResponse({ status: 200, description: 'Revenue analytics retrieved successfully' })
  async getRevenueAnalytics(@Query() query: GetRevenueAnalyticsQueryDto) {
    return this.subscriptionsService.getRevenueAnalytics(query);
  }

  @Get('tenant/:tenantId')
  @ApiOperation({ summary: 'Get subscription for specific tenant' })
  @ApiResponse({ status: 200, description: 'Tenant subscription retrieved successfully' })
  async getTenantSubscription(@Param('tenantId') tenantId: string) {
    return this.subscriptionsService.getTenantSubscription(tenantId);
  }
}