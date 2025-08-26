import { 
  Controller, 
  Get, 
  Post, 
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
import { 
  ApiTags, 
  ApiOperation, 
  ApiResponse, 
  ApiQuery, 
  ApiParam, 
  ApiBearerAuth 
} from '@nestjs/swagger';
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
  MarkInvoiceAsPaidQueryDto
} from './dto/financial-query.dto';
import {
  CreateInvoiceResponseDto,
  InvoiceListResponseDto,
  FinancialStatsResponseDto,
  InvoiceResponseDto,
  UpdateInvoiceResponseDto,
  DeleteInvoiceResponseDto,
  PayInvoiceResponseDto,
  CreateServiceResponseDto,
  ServiceListResponseDto,
  ServiceCategoriesResponseDto,
  ServiceStatsResponseDto,
  ServiceDashboardResponseDto,
  AdditionalServiceResponseDto,
  CreateServiceBookingResponseDto,
  ServiceBookingListResponseDto,
  ServiceBookingResponseDto
} from './dto/financial-response.dto';
import {
  CreateInvoiceDto,
  UpdateInvoiceDto,
  CreateServiceDto,
  UpdateServiceDto,
  CreateServiceBookingDto,
  UpdateServiceBookingDto
} from './dto/financial-request.dto';

@ApiTags('Financial')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('financial')
export class FinancialController {
  constructor(private readonly financialService: FinancialService) {}

  private getTenantAndHotelId(req: any, queryOrBody: any): { tenantId: string, hotelId: string } {
    const tenantId = queryOrBody.tenantId || req.user?.tenantId;
    const hotelId = queryOrBody.hotelId || req.user?.hotelId;
    return { tenantId, hotelId };
  }

  // Invoice endpoints
  @Post('invoices')
  @ApiOperation({ summary: 'Create a new invoice' })
  @ApiResponse({ status: 201, description: 'Invoice created successfully', type: CreateInvoiceResponseDto })
  @Resource(CasbinResource.INVOICE)
  @Action(CasbinAction.CREATE)
  createInvoice(@Body() invoiceData: CreateInvoiceDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, invoiceData);
    return this.financialService.createInvoice({ ...invoiceData, tenantId, hotelId });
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
  getInvoices(@Query() query: GetInvoicesQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.financialService.getInvoices({ ...query, tenantId, hotelId });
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
  getFinancialStats(@Query() query: GetFinancialStatsQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.financialService.getFinancialStats({ ...query, tenantId, hotelId });
  }

  @Get('invoices/:id')
  @ApiOperation({ summary: 'Get an invoice by ID' })
  @ApiParam({ name: 'id', description: 'Invoice ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 200, description: 'Invoice details', type: InvoiceResponseDto })
  @Resource(CasbinResource.INVOICE)
  @Action(CasbinAction.READ)
  getInvoice(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: BaseFinancialQueryDto,
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.financialService.getInvoice(id, { ...query, tenantId, hotelId });
  }

  @Patch('invoices/:id')
  @ApiOperation({ summary: 'Update an invoice' })
  @ApiParam({ name: 'id', description: 'Invoice ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 200, description: 'Invoice updated successfully', type: UpdateInvoiceResponseDto })
  @Resource(CasbinResource.INVOICE)
  @Action(CasbinAction.UPDATE)
  updateInvoice(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() invoiceData: UpdateInvoiceDto,
    @Query() query: BaseFinancialQueryDto,
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, { ...query, ...invoiceData });
    return this.financialService.updateInvoice(id, invoiceData, { ...query, tenantId, hotelId });
  }

  @Delete('invoices/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an invoice' })
  @ApiParam({ name: 'id', description: 'Invoice ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 204, description: 'Invoice deleted successfully', type: DeleteInvoiceResponseDto })
  @Resource(CasbinResource.INVOICE)
  @Action(CasbinAction.DELETE)
  deleteInvoice(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: BaseFinancialQueryDto,
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.financialService.deleteInvoice(id, { ...query, tenantId, hotelId });
  }

  @Post('invoices/:id/mark-paid')
  @ApiOperation({ summary: 'Mark invoice as paid' })
  @ApiParam({ name: 'id', description: 'Invoice ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 200, description: 'Invoice marked as paid', type: PayInvoiceResponseDto })
  @Resource(CasbinResource.INVOICE)
  @Action(CasbinAction.UPDATE)
  markInvoiceAsPaid(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('paidAmount') paidAmount: number,
    @Query() query: BaseFinancialQueryDto,
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.financialService.markInvoiceAsPaid(id, paidAmount, { ...query, tenantId, hotelId });
  }

  // Additional services endpoints
  @Post('additional-services')
  @ApiOperation({ summary: 'Create a new additional service' })
  @ApiResponse({ status: 201, description: 'Service created successfully', type: CreateServiceResponseDto })
  @Resource(CasbinResource.ADDITIONAL_SERVICE)
  @Action(CasbinAction.CREATE)
  createAdditionalService(@Body() serviceData: CreateServiceDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, serviceData);
    return this.financialService.createAdditionalService({ ...serviceData, tenantId, hotelId });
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
  getAdditionalServices(@Query() query: BaseFinancialQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.financialService.getAdditionalServices({ ...query, tenantId, hotelId });
  }

  @Get('additional-services/categories')
  @ApiOperation({ summary: 'Get all service categories' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 200, description: 'List of service categories', type: ServiceCategoriesResponseDto })
  @Resource(CasbinResource.ADDITIONAL_SERVICE)
  @Action(CasbinAction.READ)
  getServiceCategories(@Query() query: BaseFinancialQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.financialService.getServiceCategories({ tenantId });
  }

  @Get('additional-services/stats')
  @ApiOperation({ summary: 'Get additional services statistics' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 200, description: 'Additional services statistics', type: ServiceStatsResponseDto })
  @Resource(CasbinResource.ADDITIONAL_SERVICE)
  @Action(CasbinAction.READ)
  getAdditionalServicesStats(@Query() query: GetAdditionalServicesStatsQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.financialService.getAdditionalServicesStats({ tenantId, hotelId });
  }

  @Get('additional-services/dashboard')
  @ApiOperation({ summary: 'Get additional services dashboard data' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 200, description: 'Additional services dashboard data', type: ServiceDashboardResponseDto })
  @Resource(CasbinResource.ADDITIONAL_SERVICE)
  @Action(CasbinAction.READ)
  getAdditionalServicesDashboard(@Query() query: GetAdditionalServicesDashboardQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.financialService.getAdditionalServicesDashboard({ tenantId, hotelId });
  }

  @Get('additional-services/:id')
  @ApiOperation({ summary: 'Get an additional service by ID' })
  @ApiParam({ name: 'id', description: 'Service ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 200, description: 'Service details', type: AdditionalServiceResponseDto })
  @Resource(CasbinResource.ADDITIONAL_SERVICE)
  @Action(CasbinAction.READ)
  getAdditionalService(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: BaseFinancialQueryDto,
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.financialService.getAdditionalService(id, { ...query, tenantId, hotelId });
  }

  @Patch('additional-services/:id')
  @ApiOperation({ summary: 'Update an additional service' })
  @ApiParam({ name: 'id', description: 'Service ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 200, description: 'Service updated successfully', type: AdditionalServiceResponseDto })
  @Resource(CasbinResource.ADDITIONAL_SERVICE)
  @Action(CasbinAction.UPDATE)
  updateAdditionalService(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() serviceData: UpdateServiceDto,
    @Query() query: BaseFinancialQueryDto,
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, { ...query, ...serviceData });
    return this.financialService.updateAdditionalService(id, serviceData, { ...query, tenantId, hotelId });
  }

  @Delete('additional-services/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an additional service' })
  @ApiParam({ name: 'id', description: 'Service ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 204, description: 'Service deleted successfully', type: DeleteInvoiceResponseDto })
  @Resource(CasbinResource.ADDITIONAL_SERVICE)
  @Action(CasbinAction.DELETE)
  deleteAdditionalService(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: BaseFinancialQueryDto,
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.financialService.deleteAdditionalService(id, { ...query, tenantId, hotelId });
  }

  // Service booking endpoints
  @Post('service-bookings')
  @ApiOperation({ summary: 'Create a new service booking' })
  @ApiResponse({ status: 201, description: 'Service booking created successfully', type: CreateServiceBookingResponseDto })
  @Resource(CasbinResource.ADDITIONAL_SERVICE)
  @Action(CasbinAction.CREATE)
  createServiceBooking(@Body() bookingData: CreateServiceBookingDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, bookingData);
    return this.financialService.createServiceBooking({ ...bookingData, tenantId, hotelId });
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
  @ApiResponse({ status: 200, description: 'List of service bookings', type: ServiceBookingListResponseDto })
  @Resource(CasbinResource.ADDITIONAL_SERVICE)
  @Action(CasbinAction.READ)
  getServiceBookings(@Query() query: GetServiceBookingsQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.financialService.getServiceBookings({ ...query, tenantId, hotelId });
  }

  @Get('service-bookings/:id')
  @ApiOperation({ summary: 'Get a service booking by ID' })
  @ApiParam({ name: 'id', description: 'Booking ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 200, description: 'Service booking details', type: ServiceBookingResponseDto })
  @Resource(CasbinResource.ADDITIONAL_SERVICE)
  @Action(CasbinAction.READ)
  getServiceBooking(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: BaseFinancialQueryDto,
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.financialService.getServiceBooking(id, { ...query, tenantId, hotelId });
  }

  @Patch('service-bookings/:id')
  @ApiOperation({ summary: 'Update a service booking' })
  @ApiParam({ name: 'id', description: 'Booking ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 200, description: 'Service booking updated successfully', type: ServiceBookingResponseDto })
  @Resource(CasbinResource.ADDITIONAL_SERVICE)
  @Action(CasbinAction.UPDATE)
  updateServiceBooking(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() bookingData: UpdateServiceBookingDto,
    @Query() query: BaseFinancialQueryDto,
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, { ...query, ...bookingData });
    return this.financialService.updateServiceBooking(id, bookingData, { ...query, tenantId, hotelId });
  }

  @Delete('service-bookings/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a service booking' })
  @ApiParam({ name: 'id', description: 'Booking ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 204, description: 'Service booking deleted successfully', type: DeleteInvoiceResponseDto })
  @Resource(CasbinResource.ADDITIONAL_SERVICE)
  @Action(CasbinAction.DELETE)
  deleteServiceBooking(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: BaseFinancialQueryDto,
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.financialService.deleteServiceBooking(id, { ...query, tenantId, hotelId });
  }

}