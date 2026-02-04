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
  InvoiceListResponseDto,
  FinancialStatsResponseDto,
  InvoiceResponseDto,
  DeleteInvoiceSuccessDto,
  DeleteInvoiceResponseDto,
  SendInvoiceResponseDto,
  CreateServiceResponseDto,
  ServiceListResponseDto,
  ServiceCategoriesResponseDto,
  FinancialServiceStatsResponseDto,
  ServiceDashboardResponseDto,
  AdditionalServiceResponseDto,
  CreateFinancialServiceBookingResponseDto,
  FinancialServiceBookingListResponseDto,
  ServiceBookingResponseDto,
  DeleteServiceSuccessDto,
  DeleteServiceBookingSuccessDto,
} from './dto/financial-response.dto';
import {
  CreateFinancialInvoiceDto,
  UpdateInvoiceDto,
  CreateServiceDto,
  UpdateServiceDto,
  CreateFinancialServiceBookingDto,
  UpdateServiceBookingDto,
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
  DownloadInvoicePdfNatsRequest as GetInvoicePdfNatsRequest,
  DownloadInvoicePdfNatsResponse as GetInvoicePdfNatsResponse,
  GetPaymentStatsNatsRequest as GetFinancialStatsNatsRequest,
  GetPaymentStatsNatsResponse as GetFinancialStatsNatsResponse,
} from '@hotel/contracts/payment';
// Additional service contracts from financial module
import {
  CreateAdditionalServiceNatsRequest,
  CreateAdditionalServiceNatsResponse,
  GetAdditionalServicesNatsRequest,
  GetAdditionalServicesNatsResponse,
  GetAdditionalServiceNatsRequest,
  GetAdditionalServiceNatsResponse,
  UpdateAdditionalServiceNatsRequest,
  UpdateAdditionalServiceNatsResponse,
  DeleteAdditionalServiceNatsRequest,
  DeleteAdditionalServiceNatsResponse,
  GetAdditionalServiceCategoriesNatsRequest,
  GetAdditionalServiceCategoriesNatsResponse,
  GetAdditionalServiceStatsNatsRequest,
  GetAdditionalServiceStatsNatsResponse,
  GetAdditionalServiceDashboardNatsRequest,
  GetAdditionalServiceDashboardNatsResponse,
  CreateAdditionalServiceBookingNatsRequest,
  CreateAdditionalServiceBookingNatsResponse,
  GetAdditionalServiceBookingsNatsRequest,
  GetAdditionalServiceBookingsNatsResponse,
  GetAdditionalServiceBookingNatsRequest,
  GetAdditionalServiceBookingNatsResponse,
  UpdateAdditionalServiceBookingNatsRequest,
  UpdateAdditionalServiceBookingNatsResponse,
  DeleteAdditionalServiceBookingNatsRequest,
  DeleteAdditionalServiceBookingNatsResponse,
  CancelAdditionalServiceBookingNatsRequest,
  CancelAdditionalServiceBookingNatsResponse,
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
  @Post('invoices')
  @ApiOperation({ summary: 'Create a new invoice' })
  @ApiResponse({ status: 201, description: 'Invoice created successfully', type: InvoiceResponseDto })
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
  @ApiResponse({ status: 200, description: 'List of invoices', type: InvoiceListResponseDto })
  @Resource(CasbinResource.INVOICE)
  @Action(CasbinAction.READ)
  async getInvoices(@Query() query: GetInvoicesQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const invoicesRequest: GetInvoicesNatsRequest = {
      tenantId,
      hotelId,
      status: query.status as string | undefined,
      customerId: (query as any).customerId,
      page: query.page,
      limit: query.limit,
    };
    const response = await this.financialService.getInvoices(invoicesRequest);
    return handleNatsResponse(response, 'Failed to get invoices', HttpStatus.INTERNAL_SERVER_ERROR);
  }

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

  @Get('invoices/:id')
  @ApiOperation({ summary: 'Get an invoice by ID' })
  @ApiParam({ name: 'id', description: 'Invoice ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 200, description: 'Invoice details', type: InvoiceResponseDto })
  @Resource(CasbinResource.INVOICE)
  @Action(CasbinAction.READ)
  async getInvoice(@Param('id', ParseUUIDPipe) id: string, @Query() query: BaseFinancialQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.financialService.getInvoice(id, { ...query, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to get invoice', HttpStatus.NOT_FOUND);
  }

  @Patch('invoices/:id')
  @ApiOperation({ summary: 'Update an invoice' })
  @ApiParam({ name: 'id', description: 'Invoice ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 200, description: 'Invoice updated successfully', type: InvoiceResponseDto })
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

  @Put('invoices/:id/status')
  @ApiOperation({ summary: 'Update invoice status' })
  @ApiParam({ name: 'id', description: 'Invoice ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 200, description: 'Invoice status updated successfully', type: InvoiceResponseDto })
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

  @Post('invoices/:id/mark-paid')
  @ApiOperation({ summary: 'Mark invoice as paid' })
  @ApiParam({ name: 'id', description: 'Invoice ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 200, description: 'Invoice marked as paid', type: InvoiceResponseDto })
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

  @Post('invoices/:id/send')
  @ApiOperation({ summary: 'Send invoice via email' })
  @ApiParam({ name: 'id', description: 'Invoice ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiQuery({ name: 'email', required: false, description: 'Email address to send to (optional, uses guest email if not provided)' })
  @ApiResponse({ status: 200, description: 'Invoice sent successfully', type: SendInvoiceResponseDto })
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

  @Post('invoices/manual')
  @ApiOperation({ summary: 'Create a manual invoice' })
  @ApiResponse({ status: 201, description: 'Manual invoice created successfully', type: InvoiceResponseDto })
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
  @Post('additional-services')
  @ApiOperation({ summary: 'Create a new additional service' })
  @ApiResponse({ status: 201, description: 'Service created successfully', type: CreateServiceResponseDto })
  @Resource(CasbinResource.ADDITIONAL_SERVICE)
  @Action(CasbinAction.CREATE)
  async createAdditionalService(@Body() serviceData: CreateServiceDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, serviceData);

    // Map category from DTO enum to AdditionalServiceCategory enum
    const categoryMapping: Record<string, string> = {
      spa: 'SPA_WELLNESS',
      restaurant: 'FOOD_BEVERAGE',
      transport: 'TRANSPORTATION',
      laundry: 'LAUNDRY_CLEANING',
      tour: 'ENTERTAINMENT',
      other: 'OTHER',
    };

    // Map DTO to CreateAdditionalServiceNatsRequest
    const serviceRequest: CreateAdditionalServiceNatsRequest = {
      tenantId,
      hotelId,
      name: serviceData.serviceName,
      description: serviceData.description,
      category: categoryMapping[serviceData.category] as any,
      price: serviceData.basePrice,
      currency: 'VND',
      duration: serviceData.durationMinutes,
      isActive: serviceData.isActive ?? true,
    };

    const response = await this.financialService.createAdditionalService(serviceRequest);
    return handleNatsResponse(response, 'Failed to create additional service', HttpStatus.BAD_REQUEST);
  }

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
    const servicesRequest: GetAdditionalServicesNatsRequest = {
      tenantId,
      hotelId,
      category: query.category as any,
      isActive: query.isActive,
      page: query.page,
      limit: query.limit,
    };
    const response = await this.financialService.getAdditionalServices(servicesRequest);
    return handleNatsResponse(response, 'Failed to get additional services', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('additional-services/categories')
  @ApiOperation({ summary: 'Get all service categories' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 200, description: 'List of service categories', type: ServiceCategoriesResponseDto })
  @Resource(CasbinResource.ADDITIONAL_SERVICE)
  @Action(CasbinAction.READ)
  async getServiceCategories(@Query() query: BaseFinancialQueryDto, @Req() req: any) {
    const { tenantId } = this.getTenantAndHotelId(req, query);
    const categoriesRequest: GetAdditionalServiceCategoriesNatsRequest = {
      tenantId,
    };
    const response = await this.financialService.getServiceCategories(categoriesRequest);
    return handleNatsResponse(response, 'Failed to get service categories', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('additional-services/stats')
  @ApiOperation({ summary: 'Get additional services statistics' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 200, description: 'Additional services statistics', type: FinancialServiceStatsResponseDto })
  @Resource(CasbinResource.ADDITIONAL_SERVICE)
  @Action(CasbinAction.READ)
  async getAdditionalServicesStats(@Query() query: GetAdditionalServicesStatsQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const statsRequest: GetAdditionalServiceStatsNatsRequest = {
      tenantId,
      hotelId,
    };
    const response = await this.financialService.getAdditionalServicesStats(statsRequest);
    return handleNatsResponse(response, 'Failed to get additional services stats', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('additional-services/dashboard')
  @ApiOperation({ summary: 'Get additional services dashboard data' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 200, description: 'Additional services dashboard data', type: ServiceDashboardResponseDto })
  @Resource(CasbinResource.ADDITIONAL_SERVICE)
  @Action(CasbinAction.READ)
  async getAdditionalServicesDashboard(@Query() query: GetAdditionalServicesDashboardQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const dashboardRequest: GetAdditionalServiceDashboardNatsRequest = {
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
    const serviceRequest: GetAdditionalServiceNatsRequest = {
      id,
      tenantId,
      hotelId,
    };
    const response = await this.financialService.getAdditionalService(serviceRequest);
    return handleNatsResponse(response, 'Failed to get additional service', HttpStatus.NOT_FOUND);
  }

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
    @Body() serviceData: UpdateServiceDto,
    @Query() query: BaseFinancialQueryDto,
    @Req() req: any,
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, { ...query, ...serviceData });

    // Map category from DTO enum to AdditionalServiceCategory enum if provided
    const categoryMapping: Record<string, string> = {
      spa: 'SPA_WELLNESS',
      restaurant: 'FOOD_BEVERAGE',
      transport: 'TRANSPORTATION',
      laundry: 'LAUNDRY_CLEANING',
      tour: 'ENTERTAINMENT',
      other: 'OTHER',
    };

    // Map DTO fields to UpdateAdditionalServiceNatsRequest format
    const updateServiceRequest: UpdateAdditionalServiceNatsRequest = {
      id,
      tenantId,
      hotelId,
      ...(serviceData.serviceName && { name: serviceData.serviceName }),
      ...(serviceData.description && { description: serviceData.description }),
      ...(serviceData.category && { category: categoryMapping[serviceData.category] as any }),
      ...(serviceData.basePrice !== undefined && { price: serviceData.basePrice }),
      ...(serviceData.durationMinutes !== undefined && { duration: serviceData.durationMinutes }),
      ...(serviceData.isActive !== undefined && { isActive: serviceData.isActive }),
    };

    const response = await this.financialService.updateAdditionalService(updateServiceRequest);
    return handleNatsResponse(response, 'Failed to update additional service', HttpStatus.BAD_REQUEST);
  }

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
    const deleteServiceRequest: DeleteAdditionalServiceNatsRequest = {
      id,
      tenantId,
      hotelId,
    };
    const response = await this.financialService.deleteAdditionalService(deleteServiceRequest);
    return handleNatsResponse(response, 'Failed to delete additional service', HttpStatus.BAD_REQUEST);
  }

  // Service booking endpoints
  @Post('service-bookings')
  @ApiOperation({ summary: 'Create a new service booking' })
  @ApiResponse({
    status: 201,
    description: 'Service booking created successfully',
    type: CreateFinancialServiceBookingResponseDto,
  })
  @Resource(CasbinResource.ADDITIONAL_SERVICE)
  @Action(CasbinAction.CREATE)
  async createServiceBooking(@Body() bookingData: CreateFinancialServiceBookingDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, bookingData);

    // Map DTO to CreateAdditionalServiceBookingNatsRequest format
    const bookingRequest: CreateAdditionalServiceBookingNatsRequest = {
      tenantId,
      hotelId,
      serviceId: bookingData.serviceId,
      customerId: bookingData.customerId,
      bookingId: bookingData.bookingId,
      quantity: bookingData.participantCount,
      unitPrice: bookingData.totalPrice || 0,
      totalPrice: bookingData.totalPrice || 0,
      requestedDate: bookingData.serviceDate,
      serviceTime: bookingData.serviceTime,
      specialRequests: bookingData.specialRequests,
      status: (bookingData.status as 'pending' | 'confirmed' | 'cancelled' | 'completed') || 'pending',
    };

    const response = await this.financialService.createServiceBooking(bookingRequest);
    return handleNatsResponse(response, 'Failed to create service booking', HttpStatus.BAD_REQUEST);
  }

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
    const bookingsRequest: GetAdditionalServiceBookingsNatsRequest = {
      tenantId,
      hotelId,
      serviceId: query.serviceId,
      status: query.status as 'pending' | 'confirmed' | 'completed' | 'cancelled' | undefined,
      serviceDateFrom: query.startDate,
      serviceDateTo: query.endDate,
      page: query.page,
      limit: query.limit,
    };
    const response = await this.financialService.getServiceBookings(bookingsRequest);
    return handleNatsResponse(response, 'Failed to get service bookings', HttpStatus.INTERNAL_SERVER_ERROR);
  }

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
    const bookingRequest: GetAdditionalServiceBookingNatsRequest = {
      id,
      tenantId,
      hotelId,
    };
    const response = await this.financialService.getServiceBooking(bookingRequest);
    return handleNatsResponse(response, 'Failed to get service booking', HttpStatus.NOT_FOUND);
  }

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
    @Body() bookingData: UpdateServiceBookingDto,
    @Query() query: BaseFinancialQueryDto,
    @Req() req: any,
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, { ...query, ...bookingData });

    // Map DTO fields to UpdateAdditionalServiceBookingNatsRequest format
    const updateBookingRequest: UpdateAdditionalServiceBookingNatsRequest = {
      id,
      tenantId,
      hotelId,
      ...(bookingData.participantCount !== undefined && { quantity: bookingData.participantCount }),
      ...(bookingData.totalPrice !== undefined && { unitPrice: bookingData.totalPrice, totalPrice: bookingData.totalPrice }),
      ...(bookingData.serviceDate && { requestedDate: bookingData.serviceDate }),
      ...(bookingData.serviceTime && { serviceTime: bookingData.serviceTime }),
      ...(bookingData.specialRequests && { specialRequests: bookingData.specialRequests }),
      ...(bookingData.status && { status: bookingData.status as 'pending' | 'confirmed' | 'cancelled' | 'completed' }),
    };

    const response = await this.financialService.updateServiceBooking(updateBookingRequest);
    return handleNatsResponse(response, 'Failed to update service booking', HttpStatus.BAD_REQUEST);
  }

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
    const deleteBookingRequest: DeleteAdditionalServiceBookingNatsRequest = {
      id,
      tenantId,
      hotelId,
    };
    const response = await this.financialService.deleteServiceBooking(deleteBookingRequest);
    return handleNatsResponse(response, 'Failed to delete service booking', HttpStatus.BAD_REQUEST);
  }
}
