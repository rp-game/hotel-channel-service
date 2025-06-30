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
  @ApiResponse({ status: 201, description: 'Invoice created successfully' })
  @Resource(CasbinResource.INVOICE)
  @Action(CasbinAction.CREATE)
  createInvoice(@Body() invoiceData: any, @Req() req: any) {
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
  @ApiResponse({ status: 200, description: 'List of invoices' })
  @Resource(CasbinResource.INVOICE)
  @Action(CasbinAction.READ)
  getInvoices(@Query() query: any, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.financialService.getInvoices({ ...query, tenantId, hotelId });
  }

  @Get('invoices/stats')
  @ApiOperation({ summary: 'Get financial statistics' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiQuery({ name: 'dateFrom', required: false, description: 'From date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'dateTo', required: false, description: 'To date (YYYY-MM-DD)' })
  @ApiResponse({ status: 200, description: 'Financial statistics' })
  @Resource(CasbinResource.INVOICE)
  @Action(CasbinAction.READ)
  getFinancialStats(@Query() query: any, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.financialService.getFinancialStats({ ...query, tenantId, hotelId });
  }

  @Get('invoices/:id')
  @ApiOperation({ summary: 'Get an invoice by ID' })
  @ApiParam({ name: 'id', description: 'Invoice ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 200, description: 'Invoice details' })
  @Resource(CasbinResource.INVOICE)
  @Action(CasbinAction.READ)
  getInvoice(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: any,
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
  @ApiResponse({ status: 200, description: 'Invoice updated successfully' })
  @Resource(CasbinResource.INVOICE)
  @Action(CasbinAction.UPDATE)
  updateInvoice(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() invoiceData: any,
    @Query() query: any,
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
  @ApiResponse({ status: 204, description: 'Invoice deleted successfully' })
  @Resource(CasbinResource.INVOICE)
  @Action(CasbinAction.DELETE)
  deleteInvoice(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: any,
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
  @ApiResponse({ status: 200, description: 'Invoice marked as paid' })
  @Resource(CasbinResource.INVOICE)
  @Action(CasbinAction.UPDATE)
  markInvoiceAsPaid(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('paidAmount') paidAmount: number,
    @Query() query: any,
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.financialService.markInvoiceAsPaid(id, paidAmount, { ...query, tenantId, hotelId });
  }

  // Additional services endpoints
  @Post('additional-services')
  @ApiOperation({ summary: 'Create a new additional service' })
  @ApiResponse({ status: 201, description: 'Service created successfully' })
  @Resource(CasbinResource.ADDITIONAL_SERVICE)
  @Action(CasbinAction.CREATE)
  createAdditionalService(@Body() serviceData: any, @Req() req: any) {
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
  @ApiResponse({ status: 200, description: 'List of additional services' })
  @Resource(CasbinResource.ADDITIONAL_SERVICE)
  @Action(CasbinAction.READ)
  getAdditionalServices(@Query() query: any, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.financialService.getAdditionalServices({ ...query, tenantId, hotelId });
  }

  @Get('additional-services/categories')
  @ApiOperation({ summary: 'Get all service categories' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 200, description: 'List of service categories' })
  @Resource(CasbinResource.ADDITIONAL_SERVICE)
  @Action(CasbinAction.READ)
  getServiceCategories(@Query() query: any, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.financialService.getServiceCategories({ ...query, tenantId, hotelId });
  }

  @Get('additional-services/:id')
  @ApiOperation({ summary: 'Get an additional service by ID' })
  @ApiParam({ name: 'id', description: 'Service ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 200, description: 'Service details' })
  @Resource(CasbinResource.ADDITIONAL_SERVICE)
  @Action(CasbinAction.READ)
  getAdditionalService(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: any,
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
  @ApiResponse({ status: 200, description: 'Service updated successfully' })
  @Resource(CasbinResource.ADDITIONAL_SERVICE)
  @Action(CasbinAction.UPDATE)
  updateAdditionalService(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() serviceData: any,
    @Query() query: any,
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
  @ApiResponse({ status: 204, description: 'Service deleted successfully' })
  @Resource(CasbinResource.ADDITIONAL_SERVICE)
  @Action(CasbinAction.DELETE)
  deleteAdditionalService(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: any,
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.financialService.deleteAdditionalService(id, { ...query, tenantId, hotelId });
  }
}