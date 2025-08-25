import { 
  Controller, 
  Get, 
  Post, 
  Body, 
  Patch, 
  Param, 
  Put,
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
import { PaymentService } from './payment.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource, CasbinAction } from '../casbin/interfaces/casbin.constants';
import { Public } from '../auth/decorators/public.decorator';

@ApiTags('Payment')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('payment')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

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
    return this.paymentService.createInvoice({ ...invoiceData, tenantId, hotelId });
  }

  @Post('invoices/manual')
  @ApiOperation({ summary: 'Create a manual invoice for additional services' })
  @ApiResponse({ status: 201, description: 'Manual invoice created successfully' })
  @Resource(CasbinResource.INVOICE)
  @Action(CasbinAction.CREATE)
  createManualInvoice(@Body() invoiceData: any, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, invoiceData);
    return this.paymentService.createManualInvoice({ ...invoiceData, tenantId, hotelId });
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
    return this.paymentService.getInvoices({ ...query, tenantId, hotelId });
  }

  @Get('invoices/:id')
  @ApiOperation({ summary: 'Get an invoice by ID' })
  @ApiParam({ name: 'id', description: 'Invoice ID' })
  @ApiResponse({ status: 200, description: 'Invoice details' })
  @Resource(CasbinResource.INVOICE)
  @Action(CasbinAction.READ)
  getInvoice(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: any,
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.paymentService.getInvoice(id, { ...query, tenantId, hotelId });
  }

  @Post('invoices/:id/send')
  @ApiOperation({ summary: 'Send invoice via email' })
  @ApiParam({ name: 'id', description: 'Invoice ID' })
  @ApiResponse({ status: 200, description: 'Invoice sent successfully' })
  @Resource(CasbinResource.INVOICE)
  @Action(CasbinAction.UPDATE)
  sendInvoice(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: any,
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.paymentService.sendInvoice(id, { ...query, tenantId, hotelId });
  }

  @Get('invoices/:id/pdf')
  @ApiOperation({ summary: 'Download invoice as PDF' })
  @ApiParam({ name: 'id', description: 'Invoice ID' })
  @ApiResponse({ status: 200, description: 'PDF file' })
  @Resource(CasbinResource.INVOICE)
  @Action(CasbinAction.READ)
  downloadInvoicePdf(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: any,
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.paymentService.downloadInvoicePdf(id, { ...query, tenantId, hotelId });
  }

  @Put('invoices/:id/status')
  @ApiOperation({ summary: 'Update invoice status' })
  @ApiParam({ name: 'id', description: 'Invoice ID' })
  @ApiResponse({ status: 200, description: 'Invoice status updated' })
  @Resource(CasbinResource.INVOICE)
  @Action(CasbinAction.UPDATE)
  updateInvoiceStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('status') status: string,
    @Query() query: any,
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.paymentService.updateInvoiceStatus(id, status as 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled', { ...query, tenantId, hotelId });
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
  @ApiResponse({ status: 200, description: 'List of transactions' })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.READ)
  getTransactions(@Query() query: any, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.paymentService.getTransactions({ ...query, tenantId, hotelId });
  }

  @Post('transactions/:id/retry')
  @ApiOperation({ summary: 'Retry failed payment transaction' })
  @ApiParam({ name: 'id', description: 'Transaction ID' })
  @ApiResponse({ status: 200, description: 'Transaction retry initiated' })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.UPDATE)
  retryTransaction(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: any,
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.paymentService.retryTransaction(id, { ...query, tenantId, hotelId });
  }

  @Post('transactions/:id/refund')
  @ApiOperation({ summary: 'Process payment refund' })
  @ApiParam({ name: 'id', description: 'Transaction ID' })
  @ApiResponse({ status: 200, description: 'Refund processed' })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.UPDATE)
  refundTransaction(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() refundData: { amount: string; reason: string },
    @Query() query: any,
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.paymentService.refundTransaction(id, { ...refundData, amount: parseFloat(refundData.amount) }, { ...query, tenantId, hotelId });
  }

  // Payment statistics
  @Get('stats')
  @ApiOperation({ summary: 'Get payment statistics' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiQuery({ name: 'dateFrom', required: false })
  @ApiQuery({ name: 'dateTo', required: false })
  @ApiResponse({ status: 200, description: 'Payment statistics' })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.READ)
  getPaymentStats(@Query() query: any, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.paymentService.getPaymentStats({ ...query, tenantId, hotelId });
  }

  // Payment Gateway Management
  @Get('gateways')
  @ApiOperation({ summary: 'Get payment gateways' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 200, description: 'List of payment gateways' })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.READ)
  getPaymentGateways(@Query() query: any, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.paymentService.getPaymentGateways({ tenantId, hotelId });
  }

  @Get('gateways/hotel')
  @ApiOperation({ summary: 'Get hotel-level payment gateways' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 200, description: 'List of hotel-level payment gateways' })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.READ)
  getHotelPaymentGateways(@Query() query: any, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.paymentService.getHotelPaymentGateways({ tenantId, hotelId });
  }

  @Get('gateways/chain')
  @ApiOperation({ summary: 'Get chain-level payment gateways' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'chainId', required: false, description: 'Chain ID (defaults to user context)' })
  @ApiResponse({ status: 200, description: 'List of chain-level payment gateways' })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.READ)
  getChainPaymentGateways(@Query() query: any, @Req() req: any) {
    const { tenantId } = this.getTenantAndHotelId(req, query);
    const chainId = query.chainId || req.user?.chainId;
    return this.paymentService.getChainPaymentGateways({ tenantId, chainId });
  }

  @Put('gateways/hotel/:hotelId/:gatewayId')
  @ApiOperation({ summary: 'Update hotel-level payment gateway configuration' })
  @ApiParam({ name: 'hotelId', description: 'Hotel ID' })
  @ApiParam({ name: 'gatewayId', description: 'Gateway ID' })
  @ApiResponse({ status: 200, description: 'Hotel gateway updated successfully' })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.UPDATE)
  updateHotelPaymentGateway(
    @Param('hotelId') hotelId: string,
    @Param('gatewayId') gatewayId: string,
    @Body() gatewayData: any,
    @Req() req: any
  ) {
    const { tenantId } = this.getTenantAndHotelId(req, gatewayData);
    return this.paymentService.updateHotelPaymentGateway(gatewayId, { 
      ...gatewayData, 
      tenantId, 
      hotelId 
    });
  }

  @Put('gateways/chain/:chainId/:gatewayId')
  @ApiOperation({ summary: 'Update chain-level payment gateway configuration' })
  @ApiParam({ name: 'chainId', description: 'Chain ID' })
  @ApiParam({ name: 'gatewayId', description: 'Gateway ID' })
  @ApiResponse({ status: 200, description: 'Chain gateway updated successfully' })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.UPDATE)
  updateChainPaymentGateway(
    @Param('chainId') chainId: string,
    @Param('gatewayId') gatewayId: string,
    @Body() gatewayData: any,
    @Req() req: any
  ) {
    const { tenantId } = this.getTenantAndHotelId(req, gatewayData);
    return this.paymentService.updateChainPaymentGateway(gatewayId, { 
      ...gatewayData, 
      tenantId, 
      chainId 
    });
  }


  @Post('gateways/:id/test')
  @ApiOperation({ summary: 'Test payment gateway' })
  @ApiParam({ name: 'id', description: 'Gateway ID' })
  @ApiResponse({ status: 200, description: 'Gateway test result' })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.READ)
  testPaymentGateway(
    @Param('id') id: string,
    @Body() testData: { amount: string; currency: string },
    @Req() req: any
  ) {
    const { tenantId } = this.getTenantAndHotelId(req, testData);
    return this.paymentService.testPaymentGateway(id, { ...testData, amount: parseFloat(testData.amount), tenantId });
  }

  // Payment Settings
  @Get('settings')
  @ApiOperation({ summary: 'Get payment settings' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiResponse({ status: 200, description: 'Payment settings' })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.READ)
  getPaymentSettings(@Query() query: any, @Req() req: any) {
    const { tenantId } = this.getTenantAndHotelId(req, query);
    return this.paymentService.getPaymentSettings({ tenantId });
  }

  @Put('settings')
  @ApiOperation({ summary: 'Update payment settings' })
  @ApiResponse({ status: 200, description: 'Settings updated successfully' })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.UPDATE)
  updatePaymentSettings(@Body() settingsData: any, @Req() req: any) {
    const { tenantId } = this.getTenantAndHotelId(req, settingsData);
    return this.paymentService.updatePaymentSettings({ ...settingsData, tenantId });
  }
}

// Separate controller for /api/gateways routes to match frontend expectations
@ApiTags('Payment Gateways')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('gateways')
export class GatewaysController {
  constructor(private readonly paymentService: PaymentService) {}

  private getTenantAndHotelId(req: any, queryOrBody: any): { tenantId: string, hotelId: string } {
    const tenantId = queryOrBody.tenantId || req.user?.tenantId;
    const hotelId = queryOrBody.hotelId || req.user?.hotelId;
    return { tenantId, hotelId };
  }

  @Get()
  @ApiOperation({ summary: 'Get payment gateways' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 200, description: 'List of payment gateways' })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.READ)
  getPaymentGateways(@Query() query: any, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.paymentService.getPaymentGateways({ tenantId, hotelId });
  }

  @Get('hotel')
  @ApiOperation({ summary: 'Get hotel-level payment gateways' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 200, description: 'List of hotel-level payment gateways' })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.READ)
  getHotelPaymentGateways(@Query() query: any, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.paymentService.getHotelPaymentGateways({ tenantId, hotelId });
  }

  @Get('chain')
  @ApiOperation({ summary: 'Get chain-level payment gateways' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'chainId', required: false, description: 'Chain ID (defaults to user context)' })
  @ApiResponse({ status: 200, description: 'List of chain-level payment gateways' })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.READ)
  getChainPaymentGateways(@Query() query: any, @Req() req: any) {
    const { tenantId } = this.getTenantAndHotelId(req, query);
    const chainId = query.chainId || req.user?.chainId;
    return this.paymentService.getChainPaymentGateways({ tenantId, chainId });
  }
}