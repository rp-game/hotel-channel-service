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
import { Observable } from 'rxjs';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { TenantGuard } from '../auth/guards/tenant.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { BillingService } from './billing.service';

@ApiTags('Billing & Subscriptions')
@Controller('billing')
@UseGuards(JwtAuthGuard, RolesGuard, TenantGuard)
@ApiBearerAuth()
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  // Subscription Management Endpoints

  @Post('subscriptions')
  @ApiOperation({ summary: 'Create a new subscription for tenant' })
  @ApiResponse({ status: 201, description: 'Subscription created successfully' })
  @Roles('PLATFORM_ADMIN', 'TENANT_ADMIN')
  createSubscription(@Body() createDto: any): Observable<any> {
    return this.billingService.createSubscription(createDto);
  }

  @Get('tenants/:tenantId/subscription')
  @ApiOperation({ summary: 'Get subscription for tenant' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiResponse({ status: 200, description: 'Subscription details' })
  @Roles('PLATFORM_ADMIN', 'TENANT_ADMIN', 'TENANT_USER')
  getSubscriptionByTenant(@Param('tenantId', ParseUUIDPipe) tenantId: string): Observable<any> {
    return this.billingService.getSubscription({ tenantId });
  }

  @Get('subscriptions/:id')
  @ApiOperation({ summary: 'Get subscription by ID' })
  @ApiParam({ name: 'id', description: 'Subscription ID' })
  @ApiResponse({ status: 200, description: 'Subscription details' })
  @Roles('PLATFORM_ADMIN', 'TENANT_ADMIN')
  getSubscription(@Param('id', ParseUUIDPipe) subscriptionId: string): Observable<any> {
    return this.billingService.getSubscription({ subscriptionId });
  }

  @Put('subscriptions/:id')
  @ApiOperation({ summary: 'Update subscription' })
  @ApiParam({ name: 'id', description: 'Subscription ID' })
  @ApiResponse({ status: 200, description: 'Subscription updated successfully' })
  @Roles('PLATFORM_ADMIN', 'TENANT_ADMIN')
  updateSubscription(@Param('id', ParseUUIDPipe) id: string, @Body() updateDto: any): Observable<any> {
    return this.billingService.updateSubscription(id, updateDto);
  }

  @Post('subscriptions/:id/change-plan')
  @ApiOperation({ summary: 'Change subscription plan' })
  @ApiParam({ name: 'id', description: 'Subscription ID' })
  @ApiResponse({ status: 200, description: 'Plan changed successfully' })
  @Roles('PLATFORM_ADMIN', 'TENANT_ADMIN')
  changePlan(@Param('id', ParseUUIDPipe) id: string, @Body() planChangeDto: any): Observable<any> {
    return this.billingService.changePlan(id, planChangeDto);
  }

  @Post('subscriptions/:id/cancel')
  @ApiOperation({ summary: 'Cancel subscription' })
  @ApiParam({ name: 'id', description: 'Subscription ID' })
  @ApiResponse({ status: 200, description: 'Subscription canceled successfully' })
  @Roles('PLATFORM_ADMIN', 'TENANT_ADMIN')
  cancelSubscription(@Param('id', ParseUUIDPipe) id: string, @Body() cancelDto: any): Observable<any> {
    return this.billingService.cancelSubscription(id, cancelDto);
  }

  @Post('subscriptions/:id/reactivate')
  @ApiOperation({ summary: 'Reactivate canceled subscription' })
  @ApiParam({ name: 'id', description: 'Subscription ID' })
  @ApiResponse({ status: 200, description: 'Subscription reactivated successfully' })
  @Roles('PLATFORM_ADMIN', 'TENANT_ADMIN')
  reactivateSubscription(@Param('id', ParseUUIDPipe) id: string): Observable<any> {
    return this.billingService.reactivateSubscription(id);
  }

  @Get('subscriptions')
  @ApiOperation({ summary: 'List all subscriptions (Platform Admin only)' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter by subscription status' })
  @ApiQuery({ name: 'plan', required: false, description: 'Filter by subscription plan' })
  @ApiResponse({ status: 200, description: 'List of subscriptions' })
  @Roles('PLATFORM_ADMIN')
  listSubscriptions(@Query() filters: any): Observable<any> {
    return this.billingService.listSubscriptions(filters);
  }

  // Usage Tracking Endpoints

  @Get('tenants/:tenantId/usage')
  @ApiOperation({ summary: 'Get usage statistics for tenant' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiQuery({ name: 'metric', required: false, description: 'Specific usage metric' })
  @ApiQuery({ name: 'period', required: false, enum: ['current', 'previous'], description: 'Usage period' })
  @ApiResponse({ status: 200, description: 'Usage statistics' })
  @Roles('PLATFORM_ADMIN', 'TENANT_ADMIN', 'TENANT_USER')
  getUsage(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('metric') metric?: string,
    @Query('period') period?: string,
  ): Observable<any> {
    return this.billingService.getUsage(tenantId, metric, period);
  }

  @Get('tenants/:tenantId/usage/limits')
  @ApiOperation({ summary: 'Check usage limits for tenant' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiQuery({ name: 'metric', required: false, description: 'Specific usage metric to check' })
  @ApiResponse({ status: 200, description: 'Usage limits status' })
  @Roles('PLATFORM_ADMIN', 'TENANT_ADMIN', 'TENANT_USER')
  checkLimits(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('metric') metric?: string,
  ): Observable<any> {
    return this.billingService.checkLimits(tenantId, metric);
  }

  @Post('tenants/:tenantId/usage/track')
  @ApiOperation({ summary: 'Track usage for tenant (Internal use)' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiResponse({ status: 200, description: 'Usage tracked successfully' })
  @Roles('PLATFORM_ADMIN')
  trackUsage(@Param('tenantId', ParseUUIDPipe) tenantId: string, @Body() usageData: any): Observable<any> {
    return this.billingService.trackUsage({
      tenantId,
      ...usageData,
    });
  }

  // Payment Method Endpoints

  @Post('subscriptions/:id/payment-methods')
  @ApiOperation({ summary: 'Add payment method to subscription' })
  @ApiParam({ name: 'id', description: 'Subscription ID' })
  @ApiResponse({ status: 201, description: 'Payment method added successfully' })
  @Roles('PLATFORM_ADMIN', 'TENANT_ADMIN')
  createPaymentMethod(@Param('id', ParseUUIDPipe) subscriptionId: string, @Body() paymentMethodDto: any): Observable<any> {
    return this.billingService.createPaymentMethod({
      subscriptionId,
      ...paymentMethodDto,
    });
  }

  @Get('subscriptions/:id/payment-methods')
  @ApiOperation({ summary: 'Get payment methods for subscription' })
  @ApiParam({ name: 'id', description: 'Subscription ID' })
  @ApiResponse({ status: 200, description: 'List of payment methods' })
  @Roles('PLATFORM_ADMIN', 'TENANT_ADMIN')
  getPaymentMethods(@Param('id', ParseUUIDPipe) subscriptionId: string): Observable<any> {
    return this.billingService.getPaymentMethods(subscriptionId);
  }

  @Put('subscriptions/:id/payment-methods/:paymentMethodId/set-default')
  @ApiOperation({ summary: 'Set default payment method' })
  @ApiParam({ name: 'id', description: 'Subscription ID' })
  @ApiParam({ name: 'paymentMethodId', description: 'Payment Method ID' })
  @ApiResponse({ status: 200, description: 'Default payment method updated' })
  @Roles('PLATFORM_ADMIN', 'TENANT_ADMIN')
  setDefaultPaymentMethod(
    @Param('id', ParseUUIDPipe) subscriptionId: string,
    @Param('paymentMethodId', ParseUUIDPipe) paymentMethodId: string,
  ): Observable<any> {
    return this.billingService.setDefaultPaymentMethod(subscriptionId, paymentMethodId);
  }

  @Delete('payment-methods/:id')
  @ApiOperation({ summary: 'Delete payment method' })
  @ApiParam({ name: 'id', description: 'Payment Method ID' })
  @ApiResponse({ status: 204, description: 'Payment method deleted successfully' })
  @HttpCode(HttpStatus.NO_CONTENT)
  @Roles('PLATFORM_ADMIN', 'TENANT_ADMIN')
  deletePaymentMethod(@Param('id', ParseUUIDPipe) paymentMethodId: string): Observable<any> {
    return this.billingService.deletePaymentMethod(paymentMethodId);
  }

  // Invoice Endpoints

  @Post('subscriptions/:id/invoices')
  @ApiOperation({ summary: 'Create invoice for subscription' })
  @ApiParam({ name: 'id', description: 'Subscription ID' })
  @ApiResponse({ status: 201, description: 'Invoice created successfully' })
  @Roles('PLATFORM_ADMIN')
  createInvoice(@Param('id', ParseUUIDPipe) subscriptionId: string, @Body() invoiceDto: any): Observable<any> {
    return this.billingService.createInvoice({
      subscriptionId,
      ...invoiceDto,
    });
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
  getInvoices(@Param('id', ParseUUIDPipe) subscriptionId: string, @Query() filters: any): Observable<any> {
    return this.billingService.listInvoices(subscriptionId, filters);
  }

  @Get('invoices/:id')
  @ApiOperation({ summary: 'Get invoice by ID' })
  @ApiParam({ name: 'id', description: 'Invoice ID' })
  @ApiResponse({ status: 200, description: 'Invoice details' })
  @Roles('PLATFORM_ADMIN', 'TENANT_ADMIN')
  getInvoice(@Param('id', ParseUUIDPipe) invoiceId: string): Observable<any> {
    return this.billingService.getInvoice(invoiceId);
  }

  @Post('invoices/:id/pay')
  @ApiOperation({ summary: 'Mark invoice as paid' })
  @ApiParam({ name: 'id', description: 'Invoice ID' })
  @ApiResponse({ status: 200, description: 'Invoice payment recorded' })
  @Roles('PLATFORM_ADMIN')
  payInvoice(@Param('id', ParseUUIDPipe) invoiceId: string, @Body() paymentData: any): Observable<any> {
    return this.billingService.payInvoice(invoiceId, paymentData);
  }

  // Analytics Endpoints

  @Get('analytics/revenue')
  @ApiOperation({ summary: 'Get revenue analytics (Platform Admin only)' })
  @ApiQuery({ name: 'startDate', required: true, description: 'Start date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'endDate', required: true, description: 'End date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'groupBy', required: false, enum: ['day', 'week', 'month'], description: 'Group by period' })
  @ApiResponse({ status: 200, description: 'Revenue analytics data' })
  @Roles('PLATFORM_ADMIN')
  getRevenueAnalytics(
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Query('groupBy') groupBy?: string,
  ): Observable<any> {
    return this.billingService.getRevenueReport(startDate, endDate, groupBy);
  }

  @Get('tenants/:tenantId/analytics')
  @ApiOperation({ summary: 'Get billing analytics for tenant' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiQuery({ name: 'period', required: false, description: 'Analytics period' })
  @ApiResponse({ status: 200, description: 'Tenant billing analytics' })
  @Roles('PLATFORM_ADMIN', 'TENANT_ADMIN')
  getTenantAnalytics(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('period') period?: string,
  ): Observable<any> {
    return this.billingService.getBillingAnalytics(tenantId, period);
  }

  @Get('tenants/:tenantId/usage-report')
  @ApiOperation({ summary: 'Get detailed usage report for tenant' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiQuery({ name: 'startDate', required: true, description: 'Start date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'endDate', required: true, description: 'End date (YYYY-MM-DD)' })
  @ApiResponse({ status: 200, description: 'Detailed usage report' })
  @Roles('PLATFORM_ADMIN', 'TENANT_ADMIN')
  getUsageReport(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
  ): Observable<any> {
    return this.billingService.getUsageReport(tenantId, startDate, endDate);
  }
}