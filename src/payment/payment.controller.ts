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
  HttpException,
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
  // PaymentTransactionListResponseDto, // Moved to contracts: GetTransactionsDataNatsResponse
  // RetryTransactionResponseDto, // Moved to contracts: RetryTransactionDataNatsResponse
  // ProcessRefundResponseDto, // Moved to contracts: RefundTransactionDataNatsResponse
  // PaymentStatsResponseDto, // Moved to contracts: PaymentStatsDataNatsResponse
  PaymentGatewayListResponseDto,
  PaymentSettingsResponseDto,
  UpdateSettingsResponseDto,
  OfflinePaymentResponseDto,
  OfflinePaymentListResponseDto,
} from './dto/payment-response.dto';

// Import contracts directly for @ApiResponse (Swagger needs direct import)
import {
  GatewayConfigData,
  TestPaymentGatewayData,
  BulkUpdateGatewayResponseData,
  BulkUpdatePaymentGatewayNatsRequest,
  BulkGatewayUpdateFields,
  // Transaction contracts
  PaymentTransactionNatsResponse,
  GetTransactionsNatsRequest,
  GetTransactionsDataNatsResponse,
  RetryTransactionDataNatsResponse,
  RefundTransactionDataNatsResponse,
  // Stats contracts
  PaymentStatsDataNatsResponse,
  // OnePay contracts
  VerifyOnePayPaymentRequest,
  VerifyOnePayPaymentResponse,
  GetOnePayPaymentStatusData,
  CreateOnePayPaymentRequest,
  CreateOnePayPaymentResponse,
} from '@hotel/contracts/payment/nats';
import {
  ConfirmOfflinePaymentDto,
  RejectOfflinePaymentDto,
} from '@hotel/contracts/payment';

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

  /**
   * @endpoint POST /payment/invoices
   * @summary Create a new invoice
   *
   * @swagger_request CreatePaymentInvoiceDto
   * @swagger_response CreatePaymentInvoiceResponseDto (201)
   *
   * @function_input invoiceData: CreatePaymentInvoiceDto, req: any
   * @function_output Promise<any> (not explicitly typed)
   *
   * @nats_pattern invoice.create
   * @nats_request PaymentCreateInvoiceNatsRequest { ...invoiceData, tenantId, hotelId }
   * @nats_response PaymentCreateInvoiceNatsResponse
   *
   * @contract_match PARTIAL
   * @mismatch_details Function return type not explicitly declared (missing Promise<CreatePaymentInvoiceResponseDto>).
   * @fix_required Add explicit return type
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  // Invoice endpoints
  @Post('invoices')
  @ApiOperation({ summary: 'Create a new invoice' })
  @ApiResponse({ status: 201, description: 'Invoice created successfully', type: CreatePaymentInvoiceResponseDto })
  @Resource(CasbinResource.INVOICE)
  @Action(CasbinAction.CREATE)
  async createInvoice(@Body() invoiceData: CreatePaymentInvoiceDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, invoiceData);
    const response = await this.paymentService.createInvoice({
      ...invoiceData, tenantId, hotelId,
      createdBy: req.user?.sub || req.user?.id,
      createdByName: req.user?.name || req.user?.email,
    });
    return handleNatsResponse(response, 'Failed to create invoice', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint POST /payment/invoices/manual
   * @summary Create a manual invoice for additional services
   *
   * @swagger_request CreateManualInvoiceDto
   * @swagger_response CreateManualInvoiceResponseDto (201)
   *
   * @function_input invoiceData: CreateManualInvoiceDto, req: any
   * @function_output Promise<any>
   *
   * @nats_pattern invoice.createManual
   * @nats_request PaymentCreateManualInvoiceNatsRequest { ...invoiceData, tenantId, hotelId }
   * @nats_response PaymentCreateManualInvoiceNatsResponse
   *
   * @contract_match PARTIAL
   * @mismatch_details Function return type not explicitly declared.
   * @fix_required Add explicit return type
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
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
    const response = await this.paymentService.createManualInvoice({
      ...invoiceData, tenantId, hotelId,
      createdBy: req.user?.sub || req.user?.id,
      createdByName: req.user?.name || req.user?.email,
    });
    return handleNatsResponse(response, 'Failed to create manual invoice', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint GET /payment/invoices
   * @summary Get all invoices for a hotel
   *
   * @swagger_request Query: tenantId?, hotelId?, status?, guestName?, dateFrom?, dateTo?, page?, limit?
   * @swagger_response PaymentInvoiceListResponseDto (200)
   *
   * @function_input query: GetInvoicesQueryDto, req: any
   * @function_output Promise<any>
   *
   * @nats_pattern invoice.findAll
   * @nats_request GetInvoicesNatsRequest { ...query, tenantId, hotelId }
   * @nats_response GetInvoicesNatsResponse
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Complete @ApiQuery decorators for all 8 query params
   */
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
    const response = await this.paymentService.getInvoices({
      ...query, tenantId, hotelId,
      ...(req.isOwnerOnly ? { createdBy: req.user.sub } : {}),
    });
    return handleNatsResponse(response, 'Failed to get invoices', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /payment/invoices/:id
   * @summary Get an invoice by ID
   *
   * @swagger_request Path: id; Query: tenantId?, hotelId?
   * @swagger_response PaymentInvoiceDetailsResponseDto (200)
   *
   * @function_input id: string, query: GetInvoiceQueryDto, req: any
   * @function_output Promise<any>
   *
   * @nats_pattern invoice.findOne
   * @nats_request GetInvoiceNatsRequest { id, tenantId, hotelId }
   * @nats_response GetInvoiceNatsResponse
   *
   * @contract_match PARTIAL
   * @mismatch_details Function return type not explicitly declared.
   * @fix_required Add explicit return type
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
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

  /**
   * @endpoint POST /payment/invoices/:id/send
   * @summary Send invoice via email
   *
   * @swagger_request Path: id; Query: tenantId?, hotelId?, sendToEmail?
   * @swagger_response SendInvoiceResponseDto (200)
   *
   * @function_input id: string, query: SendInvoiceQueryDto, req: any
   * @function_output Promise<any>
   *
   * @nats_pattern invoice.send
   * @nats_request SendInvoiceNatsRequest { id, tenantId, hotelId, sendToEmail? }
   * @nats_response SendInvoiceNatsResponse
   *
   * @contract_match PARTIAL
   * @mismatch_details Function return type not explicitly declared.
   * @fix_required Add explicit return type
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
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

  /**
   * @endpoint GET /payment/invoices/:id/pdf
   * @summary Download invoice as PDF
   *
   * @swagger_request Path: id; Query: tenantId?, hotelId?
   * @swagger_response PDF file (200)
   *
   * @function_input id: string, query: DownloadInvoicePdfQueryDto, req: any
   * @function_output Promise<any>
   *
   * @nats_pattern invoice.pdf
   * @nats_request DownloadInvoicePdfNatsRequest { id, tenantId, hotelId }
   * @nats_response DownloadInvoicePdfNatsResponse
   *
   * @contract_match PARTIAL
   * @mismatch_details Function return type not explicitly declared. No typed response DTO for PDF download.
   * @fix_required Add explicit return type; Consider adding response DTO
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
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

  /**
   * @endpoint PUT /payment/invoices/:id/status
   * @summary Update invoice status
   *
   * @swagger_request Path: id; Body: status (string); Query: tenantId?, hotelId?
   * @swagger_response UpdateInvoiceStatusResponseDto (200)
   *
   * @function_input id: string, status: string, query: GetInvoiceQueryDto, req: any
   * @function_output Promise<any>
   *
   * @nats_pattern invoice.updateStatus
   * @nats_request UpdateInvoiceStatusNatsRequest { id, status, tenantId, hotelId }
   * @nats_response UpdateInvoiceStatusNatsResponse
   *
   * @contract_match PARTIAL
   * @mismatch_details Function return type not explicitly declared. Status cast to specific enum type.
   * @fix_required Add explicit return type
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Status values: 'draft', 'sent', 'paid', 'overdue', 'cancelled'
   */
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

  /**
   * @endpoint GET /payment/transactions
   * @summary Get payment transactions
   *
   * @swagger_request Query: tenantId?, hotelId?, status?, gateway?, dateFrom?, dateTo?, page?, limit?
   * @swagger_response PaymentTransactionListResponseDto (200)
   *
   * @function_input query: GetTransactionsQueryDto, req: any
   * @function_output Promise<any>
   *
   * @nats_pattern transaction.findAll
   * @nats_request GetTransactionsNatsRequest { ...query, tenantId, hotelId }
   * @nats_response GetTransactionsNatsResponse
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Complete @ApiQuery decorators for all 8 query params
   */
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
  @ApiResponse({ status: 200, description: 'List of transactions', type: GetTransactionsDataNatsResponse })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.READ)
  async getTransactions(@Query() query: GetTransactionsQueryDto, @Req() req: any): Promise<GetTransactionsDataNatsResponse> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.paymentService.getTransactions({ ...query, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to get transactions', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint POST /payment/transactions/:id/retry
   * @summary Retry failed payment transaction
   *
   * @swagger_request Path: id; Query: tenantId?, hotelId?
   * @swagger_response RetryTransactionResponseDto (200)
   *
   * @function_input id: string, query: GetTransactionQueryDto, req: any
   * @function_output Promise<any>
   *
   * @nats_pattern transaction.retry
   * @nats_request RetryTransactionNatsRequest { id, tenantId, hotelId }
   * @nats_response RetryTransactionNatsResponse
   *
   * @contract_match PARTIAL
   * @mismatch_details Function return type not explicitly declared.
   * @fix_required Add explicit return type
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Post('transactions/:id/retry')
  @ApiOperation({ summary: 'Retry failed payment transaction' })
  @ApiParam({ name: 'id', description: 'Transaction ID' })
  @ApiResponse({ status: 200, description: 'Transaction retry initiated', type: RetryTransactionDataNatsResponse })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.UPDATE)
  async retryTransaction(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: GetTransactionQueryDto,
    @Req() req: any,
  ): Promise<RetryTransactionDataNatsResponse> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.paymentService.retryTransaction(id, { ...query, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to retry transaction', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint POST /payment/transactions/:id/refund
   * @summary Process payment refund
   *
   * @swagger_request Path: id; Body: RefundTransactionDto { amount, reason? }; Query: tenantId?, hotelId?
   * @swagger_response ProcessRefundResponseDto (200)
   *
   * @function_input id: string, refundData: RefundTransactionDto, query: GetTransactionQueryDto, req: any
   * @function_output Promise<any>
   *
   * @nats_pattern transaction.refund
   * @nats_request RefundTransactionNatsRequest { id, amount: parseFloat(refundData.amount), reason, tenantId, hotelId }
   * @nats_response RefundTransactionNatsResponse
   *
   * @contract_match PARTIAL
   * @mismatch_details Function return type not explicitly declared. Amount parsing (string → float).
   * @fix_required Add explicit return type
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Post('transactions/:id/refund')
  @ApiOperation({ summary: 'Process payment refund' })
  @ApiParam({ name: 'id', description: 'Transaction ID' })
  @ApiBody({ type: RefundTransactionDto })
  @ApiResponse({ status: 200, description: 'Refund processed', type: RefundTransactionDataNatsResponse })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.UPDATE)
  async refundTransaction(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() refundData: RefundTransactionDto,
    @Query() query: GetTransactionQueryDto,
    @Req() req: any,
  ): Promise<RefundTransactionDataNatsResponse> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.paymentService.refundTransaction(
      id,
      { ...refundData, amount: parseFloat(refundData.amount) },
      { ...query, tenantId, hotelId },
    );
    return handleNatsResponse(response, 'Failed to refund transaction', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint GET /payment/stats
   * @summary Get payment statistics
   *
   * @swagger_request Query: tenantId?, hotelId?, dateFrom?, dateTo?
   * @swagger_response PaymentStatsResponseDto (200)
   *
   * @function_input query: GetPaymentStatsQueryDto, req: any
   * @function_output Promise<any>
   *
   * @nats_pattern payment.stats
   * @nats_request GetPaymentStatsNatsRequest { ...query, tenantId, hotelId }
   * @nats_response GetPaymentStatsNatsResponse
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Complete @ApiQuery decorators for all 4 query params
   */
  // Payment statistics
  @Get('stats')
  @ApiOperation({ summary: 'Get payment statistics' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiQuery({ name: 'dateFrom', required: false })
  @ApiQuery({ name: 'dateTo', required: false })
  @ApiResponse({ status: 200, description: 'Payment statistics', type: PaymentStatsDataNatsResponse })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.READ)
  async getPaymentStats(@Query() query: GetPaymentStatsQueryDto, @Req() req: any): Promise<PaymentStatsDataNatsResponse> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.paymentService.getPaymentStats({ ...query, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to get payment stats', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /payment/gateways
   * @summary Get payment gateways with inheritance resolution
   *
   * @swagger_request Query: tenantId?, hotelId?, type?, isActive?
   * @swagger_response PaymentGatewayListResponseDto (200)
   *
   * @function_input query: GetPaymentGatewaysQueryDto, req: any
   * @function_output Promise<any>
   *
   * @nats_pattern gateway.findHotel
   * @nats_request GetPaymentGatewaysNatsRequest { tenantId, hotelId, resolveInheritance: true }
   * @nats_response GetPaymentGatewaysNatsResponse
   *
   * @contract_match PARTIAL
   * @mismatch_details Function return type not explicitly declared. Service only sends tenantId, hotelId, resolveInheritance (ignores query.type, query.isActive).
   * @fix_required Add explicit return type; Pass type/isActive filters to service
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Uses 3-level inheritance resolution: PLATFORM → CHAIN → HOTEL
   */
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

  /**
   * @endpoint GET /payment/gateways/hotel
   * @summary Get hotel-specific payment gateways
   *
   * @swagger_request Query: tenantId?, hotelId?
   * @swagger_response PaymentGatewayListResponseDto (200)
   *
   * @function_input query: GetHotelPaymentGatewaysQueryDto, req: any
   * @function_output Promise<any>
   *
   * @nats_pattern gateway.findHotel
   * @nats_request GetHotelPaymentGatewaysNatsRequest { tenantId, hotelId }
   * @nats_response GetHotelPaymentGatewaysNatsResponse
   *
   * @contract_match PARTIAL
   * @mismatch_details Function return type not explicitly declared.
   * @fix_required Add explicit return type
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Same NATS pattern as getPaymentGateways (gateway.findHotel)
   */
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

  /**
   * @endpoint GET /payment/gateways/chain
   * @summary Get chain-level payment gateways
   *
   * @swagger_request Query: tenantId?, hotelId?, chainId?, type?, isActive?
   * @swagger_response PaymentGatewayListResponseDto (200)
   *
   * @function_input query: GetChainPaymentGatewaysQueryDto, req: any
   * @function_output Promise<any>
   *
   * @nats_pattern gateway.findChain
   * @nats_request GetChainPaymentGatewaysNatsRequest { tenantId, chainId }
   * @nats_response GetChainPaymentGatewaysNatsResponse
   *
   * @contract_match PARTIAL
   * @mismatch_details Function return type not explicitly declared. Service only sends tenantId, chainId (ignores query.type, query.isActive, query.hotelId).
   * @fix_required Add explicit return type; Pass type/isActive filters to service
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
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

  /**
   * @endpoint PUT /payment/gateways/hotel/:hotelId/:gatewayId
   * @summary Update hotel-level payment gateway configuration
   *
   * @swagger_request Path: hotelId, gatewayId; Body: UpdateGatewayDto
   * @swagger_response GatewayConfigData (200)
   *
   * @function_input hotelId: string, gatewayId: string, gatewayData: UpdateGatewayDto, req: any
   * @function_output Promise<GatewayConfigData>
   *
   * @nats_pattern gateway.update
   * @nats_request UpdateGatewayPayload { id: gatewayId, tenantId, hotelId, isActive, merchantId, apiKey, secretKey, fees, configuration }
   * @nats_response NatsResponse<GatewayConfigData>
   *
   * @contract_match YES
   * @mismatch_details FIXED (2026-02-11): Service now properly transforms feeConfiguration to fees structure. Contracts unified - GatewayConfigData class with @ApiProperty used for both NATS and REST. Local DTOs removed.
   * @fix_applied Service payment.service.ts lines 422-432 now sends fees: { percentage, fixedAmount, minimumFee, maximumFee }
   * @deep_verify yes
   * @verified_date 2026-02-11
   * @notes Root-level credentials (merchantId, apiKey, secretKey) extracted from nested configuration object. Fees properly transformed from feeConfiguration.
   */
  @Put('gateways/hotel/:hotelId/:gatewayId')
  @ApiOperation({ summary: 'Update hotel-level payment gateway configuration' })
  @ApiParam({ name: 'hotelId', description: 'Hotel ID' })
  @ApiParam({ name: 'gatewayId', description: 'Gateway ID' })
  @ApiResponse({ status: 200, description: 'Hotel gateway updated successfully', type: GatewayConfigData })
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

  /**
   * @endpoint PUT /payment/gateways/chain/:chainId/:gatewayId
   * @summary Update chain-level payment gateway configuration
   *
   * @swagger_request Path: chainId, gatewayId; Body: UpdateGatewayDto
   * @swagger_response GatewayConfigData (200)
   *
   * @function_input chainId: string, gatewayId: string, gatewayData: UpdateGatewayDto, req: any
   * @function_output Promise<GatewayConfigData>
   *
   * @nats_pattern gateway.update
   * @nats_request UpdateGatewayPayload { id: gatewayId, tenantId, chainId, isActive, merchantId, apiKey, secretKey, fees, configuration }
   * @nats_response NatsResponse<GatewayConfigData>
   *
   * @contract_match YES
   * @mismatch_details FIXED (2026-02-11): Service now properly transforms feeConfiguration to fees structure. Contracts unified - GatewayConfigData class with @ApiProperty used for both NATS and REST. Local DTOs removed.
   * @fix_applied Service payment.service.ts lines 473-483 now sends fees: { percentage, fixedAmount, minimumFee, maximumFee }
   * @deep_verify yes
   * @verified_date 2026-02-11
   * @notes Same NATS pattern as updateHotelPaymentGateway (gateway.update). Fees properly transformed from feeConfiguration.
   */
  @Put('gateways/chain/:chainId/:gatewayId')
  @ApiOperation({ summary: 'Update chain-level payment gateway configuration' })
  @ApiParam({ name: 'chainId', description: 'Chain ID' })
  @ApiParam({ name: 'gatewayId', description: 'Gateway ID' })
  @ApiResponse({ status: 200, description: 'Chain gateway updated successfully', type: GatewayConfigData })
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

  /**
   * @endpoint POST /payment/gateways/:id/test
   * @summary Test payment gateway connection and credentials
   *
   * @swagger_request Path: id; Body: { amount: string, currency: string }
   * @swagger_response TestPaymentGatewayData (200)
   *
   * @function_input id: string, testData: { amount: string, currency: string }, req: any
   * @function_output Promise<TestPaymentGatewayData>
   *
   * @nats_pattern gateway.test
   * @nats_request TestPaymentGatewayNatsRequest { id, amount: parseFloat(testData.amount), currency, tenantId }
   * @nats_response NatsResponse<TestPaymentGatewayData>
   *
   * @contract_match PARTIAL
   * @mismatch_details IMPROVED (2026-02-11): Response type now uses TestPaymentGatewayData class from contracts. Contract unified with @ApiProperty. Amount parsing still needed (string → float). Body type still not a proper DTO.
   * @fix_required Create TestGatewayRequestDto with proper validation; Update handler to accept number directly
   * @deep_verify yes
   * @verified_date 2026-02-11
   * @notes Contract classes now unified - TestPaymentGatewayData used for both NATS and REST responses
   */
  @Post('gateways/:id/test')
  @ApiOperation({ summary: 'Test payment gateway' })
  @ApiParam({ name: 'id', description: 'Gateway ID' })
  @ApiResponse({ status: 200, description: 'Gateway test result', type: TestPaymentGatewayData })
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

  /**
   * @endpoint PUT /payment/gateways/:id
   * @summary Update payment gateway configuration (general - delegates to hotel-level update)
   *
   * @swagger_request Path: id; Body: UpdateGatewayDto
   * @swagger_response GatewayConfigData (200)
   *
   * @function_input id: string, gatewayData: UpdateGatewayDto, req: any
   * @function_output Promise<GatewayConfigData>
   *
   * @nats_pattern gateway.update
   * @nats_request UpdateGatewayPayload (via updateHotelPaymentGateway)
   * @nats_response NatsResponse<GatewayConfigData>
   *
   * @contract_match YES
   * @mismatch_details FIXED (2026-02-11): Response type now uses GatewayConfigData class from contracts. Inherits fixes from updateHotelPaymentGateway.
   * @fix_applied Delegates to updateHotelPaymentGateway which now properly sends fees structure
   * @deep_verify yes
   * @verified_date 2026-02-11
   * @notes Wrapper around updateHotelPaymentGateway - uses hotel-level update as default. Benefits from contract unification.
   */
  @Put('gateways/:id')
  @ApiOperation({ summary: 'Update payment gateway configuration (general)' })
  @ApiParam({ name: 'id', description: 'Gateway ID' })
  @ApiResponse({ status: 200, description: 'Gateway updated successfully', type: GatewayConfigData })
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

  /**
   * @endpoint PUT /payment/gateways/bulk-update
   * @summary Bulk update multiple payment gateways
   *
   * @swagger_request Body: { gatewayIds: string[], updates: BulkGatewayUpdateFields }
   * @swagger_response BulkUpdateGatewayResponseData (200)
   *
   * @function_input bulkUpdateData: any, req: any
   * @function_output Promise<BulkUpdateGatewayResponseData>
   *
   * @nats_pattern gateway.bulk-update
   * @nats_request BulkUpdatePaymentGatewayNatsRequest { tenantId, hotelId, gatewayIds, updates }
   * @nats_response NatsResponse<BulkUpdateGatewayResponseData>
   *
   * @contract_match PARTIAL
   * @mismatch_details IMPROVED (2026-02-11): @ApiBody added with comprehensive schema. Response type now uses BulkUpdateGatewayResponseData class from contracts. Contracts unified with @ApiProperty. Body parameter still uses 'any' type (not ideal but functional).
   * @fix_required Create BulkUpdateGatewaysDto class with proper validation decorators; Replace 'any' type with typed DTO
   * @deep_verify yes
   * @verified_date 2026-02-11
   * @notes Contract classes now unified - BulkUpdateGatewayResponseData used for both NATS and REST. @ApiBody ensures generated client can send request body correctly.
   */
  @Put('gateways/bulk-update')
  @ApiOperation({ summary: 'Bulk update payment gateways' })
  @ApiBody({ type: BulkUpdatePaymentGatewayNatsRequest })
  @ApiResponse({
    status: 200,
    description: 'Gateways updated successfully',
    type: BulkUpdateGatewayResponseData,
  })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.UPDATE)
  async bulkUpdatePaymentGateways(
    @Body() bulkUpdateData: BulkUpdatePaymentGatewayNatsRequest,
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
      updates as BulkGatewayUpdateFields,
    );

    return handleNatsResponse(response, 'Failed to bulk update payment gateways', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint GET /payment/settings - getPaymentSettings
   * @summary Get payment settings for tenant/hotel/chain level
   *
   * @swagger_request Query: GetPaymentSettingsQueryDto { tenantId?, chainId? }
   * @swagger_response PaymentSettingsResponseDto (200)
   *
   * @function_input query: GetPaymentSettingsQueryDto, req: any
   * @function_output Promise<any>
   *
   * @nats_pattern settings.find
   * @nats_request GetPaymentSettingsNatsRequest { tenantId, hotelId, chainId }
   * @nats_response GetPaymentSettingsNatsResponse
   *
   * @contract_match PARTIAL
   * @mismatch_details Function return type not explicitly declared (missing Promise<PaymentSettingsResponseDto>)
   * @fix_required Add explicit return type
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Supports 3-level hierarchy: PLATFORM → CHAIN → HOTEL. Settings inherit and override.
   */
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

  /**
   * @endpoint PUT /payment/settings - updatePaymentSettings
   * @summary Update payment settings at specified level (hotel, chain, or platform)
   *
   * @swagger_request Body: PaymentSettingsRequestDto
   * @swagger_response UpdateSettingsResponseDto (200)
   *
   * @function_input settingsData: PaymentSettingsRequestDto, req: any
   * @function_output Promise<any>
   *
   * @nats_pattern settings.update
   * @nats_request UpdatePaymentSettingsNatsRequest { ...settingsData, tenantId }
   * @nats_response UpdatePaymentSettingsNatsResponse
   *
   * @contract_match PARTIAL
   * @mismatch_details Function return type not explicitly declared (missing Promise<UpdateSettingsResponseDto>)
   * @fix_required Add explicit return type
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Updates can be applied at different levels (hotel, chain, platform) based on request fields
   */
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

  /**
   * @endpoint POST /payment/onepay/create - createOnePayPayment
   * @summary Create OnePay payment link and redirect URL for guest payment
   *
   * @swagger_request Body: { bookingId?, amount, currency?, customerInfo, orderInfo, returnUrl }
   * @swagger_response Inline schema (201) - { success, data: { paymentId, paymentUrl, expiresAt } }
   *
   * @function_input paymentData: any, req: any
   * @function_output Promise<any>
   *
   * @nats_pattern payment.onepay.create
   * @nats_request CreateOnePayPaymentRequest { ...paymentData, tenantId, hotelId, chainId }
   * @nats_response CreateOnePayPaymentNatsResponse
   *
   * @contract_match NO
   * @mismatch_details Body parameter uses 'any' type instead of proper DTO. Function return type not explicitly declared.
   * @fix_required Create CreateOnePayPaymentDto; Add explicit return type
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Generates OnePay payment URL for guest checkout. ChainId from user context. Supports optional bookingId linking.
   */
  @Post('onepay/create')
  @ApiOperation({ summary: 'Create OnePay payment link and get redirect URL' })
  @ApiBody({ type: CreateOnePayPaymentRequest })
  @ApiResponse({ status: 201, description: 'OnePay payment link created', type: CreateOnePayPaymentResponse })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.CREATE)
  async createOnePayPayment(@Body() paymentData: CreateOnePayPaymentRequest, @Req() req: any) {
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

  /**
   * @endpoint POST /payment/onepay/verify - verifyOnePayPayment
   * @summary Verify OnePay payment callback from gateway (validate signature and update status)
   *
   * @swagger_request Body: { paymentId, gatewayParams }
   * @swagger_response Inline schema (200) - { paymentId, status, transactionId, amount, gatewayTransactionId, card, authCode, verifiedAt }
   *
   * @function_input verifyData: any, req: any
   * @function_output Promise<any>
   *
   * @nats_pattern payment.onepay.verify
   * @nats_request VerifyOnePayPaymentRequest { ...verifyData, tenantId, hotelId }
   * @nats_response VerifyOnePayPaymentNatsResponse
   *
   * @contract_match NO
   * @mismatch_details Body parameter uses 'any' type instead of proper DTO. Function return type not explicitly declared.
   * @fix_required Create VerifyOnePayPaymentDto; Add explicit return type
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Validates OnePay VPC callback parameters, verifies signature, updates payment and transaction status
   */
  @Post('onepay/verify')
  @ApiOperation({ summary: 'Verify OnePay payment callback' })
  @ApiBody({ type: VerifyOnePayPaymentRequest })
  @ApiResponse({ status: 200, description: 'Payment verified', type: VerifyOnePayPaymentResponse })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.READ)
  async verifyOnePayPayment(@Body() verifyData: VerifyOnePayPaymentRequest, @Req() req: any) {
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

  /**
   * @endpoint GET /payment/onepay/status/:transactionId - queryOnePayPayment
   * @summary Query OnePay payment status from gateway using OnePay transaction ID
   *
   * @swagger_request Path: transactionId; Query: tenantId?, hotelId?
   * @swagger_response Inline schema (200) - { success, data: { transactionId, status, amount } }
   *
   * @function_input transactionId: string, query: any, req: any
   * @function_output Promise<any>
   *
   * @nats_pattern payment.onepay.query
   * @nats_request QueryOnePayPaymentRequest { transactionId, tenantId, hotelId }
   * @nats_response QueryOnePayPaymentNatsResponse
   *
   * @contract_match NO
   * @mismatch_details Query parameter uses 'any' type instead of proper DTO. Function return type not explicitly declared.
   * @fix_required Create QueryOnePayPaymentQueryDto; Add explicit return type
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Queries OnePay gateway directly using OnePay transaction ID (not internal payment ID)
   */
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

  /**
   * @endpoint POST /payment/onepay/refund/:paymentId - refundOnePayPayment
   * @summary Process refund for OnePay payment (full or partial)
   *
   * @swagger_request Path: paymentId; Body: { transactionId, amount?, reason }
   * @swagger_response Inline schema (200) - { success, data: { refundId, status, amount } }
   *
   * @function_input paymentId: string, refundData: any, query: any, req: any
   * @function_output Promise<any>
   *
   * @nats_pattern payment.onepay.refund
   * @nats_request RefundOnePayPaymentRequest { paymentId, ...refundData, tenantId, hotelId }
   * @nats_response RefundOnePayPaymentNatsResponse
   *
   * @contract_match NO
   * @mismatch_details Body parameter uses 'any' type, Query parameter uses 'any' type. Function return type not explicitly declared.
   * @fix_required Create RefundOnePayPaymentDto; Add explicit return type; Remove unused query parameter or create proper DTO
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Supports partial refunds (amount field). Amount defaults to full refund if not provided.
   */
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

  /**
   * @endpoint GET /payment/onepay/payment/:paymentId/status - getOnePayPaymentStatus
   * @summary Get internal payment status by payment ID (for frontend polling after payment creation)
   *
   * @swagger_request Path: paymentId; Query: any (tenantId?, hotelId?)
   * @swagger_response Inline schema (200) - { success, data: { paymentId, status, amount, currency, bookingId, paidAt, transactionId } }
   *
   * @function_input paymentId: string, query: any, req: any
   * @function_output Promise<any>
   *
   * @nats_pattern payment.onepay.paymentStatus
   * @nats_request GetOnePayPaymentStatusNatsRequest { paymentId, tenantId, hotelId }
   * @nats_response GetOnePayPaymentStatusNatsResponse
   *
   * @contract_match PARTIAL
   * @mismatch_details Query parameter uses 'any' type instead of proper DTO. Function return type not explicitly declared.
   * @fix_required Create GetOnePayPaymentStatusQueryDto; Add explicit return type
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns internal payment record status. Different from queryOnePayPayment which queries OnePay gateway directly.
   */
  @Get('onepay/payment/:paymentId/status')
  @ApiOperation({ summary: 'Get OnePay payment status by ID (for polling)' })
  @ApiParam({ name: 'paymentId', description: 'Payment ID' })
  @ApiResponse({ status: 200, description: 'Payment status retrieved', type: GetOnePayPaymentStatusData })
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

  /**
   * @endpoint GET /payment/onepay/config - getOnePayConfig
   * @summary Get OnePay configuration for hotel (webhook mode, credentials check)
   *
   * @swagger_request Query: any (tenantId?, hotelId?)
   * @swagger_response Inline schema (200) - { success, data: { webhookMode, returnUrl, merchantId, accessKey } }
   *
   * @function_input query: any, req: any
   * @function_output Promise<any>
   *
   * @nats_pattern onepay.config
   * @nats_request GetOnePayConfigNatsRequest { tenantId, hotelId }
   * @nats_response GetOnePayConfigNatsResponse
   *
   * @contract_match PARTIAL
   * @mismatch_details Query parameter uses 'any' type instead of proper DTO. Function return type not explicitly declared.
   * @fix_required Create GetOnePayConfigQueryDto; Add explicit return type
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns OnePay configuration for frontend to detect payment flow (webhook vs redirect). Includes credential validation status.
   */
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

  /**
   * @endpoint POST /payment/offline-payments - createOfflinePayment
   * @summary Record offline payment (cash, bank transfer, etc.) for booking
   *
   * @swagger_request Body: CreateOfflinePaymentDto { bookingId, method, amount, currency, receiptNumber?, referenceNumber?, notes? }
   * @swagger_response OfflinePaymentResponseDto (201)
   *
   * @function_input paymentData: CreateOfflinePaymentDto, req: any
   * @function_output Promise<any>
   *
   * @nats_pattern offline-payment.create
   * @nats_request CreateOfflinePaymentNatsRequest { ...paymentData, tenantId, hotelId }
   * @nats_response CreateOfflinePaymentNatsResponse
   *
   * @contract_match PARTIAL
   * @mismatch_details Function return type not explicitly declared (missing Promise<OfflinePaymentResponseDto>)
   * @fix_required Add explicit return type
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Supports CASH, BANK_TRANSFER, CHECK methods. Creates payment record and updates booking balance.
   */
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
    const receivedByName = req.user?.fullName || req.user?.email;
    const response = await this.paymentService.createOfflinePayment({ ...paymentData, tenantId, hotelId, receivedByName });
    return handleNatsResponse(response, 'Failed to create offline payment', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint GET /payment/offline-payments - getOfflinePayments
   * @summary Get list of offline payments with optional filters (bookingId, status)
   *
   * @swagger_request Query: GetOfflinePaymentsQueryDto { bookingId?, tenantId?, hotelId?, status? }
   * @swagger_response OfflinePaymentListResponseDto (200)
   *
   * @function_input query: GetOfflinePaymentsQueryDto, req: any
   * @function_output Promise<any>
   *
   * @nats_pattern offline-payment.find
   * @nats_request FindOfflinePaymentsNatsRequest { ...query, tenantId, hotelId }
   * @nats_response FindOfflinePaymentsNatsResponse
   *
   * @contract_match PARTIAL
   * @mismatch_details Function return type not explicitly declared (missing Promise<OfflinePaymentListResponseDto>)
   * @fix_required Add explicit return type
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Filters by bookingId or status. Returns paginated list of offline payment records.
   */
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

  /**
   * @endpoint GET /payment/offline-payments/:id - getOfflinePaymentById
   * @summary Get specific offline payment details by payment ID
   *
   * @swagger_request Path: id; Query: GetOfflinePaymentQueryDto { tenantId?, hotelId? }
   * @swagger_response OfflinePaymentResponseDto (200)
   *
   * @function_input id: string (UUID), query: GetOfflinePaymentQueryDto, req: any
   * @function_output Promise<any>
   *
   * @nats_pattern offline-payment.findById
   * @nats_request GetOfflinePaymentByIdNatsRequest { id, tenantId, hotelId }
   * @nats_response GetOfflinePaymentByIdNatsResponse
   *
   * @contract_match PARTIAL
   * @mismatch_details Function return type not explicitly declared (missing Promise<OfflinePaymentResponseDto>)
   * @fix_required Add explicit return type
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes ID validated as UUID via ParseUUIDPipe. Returns 404 if payment not found.
   */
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

  @Post('offline-payments/:id/confirm')
  @ApiOperation({ summary: 'Confirm a pending offline payment (bank transfer)' })
  @ApiParam({ name: 'id', description: 'Offline payment ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiBody({ type: ConfirmOfflinePaymentDto })
  @ApiResponse({ status: 200, description: 'Offline payment confirmed', type: OfflinePaymentResponseDto })
  @ApiResponse({ status: 404, description: 'Offline payment not found' })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.UPDATE)
  async confirmOfflinePayment(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: ConfirmOfflinePaymentDto,
    @Query() query: GetOfflinePaymentQueryDto,
    @Req() req: any,
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.paymentService.confirmOfflinePayment(id, { ...body, tenantId, hotelId });
    return handleNatsResponse(response, 'Offline payment not found', HttpStatus.NOT_FOUND);
  }

  @Post('offline-payments/:id/reject')
  @ApiOperation({ summary: 'Reject a pending offline payment (bank transfer)' })
  @ApiParam({ name: 'id', description: 'Offline payment ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiBody({ type: RejectOfflinePaymentDto })
  @ApiResponse({ status: 200, description: 'Offline payment rejected', type: OfflinePaymentResponseDto })
  @ApiResponse({ status: 404, description: 'Offline payment not found' })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.UPDATE)
  async rejectOfflinePayment(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: RejectOfflinePaymentDto,
    @Query() query: GetOfflinePaymentQueryDto,
    @Req() req: any,
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.paymentService.rejectOfflinePayment(id, { ...body, tenantId, hotelId });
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
    if (!tenantId || !hotelId) {
      throw new HttpException('Hotel ID and tenant ID are required', HttpStatus.BAD_REQUEST);
    }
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
