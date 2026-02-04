import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Put,
  Query,
  UseGuards,
  Req,
  ParseUUIDPipe,
  HttpStatus,
} from '@nestjs/common';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import {
  CreatePaymentInvoiceDto,
  CreateManualInvoiceDto,
  UpdateGatewayDto,
  PaymentSettingsRequestDto,
  CreateOfflinePaymentDto,
  RefundTransactionDto,
} from './dto/payment-request.dto';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiParam, ApiBearerAuth, ApiBody } from '@nestjs/swagger';
import { PaymentService } from './payment.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource, CasbinAction } from '../casbin/interfaces/casbin.constants';
import {
  GetInvoicesQueryDto,
  GetInvoiceQueryDto,
  SendInvoiceQueryDto,
  DownloadInvoicePdfQueryDto,
  GetTransactionsQueryDto,
  GetTransactionQueryDto,
  GetPaymentStatsQueryDto,
  GetPaymentGatewaysQueryDto,
  GetHotelPaymentGatewaysQueryDto,
  GetChainPaymentGatewaysQueryDto,
  GetPaymentSettingsQueryDto,
  GetOfflinePaymentsQueryDto,
  GetOfflinePaymentQueryDto,
} from './dto/payment-query.dto';
import {
  CreatePaymentInvoiceResponseDto,
  CreateManualInvoiceResponseDto,
  PaymentInvoiceListResponseDto,
  PaymentInvoiceDetailsResponseDto,
  SendInvoiceResponseDto,
  UpdateInvoiceStatusResponseDto,
  PaymentTransactionListResponseDto,
  RetryTransactionResponseDto,
  ProcessRefundResponseDto,
  PaymentStatsResponseDto,
  PaymentGatewayListResponseDto,
  UpdateGatewayResponseDto,
  TestGatewayResponseDto,
  PaymentSettingsResponseDto,
  UpdateSettingsResponseDto,
  OfflinePaymentResponseDto,
  OfflinePaymentListResponseDto,
} from './dto/payment-response.dto';

@ApiTags('Payment')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('payment')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  private getTenantAndHotelId(req: any, queryOrBody: any): { tenantId: string; hotelId: string } {
    const tenantId = queryOrBody.tenantId || req.user?.tenantId;
    const hotelId = queryOrBody.hotelId || req.user?.hotelId;
    return { tenantId, hotelId };
  }

  // Invoice endpoints
  @Post('invoices')
  @ApiOperation({ summary: 'Create a new invoice' })
  @ApiResponse({ status: 201, description: 'Invoice created successfully', type: CreatePaymentInvoiceResponseDto })
  @Resource(CasbinResource.INVOICE)
  @Action(CasbinAction.CREATE)
  async createInvoice(@Body() invoiceData: CreatePaymentInvoiceDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, invoiceData);
    const response = await this.paymentService.createInvoice({ ...invoiceData, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to create invoice', HttpStatus.BAD_REQUEST);
  }

  @Post('invoices/manual')
  @ApiOperation({ summary: 'Create a manual invoice for additional services' })
  @ApiResponse({
    status: 201,
    description: 'Manual invoice created successfully',
    type: CreateManualInvoiceResponseDto,
  })
  @Resource(CasbinResource.INVOICE)
  @Action(CasbinAction.CREATE)
  async createManualInvoice(@Body() invoiceData: CreateManualInvoiceDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, invoiceData);
    const response = await this.paymentService.createManualInvoice({ ...invoiceData, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to create manual invoice', HttpStatus.BAD_REQUEST);
  }

  @Get('invoices')
  @ApiOperation({ summary: 'Get all invoices for a hotel' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter by status' })
  @ApiQuery({ name: 'guestName', required: false, description: 'Filter by guest name' })
  @ApiQuery({ name: 'dateFrom', required: false, description: 'Filter from date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'dateTo', required: false, description: 'Filter to date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Items per page' })
  @ApiResponse({ status: 200, description: 'List of invoices', type: PaymentInvoiceListResponseDto })
  @Resource(CasbinResource.INVOICE)
  @Action(CasbinAction.READ)
  async getInvoices(@Query() query: GetInvoicesQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.paymentService.getInvoices({ ...query, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to get invoices', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('invoices/:id')
  @ApiOperation({ summary: 'Get an invoice by ID' })
  @ApiParam({ name: 'id', description: 'Invoice ID' })
  @ApiResponse({ status: 200, description: 'Invoice details', type: PaymentInvoiceDetailsResponseDto })
  @Resource(CasbinResource.INVOICE)
  @Action(CasbinAction.READ)
  async getInvoice(@Param('id', ParseUUIDPipe) id: string, @Query() query: GetInvoiceQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.paymentService.getInvoice(id, { ...query, tenantId, hotelId });
    return handleNatsResponse(response, 'Invoice not found', HttpStatus.NOT_FOUND);
  }

  @Post('invoices/:id/send')
  @ApiOperation({ summary: 'Send invoice via email' })
  @ApiParam({ name: 'id', description: 'Invoice ID' })
  @ApiResponse({ status: 200, description: 'Invoice sent successfully', type: SendInvoiceResponseDto })
  @Resource(CasbinResource.INVOICE)
  @Action(CasbinAction.UPDATE)
  async sendInvoice(@Param('id', ParseUUIDPipe) id: string, @Query() query: SendInvoiceQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.paymentService.sendInvoice(id, { ...query, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to send invoice', HttpStatus.BAD_REQUEST);
  }

  @Get('invoices/:id/pdf')
  @ApiOperation({ summary: 'Download invoice as PDF' })
  @ApiParam({ name: 'id', description: 'Invoice ID' })
  @ApiResponse({ status: 200, description: 'PDF file' })
  @Resource(CasbinResource.INVOICE)
  @Action(CasbinAction.READ)
  async downloadInvoicePdf(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: DownloadInvoicePdfQueryDto,
    @Req() req: any,
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.paymentService.downloadInvoicePdf(id, { ...query, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to download invoice PDF', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Put('invoices/:id/status')
  @ApiOperation({ summary: 'Update invoice status' })
  @ApiParam({ name: 'id', description: 'Invoice ID' })
  @ApiResponse({ status: 200, description: 'Invoice status updated', type: UpdateInvoiceStatusResponseDto })
  @Resource(CasbinResource.INVOICE)
  @Action(CasbinAction.UPDATE)
  async updateInvoiceStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('status') status: string,
    @Query() query: GetInvoiceQueryDto,
    @Req() req: any,
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.paymentService.updateInvoiceStatus(
      id,
      status as 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled',
      { ...query, tenantId, hotelId },
    );
    return handleNatsResponse(response, 'Failed to update invoice status', HttpStatus.BAD_REQUEST);
  }

  // Transaction endpoints
  @Get('transactions')
  @ApiOperation({ summary: 'Get payment transactions' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'gateway', required: false })
  @ApiQuery({ name: 'dateFrom', required: false })
  @ApiQuery({ name: 'dateTo', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'List of transactions', type: PaymentTransactionListResponseDto })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.READ)
  async getTransactions(@Query() query: GetTransactionsQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.paymentService.getTransactions({ ...query, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to get transactions', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Post('transactions/:id/retry')
  @ApiOperation({ summary: 'Retry failed payment transaction' })
  @ApiParam({ name: 'id', description: 'Transaction ID' })
  @ApiResponse({ status: 200, description: 'Transaction retry initiated', type: RetryTransactionResponseDto })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.UPDATE)
  async retryTransaction(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: GetTransactionQueryDto,
    @Req() req: any,
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.paymentService.retryTransaction(id, { ...query, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to retry transaction', HttpStatus.BAD_REQUEST);
  }

  @Post('transactions/:id/refund')
  @ApiOperation({ summary: 'Process payment refund' })
  @ApiParam({ name: 'id', description: 'Transaction ID' })
  @ApiBody({ type: RefundTransactionDto })
  @ApiResponse({ status: 200, description: 'Refund processed', type: ProcessRefundResponseDto })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.UPDATE)
  async refundTransaction(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() refundData: RefundTransactionDto,
    @Query() query: GetTransactionQueryDto,
    @Req() req: any,
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.paymentService.refundTransaction(
      id,
      { ...refundData, amount: parseFloat(refundData.amount) },
      { ...query, tenantId, hotelId },
    );
    return handleNatsResponse(response, 'Failed to refund transaction', HttpStatus.BAD_REQUEST);
  }

  // Payment statistics
  @Get('stats')
  @ApiOperation({ summary: 'Get payment statistics' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiQuery({ name: 'dateFrom', required: false })
  @ApiQuery({ name: 'dateTo', required: false })
  @ApiResponse({ status: 200, description: 'Payment statistics', type: PaymentStatsResponseDto })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.READ)
  async getPaymentStats(@Query() query: GetPaymentStatsQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.paymentService.getPaymentStats({ ...query, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to get payment stats', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  // Payment Gateway Management
  @Get('gateways')
  @ApiOperation({ summary: 'Get payment gateways' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiQuery({ name: 'type', required: false, description: 'Filter by gateway type' })
  @ApiQuery({ name: 'isActive', required: false, description: 'Filter by active status' })
  @ApiResponse({ status: 200, description: 'List of payment gateways', type: PaymentGatewayListResponseDto })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.READ)
  async getPaymentGateways(@Query() query: GetPaymentGatewaysQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.paymentService.getPaymentGateways({ tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to get payment gateways', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('gateways/hotel')
  @ApiOperation({ summary: 'Get hotel-level payment gateways' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({
    status: 200,
    description: 'List of hotel-level payment gateways',
    type: PaymentGatewayListResponseDto,
  })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.READ)
  async getHotelPaymentGateways(@Query() query: GetHotelPaymentGatewaysQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.paymentService.getHotelPaymentGateways({ tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to get hotel payment gateways', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('gateways/chain')
  @ApiOperation({ summary: 'Get chain-level payment gateways' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID' })
  @ApiQuery({ name: 'chainId', required: false, description: 'Chain ID (defaults to user context)' })
  @ApiQuery({ name: 'type', required: false, description: 'Filter by gateway type' })
  @ApiQuery({ name: 'isActive', required: false, description: 'Filter by active status' })
  @ApiResponse({
    status: 200,
    description: 'List of chain-level payment gateways',
    type: PaymentGatewayListResponseDto,
  })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.READ)
  async getChainPaymentGateways(@Query() query: GetChainPaymentGatewaysQueryDto, @Req() req: any) {
    const { tenantId } = this.getTenantAndHotelId(req, query);
    const chainId = query.chainId || req.user?.chainId;
    const response = await this.paymentService.getChainPaymentGateways({ tenantId, chainId });
    return handleNatsResponse(response, 'Failed to get chain payment gateways', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Put('gateways/hotel/:hotelId/:gatewayId')
  @ApiOperation({ summary: 'Update hotel-level payment gateway configuration' })
  @ApiParam({ name: 'hotelId', description: 'Hotel ID' })
  @ApiParam({ name: 'gatewayId', description: 'Gateway ID' })
  @ApiResponse({ status: 200, description: 'Hotel gateway updated successfully', type: UpdateGatewayResponseDto })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.UPDATE)
  async updateHotelPaymentGateway(
    @Param('hotelId') hotelId: string,
    @Param('gatewayId') gatewayId: string,
    @Body() gatewayData: UpdateGatewayDto,
    @Req() req: any,
  ) {
    const { tenantId } = this.getTenantAndHotelId(req, gatewayData);
    return this.paymentService.updateHotelPaymentGateway(gatewayId, {
      ...gatewayData,
      tenantId,
      hotelId,
    });
  }

  @Put('gateways/chain/:chainId/:gatewayId')
  @ApiOperation({ summary: 'Update chain-level payment gateway configuration' })
  @ApiParam({ name: 'chainId', description: 'Chain ID' })
  @ApiParam({ name: 'gatewayId', description: 'Gateway ID' })
  @ApiResponse({ status: 200, description: 'Chain gateway updated successfully', type: UpdateGatewayResponseDto })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.UPDATE)
  async updateChainPaymentGateway(
    @Param('chainId') chainId: string,
    @Param('gatewayId') gatewayId: string,
    @Body() gatewayData: UpdateGatewayDto,
    @Req() req: any,
  ) {
    const { tenantId } = this.getTenantAndHotelId(req, gatewayData);
    const response = await this.paymentService.updateChainPaymentGateway(gatewayId, {
      ...gatewayData,
      tenantId,
      chainId,
    });
    return handleNatsResponse(response, 'Failed to update chain payment gateway', HttpStatus.BAD_REQUEST);
  }

  @Post('gateways/:id/test')
  @ApiOperation({ summary: 'Test payment gateway' })
  @ApiParam({ name: 'id', description: 'Gateway ID' })
  @ApiResponse({ status: 200, description: 'Gateway test result', type: TestGatewayResponseDto })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.READ)
  async testPaymentGateway(
    @Param('id') id: string,
    @Body() testData: { amount: string; currency: string },
    @Req() req: any,
  ) {
    const { tenantId } = this.getTenantAndHotelId(req, testData);
    const response = await this.paymentService.testPaymentGateway({
      id,
      ...testData,
      amount: parseFloat(testData.amount),
      tenantId,
    });
    return handleNatsResponse(response, 'Failed to test payment gateway', HttpStatus.BAD_REQUEST);
  }

  @Put('gateways/:id')
  @ApiOperation({ summary: 'Update payment gateway configuration (general)' })
  @ApiParam({ name: 'id', description: 'Gateway ID' })
  @ApiResponse({ status: 200, description: 'Gateway updated successfully', type: UpdateGatewayResponseDto })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.UPDATE)
  async updatePaymentGateway(
    @Param('id') id: string,
    @Body() gatewayData: UpdateGatewayDto,
    @Req() req: any,
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, gatewayData);
    // Use hotel-level update as default for general updates
    const response = await this.paymentService.updateHotelPaymentGateway(id, {
      ...gatewayData,
      tenantId,
      hotelId,
    });
    return handleNatsResponse(response, 'Failed to update payment gateway', HttpStatus.BAD_REQUEST);
  }

  @Put('gateways/bulk-update')
  @ApiOperation({ summary: 'Bulk update payment gateways' })
  @ApiResponse({
    status: 200,
    description: 'Gateways updated successfully',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        message: { type: 'string' },
        data: {
          type: 'object',
          properties: {
            updatedCount: { type: 'number' },
            skippedCount: { type: 'number' },
            errors: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  gatewayId: { type: 'string' },
                  success: { type: 'boolean' },
                  error: { type: 'string' },
                  errorCode: { type: 'string' },
                },
              },
            },
          },
        },
      },
    },
  })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.UPDATE)
  async bulkUpdatePaymentGateways(
    @Body() bulkUpdateData: any,
    @Req() req: any,
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, bulkUpdateData);

    // Extract gateway IDs and update fields from request
    const { gatewayIds, ...updates } = bulkUpdateData;

    if (!gatewayIds || !Array.isArray(gatewayIds) || gatewayIds.length === 0) {
      return {
        success: false,
        message: 'gatewayIds array is required and must not be empty',
        data: { updatedCount: 0, skippedCount: 0, errors: [] },
      };
    }

    const response = await this.paymentService.bulkUpdatePaymentGateways(
      tenantId,
      hotelId,
      gatewayIds,
      updates,
    );

    return handleNatsResponse(response, 'Failed to bulk update payment gateways', HttpStatus.BAD_REQUEST);
  }

  // Payment Settings
  @Get('settings')
  @ApiOperation({ summary: 'Get payment settings' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiResponse({ status: 200, description: 'Payment settings', type: PaymentSettingsResponseDto })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.READ)
  async getPaymentSettings(@Query() query: GetPaymentSettingsQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.paymentService.getPaymentSettings({ tenantId, hotelId, chainId: query.chainId });
    return handleNatsResponse(response, 'Failed to get payment settings', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Put('settings')
  @ApiOperation({ summary: 'Update payment settings' })
  @ApiResponse({ status: 200, description: 'Settings updated successfully', type: UpdateSettingsResponseDto })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.UPDATE)
  async updatePaymentSettings(@Body() settingsData: PaymentSettingsRequestDto, @Req() req: any) {
    const { tenantId } = this.getTenantAndHotelId(req, settingsData);
    const response = await this.paymentService.updatePaymentSettings({ ...settingsData, tenantId });
    return handleNatsResponse(response, 'Failed to update payment settings', HttpStatus.BAD_REQUEST);
  }

  // ============================================================================
  // OnePay Payment Endpoints
  // ============================================================================

  @Post('onepay/create')
  @ApiOperation({ summary: 'Create OnePay payment link and get redirect URL' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        bookingId: { type: 'string', format: 'uuid', description: 'Booking ID' },
        amount: { type: 'number', description: 'Payment amount in VND' },
        currency: { type: 'string', default: 'VND', description: 'Currency code' },
        customerInfo: {
          type: 'object',
          properties: {
            email: { type: 'string', description: 'Customer email (required)' },
            name: { type: 'string', description: 'Customer name (required)' },
            phone: { type: 'string', description: 'Customer phone (optional)' },
          },
        },
        orderInfo: { type: 'string', description: 'Order/Invoice description' },
        returnUrl: { type: 'string', description: 'URL to redirect after payment' },
      },
      required: ['amount', 'customerInfo', 'orderInfo', 'returnUrl'],
    },
  })
  @ApiResponse({
    status: 201,
    description: 'OnePay payment link created',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        data: {
          type: 'object',
          properties: {
            paymentId: { type: 'string' },
            paymentUrl: { type: 'string' },
            expiresAt: { type: 'string' },
          },
        },
      },
    },
  })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.CREATE)
  async createOnePayPayment(@Body() paymentData: any, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, paymentData);
    const chainId = req.user?.chainId;

    const response = await this.paymentService.createOnePayPayment({
      ...paymentData,
      tenantId,
      hotelId,
      chainId,
    });

    return handleNatsResponse(
      response,
      'Failed to create OnePay payment',
      HttpStatus.BAD_REQUEST
    );
  }

  @Post('onepay/verify')
  @ApiOperation({ summary: 'Verify OnePay payment callback' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        paymentId: { type: 'string', description: 'Payment ID to verify' },
        gatewayParams: {
          type: 'object',
          description: 'VPC parameters from OnePay callback',
          additionalProperties: { type: 'string' },
        },
      },
      required: ['paymentId', 'gatewayParams'],
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Payment verified',
    schema: {
      type: 'object',
      properties: {
        paymentId: { type: 'string' },
        status: { type: 'string', enum: ['COMPLETED', 'FAILED'] },
        transactionId: { type: 'string' },
        amount: { type: 'number' },
        gatewayTransactionId: { type: 'string' },
        card: { type: 'string' },
        authCode: { type: 'string' },
        verifiedAt: { type: 'string' },
      },
    },
  })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.READ)
  async verifyOnePayPayment(@Body() verifyData: any, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, verifyData);

    const response = await this.paymentService.verifyOnePayPayment({
      ...verifyData,
      tenantId,
      hotelId,
    });

    return handleNatsResponse(
      response,
      'Failed to verify OnePay payment',
      HttpStatus.BAD_REQUEST
    );
  }

  @Get('onepay/status/:transactionId')
  @ApiOperation({ summary: 'Query OnePay payment status' })
  @ApiParam({ name: 'transactionId', description: 'OnePay transaction ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID' })
  @ApiResponse({
    status: 200,
    description: 'Payment status',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        data: {
          type: 'object',
          properties: {
            transactionId: { type: 'string' },
            status: { type: 'string' },
            amount: { type: 'number' },
          },
        },
      },
    },
  })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.READ)
  async queryOnePayPayment(
    @Param('transactionId') transactionId: string,
    @Query() query: any,
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);

    const response = await this.paymentService.queryOnePayPayment({
      transactionId,
      tenantId,
      hotelId,
    });

    return handleNatsResponse(
      response,
      'Failed to query OnePay payment',
      HttpStatus.INTERNAL_SERVER_ERROR
    );
  }

  @Post('onepay/refund/:paymentId')
  @ApiOperation({ summary: 'Refund OnePay payment' })
  @ApiParam({ name: 'paymentId', description: 'Payment ID to refund' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        transactionId: {
          type: 'string',
          description: 'OnePay transaction ID to refund',
        },
        amount: { type: 'number', description: 'Refund amount (defaults to full)' },
        reason: { type: 'string', description: 'Reason for refund' },
      },
      required: ['transactionId', 'reason'],
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Refund processed',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        data: {
          type: 'object',
          properties: {
            refundId: { type: 'string' },
            status: { type: 'string' },
            amount: { type: 'number' },
          },
        },
      },
    },
  })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.UPDATE)
  async refundOnePayPayment(
    @Param('paymentId') paymentId: string,
    @Body() refundData: any,
    @Query() query: any,
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);

    const response = await this.paymentService.refundOnePayPayment({
      paymentId,
      ...refundData,
      tenantId,
      hotelId,
    });

    return handleNatsResponse(
      response,
      'Failed to refund OnePay payment',
      HttpStatus.BAD_REQUEST
    );
  }

  @Get('onepay/payment/:paymentId/status')
  @ApiOperation({ summary: 'Get OnePay payment status by ID (for polling)' })
  @ApiParam({ name: 'paymentId', description: 'Payment ID' })
  @ApiResponse({
    status: 200,
    description: 'Payment status retrieved',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        data: {
          type: 'object',
          properties: {
            paymentId: { type: 'string' },
            status: { type: 'string', enum: ['PENDING', 'COMPLETED', 'FAILED'] },
            amount: { type: 'number' },
            currency: { type: 'string' },
            bookingId: { type: 'string' },
            paidAt: { type: 'string' },
            transactionId: { type: 'string' },
          },
        },
      },
    },
  })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.READ)
  async getOnePayPaymentStatus(
    @Param('paymentId') paymentId: string,
    @Query() query: any,
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);

    const response = await this.paymentService.getPaymentStatus({
      paymentId,
      tenantId,
      hotelId,
    });

    return handleNatsResponse(
      response,
      'Failed to get payment status',
      HttpStatus.INTERNAL_SERVER_ERROR
    );
  }

  @Get('onepay/config')
  @ApiOperation({ summary: 'Get OnePay payment configuration (webhook mode detection)' })
  @ApiResponse({
    status: 200,
    description: 'OnePay configuration',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        data: {
          type: 'object',
          properties: {
            webhookMode: { type: 'boolean', description: 'True if webhook mode enabled' },
            returnUrl: { type: 'string', description: 'OnePay return URL if configured' },
            merchantId: { type: 'string', description: 'OnePay merchant ID if configured' },
            accessKey: { type: 'string', description: 'OnePay access key if configured' },
          },
        },
      },
    },
  })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.READ)
  async getOnePayConfig(@Query() query: any, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.paymentService.getOnePayConfig(tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to get OnePay configuration', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  // ============================================================================
  // End OnePay Payment Endpoints
  // ============================================================================

  // Offline Payments (Manual Payment Recording)
  @Post('offline-payments')
  @ApiOperation({ summary: 'Create offline payment (cash/bank transfer)' })
  @ApiBody({ 
    type: CreateOfflinePaymentDto,
    description: 'Offline payment details (cash or bank transfer)',
    examples: {
      cash: {
        summary: 'Cash payment',
        value: {
          bookingId: '550e8400-e29b-41d4-a716-446655440000',
          method: 'CASH',
          amount: 500,
          currency: 'USD',
          receiptNumber: 'CASH-20250827-001',
          notes: 'Payment received at reception'
        }
      },
      bankTransfer: {
        summary: 'Bank transfer payment',
        value: {
          bookingId: '550e8400-e29b-41d4-a716-446655440000',
          method: 'BANK_TRANSFER',
          amount: 1000,
          currency: 'USD',
          referenceNumber: 'TRF123456789',
          receiptNumber: 'BANK-20250827-001',
          notes: 'Wire transfer from guest company'
        }
      }
    }
  })
  @ApiResponse({ 
    status: 201, 
    description: 'Offline payment recorded successfully',
    type: OfflinePaymentResponseDto 
  })
  @ApiResponse({ 
    status: 400,
    description: 'Invalid request - validation error or booking not found'
  })
  @ApiResponse({
    status: 500,
    description: 'Server error - failed to create offline payment'
  })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.CREATE)
  async createOfflinePayment(@Body() paymentData: CreateOfflinePaymentDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, paymentData);
    const response = await this.paymentService.createOfflinePayment({ ...paymentData, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to create offline payment', HttpStatus.BAD_REQUEST);
  }

  @Get('offline-payments')
  @ApiOperation({ summary: 'Get offline payments' })
  @ApiQuery({ name: 'bookingId', required: false })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiQuery({ name: 'status', required: false })
  @ApiResponse({ status: 200, description: 'List of offline payments', type: OfflinePaymentListResponseDto })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.READ)
  async getOfflinePayments(@Query() query: GetOfflinePaymentsQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.paymentService.getOfflinePayments({ ...query, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to get offline payments', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('offline-payments/:id')
  @ApiOperation({ summary: 'Get offline payment by ID' })
  @ApiParam({ name: 'id', description: 'Offline payment ID' })
  @ApiResponse({ status: 200, description: 'Offline payment details', type: OfflinePaymentResponseDto })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.READ)
  async getOfflinePaymentById(@Param('id', ParseUUIDPipe) id: string, @Query() query: GetOfflinePaymentQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.paymentService.getOfflinePaymentById(id, tenantId, hotelId);
    return handleNatsResponse(response, 'Offline payment not found', HttpStatus.NOT_FOUND);
  }
}

// Separate controller for /api/gateways routes to match frontend expectations
@ApiTags('Payment Gateways')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('payment/gateways')
export class GatewaysController {
  constructor(private readonly paymentService: PaymentService) {}

  private getTenantAndHotelId(req: any, queryOrBody: any): { tenantId: string; hotelId: string } {
    const tenantId = queryOrBody.tenantId || req.user?.tenantId;
    const hotelId = queryOrBody.hotelId || req.user?.hotelId;
    return { tenantId, hotelId };
  }

  @Get()
  @ApiOperation({ summary: 'Get payment gateways' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 200, description: 'List of payment gateways', type: PaymentGatewayListResponseDto })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.READ)
  async getPaymentGateways(@Query() query: GetPaymentGatewaysQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.paymentService.getPaymentGateways({ tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to get payment gateways', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('hotel')
  @ApiOperation({ summary: 'Get hotel-level payment gateways' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({
    status: 200,
    description: 'List of hotel-level payment gateways',
    type: PaymentGatewayListResponseDto,
  })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.READ)
  async getHotelPaymentGateways(@Query() query: GetHotelPaymentGatewaysQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.paymentService.getHotelPaymentGateways({ tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to get hotel payment gateways', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('chain')
  @ApiOperation({ summary: 'Get chain-level payment gateways' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'chainId', required: false, description: 'Chain ID (defaults to user context)' })
  @ApiResponse({
    status: 200,
    description: 'List of chain-level payment gateways',
    type: PaymentGatewayListResponseDto,
  })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.READ)
  async getChainPaymentGateways(@Query() query: GetChainPaymentGatewaysQueryDto, @Req() req: any) {
    const { tenantId } = this.getTenantAndHotelId(req, query);
    const chainId = query.chainId || req.user?.chainId;
    const response = await this.paymentService.getChainPaymentGateways({ tenantId, chainId });
    return handleNatsResponse(response, 'Failed to get chain payment gateways', HttpStatus.INTERNAL_SERVER_ERROR);
  }
}
