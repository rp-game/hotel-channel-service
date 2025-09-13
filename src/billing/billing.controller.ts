import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { firstValueFrom } from 'rxjs';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { TenantGuard } from '../auth/guards/tenant.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { BillingService, Subscription, PaymentMethod, Invoice, UsageRecord } from './billing.service';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import {
  CreateBillingSubscriptionDto,
  UpdateBillingSubscriptionDto,
  ChangePlanDto,
  CancelSubscriptionDto,
  TrackUsageDto,
  CreatePaymentMethodDto,
  CreateBillingInvoiceDto,
  PayInvoiceDto
} from './dto/billing-request.dto';
import {
  ListSubscriptionsQueryDto,
  GetUsageQueryDto,
  GetInvoicesQueryDto
} from './dto/billing-query.dto';
import {
  CreateSubscriptionResponseDto,
  SubscriptionListResponseDto,
  SubscriptionDetailsResponseDto,
  UpdateSubscriptionResponseDto,
  ChangePlanResponseDto,
  CancelSubscriptionResponseDto,
  UsageResponseDto,
  TrackUsageResponseDto,
  CreatePaymentMethodResponseDto,
  PaymentMethodListResponseDto,
  CreateInvoiceResponseDto,
  InvoiceListResponseDto,
  PayInvoiceResponseDto
} from './dto/billing-response.dto';

@ApiTags('Billing & Subscriptions')
@Controller('billing')
@UseGuards(JwtAuthGuard, RolesGuard, TenantGuard)
@ApiBearerAuth()
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  // Subscription Management Endpoints

  @Post('subscriptions')
  @ApiOperation({ summary: 'Create a new subscription for tenant' })
  @ApiResponse({ status: 201, description: 'Subscription created successfully', type: CreateSubscriptionResponseDto })
  @Roles('PLATFORM_ADMIN', 'TENANT_ADMIN')
  async createSubscription(@Body() createDto: CreateBillingSubscriptionDto): Promise<any> {
    const response = await firstValueFrom(this.billingService.createSubscription(createDto));
    return handleNatsResponse(response, 'Failed to create subscription', HttpStatus.BAD_REQUEST);
  }

  @Get('tenants/:tenantId/subscription')
  @ApiOperation({ summary: 'Get subscription for tenant' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiResponse({ status: 200, description: 'Subscription details' })
  @Roles('PLATFORM_ADMIN', 'TENANT_ADMIN', 'TENANT_USER')
  async getSubscriptionByTenant(@Param('tenantId', ParseUUIDPipe) tenantId: string): Promise<any> {
    const response = await firstValueFrom(this.billingService.getSubscription({ tenantId }));
    return handleNatsResponse(response, 'Subscription not found', HttpStatus.NOT_FOUND);
  }

  @Get('subscriptions/:id')
  @ApiOperation({ summary: 'Get subscription by ID' })
  @ApiParam({ name: 'id', description: 'Subscription ID' })
  @ApiResponse({ status: 200, description: 'Subscription details' })
  @Roles('PLATFORM_ADMIN', 'TENANT_ADMIN')
  async getSubscription(@Param('id', ParseUUIDPipe) subscriptionId: string): Promise<any> {
    const response = await firstValueFrom(this.billingService.getSubscription({ subscriptionId }));
    return handleNatsResponse(response, 'Subscription not found', HttpStatus.NOT_FOUND);
  }

  @Put('subscriptions/:id')
  @ApiOperation({ summary: 'Update subscription' })
  @ApiParam({ name: 'id', description: 'Subscription ID' })
  @ApiResponse({ status: 200, description: 'Subscription updated successfully', type: UpdateSubscriptionResponseDto })
  @Roles('PLATFORM_ADMIN', 'TENANT_ADMIN')
  async updateSubscription(@Param('id', ParseUUIDPipe) id: string, @Body() updateDto: UpdateBillingSubscriptionDto): Promise<any> {
    const response = await firstValueFrom(this.billingService.updateSubscription(id, updateDto));
    return handleNatsResponse(response, 'Failed to update subscription', HttpStatus.BAD_REQUEST);
  }

  @Post('subscriptions/:id/change-plan')
  @ApiOperation({ summary: 'Change subscription plan' })
  @ApiParam({ name: 'id', description: 'Subscription ID' })
  @ApiResponse({ status: 200, description: 'Plan changed successfully', type: ChangePlanResponseDto })
  @Roles('PLATFORM_ADMIN', 'TENANT_ADMIN')
  async changePlan(@Param('id', ParseUUIDPipe) id: string, @Body() planChangeDto: ChangePlanDto): Promise<any> {
    const response = await firstValueFrom(this.billingService.changePlan(id, planChangeDto));
    return handleNatsResponse(response, 'Failed to change plan', HttpStatus.BAD_REQUEST);
  }

  @Post('subscriptions/:id/cancel')
  @ApiOperation({ summary: 'Cancel subscription' })
  @ApiParam({ name: 'id', description: 'Subscription ID' })
  @ApiResponse({ status: 200, description: 'Subscription canceled successfully' })
  @Roles('PLATFORM_ADMIN', 'TENANT_ADMIN')
  async cancelSubscription(@Param('id', ParseUUIDPipe) id: string, @Body() cancelDto: CancelSubscriptionDto): Promise<any> {
    const response = await firstValueFrom(this.billingService.cancelSubscription(id, cancelDto));
    return handleNatsResponse(response, 'Failed to cancel subscription', HttpStatus.BAD_REQUEST);
  }

  @Post('subscriptions/:id/reactivate')
  @ApiOperation({ summary: 'Reactivate canceled subscription' })
  @ApiParam({ name: 'id', description: 'Subscription ID' })
  @ApiResponse({ status: 200, description: 'Subscription reactivated successfully' })
  @Roles('PLATFORM_ADMIN', 'TENANT_ADMIN')
  async reactivateSubscription(@Param('id', ParseUUIDPipe) id: string): Promise<any> {
    const response = await firstValueFrom(this.billingService.reactivateSubscription(id));
    return handleNatsResponse(response, 'Failed to reactivate subscription', HttpStatus.BAD_REQUEST);
  }

  @Get('subscriptions')
  @ApiOperation({ summary: 'List all subscriptions (Platform Admin only)' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter by subscription status' })
  @ApiQuery({ name: 'plan', required: false, description: 'Filter by subscription plan' })
  @ApiResponse({ status: 200, description: 'List of subscriptions' })
  @Roles('PLATFORM_ADMIN')
  async listSubscriptions(@Query() filters: ListSubscriptionsQueryDto): Promise<any> {
    const response = await firstValueFrom(this.billingService.listSubscriptions(filters));
    return handleNatsResponse(response, 'Failed to list subscriptions', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  // Usage Tracking Endpoints

  @Get('tenants/:tenantId/usage')
  @ApiOperation({ summary: 'Get usage statistics for tenant' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiQuery({ name: 'metric', required: false, description: 'Specific usage metric' })
  @ApiQuery({ name: 'period', required: false, enum: ['current', 'previous'], description: 'Usage period' })
  @ApiResponse({ status: 200, description: 'Usage statistics' })
  @Roles('PLATFORM_ADMIN', 'TENANT_ADMIN', 'TENANT_USER')
  async getUsage(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('metric') metric?: string,
    @Query('period') period?: string,
  ): Promise<any> {
    const response = await firstValueFrom(this.billingService.getUsage(tenantId, metric, period));
    return handleNatsResponse(response, 'Failed to get usage statistics', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('tenants/:tenantId/usage/limits')
  @ApiOperation({ summary: 'Check usage limits for tenant' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiQuery({ name: 'metric', required: false, description: 'Specific usage metric to check' })
  @ApiResponse({ status: 200, description: 'Usage limits status' })
  @Roles('PLATFORM_ADMIN', 'TENANT_ADMIN', 'TENANT_USER')
  async checkLimits(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('metric') metric?: string,
  ): Promise<any> {
    const response = await firstValueFrom(this.billingService.checkLimits(tenantId, metric));
    return handleNatsResponse(response, 'Failed to check usage limits', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Post('tenants/:tenantId/usage/track')
  @ApiOperation({ summary: 'Track usage for tenant (Internal use)' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiResponse({ status: 200, description: 'Usage tracked successfully' })
  @Roles('PLATFORM_ADMIN')
  async trackUsage(@Param('tenantId', ParseUUIDPipe) tenantId: string, @Body() usageData: TrackUsageDto): Promise<any> {
    const response = await firstValueFrom(this.billingService.trackUsage({
      tenantId,
      ...usageData,
    }));
    return handleNatsResponse(response, 'Failed to track usage', HttpStatus.BAD_REQUEST);
  }

  // Payment Method Endpoints

  @Post('subscriptions/:id/payment-methods')
  @ApiOperation({ summary: 'Add payment method to subscription' })
  @ApiParam({ name: 'id', description: 'Subscription ID' })
  @ApiResponse({ status: 201, description: 'Payment method added successfully' })
  @Roles('PLATFORM_ADMIN', 'TENANT_ADMIN')
  async createPaymentMethod(@Param('id', ParseUUIDPipe) subscriptionId: string, @Body() paymentMethodDto: CreatePaymentMethodDto): Promise<any> {
    const response = await firstValueFrom(this.billingService.createPaymentMethod(paymentMethodDto));
    return handleNatsResponse(response, 'Failed to create payment method', HttpStatus.BAD_REQUEST);
  }

  @Get('subscriptions/:id/payment-methods')
  @ApiOperation({ summary: 'Get payment methods for subscription' })
  @ApiParam({ name: 'id', description: 'Subscription ID' })
  @ApiResponse({ status: 200, description: 'List of payment methods' })
  @Roles('PLATFORM_ADMIN', 'TENANT_ADMIN')
  async getPaymentMethods(@Param('id', ParseUUIDPipe) subscriptionId: string): Promise<any> {
    const response = await firstValueFrom(this.billingService.getPaymentMethods(subscriptionId));
    return handleNatsResponse(response, 'Failed to get payment methods', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Put('subscriptions/:id/payment-methods/:paymentMethodId/set-default')
  @ApiOperation({ summary: 'Set default payment method' })
  @ApiParam({ name: 'id', description: 'Subscription ID' })
  @ApiParam({ name: 'paymentMethodId', description: 'Payment Method ID' })
  @ApiResponse({ status: 200, description: 'Default payment method updated' })
  @Roles('PLATFORM_ADMIN', 'TENANT_ADMIN')
  async setDefaultPaymentMethod(
    @Param('id', ParseUUIDPipe) subscriptionId: string,
    @Param('paymentMethodId', ParseUUIDPipe) paymentMethodId: string,
  ): Promise<any> {
    const response = await firstValueFrom(this.billingService.setDefaultPaymentMethod(subscriptionId, paymentMethodId));
    return handleNatsResponse(response, 'Failed to set default payment method', HttpStatus.BAD_REQUEST);
  }

  @Delete('payment-methods/:id')
  @ApiOperation({ summary: 'Delete payment method' })
  @ApiParam({ name: 'id', description: 'Payment Method ID' })
  @ApiResponse({ status: 204, description: 'Payment method deleted successfully' })
  @HttpCode(HttpStatus.NO_CONTENT)
  @Roles('PLATFORM_ADMIN', 'TENANT_ADMIN')
  async deletePaymentMethod(@Param('id', ParseUUIDPipe) paymentMethodId: string): Promise<any> {
    const response = await firstValueFrom(this.billingService.deletePaymentMethod(paymentMethodId));
    return handleNatsResponse(response, 'Failed to delete payment method', HttpStatus.BAD_REQUEST);
  }

  // Invoice Endpoints

  @Post('subscriptions/:id/invoices')
  @ApiOperation({ summary: 'Create invoice for subscription' })
  @ApiParam({ name: 'id', description: 'Subscription ID' })
  @ApiResponse({ status: 201, description: 'Invoice created successfully' })
  @Roles('PLATFORM_ADMIN')
  async createInvoice(@Param('id', ParseUUIDPipe) subscriptionId: string, @Body() invoiceDto: CreateBillingInvoiceDto): Promise<any> {
    const response = await firstValueFrom(this.billingService.createInvoice({
      subscriptionId,
      ...invoiceDto,
    }));
    return handleNatsResponse(response, 'Failed to create invoice', HttpStatus.BAD_REQUEST);
  }

  @Get('subscriptions/:id/invoices')
  @ApiOperation({ summary: 'Get invoices for subscription' })
  @ApiParam({ name: 'id', description: 'Subscription ID' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter by invoice status' })
  @ApiQuery({ name: 'type', required: false, description: 'Filter by invoice type' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number' })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page' })
  @ApiResponse({ status: 200, description: 'List of invoices' })
  @Roles('PLATFORM_ADMIN', 'TENANT_ADMIN')
  async getInvoices(@Param('id', ParseUUIDPipe) subscriptionId: string, @Query() filters: GetInvoicesQueryDto): Promise<any> {
    const response = await firstValueFrom(this.billingService.listInvoices(subscriptionId, filters));
    return handleNatsResponse(response, 'Failed to get invoices', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('invoices/:id')
  @ApiOperation({ summary: 'Get invoice by ID' })
  @ApiParam({ name: 'id', description: 'Invoice ID' })
  @ApiResponse({ status: 200, description: 'Invoice details' })
  @Roles('PLATFORM_ADMIN', 'TENANT_ADMIN')
  async getInvoice(@Param('id', ParseUUIDPipe) invoiceId: string): Promise<any> {
    const response = await firstValueFrom(this.billingService.getInvoice(invoiceId));
    return handleNatsResponse(response, 'Invoice not found', HttpStatus.NOT_FOUND);
  }

  @Post('invoices/:id/pay')
  @ApiOperation({ summary: 'Mark invoice as paid' })
  @ApiParam({ name: 'id', description: 'Invoice ID' })
  @ApiResponse({ status: 200, description: 'Invoice payment recorded' })
  @Roles('PLATFORM_ADMIN')
  async payInvoice(@Param('id', ParseUUIDPipe) invoiceId: string, @Body() paymentData: PayInvoiceDto): Promise<any> {
    const response = await firstValueFrom(this.billingService.payInvoice(invoiceId, paymentData));
    return handleNatsResponse(response, 'Failed to process invoice payment', HttpStatus.BAD_REQUEST);
  }

  // Analytics Endpoints

  @Get('analytics/revenue')
  @ApiOperation({ summary: 'Get revenue analytics (Platform Admin only)' })
  @ApiQuery({ name: 'startDate', required: true, description: 'Start date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'endDate', required: true, description: 'End date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'groupBy', required: false, enum: ['day', 'week', 'month'], description: 'Group by period' })
  @ApiResponse({ status: 200, description: 'Revenue analytics data' })
  @Roles('PLATFORM_ADMIN')
  async getRevenueAnalytics(
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Query('groupBy') groupBy?: string,
  ): Promise<any> {
    const response = await firstValueFrom(this.billingService.getRevenueReport(startDate, endDate, groupBy));
    return handleNatsResponse(response, 'Failed to get revenue analytics', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('tenants/:tenantId/analytics')
  @ApiOperation({ summary: 'Get billing analytics for tenant' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiQuery({ name: 'period', required: false, description: 'Analytics period' })
  @ApiResponse({ status: 200, description: 'Tenant billing analytics' })
  @Roles('PLATFORM_ADMIN', 'TENANT_ADMIN')
  async getTenantAnalytics(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('period') period?: string,
  ): Promise<any> {
    const response = await firstValueFrom(this.billingService.getBillingAnalytics(tenantId, period));
    return handleNatsResponse(response, 'Failed to get tenant analytics', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('tenants/:tenantId/usage-report')
  @ApiOperation({ summary: 'Get detailed usage report for tenant' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiQuery({ name: 'startDate', required: true, description: 'Start date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'endDate', required: true, description: 'End date (YYYY-MM-DD)' })
  @ApiResponse({ status: 200, description: 'Detailed usage report' })
  @Roles('PLATFORM_ADMIN', 'TENANT_ADMIN')
  async getUsageReport(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
  ): Promise<any> {
    const response = await firstValueFrom(this.billingService.getUsageReport(tenantId, startDate, endDate));
    return handleNatsResponse(response, 'Failed to get usage report', HttpStatus.INTERNAL_SERVER_ERROR);
  }
}