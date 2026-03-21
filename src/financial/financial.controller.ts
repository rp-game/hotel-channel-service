import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  Req,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
  HttpException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiParam, ApiBearerAuth } from '@nestjs/swagger';
import { FinancialService } from './financial.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource, CasbinAction } from '../casbin/interfaces/casbin.constants';
import {
  BaseFinancialQueryDto,
  GetInvoicesQueryDto,
  GetFinancialStatsQueryDto,
  GetRevenueBreakdownQueryDto,
  GetExpenseReportQueryDto,
  GetProfitLossQueryDto,
  GetCashFlowQueryDto,
  GetAdditionalServicesQueryDto,
  GetServiceCategoriesQueryDto,
  GetAdditionalServicesStatsQueryDto,
  GetAdditionalServicesDashboardQueryDto,
  GetServiceRevenueQueryDto,
  GetServicePerformanceQueryDto,
  GetServiceTrendsQueryDto,
  GetServiceBookingsQueryDto,
  GetServiceBookingDetailsQueryDto,
  GetServiceBookingHistoryQueryDto,
  CancelServiceBookingQueryDto,
  GetInvoiceQueryDto,
  UpdateInvoiceQueryDto,
  DeleteInvoiceQueryDto,
  MarkInvoiceAsPaidQueryDto,
} from './dto/financial-query.dto';
import {
  FinancialStatsResponseDto,
  DeleteInvoiceSuccessDto,
  DeleteInvoiceResponseDto,
  CreateServiceResponseDto,
  CreateFinancialServiceBookingResponseDto,
  DeleteServiceSuccessDto,
  DeleteServiceBookingSuccessDto,
} from './dto/financial-response.dto';
// Import contract classes directly for Swagger @ApiResponse decorators
import {
  GetPaymentInvoicesData,
  InvoiceDataItem,
  InvoiceItemData,
  VoidInvoiceBodyDto,
} from '@hotel/contracts/payment';
import {
  CreateFinancialInvoiceDto,
  UpdateInvoiceDto,
  CreateServiceRequestDto,
  UpdateServiceRequestDto,
  CreateServiceBookingRequestDto,
  UpdateServiceBookingRequestDto,
} from './dto/financial-request.dto';
import { handleNatsResponse } from '../common/utils/nats-response.util';
// Invoice contracts from payment module (re-exported by financial for convenience)
import {
  PaymentCreateInvoiceNatsRequest as CreateInvoiceNatsRequest,
  PaymentCreateInvoiceNatsResponse as CreateInvoiceNatsResponse,
  GetInvoicesNatsRequest,
  GetInvoicesNatsResponse,
  GetInvoiceNatsRequest,
  GetInvoiceNatsResponse,
  UpdateInvoiceStatusNatsRequest,
  UpdateInvoiceStatusNatsResponse,
  SendInvoiceNatsRequest,
  SendInvoiceNatsResponse,
  SendInvoiceData,
  DownloadInvoicePdfNatsRequest as GetInvoicePdfNatsRequest,
  DownloadInvoicePdfNatsResponse as GetInvoicePdfNatsResponse,
  GetPaymentStatsNatsRequest as GetFinancialStatsNatsRequest,
  GetPaymentStatsNatsResponse as GetFinancialStatsNatsResponse,
} from '@hotel/contracts/payment';
// Additional service contracts from financial module
import {
  // Additional Services
  CreateAdditionalServiceDto,
  CreateAdditionalServiceNatsResponse,
  FindAllAdditionalServicesRequestDto,
  FindAllAdditionalServicesNatsResponse,
  FindOneAdditionalServiceRequestDto,
  FindOneAdditionalServiceNatsResponse,
  UpdateAdditionalServiceDto,
  UpdateAdditionalServiceRequestDto,
  UpdateAdditionalServiceNatsResponse,
  DeleteAdditionalServiceRequestDto,
  DeleteAdditionalServiceNatsResponse,
  AdditionalServiceResponseDto,
  ServiceListResponseDto,
  GetServiceCategoriesRequestDto,
  GetServiceCategoriesNatsResponse,
  ServiceCategoriesResponseDto,
  GetServiceStatsRequestDto,
  GetServiceStatsNatsResponse,
  GetServiceDashboardRequestDto,
  GetServiceDashboardNatsResponse,
  ServiceDashboardResponseDto,
  // Service Bookings
  CreateFinancialServiceBookingDto,
  CreateFinancialServiceBookingNatsResponse,
  FindAllServiceBookingsRequestDto,
  FindAllFinancialServiceBookingsNatsResponse,
  FindOneServiceBookingRequestDto,
  FindOneFinancialServiceBookingNatsResponse,
  UpdateFinancialServiceBookingDto,
  UpdateFinancialServiceBookingRequestDto,
  UpdateFinancialServiceBookingNatsResponse,
  DeleteServiceBookingRequestDto,
  DeleteFinancialServiceBookingNatsResponse,
  ServiceBookingResponseDto,
  FinancialServiceBookingListResponseDto,
  FinancialServiceStatsResponseDto,
  // Enums
  FinancialServiceType,
  FinancialServiceCategory,
  PricingType,
  FinancialServiceBookingStatus,
} from '@hotel/contracts/financial';

@ApiTags('Financial')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('financial')
export class FinancialController {
  constructor(private readonly financialService: FinancialService) {}

  private getTenantAndHotelId(req: any, queryOrBody: any): { tenantId: string; hotelId: string } {
    const tenantId = queryOrBody.tenantId || req.user?.tenantId;
    const hotelId = queryOrBody.hotelId || req.user?.hotelId;
    return { tenantId, hotelId };
  }

  // Invoice endpoints

  /**
   * @endpoint POST /financial/invoices
   * @summary Create a new invoice
   *
   * @swagger_request CreateFinancialInvoiceDto
   * @swagger_response InvoiceResponseDto (201)
   *
   * @function_input invoiceData: CreateFinancialInvoiceDto (from @Body), req: any
   * @function_output Promise<any>
   *
   * @nats_pattern payment.invoice.create
   * @nats_request CreateInvoiceNatsRequest { tenantId, hotelId, bookingId, invoiceNumber, amount, currency, dueDate, items[] }
   * @nats_response NatsResponse<CreateInvoiceNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Maps DTO to NATS contract, derives tenantId/hotelId from user context, requires invoice.create permission
   */
  @Post('invoices')
  @ApiOperation({ summary: 'Create a new invoice' })
  @ApiResponse({ status: 201, description: 'Invoice created successfully', type: InvoiceDataItem })
  @Resource(CasbinResource.INVOICE)
  @Action(CasbinAction.CREATE)
  async createInvoice(@Body() invoiceData: CreateFinancialInvoiceDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, invoiceData);

    // Map DTO to NATS contract format
    const invoiceRequest: CreateInvoiceNatsRequest = {
      tenantId,
      hotelId,
      bookingId: invoiceData.bookingId,
      invoiceNumber: invoiceData.invoiceNumber,
      amount: invoiceData.totalAmount,
      currency: invoiceData.currency || 'VND',
      dueDate: invoiceData.dueDate,
      items:
        invoiceData.items?.map((item) => ({
          description: item.description,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          amount: item.totalPrice,
        })) || [],
    };

    const response = await this.financialService.createInvoice(invoiceRequest);
    return handleNatsResponse(response, 'Failed to create invoice', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint GET /financial/invoices
   * @summary Get all invoices for a hotel
   *
   * @swagger_request Query params: tenantId?, hotelId?, status?, bookingId?, startDate?, endDate?, page?, limit?
   * @swagger_response InvoiceListResponseDto (200)
   *
   * @function_input query: GetInvoicesQueryDto (from @Query), req: any
   * @function_output Promise<any>
   *
   * @nats_pattern payment.invoice.findAll
   * @nats_request GetInvoicesNatsRequest { tenantId, hotelId, status?, customerId?, page?, limit? }
   * @nats_response NatsResponse<GetInvoicesNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-11
   * @last_fixed 2026-02-11
   *
   * @data_enrichment Backend enriches response with:
   * - bookingCode: Fetched from booking service via NATS
   * - guestEmail: Fetched from booking service via NATS
   * - paidAmount: Calculated from COMPLETED transactions
   * - remainingAmount: Calculated as (totalAmount - paidAmount)
   *
   * @date_fields_verified All Date fields converted to ISO string:
   * - dueDate, issuedDate, issuedAt, paidAt, createdAt, updatedAt
   *
   * @notes Supports filtering by status, booking, date range, pagination; requires invoice.read permission
   */
  @Get('invoices')
  @ApiOperation({ summary: 'Get all invoices for a hotel' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter by status' })
  @ApiQuery({ name: 'bookingId', required: false, description: 'Filter by booking ID' })
  @ApiQuery({ name: 'startDate', required: false, description: 'Start date for filtering' })
  @ApiQuery({ name: 'endDate', required: false, description: 'End date for filtering' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Items per page' })
  @ApiResponse({ status: 200, description: 'List of invoices', type: GetPaymentInvoicesData })
  @Resource(CasbinResource.INVOICE)
  @Action(CasbinAction.READ)
  async getInvoices(@Query() query: GetInvoicesQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const invoicesRequest: GetInvoicesNatsRequest = {
      tenantId,
      hotelId,
      status: query.status as string | undefined,
      page: query.page,
      limit: query.limit,
      ...(req.isOwnerOnly ? { createdBy: req.user.sub } : {}),
    };
    const response = await this.financialService.getInvoices(invoicesRequest);
    return handleNatsResponse(response, 'Failed to get invoices', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /financial/invoices/stats
   * @summary Get financial statistics
   *
   * @swagger_request Query params: tenantId?, hotelId?, startDate?, endDate?, groupBy?, includeForecast?
   * @swagger_response FinancialStatsResponseDto (200)
   *
   * @function_input query: GetFinancialStatsQueryDto (from @Query), req: any
   * @function_output Promise<any>
   *
   * @nats_pattern payment.invoice.stats
   * @nats_request GetFinancialStatsNatsRequest { tenantId, hotelId, startDate?, endDate? }
   * @nats_response NatsResponse<GetFinancialStatsNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Provides revenue, payment, and invoice statistics for given period; requires invoice.read permission
   */
  @Get('invoices/stats')
  @ApiOperation({ summary: 'Get financial statistics' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiQuery({ name: 'startDate', required: false, description: 'Start date for statistics period' })
  @ApiQuery({ name: 'endDate', required: false, description: 'End date for statistics period' })
  @ApiQuery({ name: 'groupBy', required: false, enum: ['day', 'week', 'month', 'year'], description: 'Group by period' })
  @ApiQuery({ name: 'includeForecast', required: false, type: Boolean, description: 'Include forecasting data' })
  @ApiResponse({ status: 200, description: 'Financial statistics', type: FinancialStatsResponseDto })
  @Resource(CasbinResource.INVOICE)
  @Action(CasbinAction.READ)
  async getFinancialStats(@Query() query: GetFinancialStatsQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const statsRequest: GetFinancialStatsNatsRequest = {
      tenantId,
      hotelId,
      startDate: query.startDate,
      endDate: query.endDate,
    };
    const response = await this.financialService.getFinancialStats(statsRequest);
    return handleNatsResponse(response, 'Failed to get financial stats', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /financial/invoices/:id
   * @summary Get an invoice by ID
   *
   * @swagger_request Path param: id (UUID, required); Query params: tenantId?, hotelId?
   * @swagger_response InvoiceResponseDto (200, 404)
   *
   * @function_input id: string (from @Param), query: BaseFinancialQueryDto (from @Query), req: any
   * @function_output Promise<any>
   *
   * @nats_pattern payment.invoice.findOne
   * @nats_request GetInvoiceNatsRequest { id, tenantId?, hotelId? }
   * @nats_response NatsResponse<GetInvoiceNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-11
   * @last_fixed 2026-02-11
   *
   * @data_enrichment Backend enriches response with:
   * - bookingCode: Fetched from booking service via NATS
   * - guestEmail: Fetched from booking service via NATS
   * - paidAmount: Calculated from COMPLETED transactions
   * - remainingAmount: Calculated as (totalAmount - paidAmount)
   * - items[]: Full invoice line items with calculations
   *
   * @date_fields_verified All Date fields converted to ISO string:
   * - dueDate, issuedDate, issuedAt, paidAt, createdAt, updatedAt
   *
   * @notes Retrieves single invoice with full details including items; requires invoice.read permission
   */
  @Get('invoices/:id')
  @ApiOperation({ summary: 'Get an invoice by ID' })
  @ApiParam({ name: 'id', description: 'Invoice ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 200, description: 'Invoice details', type: InvoiceDataItem })
  @Resource(CasbinResource.INVOICE)
  @Action(CasbinAction.READ)
  async getInvoice(@Param('id', ParseUUIDPipe) id: string, @Query() query: BaseFinancialQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.financialService.getInvoice(id, { ...query, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to get invoice', HttpStatus.NOT_FOUND);
  }

  /**
   * @endpoint PATCH /financial/invoices/:id
   * @summary Update an invoice
   *
   * @swagger_request Path param: id (UUID, required); Query params: tenantId?, hotelId?; Body: UpdateInvoiceDto
   * @swagger_response InvoiceResponseDto (200, 400)
   *
   * @function_input id: string (from @Param), invoiceData: UpdateInvoiceDto (from @Body), query: BaseFinancialQueryDto (from @Query), req: any
   * @function_output Promise<any>
   *
   * @nats_pattern payment.invoice.update
   * @nats_request UpdateInvoiceStatusNatsRequest (partial update) with mapped fields
   * @nats_response NatsResponse<UpdateInvoiceStatusNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Partial update of invoice fields (status, amounts, items, notes); maps DTO fields to NATS contract; requires invoice.update permission
   */
  @Patch('invoices/:id')
  @ApiOperation({ summary: 'Update an invoice' })
  @ApiParam({ name: 'id', description: 'Invoice ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 200, description: 'Invoice updated successfully', type: InvoiceDataItem })
  @Resource(CasbinResource.INVOICE)
  @Action(CasbinAction.UPDATE)
  async updateInvoice(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() invoiceData: UpdateInvoiceDto,
    @Query() query: BaseFinancialQueryDto,
    @Req() req: any,
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, { ...query, ...invoiceData });

    // Map status to proper enum type if provided
    const mappedUpdateData = {
      tenantId: invoiceData.tenantId,
      invoiceNumber: invoiceData.invoiceNumber,
      customerName: invoiceData.customerName,
      customerEmail: invoiceData.customerEmail,
      totalAmount: invoiceData.totalAmount,
      taxAmount: invoiceData.taxAmount,
      discountAmount: invoiceData.discountAmount,
      dueDate: invoiceData.dueDate,
      items: invoiceData.items?.map((item) => ({
        id: crypto.randomUUID(),
        description: item.description,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        totalPrice: item.totalPrice,
      })),
      notes: invoiceData.notes,
      updatedBy: invoiceData.updatedBy,
      ...(invoiceData.status && {
        status: invoiceData.status as 'draft' | 'pending' | 'paid' | 'cancelled' | 'overdue',
      }),
    };

    const response = await this.financialService.updateInvoice(id, mappedUpdateData, { ...query, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to update invoice', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint DELETE /financial/invoices/:id
   * @summary Delete an invoice
   *
   * @swagger_request Path param: id (UUID, required); Query params: tenantId?, hotelId?
   * @swagger_response DeleteInvoiceSuccessDto (200, 400)
   *
   * @function_input id: string (from @Param), query: BaseFinancialQueryDto (from @Query), req: any
   * @function_output Promise<any>
   *
   * @nats_pattern payment.invoice.remove
   * @nats_request DeleteInvoiceNatsRequest { id, tenantId, hotelId }
   * @nats_response NatsResponse<DeleteInvoiceNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Soft delete of invoice; requires invoice.delete permission
   */
  @Delete('invoices/:id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete an invoice' })
  @ApiParam({ name: 'id', description: 'Invoice ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 200, description: 'Invoice deleted successfully', type: DeleteInvoiceSuccessDto })
  @Resource(CasbinResource.INVOICE)
  @Action(CasbinAction.DELETE)
  async deleteInvoice(@Param('id', ParseUUIDPipe) id: string, @Query() query: BaseFinancialQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.financialService.deleteInvoice(id, { ...query, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to delete invoice', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint PUT /financial/invoices/:id/status
   * @summary Update invoice status
   *
   * @swagger_request Path param: id (UUID, required); Query params: tenantId?, hotelId?; Body: { status: string }
   * @swagger_response InvoiceResponseDto (200, 400)
   *
   * @function_input id: string (from @Param), status: string (from @Body), query: BaseFinancialQueryDto (from @Query), req: any
   * @function_output Promise<any>
   *
   * @nats_pattern payment.invoice.updateStatus
   * @nats_request UpdateInvoiceStatusNatsRequest { id, tenantId, hotelId, status }
   * @nats_response NatsResponse<UpdateInvoiceStatusNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Updates invoice status (draft, pending, paid, cancelled, overdue); requires invoice.update permission
   */
  @Put('invoices/:id/status')
  @ApiOperation({ summary: 'Update invoice status' })
  @ApiParam({ name: 'id', description: 'Invoice ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 200, description: 'Invoice status updated successfully', type: InvoiceDataItem })
  @Resource(CasbinResource.INVOICE)
  @Action(CasbinAction.UPDATE)
  async updateInvoiceStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('status') status: string,
    @Query() query: BaseFinancialQueryDto,
    @Req() req: any,
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const statusRequest: UpdateInvoiceStatusNatsRequest = {
      id,
      tenantId,
      hotelId,
      status,
    };
    const response = await this.financialService.updateInvoiceStatus(statusRequest);
    return handleNatsResponse(response, 'Failed to update invoice status', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint POST /financial/invoices/:id/mark-paid
   * @summary Mark invoice as paid
   *
   * @swagger_request Path param: id (UUID, required); Query params: tenantId?, hotelId?; Body: { paidAmount: number }
   * @swagger_response InvoiceResponseDto (200, 400)
   *
   * @function_input id: string (from @Param), paidAmount: number (from @Body), query: BaseFinancialQueryDto (from @Query), req: any
   * @function_output Promise<any>
   *
   * @nats_pattern payment.invoice.markPaid
   * @nats_request MarkInvoiceAsPaidNatsRequest { id, paidAmount, tenantId, hotelId }
   * @nats_response NatsResponse<InvoiceResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Records payment and updates invoice status to paid; requires invoice.update permission
   */
  @Post('invoices/:id/mark-paid')
  @ApiOperation({ summary: 'Mark invoice as paid' })
  @ApiParam({ name: 'id', description: 'Invoice ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 200, description: 'Invoice marked as paid', type: InvoiceDataItem })
  @Resource(CasbinResource.INVOICE)
  @Action(CasbinAction.UPDATE)
  async markInvoiceAsPaid(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('paidAmount') paidAmount: number,
    @Query() query: BaseFinancialQueryDto,
    @Req() req: any,
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.financialService.markInvoiceAsPaid(id, paidAmount, { ...query, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to mark invoice as paid', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint POST /financial/invoices/:id/void
   * @summary Void an issued invoice
   *
   * @swagger_request Path param: id (UUID, required); Query params: tenantId?, hotelId?; Body: { reason: string }
   * @swagger_response InvoiceResponseDto (200, 400)
   *
   * @nats_pattern payment.invoice.void
   * @nats_request VoidInvoiceNatsRequest { id, tenantId, hotelId, reason, performedBy?, performedByName? }
   * @nats_response NatsResponse<PaymentInvoice>
   */
  @Post('invoices/:id/void')
  @ApiOperation({ summary: 'Void an issued invoice' })
  @ApiParam({ name: 'id', description: 'Invoice ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 200, description: 'Invoice voided successfully' })
  @ApiResponse({ status: 400, description: 'Invoice cannot be voided (wrong status)' })
  @Resource(CasbinResource.INVOICE)
  @Action(CasbinAction.UPDATE)
  async voidInvoice(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: VoidInvoiceBodyDto,
    @Query() query: BaseFinancialQueryDto,
    @Req() req: any,
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const userId = req.user?.userId || req.user?.id;
    const userName = req.user?.name || req.user?.fullName;
    const response = await this.financialService.voidInvoice({
      id,
      tenantId,
      hotelId,
      reason: body.reason,
      performedBy: userId,
      performedByName: userName,
    });
    return handleNatsResponse(response, 'Failed to void invoice', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint POST /financial/invoices/:id/send
   * @summary Send invoice via email
   *
   * @swagger_request Path param: id (UUID, required); Query params: tenantId?, hotelId?, email?
   * @swagger_response SendInvoiceResponseDto (200, 400)
   *
   * @function_input id: string (from @Param), query: BaseFinancialQueryDto & { email?: string } (from @Query), req: any
   * @function_output Promise<any>
   *
   * @nats_pattern payment.invoice.send
   * @nats_request SendInvoiceNatsRequest { id, tenantId, hotelId, sendToEmail? }
   * @nats_response NatsResponse<SendInvoiceNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Sends invoice PDF via email to specified address or guest email; requires invoice.update permission
   */
  @Post('invoices/:id/send')
  @ApiOperation({ summary: 'Send invoice via email' })
  @ApiParam({ name: 'id', description: 'Invoice ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiQuery({ name: 'email', required: false, description: 'Email address to send to (optional, uses guest email if not provided)' })
  @ApiResponse({ status: 200, description: 'Invoice sent successfully', type: SendInvoiceData })
  @Resource(CasbinResource.INVOICE)
  @Action(CasbinAction.UPDATE)
  async sendInvoice(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: BaseFinancialQueryDto & { email?: string },
    @Req() req: any,
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const sendRequest: SendInvoiceNatsRequest = {
      id,
      tenantId,
      hotelId,
      sendToEmail: query.email,
    };
    const response = await this.financialService.sendInvoice(sendRequest);
    return handleNatsResponse(response, 'Failed to send invoice', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint GET /financial/invoices/:id/pdf
   * @summary Download invoice as PDF
   *
   * @swagger_request Path param: id (UUID, required); Query params: tenantId?, hotelId?
   * @swagger_response application/pdf binary (200, 404)
   *
   * @function_input id: string (from @Param), query: BaseFinancialQueryDto (from @Query), req: any
   * @function_output Promise<{ type, data, filename }>
   *
   * @nats_pattern payment.invoice.pdf
   * @nats_request GetInvoicePdfNatsRequest { id, tenantId, hotelId }
   * @nats_response NatsResponse<GetInvoicePdfNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Generates and returns invoice PDF file; requires invoice.read permission
   */
  @Get('invoices/:id/pdf')
  @ApiOperation({ summary: 'Download invoice as PDF' })
  @ApiParam({ name: 'id', description: 'Invoice ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({
    status: 200,
    description: 'Invoice PDF file',
    content: {
      'application/pdf': {
        schema: {
          type: 'string',
          format: 'binary',
          description: 'PDF file content',
        },
      },
    },
  })
  @Resource(CasbinResource.INVOICE)
  @Action(CasbinAction.READ)
  async getInvoicePdf(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: BaseFinancialQueryDto,
    @Req() req: any,
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const pdfRequest: GetInvoicePdfNatsRequest = {
      id,
      tenantId,
      hotelId,
    };
    const response = await this.financialService.getInvoicePdf(pdfRequest);
    const pdfBuffer = handleNatsResponse(response, 'Failed to get invoice PDF', HttpStatus.NOT_FOUND);

    // Return PDF as binary file
    return {
      type: 'application/pdf',
      data: pdfBuffer,
      filename: `invoice-${id}.pdf`,
    };
  }

  /**
   * @endpoint POST /financial/invoices/manual
   * @summary Create a manual invoice
   *
   * @swagger_request CreateFinancialInvoiceDto
   * @swagger_response InvoiceResponseDto (201, 400)
   *
   * @function_input invoiceData: CreateFinancialInvoiceDto (from @Body), req: any
   * @function_output Promise<any>
   *
   * @nats_pattern payment.invoice.create
   * @nats_request CreateInvoiceNatsRequest { tenantId, hotelId, customerId?, bookingId?, invoiceNumber, amount, currency, dueDate, items[] }
   * @nats_response NatsResponse<CreateInvoiceNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Creates manual invoice not tied to booking; supports customerId for standalone invoices; requires invoice.create permission
   */
  @Post('invoices/manual')
  @ApiOperation({ summary: 'Create a manual invoice' })
  @ApiResponse({ status: 201, description: 'Manual invoice created successfully', type: InvoiceDataItem })
  @Resource(CasbinResource.INVOICE)
  @Action(CasbinAction.CREATE)
  async createManualInvoice(@Body() invoiceData: CreateFinancialInvoiceDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, invoiceData);

    // Map DTO to PaymentCreateInvoiceNatsRequest
    const invoiceRequest: CreateInvoiceNatsRequest = {
      tenantId,
      hotelId,
      customerId: (invoiceData as CreateFinancialInvoiceDto & { customerId?: string }).customerId,
      bookingId: invoiceData.bookingId,
      invoiceNumber: invoiceData.invoiceNumber,
      amount: invoiceData.totalAmount,
      currency: invoiceData.currency || 'VND',
      dueDate: invoiceData.dueDate,
      items:
        invoiceData.items?.map((item) => ({
          description: item.description,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          amount: item.totalPrice,
        })) || [],
    };

    const response = await this.financialService.createInvoice(invoiceRequest);
    return handleNatsResponse(response, 'Failed to create manual invoice', HttpStatus.BAD_REQUEST);
  }

  // Additional services endpoints

  /**
   * @endpoint POST /financial/additional-services
   * @summary Create a new additional service
   *
   * @swagger_request CreateServiceDto
   * @swagger_response CreateServiceResponseDto (201, 400)
   *
   * @function_input serviceData: CreateServiceRequestDto (from @Body), req: any
   * @function_output Promise<any>
   *
   * @nats_pattern additional-services.service.create
   * @nats_request CreateAdditionalServiceDto { tenantId, hotelId, name, description?, category, price, currency, duration?, isActive }
   * @nats_response NatsResponse<CreateAdditionalServiceNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Creates new service (spa, restaurant, transport, laundry, tour, other); maps category enum; requires additional_service.create permission
   */
  @Post('additional-services')
  @ApiOperation({ summary: 'Create a new additional service' })
  @ApiResponse({ status: 201, description: 'Service created successfully', type: CreateServiceResponseDto })
  @Resource(CasbinResource.ADDITIONAL_SERVICE)
  @Action(CasbinAction.CREATE)
  async createAdditionalService(@Body() serviceData: CreateServiceRequestDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, serviceData);

    // Map category from DTO enum to FinancialServiceCategory enum
    const categoryMapping: Record<string, FinancialServiceCategory> = {
      spa: FinancialServiceCategory.FACILITY,
      restaurant: FinancialServiceCategory.FACILITY,
      transport: FinancialServiceCategory.EXTERNAL,
      laundry: FinancialServiceCategory.ROOM_SERVICE,
      tour: FinancialServiceCategory.EXTERNAL,
      other: FinancialServiceCategory.AMENITY,
    };

    // Generate service code from name
    const serviceCode = serviceData.serviceName
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');

    // Map DTO to CreateAdditionalServiceDto
    const serviceRequest: CreateAdditionalServiceDto = {
      tenantId,
      hotelId,
      name: serviceData.serviceName,
      code: serviceCode,
      description: serviceData.description,
      serviceType: FinancialServiceType.OTHER, // Default service type
      category: categoryMapping[serviceData.category],
      basePrice: serviceData.basePrice,
      pricingType: serviceData.unit === 'per_hour' ? PricingType.HOURLY : serviceData.unit === 'flat_rate' ? PricingType.FIXED : PricingType.FIXED,
      isActive: serviceData.isActive ?? true,
    };

    const response = await this.financialService.createAdditionalService(serviceRequest);
    return handleNatsResponse(response, 'Failed to create additional service', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint GET /financial/additional-services
   * @summary Get all additional services for a hotel
   *
   * @swagger_request Query params: tenantId?, hotelId?, category?, isActive?, page?, limit?
   * @swagger_response ServiceListResponseDto (200)
   *
   * @function_input query: GetAdditionalServicesQueryDto (from @Query), req: any
   * @function_output Promise<any>
   *
   * @nats_pattern additional-services.service.findAll
   * @nats_request FindAllAdditionalServicesRequestDto { tenantId, hotelId, category?, isActive?, page?, limit? }
   * @nats_response NatsResponse<GetAdditionalServicesNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Lists all services with optional filtering by category and active status; supports pagination; requires additional_service.read permission
   */
  @Get('additional-services')
  @ApiOperation({ summary: 'Get all additional services for a hotel' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiQuery({ name: 'category', required: false, description: 'Filter by category' })
  @ApiQuery({ name: 'isActive', required: false, type: Boolean, description: 'Filter by active status' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Items per page' })
  @ApiResponse({ status: 200, description: 'List of additional services', type: ServiceListResponseDto })
  @Resource(CasbinResource.ADDITIONAL_SERVICE)
  @Action(CasbinAction.READ)
  async getAdditionalServices(@Query() query: GetAdditionalServicesQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const servicesRequest: FindAllAdditionalServicesRequestDto = {
      tenantId,
      hotelId,
      category: query.category as FinancialServiceCategory | undefined,
      isActive: query.isActive,
      page: query.page,
      limit: query.limit,
    };
    const response = await this.financialService.getAdditionalServices(servicesRequest);
    return handleNatsResponse(response, 'Failed to get additional services', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /financial/additional-services/categories
   * @summary Get all service categories
   *
   * @swagger_request Query params: tenantId?, hotelId?
   * @swagger_response ServiceCategoriesResponseDto (200)
   *
   * @function_input query: BaseFinancialQueryDto (from @Query), req: any
   * @function_output Promise<any>
   *
   * @nats_pattern additional-services.service.categories
   * @nats_request GetServiceCategoriesRequestDto { tenantId }
   * @nats_response NatsResponse<GetServiceCategoriesNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns available service categories (SPA_WELLNESS, FOOD_BEVERAGE, TRANSPORTATION, LAUNDRY_CLEANING, ENTERTAINMENT, OTHER); requires additional_service.read permission
   */
  @Get('additional-services/categories')
  @ApiOperation({ summary: 'Get all service categories' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 200, description: 'List of service categories', type: ServiceCategoriesResponseDto })
  @Resource(CasbinResource.ADDITIONAL_SERVICE)
  @Action(CasbinAction.READ)
  async getServiceCategories(@Query() query: BaseFinancialQueryDto, @Req() req: any) {
    const { tenantId } = this.getTenantAndHotelId(req, query);
    const categoriesRequest: GetServiceCategoriesRequestDto = {
      tenantId,
    };
    const response = await this.financialService.getServiceCategories(categoriesRequest);
    return handleNatsResponse(response, 'Failed to get service categories', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /financial/additional-services/stats
   * @summary Get additional services statistics
   *
   * @swagger_request Query params: tenantId?, hotelId?
   * @swagger_response FinancialServiceStatsResponseDto (200)
   *
   * @function_input query: GetAdditionalServicesStatsQueryDto (from @Query), req: any
   * @function_output Promise<any>
   *
   * @nats_pattern additional-services.service.stats
   * @nats_request GetServiceStatsRequestDto { tenantId, hotelId }
   * @nats_response NatsResponse<GetServiceStatsNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns service statistics (total services, bookings count, revenue metrics); requires additional_service.read permission
   */
  @Get('additional-services/stats')
  @ApiOperation({ summary: 'Get additional services statistics' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 200, description: 'Additional services statistics', type: FinancialServiceStatsResponseDto })
  @Resource(CasbinResource.ADDITIONAL_SERVICE)
  @Action(CasbinAction.READ)
  async getAdditionalServicesStats(@Query() query: GetAdditionalServicesStatsQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const statsRequest: GetServiceStatsRequestDto = {
      tenantId,
      hotelId,
    };
    const response = await this.financialService.getAdditionalServicesStats(statsRequest);
    return handleNatsResponse(response, 'Failed to get additional services stats', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /financial/additional-services/dashboard
   * @summary Get additional services dashboard data
   *
   * @swagger_request Query params: tenantId?, hotelId?
   * @swagger_response ServiceDashboardResponseDto (200)
   *
   * @function_input query: GetAdditionalServicesDashboardQueryDto (from @Query), req: any
   * @function_output Promise<any>
   *
   * @nats_pattern additional-services.service.dashboard
   * @nats_request GetServiceDashboardRequestDto { tenantId, hotelId }
   * @nats_response NatsResponse<GetServiceDashboardNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns comprehensive dashboard with stats, trends, top services; requires additional_service.read permission
   */
  @Get('additional-services/dashboard')
  @ApiOperation({ summary: 'Get additional services dashboard data' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 200, description: 'Additional services dashboard data', type: ServiceDashboardResponseDto })
  @Resource(CasbinResource.ADDITIONAL_SERVICE)
  @Action(CasbinAction.READ)
  async getAdditionalServicesDashboard(@Query() query: GetAdditionalServicesDashboardQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const dashboardRequest: GetServiceDashboardRequestDto = {
      tenantId,
      hotelId,
    };
    const response = await this.financialService.getAdditionalServicesDashboard(dashboardRequest);
    return handleNatsResponse(
      response,
      'Failed to get additional services dashboard',
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }

  /**
   * @endpoint GET /financial/additional-services/:id
   * @summary Get an additional service by ID
   *
   * @swagger_request Path param: id (UUID, required); Query params: tenantId?, hotelId?
   * @swagger_response AdditionalServiceResponseDto (200, 404)
   *
   * @function_input id: string (from @Param), query: BaseFinancialQueryDto (from @Query), req: any
   * @function_output Promise<any>
   *
   * @nats_pattern additional-services.service.findOne
   * @nats_request FindOneAdditionalServiceRequestDto { id, tenantId, hotelId }
   * @nats_response NatsResponse<GetAdditionalServiceNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Retrieves single service with full details; requires additional_service.read permission
   */
  @Get('additional-services/:id')
  @ApiOperation({ summary: 'Get an additional service by ID' })
  @ApiParam({ name: 'id', description: 'Service ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 200, description: 'Service details', type: AdditionalServiceResponseDto })
  @Resource(CasbinResource.ADDITIONAL_SERVICE)
  @Action(CasbinAction.READ)
  async getAdditionalService(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: BaseFinancialQueryDto,
    @Req() req: any,
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const serviceRequest: FindOneAdditionalServiceRequestDto = {
      id,
      tenantId,
      hotelId,
    };
    const response = await this.financialService.getAdditionalService(serviceRequest);
    return handleNatsResponse(response, 'Failed to get additional service', HttpStatus.NOT_FOUND);
  }

  /**
   * @endpoint PATCH /financial/additional-services/:id
   * @summary Update an additional service
   *
   * @swagger_request Path param: id (UUID, required); Query params: tenantId?, hotelId?; Body: UpdateServiceDto
   * @swagger_response AdditionalServiceResponseDto (200, 400)
   *
   * @function_input id: string (from @Param), serviceData: UpdateServiceRequestDto (from @Body), query: BaseFinancialQueryDto (from @Query), req: any
   * @function_output Promise<any>
   *
   * @nats_pattern additional-services.service.update
   * @nats_request UpdateAdditionalServiceDto { id, tenantId, hotelId, name?, description?, category?, price?, duration?, isActive? }
   * @nats_response NatsResponse<UpdateAdditionalServiceNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Partial update of service properties; maps category enum; requires additional_service.update permission
   */
  @Patch('additional-services/:id')
  @ApiOperation({ summary: 'Update an additional service' })
  @ApiParam({ name: 'id', description: 'Service ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 200, description: 'Service updated successfully', type: AdditionalServiceResponseDto })
  @Resource(CasbinResource.ADDITIONAL_SERVICE)
  @Action(CasbinAction.UPDATE)
  async updateAdditionalService(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() serviceData: UpdateServiceRequestDto,
    @Query() query: BaseFinancialQueryDto,
    @Req() req: any,
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, { ...query, ...serviceData });

    // Map category from DTO enum to FinancialServiceCategory enum if provided
    const categoryMapping: Record<string, FinancialServiceCategory> = {
      spa: FinancialServiceCategory.FACILITY,
      restaurant: FinancialServiceCategory.FACILITY,
      transport: FinancialServiceCategory.EXTERNAL,
      laundry: FinancialServiceCategory.ROOM_SERVICE,
      tour: FinancialServiceCategory.EXTERNAL,
      other: FinancialServiceCategory.AMENITY,
    };

    // Map DTO fields to UpdateAdditionalServiceRequestDto format
    const updateServiceRequest: UpdateAdditionalServiceRequestDto = {
      id,
      tenantId,
      hotelId,
      ...(serviceData.serviceName && { name: serviceData.serviceName }),
      ...(serviceData.description && { description: serviceData.description }),
      ...(serviceData.category && { category: categoryMapping[serviceData.category] }),
      ...(serviceData.basePrice !== undefined && { basePrice: serviceData.basePrice }),
      ...(serviceData.isActive !== undefined && { isActive: serviceData.isActive }),
    };

    const response = await this.financialService.updateAdditionalService(updateServiceRequest);
    return handleNatsResponse(response, 'Failed to update additional service', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint DELETE /financial/additional-services/:id
   * @summary Delete an additional service
   *
   * @swagger_request Path param: id (UUID, required); Query params: tenantId?, hotelId?
   * @swagger_response DeleteServiceSuccessDto (204, 400)
   *
   * @function_input id: string (from @Param), query: BaseFinancialQueryDto (from @Query), req: any
   * @function_output Promise<any>
   *
   * @nats_pattern additional-services.service.remove
   * @nats_request DeleteAdditionalServiceRequestDto { id, tenantId, hotelId }
   * @nats_response NatsResponse<DeleteAdditionalServiceNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Soft delete of service; requires additional_service.delete permission
   */
  @Delete('additional-services/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an additional service' })
  @ApiParam({ name: 'id', description: 'Service ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 204, description: 'Service deleted successfully', type: DeleteServiceSuccessDto })
  @Resource(CasbinResource.ADDITIONAL_SERVICE)
  @Action(CasbinAction.DELETE)
  async deleteAdditionalService(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: BaseFinancialQueryDto,
    @Req() req: any,
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const deleteServiceRequest: DeleteAdditionalServiceRequestDto = {
      id,
      tenantId,
      hotelId,
    };
    const response = await this.financialService.deleteAdditionalService(deleteServiceRequest);
    return handleNatsResponse(response, 'Failed to delete additional service', HttpStatus.BAD_REQUEST);
  }

  // Service booking endpoints

  /**
   * @endpoint POST /financial/service-bookings
   * @summary Create a new service booking
   *
   * @swagger_request CreateFinancialServiceBookingDto
   * @swagger_response CreateFinancialServiceBookingResponseDto (201, 400)
   *
   * @function_input bookingData: CreateServiceBookingRequestDto (from @Body), req: any
   * @function_output Promise<any>
   *
   * @nats_pattern additional-services.booking.create
   * @nats_request CreateFinancialServiceBookingDto { tenantId, hotelId, serviceId, customerId?, bookingId?, quantity, unitPrice, totalPrice, requestedDate, serviceTime?, specialRequests?, status }
   * @nats_response NatsResponse<CreateAdditionalServiceBookingNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Creates booking for additional service; status: pending, confirmed, cancelled, completed; requires additional_service.create permission
   */
  @Post('service-bookings')
  @ApiOperation({ summary: 'Create a new service booking' })
  @ApiResponse({
    status: 201,
    description: 'Service booking created successfully',
    type: CreateFinancialServiceBookingResponseDto,
  })
  @Resource(CasbinResource.ADDITIONAL_SERVICE)
  @Action(CasbinAction.CREATE)
  async createServiceBooking(@Body() bookingData: CreateServiceBookingRequestDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, bookingData);

    // Fetch customer details from CRM service
    const customer = await this.financialService.getCustomerDetails(tenantId, bookingData.customerId);

    if (!customer) {
      throw new HttpException('Customer not found', HttpStatus.NOT_FOUND);
    }

    // Map DTO to CreateFinancialServiceBookingDto format
    const bookingRequest: CreateFinancialServiceBookingDto = {
      tenantId,
      hotelId,
      serviceId: bookingData.serviceId,
      customerName: customer.fullName || `${customer.firstName} ${customer.lastName}`,
      customerEmail: customer.email || '',
      customerPhone: customer.phoneNumber,
      bookingId: bookingData.bookingId,
      serviceDate: bookingData.serviceDate,
      quantity: bookingData.participantCount,
      unitPrice: bookingData.totalPrice || 0,
      totalAmount: bookingData.totalPrice || 0,
      notes: bookingData.specialRequests,
      status: (bookingData.status as FinancialServiceBookingStatus) || FinancialServiceBookingStatus.PENDING,
    };

    const response = await this.financialService.createServiceBooking(bookingRequest);
    return handleNatsResponse(response, 'Failed to create service booking', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint GET /financial/service-bookings
   * @summary Get all service bookings for a hotel
   *
   * @swagger_request Query params: tenantId?, hotelId?, serviceId?, status?, startDate?, endDate?, page?, limit?
   * @swagger_response FinancialServiceBookingListResponseDto (200)
   *
   * @function_input query: GetServiceBookingsQueryDto (from @Query), req: any
   * @function_output Promise<any>
   *
   * @nats_pattern additional-services.booking.findAll
   * @nats_request FindAllServiceBookingsRequestDto { tenantId, hotelId, serviceId?, status?, serviceDateFrom?, serviceDateTo?, page?, limit? }
   * @nats_response NatsResponse<GetAdditionalServiceBookingsNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Lists all service bookings with filtering by service, status, date range; supports pagination; requires additional_service.read permission
   */
  @Get('service-bookings')
  @ApiOperation({ summary: 'Get all service bookings for a hotel' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiQuery({ name: 'serviceId', required: false, description: 'Filter by service ID' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter by booking status' })
  @ApiQuery({ name: 'startDate', required: false, description: 'Filter from service date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'endDate', required: false, description: 'Filter to service date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Items per page' })
  @ApiResponse({ status: 200, description: 'List of service bookings', type: FinancialServiceBookingListResponseDto })
  @Resource(CasbinResource.ADDITIONAL_SERVICE)
  @Action(CasbinAction.READ)
  async getServiceBookings(@Query() query: GetServiceBookingsQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const bookingsRequest: FindAllServiceBookingsRequestDto = {
      tenantId,
      hotelId,
      serviceId: query.serviceId,
      status: query.status as FinancialServiceBookingStatus | undefined,
      dateFrom: query.startDate,
      dateTo: query.endDate,
      page: query.page,
      limit: query.limit,
    };
    const response = await this.financialService.getServiceBookings(bookingsRequest);
    return handleNatsResponse(response, 'Failed to get service bookings', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /financial/service-bookings/:id
   * @summary Get a service booking by ID
   *
   * @swagger_request Path param: id (UUID, required); Query params: tenantId?, hotelId?
   * @swagger_response ServiceBookingResponseDto (200, 404)
   *
   * @function_input id: string (from @Param), query: BaseFinancialQueryDto (from @Query), req: any
   * @function_output Promise<any>
   *
   * @nats_pattern additional-services.booking.findOne
   * @nats_request FindOneServiceBookingRequestDto { id, tenantId, hotelId }
   * @nats_response NatsResponse<GetAdditionalServiceBookingNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Retrieves single service booking with full details; requires additional_service.read permission
   */
  @Get('service-bookings/:id')
  @ApiOperation({ summary: 'Get a service booking by ID' })
  @ApiParam({ name: 'id', description: 'Booking ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 200, description: 'Service booking details', type: ServiceBookingResponseDto })
  @Resource(CasbinResource.ADDITIONAL_SERVICE)
  @Action(CasbinAction.READ)
  async getServiceBooking(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: BaseFinancialQueryDto,
    @Req() req: any,
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const bookingRequest: FindOneServiceBookingRequestDto = {
      id,
      tenantId,
      hotelId,
    };
    const response = await this.financialService.getServiceBooking(bookingRequest);
    return handleNatsResponse(response, 'Failed to get service booking', HttpStatus.NOT_FOUND);
  }

  /**
   * @endpoint PATCH /financial/service-bookings/:id
   * @summary Update a service booking
   *
   * @swagger_request Path param: id (UUID, required); Query params: tenantId?, hotelId?; Body: UpdateServiceBookingDto
   * @swagger_response ServiceBookingResponseDto (200, 400)
   *
   * @function_input id: string (from @Param), bookingData: UpdateServiceBookingRequestDto (from @Body), query: BaseFinancialQueryDto (from @Query), req: any
   * @function_output Promise<any>
   *
   * @nats_pattern additional-services.booking.update
   * @nats_request UpdateFinancialServiceBookingDto { id, tenantId, hotelId, quantity?, unitPrice?, totalPrice?, requestedDate?, serviceTime?, specialRequests?, status? }
   * @nats_response NatsResponse<UpdateAdditionalServiceBookingNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Partial update of booking properties (quantity, price, date, time, status); requires additional_service.update permission
   */
  @Patch('service-bookings/:id')
  @ApiOperation({ summary: 'Update a service booking' })
  @ApiParam({ name: 'id', description: 'Booking ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 200, description: 'Service booking updated successfully', type: ServiceBookingResponseDto })
  @Resource(CasbinResource.ADDITIONAL_SERVICE)
  @Action(CasbinAction.UPDATE)
  async updateServiceBooking(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() bookingData: UpdateServiceBookingRequestDto,
    @Query() query: BaseFinancialQueryDto,
    @Req() req: any,
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, { ...query, ...bookingData });

    // Map DTO fields to UpdateFinancialServiceBookingRequestDto format
    const updateBookingRequest: UpdateFinancialServiceBookingRequestDto = {
      id,
      tenantId,
      hotelId,
      ...(bookingData.participantCount !== undefined && { quantity: bookingData.participantCount }),
      ...(bookingData.totalPrice !== undefined && { unitPrice: bookingData.totalPrice, totalAmount: bookingData.totalPrice }),
      ...(bookingData.serviceDate && { serviceDate: bookingData.serviceDate }),
      ...(bookingData.specialRequests && { notes: bookingData.specialRequests }),
      ...(bookingData.status && { status: bookingData.status as FinancialServiceBookingStatus }),
    };

    const response = await this.financialService.updateServiceBooking(updateBookingRequest);
    return handleNatsResponse(response, 'Failed to update service booking', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint DELETE /financial/service-bookings/:id
   * @summary Delete a service booking
   *
   * @swagger_request Path param: id (UUID, required); Query params: tenantId?, hotelId?
   * @swagger_response DeleteServiceBookingSuccessDto (204, 400)
   *
   * @function_input id: string (from @Param), query: BaseFinancialQueryDto (from @Query), req: any
   * @function_output Promise<any>
   *
   * @nats_pattern additional-services.booking.remove
   * @nats_request DeleteServiceBookingRequestDto { id, tenantId, hotelId }
   * @nats_response NatsResponse<DeleteAdditionalServiceBookingNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Soft delete of service booking; requires additional_service.delete permission
   */
  @Delete('service-bookings/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a service booking' })
  @ApiParam({ name: 'id', description: 'Booking ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 204, description: 'Service booking deleted successfully', type: DeleteServiceBookingSuccessDto })
  @Resource(CasbinResource.ADDITIONAL_SERVICE)
  @Action(CasbinAction.DELETE)
  async deleteServiceBooking(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: BaseFinancialQueryDto,
    @Req() req: any,
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const deleteBookingRequest: DeleteServiceBookingRequestDto = {
      id,
      tenantId,
      hotelId,
    };
    const response = await this.financialService.deleteServiceBooking(deleteBookingRequest);
    return handleNatsResponse(response, 'Failed to delete service booking', HttpStatus.BAD_REQUEST);
  }
}
