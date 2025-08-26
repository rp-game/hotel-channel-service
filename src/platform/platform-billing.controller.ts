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

  @Get('dashboard/overview')
  @ApiOperation({ summary: 'Get platform billing dashboard overview' })
  @ApiResponse({ status: 200, description: 'Dashboard overview retrieved successfully', type: PlatformDashboardOverviewResponseDto })
  async getDashboardOverview(@Query('tenantId') tenantId?: string) {
    return this.platformBillingService.getDashboardOverview(tenantId);
  }

  @Get('dashboard/tenant/:tenantId')
  @ApiOperation({ summary: 'Get tenant-specific billing dashboard' })
  @ApiResponse({ status: 200, description: 'Tenant billing dashboard retrieved successfully', type: TenantBillingResponseDto })
  async getTenantBilling(@Param('tenantId') tenantId: string) {
    return this.platformBillingService.getTenantBilling(tenantId);
  }

  @Get('invoices')
  @ApiOperation({ summary: 'Get platform invoices with filtering' })
  @ApiResponse({ status: 200, description: 'Invoices retrieved successfully', type: PlatformInvoiceListResponseDto })
  async getInvoices(@Query() query: GetInvoicesQueryDto) {
    return this.platformBillingService.getInvoices(query);
  }

  @Get('invoices/:id')
  @ApiOperation({ summary: 'Get invoice by ID' })
  @ApiResponse({ status: 200, description: 'Invoice retrieved successfully', type: PlatformInvoiceResponseDto })
  async getInvoiceById(@Param('id') id: string) {
    return this.platformBillingService.getInvoiceById(id);
  }

  @Post('invoices')
  @ApiOperation({ summary: 'Create a new platform invoice' })
  @ApiResponse({ status: 201, description: 'Invoice created successfully', type: CreatePlatformInvoiceResponseDto })
  async createInvoice(@Body() createInvoiceDto: CreatePlatformInvoiceDto) {
    return this.platformBillingService.createInvoice(createInvoiceDto);
  }

  @Get('payments')
  @ApiOperation({ summary: 'Get platform payments with filtering' })
  @ApiResponse({ status: 200, description: 'Payments retrieved successfully', type: PlatformPaymentListResponseDto })
  async getPayments(@Query() query: GetPaymentsQueryDto) {
    return this.platformBillingService.getPayments(query);
  }

  @Post('payments')
  @ApiOperation({ summary: 'Create a new platform payment' })
  @ApiResponse({ status: 201, description: 'Payment created successfully', type: CreatePlatformPaymentResponseDto })
  async createPayment(@Body() createPaymentDto: CreatePlatformPaymentDto) {
    return this.platformBillingService.createPayment(createPaymentDto);
  }

  @Get('revenue-stats')
  @ApiOperation({ summary: 'Get platform revenue statistics' })
  @ApiResponse({ status: 200, description: 'Revenue statistics retrieved successfully', type: PlatformRevenueStatsResponseDto })
  async getRevenueStats(@Query() query: GetRevenueStatsQueryDto) {
    return this.platformBillingService.getRevenueStats(query);
  }
}