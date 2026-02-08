import { Controller, Get, Post, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { PlatformBillingService } from './platform-billing.service';
import {
  GetInvoicesQueryDto,
  GetPaymentsQueryDto,
  GetRevenueStatsQueryDto
} from './dto/platform-billing-query.dto';
import {
  PlatformDashboardOverviewResponseDto,
  TenantBillingResponseDto,
  PlatformInvoiceListResponseDto,
  PlatformInvoiceResponseDto,
  CreatePlatformInvoiceResponseDto,
  PlatformPaymentListResponseDto,
  CreatePlatformPaymentResponseDto,
  PlatformRevenueStatsResponseDto
} from './dto/platform-billing-response.dto';
import {
  CreatePlatformInvoiceDto,
  CreatePlatformPaymentDto
} from './dto/platform-billing-request.dto';

@ApiTags('Platform Billing')
@ApiBearerAuth()
@Controller('platform/billing')
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
export class PlatformBillingController {
  constructor(private readonly platformBillingService: PlatformBillingService) {}

  /**
   * @endpoint GET /platform/billing/dashboard/overview
   * @summary Get platform billing dashboard overview
   *
   * @swagger_request Query param: tenantId? (optional filter)
   * @swagger_response PlatformDashboardOverviewResponseDto (200)
   *
   * @function_input tenantId?: string (from @Query)
   * @function_output Promise<PlatformDashboardOverviewResponseDto>
   *
   * @nats_pattern billing.dashboard.overview
   * @nats_request { tenantId? }
   * @nats_response NatsResponse<billing dashboard>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Platform billing dashboard with revenue, invoices, payments; optional tenant filtering
   */
  @Get('dashboard/overview')
  @ApiOperation({ summary: 'Get platform billing dashboard overview' })
  @ApiResponse({ status: 200, description: 'Dashboard overview retrieved successfully', type: PlatformDashboardOverviewResponseDto })
  async getDashboardOverview(@Query('tenantId') tenantId?: string) {
    return this.platformBillingService.getDashboardOverview(tenantId);
  }

  /**
   * @endpoint GET /platform/billing/dashboard/tenant/:tenantId
   * @summary Get tenant-specific billing dashboard
   *
   * @swagger_request Path param: tenantId
   * @swagger_response TenantBillingResponseDto (200)
   *
   * @function_input tenantId: string (from @Param)
   * @function_output Promise<TenantBillingResponseDto>
   *
   * @nats_pattern billing.tenant.dashboard
   * @nats_request { tenantId }
   * @nats_response NatsResponse<tenant billing>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Tenant billing dashboard: invoices, payments, subscription status, revenue breakdown
   */
  @Get('dashboard/tenant/:tenantId')
  @ApiOperation({ summary: 'Get tenant-specific billing dashboard' })
  @ApiResponse({ status: 200, description: 'Tenant billing dashboard retrieved successfully', type: TenantBillingResponseDto })
  async getTenantBilling(@Param('tenantId') tenantId: string) {
    return this.platformBillingService.getTenantBilling(tenantId);
  }

  /**
   * @endpoint GET /platform/billing/invoices
   * @summary Get platform invoices with filtering
   *
   * @swagger_request Query params: GetInvoicesQueryDto (tenantId?, status?, dateFrom?, dateTo?, page?, limit?)
   * @swagger_response PlatformInvoiceListResponseDto (200)
   *
   * @function_input query: GetInvoicesQueryDto (from @Query)
   * @function_output Promise<PlatformInvoiceListResponseDto>
   *
   * @nats_pattern billing.invoices.findAll
   * @nats_request GetInvoicesQueryDto
   * @nats_response NatsResponse<invoices list>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Returns platform invoices with optional filters: tenant, status, date range, pagination
   */
  @Get('invoices')
  @ApiOperation({ summary: 'Get platform invoices with filtering' })
  @ApiResponse({ status: 200, description: 'Invoices retrieved successfully', type: PlatformInvoiceListResponseDto })
  async getInvoices(@Query() query: GetInvoicesQueryDto) {
    return this.platformBillingService.getInvoices(query);
  }

  /**
   * @endpoint GET /platform/billing/invoices/:id
   * @summary Get invoice by ID
   *
   * @swagger_request Path param: id
   * @swagger_response PlatformInvoiceResponseDto (200)
   *
   * @function_input id: string (from @Param)
   * @function_output Promise<PlatformInvoiceResponseDto>
   *
   * @nats_pattern billing.invoices.findById
   * @nats_request { id }
   * @nats_response NatsResponse<invoice>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Retrieves single invoice by ID with full details: line items, payment status, amounts
   */
  @Get('invoices/:id')
  @ApiOperation({ summary: 'Get invoice by ID' })
  @ApiResponse({ status: 200, description: 'Invoice retrieved successfully', type: PlatformInvoiceResponseDto })
  async getInvoiceById(@Param('id') id: string) {
    return this.platformBillingService.getInvoiceById(id);
  }

  /**
   * @endpoint POST /platform/billing/invoices
   * @summary Create a new platform invoice
   *
   * @swagger_request CreatePlatformInvoiceDto
   * @swagger_response CreatePlatformInvoiceResponseDto (201)
   *
   * @function_input createInvoiceDto: CreatePlatformInvoiceDto (from @Body)
   * @function_output Promise<CreatePlatformInvoiceResponseDto>
   *
   * @nats_pattern billing.invoices.create
   * @nats_request CreatePlatformInvoiceDto
   * @nats_response NatsResponse<created invoice>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Creates platform invoice for tenant; includes line items, amounts, due date, billing period
   */
  @Post('invoices')
  @ApiOperation({ summary: 'Create a new platform invoice' })
  @ApiResponse({ status: 201, description: 'Invoice created successfully', type: CreatePlatformInvoiceResponseDto })
  async createInvoice(@Body() createInvoiceDto: CreatePlatformInvoiceDto) {
    return this.platformBillingService.createInvoice(createInvoiceDto);
  }

  /**
   * @endpoint GET /platform/billing/payments
   * @summary Get platform payments with filtering
   *
   * @swagger_request Query params: GetPaymentsQueryDto (tenantId?, status?, dateFrom?, dateTo?, page?, limit?)
   * @swagger_response PlatformPaymentListResponseDto (200)
   *
   * @function_input query: GetPaymentsQueryDto (from @Query)
   * @function_output Promise<PlatformPaymentListResponseDto>
   *
   * @nats_pattern billing.payments.findAll
   * @nats_request GetPaymentsQueryDto
   * @nats_response NatsResponse<payments list>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Returns platform payments with optional filters: tenant, status, date range, pagination
   */
  @Get('payments')
  @ApiOperation({ summary: 'Get platform payments with filtering' })
  @ApiResponse({ status: 200, description: 'Payments retrieved successfully', type: PlatformPaymentListResponseDto })
  async getPayments(@Query() query: GetPaymentsQueryDto) {
    return this.platformBillingService.getPayments(query);
  }

  /**
   * @endpoint POST /platform/billing/payments
   * @summary Create a new platform payment
   *
   * @swagger_request CreatePlatformPaymentDto
   * @swagger_response CreatePlatformPaymentResponseDto (201)
   *
   * @function_input createPaymentDto: CreatePlatformPaymentDto (from @Body)
   * @function_output Promise<CreatePlatformPaymentResponseDto>
   *
   * @nats_pattern billing.payments.create
   * @nats_request CreatePlatformPaymentDto
   * @nats_response NatsResponse<created payment>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Records platform payment for invoice; includes amount, method, transaction ID, application to invoice
   */
  @Post('payments')
  @ApiOperation({ summary: 'Create a new platform payment' })
  @ApiResponse({ status: 201, description: 'Payment created successfully', type: CreatePlatformPaymentResponseDto })
  async createPayment(@Body() createPaymentDto: CreatePlatformPaymentDto) {
    return this.platformBillingService.createPayment(createPaymentDto);
  }

  /**
   * @endpoint GET /platform/billing/revenue-stats
   * @summary Get platform revenue statistics
   *
   * @swagger_request Query params: GetRevenueStatsQueryDto (dateFrom?, dateTo?, period?, groupBy?)
   * @swagger_response PlatformRevenueStatsResponseDto (200)
   *
   * @function_input query: GetRevenueStatsQueryDto (from @Query)
   * @function_output Promise<PlatformRevenueStatsResponseDto>
   *
   * @nats_pattern billing.revenue.stats
   * @nats_request GetRevenueStatsQueryDto
   * @nats_response NatsResponse<revenue statistics>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Platform revenue statistics with time range, period grouping (daily/monthly/yearly), revenue breakdown
   */
  @Get('revenue-stats')
  @ApiOperation({ summary: 'Get platform revenue statistics' })
  @ApiResponse({ status: 200, description: 'Revenue statistics retrieved successfully', type: PlatformRevenueStatsResponseDto })
  async getRevenueStats(@Query() query: GetRevenueStatsQueryDto) {
    return this.platformBillingService.getRevenueStats(query);
  }
}