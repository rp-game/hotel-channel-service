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
import { TenantGuard } from '../auth/guards/tenant.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource, CasbinAction } from '../casbin/interfaces/casbin.constants';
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
@UseGuards(JwtAuthGuard, TenantGuard, CasbinAuthorizationGuard)
@Resource(CasbinResource.INVOICE)
@Action(CasbinAction.READ)
@ApiBearerAuth()
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  // Subscription Management Endpoints

  /**
   * @endpoint POST /billing/subscriptions
   * @summary Create a new subscription for tenant
   *
   * @swagger_request Body: CreateBillingSubscriptionDto
   * @swagger_response CreateSubscriptionResponseDto (201)
   *
   * @function_input createDto: CreateBillingSubscriptionDto (from @Body)
   * @function_output Promise<any> (not explicitly typed)
   *
   * @nats_pattern billing.subscription.create
   * @nats_request Omit<Subscription, 'id'> & { planId: string }
   * @nats_response NatsResponse<Subscription>
   *
   * @contract_match PARTIAL
   * @mismatch_details Function return type not explicitly typed (Promise<any> instead of Promise<CreateSubscriptionResponseDto>).
   * @verified_date 2026-02-05
   */
  @Post('subscriptions')
  @ApiOperation({ summary: 'Create a new subscription for tenant' })
  @ApiResponse({ status: 201, description: 'Subscription created successfully', type: CreateSubscriptionResponseDto })
  @Action(CasbinAction.CREATE)
  async createSubscription(@Body() createDto: CreateBillingSubscriptionDto): Promise<any> {
    const response = await firstValueFrom(this.billingService.createSubscription(createDto));
    return handleNatsResponse(response, 'Failed to create subscription', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint GET /billing/tenants/:tenantId/subscription
   * @summary Get subscription for tenant
   *
   * @swagger_request Path param: tenantId (required)
   * @swagger_response No specific DTO (200)
   *
   * @function_input tenantId: string (from @Param)
   * @function_output Promise<any> (not explicitly typed)
   *
   * @nats_pattern billing.subscription.get
   * @nats_request { tenantId?: string, subscriptionId?: string }
   * @nats_response NatsResponse<Subscription>
   *
   * @contract_match PARTIAL
   * @mismatch_details OpenAPI doesn't specify response DTO. Function return type not explicitly typed.
   * @verified_date 2026-02-05
   */
  @Get('tenants/:tenantId/subscription')
  @ApiOperation({ summary: 'Get subscription for tenant' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiResponse({ status: 200, description: 'Subscription details' })
  @Action(CasbinAction.READ)
  async getSubscriptionByTenant(@Param('tenantId', ParseUUIDPipe) tenantId: string): Promise<any> {
    const response = await firstValueFrom(this.billingService.getSubscription({ tenantId }));
    return handleNatsResponse(response, 'Subscription not found', HttpStatus.NOT_FOUND);
  }

  /**
   * @endpoint GET /billing/subscriptions/:id
   * @summary Get subscription by ID
   *
   * @swagger_request Path param: id (required)
   * @swagger_response No specific DTO (200)
   *
   * @function_input subscriptionId: string (from @Param)
   * @function_output Promise<any> (not explicitly typed)
   *
   * @nats_pattern billing.subscription.get
   * @nats_request { tenantId?: string, subscriptionId?: string }
   * @nats_response NatsResponse<Subscription>
   *
   * @contract_match PARTIAL
   * @mismatch_details OpenAPI doesn't specify response DTO. Function return type not explicitly typed.
   * @verified_date 2026-02-05
   */
  @Get('subscriptions/:id')
  @ApiOperation({ summary: 'Get subscription by ID' })
  @ApiParam({ name: 'id', description: 'Subscription ID' })
  @ApiResponse({ status: 200, description: 'Subscription details' })
  @Action(CasbinAction.UPDATE)
  async getSubscription(@Param('id', ParseUUIDPipe) subscriptionId: string): Promise<any> {
    const response = await firstValueFrom(this.billingService.getSubscription({ subscriptionId }));
    return handleNatsResponse(response, 'Subscription not found', HttpStatus.NOT_FOUND);
  }

  /**
   * @endpoint PUT /billing/subscriptions/:id
   * @summary Update subscription
   *
   * @swagger_request Path param: id (required); Body: UpdateBillingSubscriptionDto
   * @swagger_response UpdateSubscriptionResponseDto (200)
   *
   * @function_input id: string (from @Param), updateDto: UpdateBillingSubscriptionDto (from @Body)
   * @function_output Promise<any> (not explicitly typed)
   *
   * @nats_pattern billing.subscription.update
   * @nats_request { subscriptionId, ...updateData }
   * @nats_response NatsResponse<Subscription>
   *
   * @contract_match PARTIAL
   * @mismatch_details Function return type not explicitly typed.
   * @verified_date 2026-02-05
   */
  @Put('subscriptions/:id')
  @ApiOperation({ summary: 'Update subscription' })
  @ApiParam({ name: 'id', description: 'Subscription ID' })
  @ApiResponse({ status: 200, description: 'Subscription updated successfully', type: UpdateSubscriptionResponseDto })
  @Action(CasbinAction.UPDATE)
  async updateSubscription(@Param('id', ParseUUIDPipe) id: string, @Body() updateDto: UpdateBillingSubscriptionDto): Promise<any> {
    const response = await firstValueFrom(this.billingService.updateSubscription(id, updateDto));
    return handleNatsResponse(response, 'Failed to update subscription', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint POST /billing/subscriptions/:id/change-plan
   * @summary Change subscription plan
   *
   * @swagger_request Path param: id (required); Body: ChangePlanDto
   * @swagger_response ChangePlanResponseDto (200)
   *
   * @function_input id: string (from @Param), planChangeDto: ChangePlanDto (from @Body)
   * @function_output Promise<any> (not explicitly typed)
   *
   * @nats_pattern billing.subscription.change_plan
   * @nats_request { subscriptionId, planId, effectiveDate? }
   * @nats_response NatsResponse<Subscription>
   *
   * @contract_match PARTIAL
   * @mismatch_details Function return type not explicitly typed.
   * @verified_date 2026-02-05
   */
  @Post('subscriptions/:id/change-plan')
  @ApiOperation({ summary: 'Change subscription plan' })
  @ApiParam({ name: 'id', description: 'Subscription ID' })
  @ApiResponse({ status: 200, description: 'Plan changed successfully', type: ChangePlanResponseDto })
  @Action(CasbinAction.UPDATE)
  async changePlan(@Param('id', ParseUUIDPipe) id: string, @Body() planChangeDto: ChangePlanDto): Promise<any> {
    const response = await firstValueFrom(this.billingService.changePlan(id, planChangeDto));
    return handleNatsResponse(response, 'Failed to change plan', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint POST /billing/subscriptions/:id/cancel
   * @summary Cancel subscription
   *
   * @swagger_request Path param: id (required); Body: CancelSubscriptionDto
   * @swagger_response No specific DTO (200)
   *
   * @function_input id: string (from @Param), cancelDto: CancelSubscriptionDto (from @Body)
   * @function_output Promise<any> (not explicitly typed)
   *
   * @nats_pattern billing.subscription.cancel
   * @nats_request { subscriptionId, reason?, cancelAt?, refundAmount? }
   * @nats_response NatsResponse<Subscription>
   *
   * @contract_match PARTIAL
   * @mismatch_details OpenAPI doesn't specify response DTO. Function return type not explicitly typed.
   * @verified_date 2026-02-05
   */
  @Post('subscriptions/:id/cancel')
  @ApiOperation({ summary: 'Cancel subscription' })
  @ApiParam({ name: 'id', description: 'Subscription ID' })
  @ApiResponse({ status: 200, description: 'Subscription canceled successfully' })
  @Action(CasbinAction.UPDATE)
  async cancelSubscription(@Param('id', ParseUUIDPipe) id: string, @Body() cancelDto: CancelSubscriptionDto): Promise<any> {
    const response = await firstValueFrom(this.billingService.cancelSubscription(id, cancelDto));
    return handleNatsResponse(response, 'Failed to cancel subscription', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint POST /billing/subscriptions/:id/reactivate
   * @summary Reactivate canceled subscription
   *
   * @swagger_request Path param: id (required)
   * @swagger_response No specific DTO (200)
   *
   * @function_input id: string (from @Param)
   * @function_output Promise<any> (not explicitly typed)
   *
   * @nats_pattern billing.subscription.reactivate
   * @nats_request { subscriptionId }
   * @nats_response NatsResponse<Subscription>
   *
   * @contract_match PARTIAL
   * @mismatch_details OpenAPI doesn't specify response DTO. Function return type not explicitly typed.
   * @verified_date 2026-02-05
   */
  @Post('subscriptions/:id/reactivate')
  @ApiOperation({ summary: 'Reactivate canceled subscription' })
  @ApiParam({ name: 'id', description: 'Subscription ID' })
  @ApiResponse({ status: 200, description: 'Subscription reactivated successfully' })
  @Action(CasbinAction.UPDATE)
  async reactivateSubscription(@Param('id', ParseUUIDPipe) id: string): Promise<any> {
    const response = await firstValueFrom(this.billingService.reactivateSubscription(id));
    return handleNatsResponse(response, 'Failed to reactivate subscription', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint GET /billing/subscriptions
   * @summary List all subscriptions (Platform Admin only)
   *
   * @swagger_request Query params: status?, plan?
   * @swagger_response No specific DTO (200)
   *
   * @function_input filters: ListSubscriptionsQueryDto (from @Query)
   * @function_output Promise<any> (not explicitly typed)
   *
   * @nats_pattern billing.subscription.list
   * @nats_request { tenantId?, status?, planId?, page?, limit? }
   * @nats_response NatsResponse<{ subscriptions: Subscription[], total, page, limit }>
   *
   * @contract_match PARTIAL
   * @mismatch_details OpenAPI doesn't specify response DTO. Function return type not explicitly typed. Service uses inline type definition.
   * @verified_date 2026-02-05
   */
  @Get('subscriptions')
  @ApiOperation({ summary: 'List all subscriptions (Platform Admin only)' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter by subscription status' })
  @ApiQuery({ name: 'plan', required: false, description: 'Filter by subscription plan' })
  @ApiResponse({ status: 200, description: 'List of subscriptions' })
  @Action(CasbinAction.LIST)
  async listSubscriptions(@Query() filters: ListSubscriptionsQueryDto): Promise<any> {
    const response = await firstValueFrom(this.billingService.listSubscriptions(filters));
    return handleNatsResponse(response, 'Failed to list subscriptions', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  // Usage Tracking Endpoints

  /**
   * @endpoint GET /billing/tenants/:tenantId/usage
   * @summary Get usage statistics for tenant
   *
   * @swagger_request Path param: tenantId (required); Query params: metric?, period?
   * @swagger_response No specific DTO (200)
   *
   * @function_input tenantId: string (from @Param), metric?: string, period?: string (from @Query)
   * @function_output Promise<any> (not explicitly typed)
   *
   * @nats_pattern billing.usage.get
   * @nats_request { tenantId, metric?, period? }
   * @nats_response NatsResponse<{ records: UsageRecord[], total, summary: { [metric: string]: number } }>
   *
   * @contract_match PARTIAL
   * @mismatch_details OpenAPI doesn't specify response DTO. Function return type not explicitly typed. Service uses inline type definition.
   * @verified_date 2026-02-05
   */
  @Get('tenants/:tenantId/usage')
  @ApiOperation({ summary: 'Get usage statistics for tenant' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiQuery({ name: 'metric', required: false, description: 'Specific usage metric' })
  @ApiQuery({ name: 'period', required: false, enum: ['current', 'previous'], description: 'Usage period' })
  @ApiResponse({ status: 200, description: 'Usage statistics' })
  @Action(CasbinAction.READ)
  async getUsage(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('metric') metric?: string,
    @Query('period') period?: string,
  ): Promise<any> {
    const response = await firstValueFrom(this.billingService.getUsage(tenantId, metric, period));
    return handleNatsResponse(response, 'Failed to get usage statistics', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /billing/tenants/:tenantId/usage/limits
   * @summary Check usage limits for tenant
   *
   * @swagger_request Path param: tenantId (required); Query params: metric?
   * @swagger_response No specific DTO (200)
   *
   * @function_input tenantId: string (from @Param), metric?: string (from @Query)
   * @function_output Promise<any> (not explicitly typed)
   *
   * @nats_pattern billing.usage.check_limits
   * @nats_request { tenantId, metric? }
   * @nats_response NatsResponse<{ isWithinLimits, currentUsage, limit, remaining }>
   *
   * @contract_match PARTIAL
   * @mismatch_details OpenAPI doesn't specify response DTO. Function return type not explicitly typed. Service uses inline type definition.
   * @verified_date 2026-02-05
   */
  @Get('tenants/:tenantId/usage/limits')
  @ApiOperation({ summary: 'Check usage limits for tenant' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiQuery({ name: 'metric', required: false, description: 'Specific usage metric to check' })
  @ApiResponse({ status: 200, description: 'Usage limits status' })
  @Action(CasbinAction.READ)
  async checkLimits(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('metric') metric?: string,
  ): Promise<any> {
    const response = await firstValueFrom(this.billingService.checkLimits(tenantId, metric));
    return handleNatsResponse(response, 'Failed to check usage limits', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint POST /billing/tenants/:tenantId/usage/track
   * @summary Track usage for tenant (Internal use)
   *
   * @swagger_request Path param: tenantId (required); Body: TrackUsageDto
   * @swagger_response No specific DTO (200)
   *
   * @function_input tenantId: string (from @Param), usageData: TrackUsageDto (from @Body)
   * @function_output Promise<any> (not explicitly typed)
   *
   * @nats_pattern billing.usage.track
   * @nats_request Omit<UsageRecord, 'id'>
   * @nats_response NatsResponse<UsageRecord>
   *
   * @contract_match PARTIAL
   * @mismatch_details OpenAPI doesn't specify response DTO. Function return type not explicitly typed.
   * @verified_date 2026-02-05
   */
  @Post('tenants/:tenantId/usage/track')
  @ApiOperation({ summary: 'Track usage for tenant (Internal use)' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiResponse({ status: 200, description: 'Usage tracked successfully' })
  @Action(CasbinAction.CREATE)
  async trackUsage(@Param('tenantId', ParseUUIDPipe) tenantId: string, @Body() usageData: TrackUsageDto): Promise<any> {
    const response = await firstValueFrom(this.billingService.trackUsage({
      tenantId,
      ...usageData,
    }));
    return handleNatsResponse(response, 'Failed to track usage', HttpStatus.BAD_REQUEST);
  }

  // Payment Method Endpoints

  /**
   * @endpoint POST /billing/subscriptions/:id/payment-methods
   * @summary Add payment method to subscription
   *
   * @swagger_request Path param: id (required); Body: CreatePaymentMethodDto
   * @swagger_response No specific DTO (201)
   *
   * @function_input subscriptionId: string (from @Param), paymentMethodDto: CreatePaymentMethodDto (from @Body)
   * @function_output Promise<any> (not explicitly typed)
   *
   * @nats_pattern billing.payment_method.create
   * @nats_request Omit<PaymentMethod, 'id'>
   * @nats_response NatsResponse<PaymentMethod>
   *
   * @contract_match PARTIAL
   * @mismatch_details OpenAPI doesn't specify response DTO. Function return type not explicitly typed.
   * @verified_date 2026-02-05
   */
  @Post('subscriptions/:id/payment-methods')
  @ApiOperation({ summary: 'Add payment method to subscription' })
  @ApiParam({ name: 'id', description: 'Subscription ID' })
  @ApiResponse({ status: 201, description: 'Payment method added successfully' })
  @Action(CasbinAction.UPDATE)
  async createPaymentMethod(@Param('id', ParseUUIDPipe) subscriptionId: string, @Body() paymentMethodDto: CreatePaymentMethodDto): Promise<any> {
    const response = await firstValueFrom(this.billingService.createPaymentMethod(paymentMethodDto));
    return handleNatsResponse(response, 'Failed to create payment method', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint GET /billing/subscriptions/:id/payment-methods
   * @summary Get payment methods for subscription
   *
   * @swagger_request Path param: id (required)
   * @swagger_response No specific DTO (200)
   *
   * @function_input subscriptionId: string (from @Param)
   * @function_output Promise<any> (not explicitly typed)
   *
   * @nats_pattern billing.payment_method.get
   * @nats_request { subscriptionId }
   * @nats_response NatsResponse<PaymentMethod[]>
   *
   * @contract_match PARTIAL
   * @mismatch_details OpenAPI doesn't specify response DTO. Function return type not explicitly typed.
   * @verified_date 2026-02-05
   */
  @Get('subscriptions/:id/payment-methods')
  @ApiOperation({ summary: 'Get payment methods for subscription' })
  @ApiParam({ name: 'id', description: 'Subscription ID' })
  @ApiResponse({ status: 200, description: 'List of payment methods' })
  @Action(CasbinAction.UPDATE)
  async getPaymentMethods(@Param('id', ParseUUIDPipe) subscriptionId: string): Promise<any> {
    const response = await firstValueFrom(this.billingService.getPaymentMethods(subscriptionId));
    return handleNatsResponse(response, 'Failed to get payment methods', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint PUT /billing/subscriptions/:id/payment-methods/:paymentMethodId/set-default
   * @summary Set default payment method
   *
   * @swagger_request Path params: id (required), paymentMethodId (required)
   * @swagger_response No specific DTO (200)
   *
   * @function_input subscriptionId: string, paymentMethodId: string (from @Param)
   * @function_output Promise<any> (not explicitly typed)
   *
   * @nats_pattern billing.payment_method.set_default
   * @nats_request { subscriptionId, paymentMethodId }
   * @nats_response NatsResponse<{ success, message }>
   *
   * @contract_match PARTIAL
   * @mismatch_details OpenAPI doesn't specify response DTO. Function return type not explicitly typed. Service uses inline type.
   * @verified_date 2026-02-05
   */
  @Put('subscriptions/:id/payment-methods/:paymentMethodId/set-default')
  @ApiOperation({ summary: 'Set default payment method' })
  @ApiParam({ name: 'id', description: 'Subscription ID' })
  @ApiParam({ name: 'paymentMethodId', description: 'Payment Method ID' })
  @ApiResponse({ status: 200, description: 'Default payment method updated' })
  @Action(CasbinAction.UPDATE)
  async setDefaultPaymentMethod(
    @Param('id', ParseUUIDPipe) subscriptionId: string,
    @Param('paymentMethodId', ParseUUIDPipe) paymentMethodId: string,
  ): Promise<any> {
    const response = await firstValueFrom(this.billingService.setDefaultPaymentMethod(subscriptionId, paymentMethodId));
    return handleNatsResponse(response, 'Failed to set default payment method', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint DELETE /billing/payment-methods/:id
   * @summary Delete payment method
   *
   * @swagger_request Path param: id (required)
   * @swagger_response No specific DTO (204)
   *
   * @function_input paymentMethodId: string (from @Param)
   * @function_output Promise<any> (not explicitly typed)
   *
   * @nats_pattern billing.payment_method.delete
   * @nats_request { paymentMethodId }
   * @nats_response NatsResponse<{ success, message }>
   *
   * @contract_match PARTIAL
   * @mismatch_details OpenAPI doesn't specify response DTO. Function return type not explicitly typed. Service uses inline type.
   * @verified_date 2026-02-05
   */
  @Delete('payment-methods/:id')
  @ApiOperation({ summary: 'Delete payment method' })
  @ApiParam({ name: 'id', description: 'Payment Method ID' })
  @ApiResponse({ status: 204, description: 'Payment method deleted successfully' })
  @HttpCode(HttpStatus.NO_CONTENT)
  @Action(CasbinAction.UPDATE)
  async deletePaymentMethod(@Param('id', ParseUUIDPipe) paymentMethodId: string): Promise<any> {
    const response = await firstValueFrom(this.billingService.deletePaymentMethod(paymentMethodId));
    return handleNatsResponse(response, 'Failed to delete payment method', HttpStatus.BAD_REQUEST);
  }

  // Invoice Endpoints

  /**
   * @endpoint POST /billing/subscriptions/:id/invoices
   * @summary Create invoice for subscription
   *
   * @swagger_request Path param: id (required); Body: CreateBillingInvoiceDto
   * @swagger_response No specific DTO (201)
   *
   * @function_input subscriptionId: string (from @Param), invoiceDto: CreateBillingInvoiceDto (from @Body)
   * @function_output Promise<any> (not explicitly typed)
   *
   * @nats_pattern billing.invoice.create
   * @nats_request Omit<Invoice, 'id'>
   * @nats_response NatsResponse<Invoice>
   *
   * @contract_match PARTIAL
   * @mismatch_details OpenAPI doesn't specify response DTO. Function return type not explicitly typed.
   * @verified_date 2026-02-05
   */
  @Post('subscriptions/:id/invoices')
  @ApiOperation({ summary: 'Create invoice for subscription' })
  @ApiParam({ name: 'id', description: 'Subscription ID' })
  @ApiResponse({ status: 201, description: 'Invoice created successfully' })
  @Action(CasbinAction.CREATE)
  async createInvoice(@Param('id', ParseUUIDPipe) subscriptionId: string, @Body() invoiceDto: CreateBillingInvoiceDto): Promise<any> {
    const response = await firstValueFrom(this.billingService.createInvoice({
      subscriptionId,
      ...invoiceDto,
    }));
    return handleNatsResponse(response, 'Failed to create invoice', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint GET /billing/subscriptions/:id/invoices
   * @summary Get invoices for subscription
   *
   * @swagger_request Path param: id (required); Query params: status?, type?, page?, limit?
   * @swagger_response No specific DTO (200)
   *
   * @function_input subscriptionId: string (from @Param), filters: GetInvoicesQueryDto (from @Query)
   * @function_output Promise<any> (not explicitly typed)
   *
   * @nats_pattern billing.invoice.list
   * @nats_request { subscriptionId, status?, startDate?, endDate?, page?, limit? }
   * @nats_response NatsResponse<{ invoices: Invoice[], total, page, limit }>
   *
   * @contract_match PARTIAL
   * @mismatch_details OpenAPI doesn't specify response DTO. Function return type not explicitly typed. Service uses inline type.
   * @verified_date 2026-02-05
   */
  @Get('subscriptions/:id/invoices')
  @ApiOperation({ summary: 'Get invoices for subscription' })
  @ApiParam({ name: 'id', description: 'Subscription ID' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter by invoice status' })
  @ApiQuery({ name: 'type', required: false, description: 'Filter by invoice type' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number' })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page' })
  @ApiResponse({ status: 200, description: 'List of invoices' })
  @Action(CasbinAction.UPDATE)
  async getInvoices(@Param('id', ParseUUIDPipe) subscriptionId: string, @Query() filters: GetInvoicesQueryDto): Promise<any> {
    const response = await firstValueFrom(this.billingService.listInvoices(subscriptionId, filters));
    return handleNatsResponse(response, 'Failed to get invoices', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /billing/invoices/:id
   * @summary Get invoice by ID
   *
   * @swagger_request Path param: id (required)
   * @swagger_response No specific DTO (200)
   *
   * @function_input invoiceId: string (from @Param)
   * @function_output Promise<any> (not explicitly typed)
   *
   * @nats_pattern billing.invoice.get
   * @nats_request { invoiceId }
   * @nats_response NatsResponse<Invoice>
   *
   * @contract_match PARTIAL
   * @mismatch_details OpenAPI doesn't specify response DTO. Function return type not explicitly typed.
   * @verified_date 2026-02-05
   */
  @Get('invoices/:id')
  @ApiOperation({ summary: 'Get invoice by ID' })
  @ApiParam({ name: 'id', description: 'Invoice ID' })
  @ApiResponse({ status: 200, description: 'Invoice details' })
  @Action(CasbinAction.UPDATE)
  async getInvoice(@Param('id', ParseUUIDPipe) invoiceId: string): Promise<any> {
    const response = await firstValueFrom(this.billingService.getInvoice(invoiceId));
    return handleNatsResponse(response, 'Invoice not found', HttpStatus.NOT_FOUND);
  }

  /**
   * @endpoint POST /billing/invoices/:id/pay
   * @summary Mark invoice as paid
   *
   * @swagger_request Path param: id (required); Body: PayInvoiceDto
   * @swagger_response No specific DTO (200)
   *
   * @function_input invoiceId: string (from @Param), paymentData: PayInvoiceDto (from @Body)
   * @function_output Promise<any> (not explicitly typed)
   *
   * @nats_pattern billing.invoice.pay
   * @nats_request { invoiceId, paymentMethodId, amount? }
   * @nats_response NatsResponse<{ success, transactionId, paidAt }>
   *
   * @contract_match PARTIAL
   * @mismatch_details OpenAPI doesn't specify response DTO. Function return type not explicitly typed. Service uses inline type.
   * @verified_date 2026-02-05
   */
  @Post('invoices/:id/pay')
  @ApiOperation({ summary: 'Mark invoice as paid' })
  @ApiParam({ name: 'id', description: 'Invoice ID' })
  @ApiResponse({ status: 200, description: 'Invoice payment recorded' })
  @Action(CasbinAction.CREATE)
  async payInvoice(@Param('id', ParseUUIDPipe) invoiceId: string, @Body() paymentData: PayInvoiceDto): Promise<any> {
    const response = await firstValueFrom(this.billingService.payInvoice(invoiceId, paymentData));
    return handleNatsResponse(response, 'Failed to process invoice payment', HttpStatus.BAD_REQUEST);
  }

  // Analytics Endpoints

  /**
   * @endpoint GET /billing/analytics/revenue
   * @summary Get revenue analytics (Platform Admin only)
   *
   * @swagger_request Query params: startDate (required), endDate (required), groupBy?
   * @swagger_response No specific DTO (200)
   *
   * @function_input startDate: string, endDate: string, groupBy?: string (from @Query)
   * @function_output Promise<any> (not explicitly typed)
   *
   * @nats_pattern billing.analytics.revenue
   * @nats_request { startDate, endDate, groupBy? }
   * @nats_response NatsResponse<{ totalRevenue, revenueByPeriod, revenueByPlan }>
   *
   * @contract_match PARTIAL
   * @mismatch_details OpenAPI doesn't specify response DTO. Function return type not explicitly typed. Service uses inline type.
   * @verified_date 2026-02-05
   */
  @Get('analytics/revenue')
  @ApiOperation({ summary: 'Get revenue analytics (Platform Admin only)' })
  @ApiQuery({ name: 'startDate', required: true, description: 'Start date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'endDate', required: true, description: 'End date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'groupBy', required: false, enum: ['day', 'week', 'month'], description: 'Group by period' })
  @ApiResponse({ status: 200, description: 'Revenue analytics data' })
  @Action(CasbinAction.READ)
  async getRevenueAnalytics(
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Query('groupBy') groupBy?: string,
  ): Promise<any> {
    const response = await firstValueFrom(this.billingService.getRevenueReport(startDate, endDate, groupBy));
    return handleNatsResponse(response, 'Failed to get revenue analytics', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /billing/tenants/:tenantId/analytics
   * @summary Get billing analytics for tenant
   *
   * @swagger_request Path param: tenantId (required); Query params: period?
   * @swagger_response No specific DTO (200)
   *
   * @function_input tenantId: string (from @Param), period?: string (from @Query)
   * @function_output Promise<any> (not explicitly typed)
   *
   * @nats_pattern billing.analytics.get
   * @nats_request { tenantId?, period? }
   * @nats_response NatsResponse<BillingStats>
   *
   * @contract_match PARTIAL
   * @mismatch_details OpenAPI doesn't specify response DTO. Function return type not explicitly typed.
   * @verified_date 2026-02-05
   */
  @Get('tenants/:tenantId/analytics')
  @ApiOperation({ summary: 'Get billing analytics for tenant' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiQuery({ name: 'period', required: false, description: 'Analytics period' })
  @ApiResponse({ status: 200, description: 'Tenant billing analytics' })
  @Action(CasbinAction.UPDATE)
  async getTenantAnalytics(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('period') period?: string,
  ): Promise<any> {
    const response = await firstValueFrom(this.billingService.getBillingAnalytics(tenantId, period));
    return handleNatsResponse(response, 'Failed to get tenant analytics', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /billing/tenants/:tenantId/usage-report
   * @summary Get detailed usage report for tenant
   *
   * @swagger_request Path param: tenantId (required); Query params: startDate (required), endDate (required)
   * @swagger_response No specific DTO (200)
   *
   * @function_input tenantId: string (from @Param), startDate: string, endDate: string (from @Query)
   * @function_output Promise<any> (not explicitly typed)
   *
   * @nats_pattern billing.analytics.usage
   * @nats_request { tenantId, startDate, endDate }
   * @nats_response NatsResponse<{ totalUsage, usageByMetric, usageByPeriod }>
   *
   * @contract_match PARTIAL
   * @mismatch_details OpenAPI doesn't specify response DTO. Function return type not explicitly typed. Service uses inline type.
   * @verified_date 2026-02-05
   */
  @Get('tenants/:tenantId/usage-report')
  @ApiOperation({ summary: 'Get detailed usage report for tenant' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiQuery({ name: 'startDate', required: true, description: 'Start date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'endDate', required: true, description: 'End date (YYYY-MM-DD)' })
  @ApiResponse({ status: 200, description: 'Detailed usage report' })
  @Action(CasbinAction.UPDATE)
  async getUsageReport(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
  ): Promise<any> {
    const response = await firstValueFrom(this.billingService.getUsageReport(tenantId, startDate, endDate));
    return handleNatsResponse(response, 'Failed to get usage report', HttpStatus.INTERNAL_SERVER_ERROR);
  }
}