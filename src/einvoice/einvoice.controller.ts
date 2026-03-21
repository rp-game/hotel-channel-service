import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
  ParseUUIDPipe,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiParam, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource, CasbinAction } from '../casbin/interfaces/casbin.constants';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { EInvoiceService } from './einvoice.service';
import {
  CreateEInvoiceDto,
  CreateEInvoiceFromInvoiceDto,
  UpdateEInvoiceDto,
  FindEInvoicesQueryDto,
  SaveProviderConfigDto,
  CancelEInvoiceBodyDto,
  AdjustEInvoiceBodyDto,
  ReplaceEInvoiceBodyDto,
} from '@hotel/contracts/einvoice/rest';

@ApiTags('E-Invoice')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('einvoices')
export class EInvoiceController {
  constructor(private readonly einvoiceService: EInvoiceService) {}

  private getTenantAndHotelId(req: any, queryOrBody: any): { tenantId: string; hotelId: string } {
    const tenantId = queryOrBody.tenantId || req.user?.tenantId;
    const hotelId = queryOrBody.hotelId || req.user?.hotelId;
    return { tenantId, hotelId };
  }

  // =========================================================================
  // PROVIDER CONFIG (must be before :id routes to avoid route conflicts)
  // =========================================================================

  @Get('config/provider')
  @ApiOperation({ summary: 'Get e-invoice provider configuration' })
  @ApiResponse({ status: 200, description: 'Provider config retrieved' })
  @Resource(CasbinResource.EINVOICE_CONFIG)
  @Action(CasbinAction.READ)
  async getProviderConfig(@Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, {});
    const response = await this.einvoiceService.getProviderConfig({ tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to get provider config');
  }

  @Put('config/provider')
  @ApiOperation({ summary: 'Save e-invoice provider configuration' })
  @ApiResponse({ status: 200, description: 'Provider config saved' })
  @Resource(CasbinResource.EINVOICE_CONFIG)
  @Action(CasbinAction.UPDATE)
  async saveProviderConfig(@Body() dto: SaveProviderConfigDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, {});
    const response = await this.einvoiceService.saveProviderConfig({
      ...dto,
      tenantId,
      hotelId,
    });
    return handleNatsResponse(response, 'Failed to save provider config', HttpStatus.BAD_REQUEST);
  }

  // =========================================================================
  // E-INVOICE CRUD
  // =========================================================================

  @Post()
  @ApiOperation({ summary: 'Create a manual e-invoice' })
  @ApiResponse({ status: 201, description: 'E-invoice created successfully' })
  @Resource(CasbinResource.EINVOICE)
  @Action(CasbinAction.CREATE)
  async create(@Body() dto: CreateEInvoiceDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, {});
    const response = await this.einvoiceService.create({
      ...dto,
      tenantId,
      hotelId,
      userId: req.user?.userId,
      userName: req.user?.userName || req.user?.fullName,
    });
    return handleNatsResponse(response, 'Failed to create e-invoice', HttpStatus.BAD_REQUEST);
  }

  @Post('from-invoice/:invoiceId')
  @ApiOperation({ summary: 'Create e-invoice from an existing invoice' })
  @ApiParam({ name: 'invoiceId', description: 'Source Invoice ID' })
  @ApiResponse({ status: 201, description: 'E-invoice created from invoice successfully' })
  @Resource(CasbinResource.EINVOICE)
  @Action(CasbinAction.CREATE)
  async createFromInvoice(
    @Param('invoiceId', ParseUUIDPipe) invoiceId: string,
    @Body() dto: CreateEInvoiceFromInvoiceDto,
    @Req() req: any,
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, {});
    const response = await this.einvoiceService.createFromInvoice({
      ...dto,
      invoiceId,
      tenantId,
      hotelId,
      userId: req.user?.userId,
      userName: req.user?.userName || req.user?.fullName,
    });
    return handleNatsResponse(response, 'Failed to create e-invoice from invoice', HttpStatus.BAD_REQUEST);
  }

  @Get()
  @ApiOperation({ summary: 'List e-invoices' })
  @ApiResponse({ status: 200, description: 'E-invoices retrieved successfully' })
  @Resource(CasbinResource.EINVOICE)
  @Action(CasbinAction.LIST)
  async findAll(@Query() query: FindEInvoicesQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, {});
    const response = await this.einvoiceService.findAll({
      ...query,
      tenantId,
      hotelId,
    });
    return handleNatsResponse(response, 'Failed to list e-invoices');
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get e-invoice details' })
  @ApiParam({ name: 'id', description: 'E-Invoice ID' })
  @ApiResponse({ status: 200, description: 'E-invoice retrieved successfully' })
  @Resource(CasbinResource.EINVOICE)
  @Action(CasbinAction.READ)
  async findOne(@Param('id', ParseUUIDPipe) id: string, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, {});
    const response = await this.einvoiceService.findOne({ id, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to get e-invoice', HttpStatus.NOT_FOUND);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a draft e-invoice' })
  @ApiParam({ name: 'id', description: 'E-Invoice ID' })
  @ApiResponse({ status: 200, description: 'E-invoice updated successfully' })
  @Resource(CasbinResource.EINVOICE)
  @Action(CasbinAction.UPDATE)
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateEInvoiceDto,
    @Req() req: any,
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, {});
    const response = await this.einvoiceService.update({
      ...dto,
      id,
      tenantId,
      hotelId,
      userId: req.user?.userId,
      userName: req.user?.userName || req.user?.fullName,
    });
    return handleNatsResponse(response, 'Failed to update e-invoice', HttpStatus.BAD_REQUEST);
  }

  @Post(':id/issue')
  @ApiOperation({ summary: 'Issue a draft e-invoice (send to provider + sign)' })
  @ApiParam({ name: 'id', description: 'E-Invoice ID' })
  @ApiResponse({ status: 200, description: 'E-invoice issued successfully' })
  @Resource(CasbinResource.EINVOICE)
  @Action(CasbinAction.UPDATE)
  async issue(@Param('id', ParseUUIDPipe) id: string, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, {});
    const response = await this.einvoiceService.issue({
      id,
      tenantId,
      hotelId,
      userId: req.user?.userId,
      userName: req.user?.userName || req.user?.fullName,
    });
    return handleNatsResponse(response, 'Failed to issue e-invoice', HttpStatus.BAD_REQUEST);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a draft e-invoice' })
  @ApiParam({ name: 'id', description: 'E-Invoice ID' })
  @ApiResponse({ status: 200, description: 'E-invoice deleted successfully' })
  @Resource(CasbinResource.EINVOICE)
  @Action(CasbinAction.DELETE)
  async delete(@Param('id', ParseUUIDPipe) id: string, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, {});
    const response = await this.einvoiceService.delete({
      id,
      tenantId,
      hotelId,
      userId: req.user?.userId,
      userName: req.user?.userName || req.user?.fullName,
    });
    return handleNatsResponse(response, 'Failed to delete e-invoice', HttpStatus.BAD_REQUEST);
  }

  @Get(':id/pdf')
  @ApiOperation({ summary: 'Get e-invoice PDF (base64)' })
  @ApiParam({ name: 'id', description: 'E-Invoice ID' })
  @ApiResponse({ status: 200, description: 'PDF retrieved successfully' })
  @Resource(CasbinResource.EINVOICE)
  @Action(CasbinAction.READ)
  async getPdf(@Param('id', ParseUUIDPipe) id: string, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, {});
    const response = await this.einvoiceService.getPdf({ id, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to get e-invoice PDF', HttpStatus.BAD_REQUEST);
  }

  @Get(':id/html')
  @ApiOperation({ summary: 'Get e-invoice HTML preview' })
  @ApiParam({ name: 'id', description: 'E-Invoice ID' })
  @ApiResponse({ status: 200, description: 'HTML retrieved successfully' })
  @Resource(CasbinResource.EINVOICE)
  @Action(CasbinAction.READ)
  async getHtml(@Param('id', ParseUUIDPipe) id: string, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, {});
    const response = await this.einvoiceService.getHtml({ id, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to get e-invoice HTML', HttpStatus.BAD_REQUEST);
  }

  @Post(':id/cancel')
  @ApiOperation({ summary: 'Cancel an issued e-invoice' })
  @ApiParam({ name: 'id', description: 'E-Invoice ID' })
  @ApiResponse({ status: 200, description: 'E-invoice cancelled successfully' })
  @ApiResponse({ status: 400, description: 'E-invoice cannot be cancelled' })
  @Resource(CasbinResource.EINVOICE)
  @Action(CasbinAction.UPDATE)
  async cancel(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: CancelEInvoiceBodyDto,
    @Req() req: any,
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, {});
    const response = await this.einvoiceService.cancel({
      id,
      tenantId,
      hotelId,
      reason: body.reason,
      userId: req.user?.userId,
      userName: req.user?.userName || req.user?.fullName,
    });
    return handleNatsResponse(response, 'Failed to cancel e-invoice', HttpStatus.BAD_REQUEST);
  }

  @Post(':id/adjust')
  @ApiOperation({ summary: 'Create adjustment e-invoice for an issued e-invoice' })
  @ApiParam({ name: 'id', description: 'Original E-Invoice ID' })
  @ApiResponse({ status: 200, description: 'Adjustment e-invoice created successfully' })
  @ApiResponse({ status: 400, description: 'E-invoice cannot be adjusted' })
  @Resource(CasbinResource.EINVOICE)
  @Action(CasbinAction.UPDATE)
  async adjust(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: AdjustEInvoiceBodyDto,
    @Req() req: any,
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, {});
    const response = await this.einvoiceService.adjust({
      originalEInvoiceId: id,
      tenantId,
      hotelId,
      reason: body.reason,
      items: body.items,
      userId: req.user?.userId,
      userName: req.user?.userName || req.user?.fullName,
    });
    return handleNatsResponse(response, 'Failed to adjust e-invoice', HttpStatus.BAD_REQUEST);
  }

  @Post(':id/replace')
  @ApiOperation({ summary: 'Create replacement e-invoice for an issued e-invoice' })
  @ApiParam({ name: 'id', description: 'Original E-Invoice ID' })
  @ApiResponse({ status: 200, description: 'Replacement e-invoice created successfully' })
  @ApiResponse({ status: 400, description: 'E-invoice cannot be replaced' })
  @Resource(CasbinResource.EINVOICE)
  @Action(CasbinAction.UPDATE)
  async replace(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: ReplaceEInvoiceBodyDto,
    @Req() req: any,
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, {});
    const response = await this.einvoiceService.replace({
      originalEInvoiceId: id,
      tenantId,
      hotelId,
      reason: body.reason,
      items: body.items,
      customerName: body.customerName,
      customerTaxCode: body.customerTaxCode,
      customerAddress: body.customerAddress,
      userId: req.user?.userId,
      userName: req.user?.userName || req.user?.fullName,
    });
    return handleNatsResponse(response, 'Failed to replace e-invoice', HttpStatus.BAD_REQUEST);
  }
}
