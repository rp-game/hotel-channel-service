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

    // Map DTO to FinancialInvoice format
    const mappedInvoiceData = {
      tenantId,
      hotelId,
      customerId: (invoiceData as CreateFinancialInvoiceDto & { customerId?: string }).customerId,
      bookingId: invoiceData.bookingId,
      invoiceNumber: invoiceData.invoiceNumber,
      amount: invoiceData.totalAmount, // Map totalAmount to amount
      currency: invoiceData.currency || 'VND', // Default currency
      status: invoiceData.status as 'draft' | 'pending' | 'paid' | 'cancelled' | 'overdue',
      issueDate: new Date().toISOString(), // Default to current date
      dueDate: invoiceData.dueDate,
      paidDate: undefined,
      paidAmount: undefined,
      items:
        invoiceData.items?.map((item) => ({
          id: crypto.randomUUID(),
          description: item.description,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          totalPrice: item.totalPrice,
        })) || [],
      taxes: invoiceData.taxAmount
        ? [
            {
              id: crypto.randomUUID(),
              name: 'VAT',
              rate: 10, // Default 10% VAT
              amount: invoiceData.taxAmount,
            },
          ]
        : [],
      discounts: invoiceData.discountAmount
        ? [
            {
              id: crypto.randomUUID(),
              name: 'Discount',
              type: 'fixed' as const,
              value: invoiceData.discountAmount,
              amount: invoiceData.discountAmount,
            },
          ]
        : [],
    };

    const response = await this.financialService.createInvoice(mappedInvoiceData);
    return handleNatsResponse(response, 'Failed to create invoice', HttpStatus.BAD_REQUEST);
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
  @ApiResponse({ status: 200, description: 'List of invoices', type: InvoiceListResponseDto })
  @Resource(CasbinResource.INVOICE)
  @Action(CasbinAction.READ)
  async getInvoices(@Query() query: GetInvoicesQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.financialService.getInvoices({ ...query, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to get invoices', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('invoices/stats')
  @ApiOperation({ summary: 'Get financial statistics' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiQuery({ name: 'dateFrom', required: false, description: 'From date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'dateTo', required: false, description: 'To date (YYYY-MM-DD)' })
  @ApiResponse({ status: 200, description: 'Financial statistics', type: FinancialStatsResponseDto })
  @Resource(CasbinResource.INVOICE)
  @Action(CasbinAction.READ)
  async getFinancialStats(@Query() query: GetFinancialStatsQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.financialService.getFinancialStats({ ...query, tenantId, hotelId });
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
    const updateData = {
      status: status as 'draft' | 'pending' | 'paid' | 'cancelled' | 'overdue',
    };
    const response = await this.financialService.updateInvoice(id, updateData, { ...query, tenantId, hotelId });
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
    const response = await this.financialService.sendInvoice(id, { tenantId, hotelId, email: query.email });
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
    const response = await this.financialService.getInvoicePdf(id, { tenantId, hotelId });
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

    // Map DTO to FinancialInvoice format
    const mappedInvoiceData = {
      tenantId,
      hotelId,
      customerId: (invoiceData as CreateFinancialInvoiceDto & { customerId?: string }).customerId,
      bookingId: invoiceData.bookingId,
      invoiceNumber: invoiceData.invoiceNumber,
      amount: invoiceData.totalAmount,
      currency: invoiceData.currency || 'VND',
      status: invoiceData.status as 'draft' | 'pending' | 'paid' | 'cancelled' | 'overdue',
      issueDate: new Date().toISOString(),
      dueDate: invoiceData.dueDate,
      paidDate: undefined,
      paidAmount: undefined,
      items:
        invoiceData.items?.map((item) => ({
          id: crypto.randomUUID(),
          description: item.description,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          totalPrice: item.totalPrice,
        })) || [],
      taxes: invoiceData.taxAmount
        ? [
            {
              id: crypto.randomUUID(),
              name: 'VAT',
              rate: 10,
              amount: invoiceData.taxAmount,
            },
          ]
        : [],
      discounts: invoiceData.discountAmount
        ? [
            {
              id: crypto.randomUUID(),
              name: 'Discount',
              type: 'fixed' as const,
              value: invoiceData.discountAmount,
              amount: invoiceData.discountAmount,
            },
          ]
        : [],
    };

    const response = await this.financialService.createInvoice(mappedInvoiceData);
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

    // Map category from DTO enum to ServiceCategory enum
    const categoryMapping: Record<string, string> = {
      spa: 'SPA_WELLNESS',
      restaurant: 'FOOD_BEVERAGE',
      transport: 'TRANSPORTATION',
      laundry: 'LAUNDRY_CLEANING',
      tour: 'ENTERTAINMENT',
      other: 'OTHER',
    };

    // Map DTO to AdditionalService format
    const mappedServiceData = {
      tenantId,
      hotelId,
      name: serviceData.serviceName, // Map serviceName to name
      description: serviceData.description,
      category: categoryMapping[serviceData.category] as
        | 'ROOM_SERVICE'
        | 'SPA_WELLNESS'
        | 'TRANSPORTATION'
        | 'FOOD_BEVERAGE'
        | 'LAUNDRY_CLEANING'
        | 'BUSINESS_SERVICES'
        | 'ENTERTAINMENT'
        | 'CONCIERGE'
        | 'PET_SERVICES'
        | 'OTHER',
      price: serviceData.basePrice, // Map basePrice to price
      currency: 'VND', // Default currency
      duration: serviceData.durationMinutes,
      isActive: serviceData.isActive ?? true,
      availableHours: undefined, // DTO doesn't have this field
    };

    const response = await this.financialService.createAdditionalService(mappedServiceData);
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
  async getAdditionalServices(@Query() query: BaseFinancialQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.financialService.getAdditionalServices({ ...query, tenantId, hotelId });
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
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.financialService.getServiceCategories({ tenantId });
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
    const response = await this.financialService.getAdditionalServicesStats({ tenantId, hotelId });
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
    const response = await this.financialService.getAdditionalServicesDashboard({ tenantId, hotelId });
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
    const response = await this.financialService.getAdditionalService(id, { ...query, tenantId, hotelId });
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

    // Map category from DTO enum to ServiceCategory enum if provided
    const categoryMapping: Record<string, string> = {
      spa: 'SPA_WELLNESS',
      restaurant: 'FOOD_BEVERAGE',
      transport: 'TRANSPORTATION',
      laundry: 'LAUNDRY_CLEANING',
      tour: 'ENTERTAINMENT',
      other: 'OTHER',
    };

    // Map DTO fields to service format
    const mappedUpdateData = {
      tenantId: serviceData.tenantId,
      description: serviceData.description,
      isActive: serviceData.isActive,
      features: serviceData.features,
      advanceBookingHours: serviceData.advanceBookingHours,
      updatedBy: serviceData.updatedBy,
      ...(serviceData.serviceName && { name: serviceData.serviceName }), // Map serviceName to name if provided
      ...(serviceData.basePrice !== undefined && { price: serviceData.basePrice }), // Map basePrice to price if provided
      ...(serviceData.category && {
        category: categoryMapping[serviceData.category] as
          | 'ROOM_SERVICE'
          | 'SPA_WELLNESS'
          | 'TRANSPORTATION'
          | 'FOOD_BEVERAGE'
          | 'LAUNDRY_CLEANING'
          | 'BUSINESS_SERVICES'
          | 'ENTERTAINMENT'
          | 'CONCIERGE'
          | 'PET_SERVICES'
          | 'OTHER',
      }), // Map category to enum
      ...(serviceData.durationMinutes !== undefined && { duration: serviceData.durationMinutes }),
    };

    const response = await this.financialService.updateAdditionalService(id, mappedUpdateData, {
      ...query,
      tenantId,
      hotelId,
    });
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
    const response = await this.financialService.deleteAdditionalService(id, { ...query, tenantId, hotelId });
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

    // Map DTO to ServiceBooking format
    const mappedBookingData = {
      tenantId,
      hotelId,
      serviceId: bookingData.serviceId,
      customerId: bookingData.customerId,
      bookingId: bookingData.bookingId,
      quantity: bookingData.participantCount, // Map participantCount to quantity
      unitPrice: bookingData.totalPrice || 0, // Map totalPrice to unitPrice
      totalPrice: bookingData.totalPrice || 0, // Required field
      requestedDate: bookingData.serviceDate, // Map serviceDate to requestedDate
      serviceTime: bookingData.serviceTime,
      specialRequests: bookingData.specialRequests,
      status: (bookingData.status as 'pending' | 'confirmed' | 'cancelled' | 'completed') || 'pending', // Cast to proper enum with default
    };

    const response = await this.financialService.createServiceBooking(mappedBookingData);
    return handleNatsResponse(response, 'Failed to create service booking', HttpStatus.BAD_REQUEST);
  }

  @Get('service-bookings')
  @ApiOperation({ summary: 'Get all service bookings for a hotel' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiQuery({ name: 'serviceId', required: false, description: 'Filter by service ID' })
  @ApiQuery({ name: 'customerId', required: false, description: 'Filter by customer ID' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter by booking status' })
  @ApiQuery({ name: 'serviceDateFrom', required: false, description: 'Filter from service date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'serviceDateTo', required: false, description: 'Filter to service date (YYYY-MM-DD)' })
  @ApiResponse({ status: 200, description: 'List of service bookings', type: FinancialServiceBookingListResponseDto })
  @Resource(CasbinResource.ADDITIONAL_SERVICE)
  @Action(CasbinAction.READ)
  async getServiceBookings(@Query() query: GetServiceBookingsQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.financialService.getServiceBookings({ ...query, tenantId, hotelId });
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
    const response = await this.financialService.getServiceBooking(id, { ...query, tenantId, hotelId });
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

    // Map DTO fields to service format
    const mappedUpdateData = {
      tenantId: bookingData.tenantId,
      serviceTime: bookingData.serviceTime,
      specialRequests: bookingData.specialRequests,
      updatedBy: bookingData.updatedBy,
      ...(bookingData.participantCount !== undefined && { quantity: bookingData.participantCount }), // Map participantCount to quantity if provided
      ...(bookingData.totalPrice !== undefined && { unitPrice: bookingData.totalPrice }), // Map totalPrice to unitPrice if provided
      ...(bookingData.serviceDate && { requestedDate: bookingData.serviceDate }), // Map serviceDate to requestedDate if provided
      ...(bookingData.status && { status: bookingData.status as 'pending' | 'confirmed' | 'cancelled' | 'completed' }), // Cast status to enum
    };

    const response = await this.financialService.updateServiceBooking(id, mappedUpdateData, {
      ...query,
      tenantId,
      hotelId,
    });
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
    const response = await this.financialService.deleteServiceBooking(id, { ...query, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to delete service booking', HttpStatus.BAD_REQUEST);
  }
}
