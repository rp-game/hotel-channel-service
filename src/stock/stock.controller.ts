import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  Req,
  Inject,
  UseGuards,
  HttpStatus,
  HttpException,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { ApiTags, ApiOperation, ApiQuery, ApiBody, ApiResponse, ApiParam } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource, CasbinAction } from '../casbin/interfaces/casbin.constants';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { StockService } from './stock.service';
import {
  FindItemsRequest,
  FindOneItemRequest,
  CreateItemRequest,
  UpdateItemRequest,
  DeleteItemRequest,
  ItemResponse,
  FindSuppliersRequest,
  FindOneSupplierRequest,
  CreateSupplierRequest,
  UpdateSupplierRequest,
  DeleteSupplierRequest,
  SupplierResponse,
  CreateWarehouseRequest,
  UpdateWarehouseRequest,
  WarehouseResponse,
  WarehouseStockItemResponse,
  CreateStockTransferRequest,
  StockTransferResponse,
  LowStockReportRequest,
  LowStockReportResponse,
  CostPerRoomNightRequest,
  CostPerRoomNightResponse,
  SubmitMinibarCheckRequest,
  MinibarCheckResponse,
  DepartmentCostRequest,
  DepartmentCostResponse,
  MovementDetailRequest,
  MovementDetailResponse,
  SupplierHistoryRequest,
  SupplierHistoryResponse,
  BatchStockIssueRequest,
  BatchStockIssueResponse,
  CreateStockTakeRequest,
  FindStockTakesRequest,
  FindOneStockTakeRequest,
  ApproveStockTakeRequest,
  StockTakeResponse,
  CreateMinibarTemplateRequest,
  UpdateMinibarTemplateRequest,
  FindMinibarTemplatesRequest,
  FindOneMinibarTemplateRequest,
  DeleteMinibarTemplateRequest,
  MinibarTemplateResponse,
  CreateInterHotelTransferRequest,
  FindInterHotelTransfersRequest,
  FindOneInterHotelTransferRequest,
  ApproveInterHotelTransferRequest,
  ShipInterHotelTransferRequest,
  ReceiveInterHotelTransferRequest,
  RejectInterHotelTransferRequest,
  InterHotelTransferResponse,
  CreateRequisitionRequest,
  FindRequisitionsRequest,
  FindOneRequisitionRequest,
  SubmitRequisitionRequest,
  ApproveRequisitionRequest as ApproveRequisitionRequestDto,
  FulfillRequisitionRequest,
  RejectRequisitionRequest as RejectRequisitionRequestDto,
  RequisitionResponse,
  ChainStockOverviewRequest,
  ChainStockOverviewResponse,
  HotelOverviewResponse,
  MinibarRevenueRequest,
  MinibarRevenueResponse,
  GetMinibarStatusRequest,
  MinibarStatusResponse,
  GetMinibarHistoryRequest,
  MinibarHistoryResponse,
  VarianceReportRequest,
  VarianceReportResponse,
  ExpiryReportRequest,
  ExpiryReportResponse,
} from '@hotel/contracts/stock';

@ApiTags('stock')
@Controller('stock')
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
export class StockController {
  constructor(
    private readonly stockService: StockService,
    @Inject('INVENTORY_SERVICE') private readonly inventoryClient: ClientProxy,
  ) {}

  // ─── Items ───

  @Get('items')
  @Resource(CasbinResource.STOCK_ITEM)
  @Action(CasbinAction.LIST)
  @ApiOperation({ summary: 'List stock items (tenant-level catalog)' })
  @ApiQuery({ name: 'tenantId', required: true })
  @ApiQuery({ name: 'category', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'lowStock', required: false, type: Boolean })
  @ApiQuery({ name: 'isMinibarItem', required: false, type: Boolean })
  @ApiQuery({ name: 'isActive', required: false, type: Boolean })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: 200, type: [ItemResponse] })
  async findItems(@Query() query: FindItemsRequest) {
    const result = await this.stockService.findItems(query);
    return result;
  }

  @Get('items/:id')
  @Resource(CasbinResource.STOCK_ITEM)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get item detail with movement history' })
  @ApiParam({ name: 'id' })
  @ApiQuery({ name: 'tenantId', required: true })
  @ApiResponse({ status: 200, type: ItemResponse })
  async findOneItem(@Param('id') id: string, @Query() query: FindOneItemRequest) {
    const result = await this.stockService.findOneItem({ ...query, id });
    return handleNatsResponse(result, 'Item not found');
  }

  @Post('items')
  @Resource(CasbinResource.STOCK_ITEM)
  @Action(CasbinAction.CREATE)
  @ApiOperation({ summary: 'Create stock item' })
  @ApiBody({ type: CreateItemRequest })
  @ApiResponse({ status: 201, type: ItemResponse })
  async createItem(@Body() body: CreateItemRequest) {
    const result = await this.stockService.createItem(body);
    return handleNatsResponse(result, 'Failed to create item', HttpStatus.CONFLICT);
  }

  @Put('items/:id')
  @Resource(CasbinResource.STOCK_ITEM)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Update stock item' })
  @ApiParam({ name: 'id' })
  @ApiBody({ type: UpdateItemRequest })
  @ApiResponse({ status: 200, type: ItemResponse })
  async updateItem(@Param('id') id: string, @Body() body: UpdateItemRequest) {
    const result = await this.stockService.updateItem({ ...body, id });
    return handleNatsResponse(result, 'Failed to update item');
  }

  @Delete('items/:id')
  @Resource(CasbinResource.STOCK_ITEM)
  @Action(CasbinAction.DELETE)
  @ApiOperation({ summary: 'Soft delete stock item' })
  @ApiParam({ name: 'id' })
  @ApiQuery({ name: 'tenantId', required: true })
  @ApiResponse({ status: 200 })
  async deleteItem(@Param('id') id: string, @Query() query: DeleteItemRequest) {
    const result = await this.stockService.deleteItem({ ...query, id });
    return handleNatsResponse(result, 'Failed to delete item');
  }

  // ─── Suppliers ───

  @Get('suppliers')
  @Resource(CasbinResource.STOCK_SUPPLIER)
  @Action(CasbinAction.LIST)
  @ApiOperation({ summary: 'List suppliers (tenant-level)' })
  @ApiQuery({ name: 'tenantId', required: true })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'isActive', required: false, type: Boolean })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: 200, type: [SupplierResponse] })
  async findSuppliers(@Query() query: FindSuppliersRequest) {
    const result = await this.stockService.findSuppliers(query);
    return result;
  }

  @Get('suppliers/:id')
  @Resource(CasbinResource.STOCK_SUPPLIER)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get supplier detail' })
  @ApiParam({ name: 'id' })
  @ApiQuery({ name: 'tenantId', required: true })
  @ApiResponse({ status: 200, type: SupplierResponse })
  async findOneSupplier(@Param('id') id: string, @Query() query: FindOneSupplierRequest) {
    const result = await this.stockService.findOneSupplier({ ...query, id });
    return handleNatsResponse(result, 'Supplier not found');
  }

  @Post('suppliers')
  @Resource(CasbinResource.STOCK_SUPPLIER)
  @Action(CasbinAction.CREATE)
  @ApiOperation({ summary: 'Create supplier' })
  @ApiBody({ type: CreateSupplierRequest })
  @ApiResponse({ status: 201, type: SupplierResponse })
  async createSupplier(@Body() body: CreateSupplierRequest) {
    const result = await this.stockService.createSupplier(body);
    return handleNatsResponse(result, 'Failed to create supplier');
  }

  @Put('suppliers/:id')
  @Resource(CasbinResource.STOCK_SUPPLIER)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Update supplier' })
  @ApiParam({ name: 'id' })
  @ApiBody({ type: UpdateSupplierRequest })
  @ApiResponse({ status: 200, type: SupplierResponse })
  async updateSupplier(@Param('id') id: string, @Body() body: UpdateSupplierRequest) {
    const result = await this.stockService.updateSupplier({ ...body, id });
    return handleNatsResponse(result, 'Failed to update supplier');
  }

  @Delete('suppliers/:id')
  @Resource(CasbinResource.STOCK_SUPPLIER)
  @Action(CasbinAction.DELETE)
  @ApiOperation({ summary: 'Soft delete supplier' })
  @ApiParam({ name: 'id' })
  @ApiQuery({ name: 'tenantId', required: true })
  @ApiResponse({ status: 200 })
  async deleteSupplier(@Param('id') id: string, @Query() query: DeleteSupplierRequest) {
    const result = await this.stockService.deleteSupplier({ ...query, id });
    return handleNatsResponse(result, 'Failed to delete supplier');
  }

  // ─── Goods Receipts ───

  @Get('goods-receipts')
  @Resource(CasbinResource.STOCK_RECEIPT)
  @Action(CasbinAction.LIST)
  @ApiOperation({ summary: 'List goods receipts' })
  async findGoodsReceipts(@Query() query: any) {
    const result = await this.stockService.findGoodsReceipts(query);
    return result;
  }

  @Get('goods-receipts/:id')
  @Resource(CasbinResource.STOCK_RECEIPT)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get goods receipt detail' })
  async findOneGoodsReceipt(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ) {
    const result = await this.stockService.findOneGoodsReceipt({
      id,
      tenantId,
      hotelId,
    });
    return handleNatsResponse(result, 'Goods receipt not found');
  }

  @Post('goods-receipts')
  @Resource(CasbinResource.STOCK_RECEIPT)
  @Action(CasbinAction.CREATE)
  @ApiOperation({ summary: 'Create goods receipt' })
  @ApiResponse({ status: 403, description: 'Hotel procurement mode is CHAIN_ONLY' })
  async createGoodsReceipt(@Body() body: any, @Req() req: any) {
    // Check procurement mode
    const hotelId = body.hotelId || req.user?.hotelId;
    if (hotelId) {
      try {
        const hotelRes = await firstValueFrom(
          this.inventoryClient.send('hotels.findOne', { id: hotelId }),
        ) as any;
        const hotel = hotelRes?.data ?? hotelRes;
        const mode = hotel?.operationSettings?.procurementMode || 'BOTH';
        if (mode === 'CHAIN_ONLY') {
          throw new HttpException(
            'Hotel này chỉ nhận hàng từ chain warehouse. Không thể tạo phiếu nhập trực tiếp.',
            HttpStatus.FORBIDDEN,
          );
        }
      } catch (e) {
        if (e instanceof HttpException) throw e;
        // If hotel settings not available, allow (graceful degradation)
      }
    }

    const userName = req.user?.name || req.user?.email || '';
    const result = await this.stockService.createGoodsReceipt({
      ...body,
      receivedBy: body.receivedBy || req.user?.sub,
      receivedByName: body.receivedByName || userName,
    });
    return handleNatsResponse(result, 'Failed to create goods receipt');
  }

  // ─── Stock Issues ───

  @Get('issues')
  @Resource(CasbinResource.STOCK_ISSUE)
  @Action(CasbinAction.LIST)
  @ApiOperation({ summary: 'List stock issues' })
  async findStockIssues(@Query() query: any) {
    const result = await this.stockService.findStockIssues(query);
    return result;
  }

  @Get('issues/:id')
  @Resource(CasbinResource.STOCK_ISSUE)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get stock issue detail' })
  async findOneStockIssue(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ) {
    const result = await this.stockService.findOneStockIssue({
      id,
      tenantId,
      hotelId,
    });
    return handleNatsResponse(result, 'Stock issue not found');
  }

  @Post('issues')
  @Resource(CasbinResource.STOCK_ISSUE)
  @Action(CasbinAction.CREATE)
  @ApiOperation({ summary: 'Create stock issue' })
  async createStockIssue(@Body() body: any, @Req() req: any) {
    const userName = req.user?.name || req.user?.email || '';
    const result = await this.stockService.createStockIssue({
      ...body,
      issuedBy: body.issuedBy || req.user?.sub,
      issuedByName: body.issuedByName || userName,
    });
    return handleNatsResponse(result, 'Failed to create stock issue', HttpStatus.BAD_REQUEST);
  }

  @Post('issues/kit/:kitId')
  @Resource(CasbinResource.STOCK_ISSUE)
  @Action(CasbinAction.CREATE)
  @ApiOperation({ summary: 'Issue a supply kit (one-tap)' })
  async issueSupplyKit(
    @Param('kitId') kitId: string,
    @Body() body: any,
    @Req() req: any,
  ) {
    const userName = req.user?.name || req.user?.email || '';
    const result = await this.stockService.issueSupplyKit({
      ...body,
      kitId,
      issuedBy: body.issuedBy || req.user?.sub,
      issuedByName: body.issuedByName || userName,
    });
    return handleNatsResponse(result, 'Failed to issue supply kit');
  }

  // ─── Stock Adjustments ───

  @Get('adjustments')
  @Resource(CasbinResource.STOCK_ADJUSTMENT)
  @Action(CasbinAction.LIST)
  @ApiOperation({ summary: 'List stock adjustments' })
  async findStockAdjustments(@Query() query: any) {
    const result = await this.stockService.findStockAdjustments(query);
    return result;
  }

  @Get('adjustments/:id')
  @Resource(CasbinResource.STOCK_ADJUSTMENT)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get stock adjustment detail' })
  async findOneStockAdjustment(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ) {
    const result = await this.stockService.findOneStockAdjustment({
      id,
      tenantId,
      hotelId,
    });
    return handleNatsResponse(result, 'Stock adjustment not found');
  }

  @Post('adjustments')
  @Resource(CasbinResource.STOCK_ADJUSTMENT)
  @Action(CasbinAction.CREATE)
  @ApiOperation({ summary: 'Create stock adjustment' })
  async createStockAdjustment(@Body() body: any, @Req() req: any) {
    const userName = req.user?.name || req.user?.email || '';
    const result = await this.stockService.createStockAdjustment({
      ...body,
      performedBy: body.performedBy || req.user?.sub,
      performedByName: body.performedByName || userName,
    });
    return handleNatsResponse(result, 'Failed to create stock adjustment');
  }

  // ─── Supply Kits ───

  @Get('supply-kits')
  @Resource(CasbinResource.STOCK_SUPPLY_KIT)
  @Action(CasbinAction.LIST)
  @ApiOperation({ summary: 'List supply kits' })
  async findSupplyKits(@Query() query: any) {
    const result = await this.stockService.findSupplyKits(query);
    return result;
  }

  @Get('supply-kits/:id')
  @Resource(CasbinResource.STOCK_SUPPLY_KIT)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get supply kit detail' })
  async findOneSupplyKit(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ) {
    const result = await this.stockService.findOneSupplyKit({
      id,
      tenantId,
      hotelId,
    });
    return handleNatsResponse(result, 'Supply kit not found');
  }

  @Post('supply-kits')
  @Resource(CasbinResource.STOCK_SUPPLY_KIT)
  @Action(CasbinAction.CREATE)
  @ApiOperation({ summary: 'Create supply kit' })
  async createSupplyKit(@Body() body: any) {
    const result = await this.stockService.createSupplyKit(body);
    return handleNatsResponse(result, 'Failed to create supply kit');
  }

  @Put('supply-kits/:id')
  @Resource(CasbinResource.STOCK_SUPPLY_KIT)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Update supply kit' })
  async updateSupplyKit(@Param('id') id: string, @Body() body: any) {
    const result = await this.stockService.updateSupplyKit({ ...body, id });
    return handleNatsResponse(result, 'Failed to update supply kit');
  }

  @Delete('supply-kits/:id')
  @Resource(CasbinResource.STOCK_SUPPLY_KIT)
  @Action(CasbinAction.DELETE)
  @ApiOperation({ summary: 'Delete supply kit' })
  async deleteSupplyKit(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ) {
    const result = await this.stockService.deleteSupplyKit({
      id,
      tenantId,
      hotelId,
    });
    return handleNatsResponse(result, 'Failed to delete supply kit');
  }

  // ─── Alerts ───

  @Get('alerts/low-stock')
  @Resource(CasbinResource.STOCK_ALERT)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get low stock alerts' })
  async getLowStockAlerts(
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ) {
    const result = await this.stockService.getLowStockAlerts({
      tenantId,
      hotelId,
    });
    return handleNatsResponse(result, 'Failed to get low stock alerts');
  }

  @Get('alerts/expiry')
  @Resource(CasbinResource.STOCK_ALERT)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get expiry alerts' })
  async getExpiryAlerts(
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ) {
    const result = await this.stockService.getExpiryAlerts({
      tenantId,
      hotelId,
    });
    return handleNatsResponse(result, 'Failed to get expiry alerts');
  }

  // ─── Reports ───

  @Get('reports/in-out-balance')
  @Resource(CasbinResource.STOCK_REPORT)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'In-Out Balance report (Bao cao xuat nhap ton)' })
  @ApiQuery({ name: 'warehouseId', required: false, description: 'Filter by warehouse' })
  async getInOutBalanceReport(@Query() query: any) {
    const result = await this.stockService.getInOutBalanceReport(query);
    return handleNatsResponse(
      result,
      'Failed to generate in-out balance report',
    );
  }

  @Get('reports/low-stock')
  @Resource(CasbinResource.STOCK_REPORT)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Low stock report (Canh bao het hang)' })
  @ApiQuery({ name: 'category', required: false, description: 'Filter by item category' })
  @ApiResponse({ status: 200, type: LowStockReportResponse })
  async getLowStockReport(@Query() query: LowStockReportRequest) {
    const result = await this.stockService.getLowStockReport(query);
    return handleNatsResponse(result, 'Failed to generate low-stock report');
  }

  @Get('reports/cost-per-room-night')
  @Resource(CasbinResource.STOCK_REPORT)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Cost per room night report (Chi phi vat tu / dem phong)' })
  @ApiQuery({ name: 'dateFrom', required: true })
  @ApiQuery({ name: 'dateTo', required: true })
  @ApiQuery({ name: 'issueType', required: false })
  @ApiResponse({ status: 200, type: CostPerRoomNightResponse })
  async getCostPerRoomNight(@Query() query: CostPerRoomNightRequest) {
    const result = await this.stockService.getCostPerRoomNight(query);
    return handleNatsResponse(result, 'Failed to generate cost-per-room-night report');
  }

  // ─── Minibar ───

  @Post('minibar/check')
  @Resource(CasbinResource.STOCK_ISSUE)
  @Action(CasbinAction.CREATE)
  @ApiOperation({ summary: 'Submit minibar consumption check and charge to guest' })
  @ApiBody({ type: SubmitMinibarCheckRequest })
  @ApiResponse({ status: 201, type: MinibarCheckResponse })
  async submitMinibarCheck(@Body() body: SubmitMinibarCheckRequest, @Req() req: any) {
    const result = await this.stockService.submitMinibarCheck({
      ...body,
      checkedBy: req.user?.sub,         // always from JWT
      checkedByName: req.user?.name || req.user?.email || '',
    });
    return handleNatsResponse(result, 'Failed to submit minibar check');
  }

  @Get('minibar/status')
  @Resource(CasbinResource.STOCK_ISSUE)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Check if minibar was checked for a booking/room' })
  @ApiQuery({ name: 'tenantId', required: true })
  @ApiQuery({ name: 'hotelId', required: true })
  @ApiQuery({ name: 'roomId', required: true })
  @ApiQuery({ name: 'bookingId', required: false })
  @ApiResponse({ status: 200, type: MinibarStatusResponse })
  async getMinibarStatus(@Query() query: GetMinibarStatusRequest) {
    const result = await this.stockService.getMinibarStatus(query);
    return handleNatsResponse(result, 'Failed to get minibar status');
  }

  @Get('minibar/history')
  @Resource(CasbinResource.STOCK_REPORT)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Minibar check history for a room or hotel' })
  @ApiQuery({ name: 'tenantId', required: true })
  @ApiQuery({ name: 'hotelId', required: true })
  @ApiQuery({ name: 'roomId', required: false })
  @ApiQuery({ name: 'dateFrom', required: false })
  @ApiQuery({ name: 'dateTo', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiResponse({ status: 200, type: MinibarHistoryResponse })
  async getMinibarHistory(@Query() query: GetMinibarHistoryRequest) {
    const result = await this.stockService.getMinibarHistory(query);
    return handleNatsResponse(result, 'Failed to get minibar history');
  }

  @Get('reports/department-cost')
  @Resource(CasbinResource.STOCK_REPORT)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Department cost report (Chi phi bo phan)' })
  @ApiQuery({ name: 'dateFrom', required: true })
  @ApiQuery({ name: 'dateTo', required: true })
  @ApiQuery({ name: 'department', required: false })
  @ApiResponse({ status: 200, type: DepartmentCostResponse })
  async getDepartmentCost(@Query() query: DepartmentCostRequest) {
    const result = await this.stockService.getDepartmentCost(query);
    return handleNatsResponse(result, 'Failed to generate department cost report');
  }

  @Get('reports/movement-detail')
  @Resource(CasbinResource.STOCK_REPORT)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Movement detail report (Lich su xuat nhap)' })
  @ApiQuery({ name: 'dateFrom', required: true })
  @ApiQuery({ name: 'dateTo', required: true })
  @ApiQuery({ name: 'itemId', required: false })
  @ApiQuery({ name: 'movementType', required: false, description: 'RECEIPT | ISSUE | ADJUSTMENT | TRANSFER' })
  @ApiQuery({ name: 'warehouseId', required: false })
  @ApiResponse({ status: 200, type: MovementDetailResponse })
  async getMovementDetail(@Query() query: MovementDetailRequest) {
    const result = await this.stockService.getMovementDetail(query);
    return handleNatsResponse(result, 'Failed to generate movement detail report');
  }

  @Get('reports/supplier-history')
  @Resource(CasbinResource.STOCK_REPORT)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Supplier purchase history (Mua hang NCC)' })
  @ApiQuery({ name: 'dateFrom', required: true })
  @ApiQuery({ name: 'dateTo', required: true })
  @ApiQuery({ name: 'supplierId', required: false })
  @ApiResponse({ status: 200, type: SupplierHistoryResponse })
  async getSupplierHistory(@Query() query: SupplierHistoryRequest) {
    const result = await this.stockService.getSupplierHistory(query);
    return handleNatsResponse(result, 'Failed to generate supplier history report');
  }

  @Get('reports/minibar-revenue')
  @Resource(CasbinResource.STOCK_REPORT)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Minibar revenue report (Doanh thu minibar)' })
  @ApiQuery({ name: 'dateFrom', required: true })
  @ApiQuery({ name: 'dateTo', required: true })
  @ApiResponse({ status: 200, type: MinibarRevenueResponse })
  async getMinibarRevenue(@Query() query: MinibarRevenueRequest) {
    const result = await this.stockService.getMinibarRevenue(query);
    return handleNatsResponse(result, 'Failed to generate minibar revenue report');
  }

  @Get('reports/variance')
  @Resource(CasbinResource.STOCK_REPORT)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Variance report from stock takes (Bao cao chenh lech)' })
  @ApiQuery({ name: 'dateFrom', required: false })
  @ApiQuery({ name: 'dateTo', required: false })
  @ApiQuery({ name: 'status', required: false })
  @ApiResponse({ status: 200, type: VarianceReportResponse })
  async getVarianceReport(@Query() query: VarianceReportRequest) {
    const result = await this.stockService.getVarianceReport(query);
    return handleNatsResponse(result, 'Failed to generate variance report');
  }

  @Get('reports/expiry')
  @Resource(CasbinResource.STOCK_REPORT)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Expiry report (Bao cao han su dung)' })
  @ApiQuery({ name: 'daysAhead', required: false, description: 'Days ahead to check (default 30)' })
  @ApiQuery({ name: 'category', required: false, description: 'Filter by item category' })
  @ApiQuery({ name: 'warehouseId', required: false, description: 'Filter by warehouse ID' })
  @ApiResponse({ status: 200, type: ExpiryReportResponse })
  async getExpiryReport(@Query() query: ExpiryReportRequest) {
    const result = await this.stockService.getExpiryReport(query);
    return handleNatsResponse(result, 'Failed to generate expiry report');
  }

  @Post('issues/batch')
  @Resource(CasbinResource.STOCK_ISSUE)
  @Action(CasbinAction.CREATE)
  @ApiOperation({ summary: 'Batch stock issue for multiple rooms' })
  @ApiBody({ type: BatchStockIssueRequest })
  @ApiResponse({ status: 201, type: BatchStockIssueResponse })
  async createBatchIssue(@Body() body: BatchStockIssueRequest, @Req() req: any) {
    const userName = req.user?.name || req.user?.email || '';
    const result = await this.stockService.createBatchIssue({
      ...body,
      issuedBy: body.issuedBy || req.user?.sub,
      issuedByName: body.issuedByName || userName,
    });
    return handleNatsResponse(result, 'Failed to create batch stock issue');
  }

  // ─── Warehouses ───

  @Get('warehouses')
  @Resource(CasbinResource.STOCK_WAREHOUSE)
  @Action(CasbinAction.LIST)
  @ApiOperation({ summary: 'List warehouses' })
  @ApiQuery({ name: 'tenantId', required: true })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiQuery({ name: 'isActive', required: false, type: Boolean })
  @ApiQuery({ name: 'scope', required: false, description: 'HOTEL or CHAIN' })
  @ApiResponse({ status: 200, type: [WarehouseResponse] })
  async findWarehouses(@Query() query: any) {
    const result = await this.stockService.findWarehouses(query);
    return result;
  }

  @Post('warehouses')
  @Resource(CasbinResource.STOCK_WAREHOUSE)
  @Action(CasbinAction.CREATE)
  @ApiOperation({ summary: 'Create a warehouse' })
  @ApiBody({ type: CreateWarehouseRequest })
  @ApiResponse({ status: 201, description: 'Warehouse created', type: WarehouseResponse })
  async createWarehouse(@Body() body: CreateWarehouseRequest) {
    const result = await this.stockService.createWarehouse(body);
    return handleNatsResponse(result, 'Failed to create warehouse');
  }

  @Put('warehouses/:id')
  @Resource(CasbinResource.STOCK_WAREHOUSE)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Update a warehouse' })
  @ApiParam({ name: 'id', description: 'Warehouse ID' })
  @ApiBody({ type: UpdateWarehouseRequest })
  @ApiResponse({ status: 200, description: 'Warehouse updated', type: WarehouseResponse })
  async updateWarehouse(@Param('id') id: string, @Body() body: UpdateWarehouseRequest) {
    const result = await this.stockService.updateWarehouse({ ...body, id });
    return handleNatsResponse(result, 'Failed to update warehouse');
  }

  @Delete('warehouses/:id')
  @Resource(CasbinResource.STOCK_WAREHOUSE)
  @Action(CasbinAction.DELETE)
  @ApiOperation({ summary: 'Delete a warehouse (must have no stock)' })
  @ApiParam({ name: 'id', description: 'Warehouse ID' })
  async deleteWarehouse(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ) {
    const result = await this.stockService.deleteWarehouse({ id, tenantId, hotelId });
    return handleNatsResponse(result, 'Failed to delete warehouse');
  }

  @Get('warehouses/:id/items')
  @Resource(CasbinResource.STOCK_WAREHOUSE)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get items in a warehouse with stock levels' })
  @ApiParam({ name: 'id', description: 'Warehouse ID' })
  @ApiQuery({ name: 'tenantId', required: true })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'category', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: 200 })
  async getWarehouseItems(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query() query: any,
  ) {
    const result = await this.stockService.getWarehouseItems({
      ...query, tenantId, warehouseId: id,
    });
    return handleNatsResponse(result, 'Failed to get warehouse items');
  }

  @Get('items/:id/stock')
  @Resource(CasbinResource.STOCK_WAREHOUSE)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get per-warehouse stock breakdown for an item' })
  @ApiParam({ name: 'id', description: 'Item ID' })
  @ApiResponse({ status: 200, description: 'Per-warehouse stock breakdown', type: [WarehouseStockItemResponse] })
  async getItemWarehouseStock(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ) {
    const result = await this.stockService.getItemWarehouseStock({ itemId: id, tenantId, hotelId });
    return result;
  }

  // ─── Stock Takes ───

  @Post('takes')
  @Resource(CasbinResource.STOCK_ADJUSTMENT)
  @Action(CasbinAction.CREATE)
  @ApiOperation({ summary: 'Create stock take (kiem ke kho)' })
  @ApiBody({ type: CreateStockTakeRequest })
  @ApiResponse({ status: 201, type: StockTakeResponse })
  async createStockTake(@Body() body: CreateStockTakeRequest, @Req() req: any) {
    const userName = req.user?.name || req.user?.email || '';
    const result = await this.stockService.createStockTake({
      ...body,
      performedBy: req.user?.sub,
      performedByName: body.performedByName || userName,
    });
    return handleNatsResponse(result, 'Failed to create stock take');
  }

  @Get('takes')
  @Resource(CasbinResource.STOCK_ADJUSTMENT)
  @Action(CasbinAction.LIST)
  @ApiOperation({ summary: 'List stock takes' })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'dateFrom', required: false })
  @ApiQuery({ name: 'dateTo', required: false })
  @ApiResponse({ status: 200, type: [StockTakeResponse] })
  async findStockTakes(@Query() query: FindStockTakesRequest) {
    const result = await this.stockService.findStockTakes(query);
    return handleNatsResponse(result, 'Failed to find stock takes');
  }

  @Get('takes/:id')
  @Resource(CasbinResource.STOCK_ADJUSTMENT)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get stock take by ID' })
  @ApiParam({ name: 'id' })
  @ApiResponse({ status: 200, type: StockTakeResponse })
  async findOneStockTake(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ) {
    const result = await this.stockService.findOneStockTake({ tenantId, hotelId, id });
    return handleNatsResponse(result, 'Failed to find stock take');
  }

  @Post('takes/:id/approve')
  @Resource(CasbinResource.STOCK_ADJUSTMENT)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Approve stock take (creates adjustments)' })
  @ApiParam({ name: 'id' })
  @ApiBody({ type: ApproveStockTakeRequest })
  @ApiResponse({ status: 200, type: StockTakeResponse })
  async approveStockTake(@Param('id') id: string, @Body() body: ApproveStockTakeRequest, @Req() req: any) {
    const userName = req.user?.name || req.user?.email || '';
    const result = await this.stockService.approveStockTake({
      ...body,
      id,
      approvedBy: req.user?.sub,
      approvedByName: body.approvedByName || userName,
    });
    return handleNatsResponse(result, 'Failed to approve stock take');
  }

  // ─── Minibar Templates ───

  @Post('minibar-templates')
  @Resource(CasbinResource.STOCK_ITEM)
  @Action(CasbinAction.CREATE)
  @ApiOperation({ summary: 'Create minibar template' })
  @ApiBody({ type: CreateMinibarTemplateRequest })
  @ApiResponse({ status: 201, type: MinibarTemplateResponse })
  async createMinibarTemplate(@Body() body: CreateMinibarTemplateRequest) {
    const result = await this.stockService.createMinibarTemplate(body);
    return handleNatsResponse(result, 'Failed to create minibar template');
  }

  @Get('minibar-templates')
  @Resource(CasbinResource.STOCK_ITEM)
  @Action(CasbinAction.LIST)
  @ApiOperation({ summary: 'List minibar templates' })
  @ApiQuery({ name: 'roomTypeId', required: false })
  @ApiQuery({ name: 'isActive', required: false, type: Boolean })
  @ApiResponse({ status: 200, type: [MinibarTemplateResponse] })
  async findMinibarTemplates(@Query() query: FindMinibarTemplatesRequest) {
    const result = await this.stockService.findMinibarTemplates(query);
    return handleNatsResponse(result, 'Failed to find minibar templates');
  }

  @Get('minibar-templates/:id')
  @Resource(CasbinResource.STOCK_ITEM)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get minibar template by ID' })
  @ApiParam({ name: 'id' })
  @ApiResponse({ status: 200, type: MinibarTemplateResponse })
  async findOneMinibarTemplate(@Param('id') id: string, @Query() query: FindOneMinibarTemplateRequest) {
    const result = await this.stockService.findOneMinibarTemplate({ ...query, id });
    return handleNatsResponse(result, 'Failed to find minibar template');
  }

  @Put('minibar-templates/:id')
  @Resource(CasbinResource.STOCK_ITEM)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Update minibar template' })
  @ApiParam({ name: 'id' })
  @ApiBody({ type: UpdateMinibarTemplateRequest })
  @ApiResponse({ status: 200, type: MinibarTemplateResponse })
  async updateMinibarTemplate(@Param('id') id: string, @Body() body: UpdateMinibarTemplateRequest) {
    const result = await this.stockService.updateMinibarTemplate({ ...body, id });
    return handleNatsResponse(result, 'Failed to update minibar template');
  }

  @Delete('minibar-templates/:id')
  @Resource(CasbinResource.STOCK_ITEM)
  @Action(CasbinAction.DELETE)
  @ApiOperation({ summary: 'Delete minibar template' })
  @ApiParam({ name: 'id' })
  @ApiResponse({ status: 200 })
  async deleteMinibarTemplate(@Param('id') id: string, @Query() query: DeleteMinibarTemplateRequest) {
    const result = await this.stockService.deleteMinibarTemplate({ ...query, id });
    return handleNatsResponse(result, 'Failed to delete minibar template');
  }

  // ─── Requisitions ───

  @Post('requisitions')
  @Resource(CasbinResource.STOCK_REQUISITION)
  @Action(CasbinAction.CREATE)
  @ApiOperation({ summary: 'Create requisition (hotel requests from chain warehouse)' })
  @ApiBody({ type: CreateRequisitionRequest })
  @ApiResponse({ status: 201, type: RequisitionResponse })
  async createRequisition(@Body() body: CreateRequisitionRequest, @Req() req: any) {
    const result = await this.stockService.createRequisition({
      ...body,
      requestedBy: body.requestedBy || req.user?.sub,
      requestedByName: body.requestedByName || req.user?.name || req.user?.email || '',
    });
    return handleNatsResponse(result, 'Failed to create requisition');
  }

  @Get('requisitions')
  @Resource(CasbinResource.STOCK_REQUISITION)
  @Action(CasbinAction.LIST)
  @ApiOperation({ summary: 'List requisitions' })
  @ApiResponse({ status: 200, type: [RequisitionResponse] })
  async findRequisitions(@Query() query: FindRequisitionsRequest) {
    const result = await this.stockService.findRequisitions(query);
    return handleNatsResponse(result, 'Failed to find requisitions');
  }

  @Get('requisitions/:id')
  @Resource(CasbinResource.STOCK_REQUISITION)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get requisition by ID' })
  @ApiParam({ name: 'id' })
  @ApiQuery({ name: 'tenantId', required: true })
  @ApiResponse({ status: 200, type: RequisitionResponse })
  async findOneRequisition(@Param('id') id: string, @Query('tenantId') tenantId: string) {
    const result = await this.stockService.findOneRequisition({ tenantId, id });
    return handleNatsResponse(result, 'Requisition not found');
  }

  @Post('requisitions/:id/submit')
  @Resource(CasbinResource.STOCK_REQUISITION)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Submit requisition for approval' })
  @ApiParam({ name: 'id' })
  @ApiBody({ type: SubmitRequisitionRequest })
  @ApiResponse({ status: 200, type: RequisitionResponse })
  async submitRequisition(@Param('id') id: string, @Body() body: SubmitRequisitionRequest) {
    const result = await this.stockService.submitRequisition({ ...body, id });
    return handleNatsResponse(result, 'Failed to submit requisition');
  }

  @Post('requisitions/:id/approve')
  @Resource(CasbinResource.STOCK_REQUISITION)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Approve requisition' })
  @ApiParam({ name: 'id' })
  @ApiBody({ type: ApproveRequisitionRequestDto })
  @ApiResponse({ status: 200, type: RequisitionResponse })
  async approveRequisition(@Param('id') id: string, @Body() body: ApproveRequisitionRequestDto, @Req() req: any) {
    const result = await this.stockService.approveRequisition({
      ...body, id,
      approvedBy: req.user?.sub,
      approvedByName: body.approvedByName || req.user?.name || req.user?.email || '',
    });
    return handleNatsResponse(result, 'Failed to approve requisition');
  }

  @Post('requisitions/:id/fulfill')
  @Resource(CasbinResource.STOCK_REQUISITION)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Fulfill requisition (creates inter-hotel transfer)' })
  @ApiParam({ name: 'id' })
  @ApiBody({ type: FulfillRequisitionRequest })
  @ApiResponse({ status: 200, type: RequisitionResponse })
  async fulfillRequisition(@Param('id') id: string, @Body() body: FulfillRequisitionRequest) {
    const result = await this.stockService.fulfillRequisition({ ...body, id });
    return handleNatsResponse(result, 'Failed to fulfill requisition');
  }

  @Post('requisitions/:id/reject')
  @Resource(CasbinResource.STOCK_REQUISITION)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Reject requisition' })
  @ApiParam({ name: 'id' })
  @ApiBody({ type: RejectRequisitionRequestDto })
  @ApiResponse({ status: 200, type: RequisitionResponse })
  async rejectRequisition(@Param('id') id: string, @Body() body: RejectRequisitionRequestDto, @Req() req: any) {
    const result = await this.stockService.rejectRequisition({
      ...body, id,
      rejectedBy: req.user?.sub,
    });
    return handleNatsResponse(result, 'Failed to reject requisition');
  }

  @Get('reports/hotel-overview')
  @Resource(CasbinResource.STOCK_REPORT)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Hotel stock overview dashboard (KPIs + warehouse breakdown)' })
  @ApiQuery({ name: 'tenantId', required: true })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiQuery({ name: 'warehouseId', required: false })
  @ApiResponse({ status: 200, type: HotelOverviewResponse })
  async getHotelOverview(@Query() query: any) {
    const result = await this.stockService.getHotelOverview(query);
    return handleNatsResponse(result, 'Failed to get hotel overview');
  }

  // ─── Chain Dashboard ───

  @Get('reports/chain-overview')
  @Resource(CasbinResource.STOCK_CHAIN_DASHBOARD)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Chain stock overview (aggregate across hotels)' })
  @ApiQuery({ name: 'tenantId', required: true })
  @ApiResponse({ status: 200, type: ChainStockOverviewResponse })
  async getChainStockOverview(@Query('tenantId') tenantId: string) {
    const result = await this.stockService.getChainStockOverview({ tenantId });
    const data = handleNatsResponse(result, 'Failed to get chain stock overview');

    // Enrich hotel names
    if (data?.hotels?.length) {
      try {
        const hotelsResult = await firstValueFrom(
          this.inventoryClient.send('hotels.findAll', { tenantId }),
        );
        const hotelMap = new Map<string, string>();
        const hotels = hotelsResult?.data || hotelsResult || [];
        if (Array.isArray(hotels)) {
          hotels.forEach((h: any) => hotelMap.set(h.id, h.name));
        }
        data.hotels.forEach((h: any) => {
          h.hotelName = hotelMap.get(h.hotelId) || h.hotelId;
        });
      } catch {
        // Fallback: keep hotelId as-is
      }
    }

    return data;
  }

  // ─── Inter-Hotel Transfers ───

  @Post('inter-hotel-transfers')
  @Resource(CasbinResource.STOCK_INTER_HOTEL_TRANSFER)
  @Action(CasbinAction.CREATE)
  @ApiOperation({ summary: 'Create inter-hotel transfer request' })
  @ApiBody({ type: CreateInterHotelTransferRequest })
  @ApiResponse({ status: 201, type: InterHotelTransferResponse })
  async createInterHotelTransfer(@Body() body: CreateInterHotelTransferRequest, @Req() req: any) {
    const userName = req.user?.name || req.user?.email || '';
    const result = await this.stockService.createInterHotelTransfer({
      ...body,
      requestedBy: body.requestedBy || req.user?.sub,
      requestedByName: body.requestedByName || userName,
    });
    return handleNatsResponse(result, 'Failed to create inter-hotel transfer');
  }

  @Get('inter-hotel-transfers')
  @Resource(CasbinResource.STOCK_INTER_HOTEL_TRANSFER)
  @Action(CasbinAction.LIST)
  @ApiOperation({ summary: 'List inter-hotel transfers' })
  @ApiQuery({ name: 'tenantId', required: true })
  @ApiQuery({ name: 'sourceHotelId', required: false })
  @ApiQuery({ name: 'destinationHotelId', required: false })
  @ApiQuery({ name: 'status', required: false })
  @ApiResponse({ status: 200, type: [InterHotelTransferResponse] })
  async findInterHotelTransfers(@Query() query: any) {
    const result = await this.stockService.findInterHotelTransfers(query);
    return handleNatsResponse(result, 'Failed to find inter-hotel transfers');
  }

  @Get('inter-hotel-transfers/:id')
  @Resource(CasbinResource.STOCK_INTER_HOTEL_TRANSFER)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get inter-hotel transfer by ID' })
  @ApiParam({ name: 'id' })
  @ApiQuery({ name: 'tenantId', required: true })
  @ApiResponse({ status: 200, type: InterHotelTransferResponse })
  async findOneInterHotelTransfer(@Param('id') id: string, @Query('tenantId') tenantId: string) {
    const result = await this.stockService.findOneInterHotelTransfer({ tenantId, id });
    return handleNatsResponse(result, 'Transfer not found');
  }

  @Post('inter-hotel-transfers/:id/approve')
  @Resource(CasbinResource.STOCK_INTER_HOTEL_TRANSFER)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Approve inter-hotel transfer' })
  @ApiParam({ name: 'id' })
  @ApiBody({ type: ApproveInterHotelTransferRequest })
  @ApiResponse({ status: 200, type: InterHotelTransferResponse })
  async approveInterHotelTransfer(@Param('id') id: string, @Body() body: ApproveInterHotelTransferRequest, @Req() req: any) {
    const result = await this.stockService.approveInterHotelTransfer({
      ...body, id,
      approvedBy: req.user?.sub,
      approvedByName: body.approvedByName || req.user?.name || req.user?.email || '',
    });
    return handleNatsResponse(result, 'Failed to approve transfer');
  }

  @Post('inter-hotel-transfers/:id/ship')
  @Resource(CasbinResource.STOCK_INTER_HOTEL_TRANSFER)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Ship inter-hotel transfer (deducts stock at source)' })
  @ApiParam({ name: 'id' })
  @ApiBody({ type: ShipInterHotelTransferRequest })
  @ApiResponse({ status: 200, type: InterHotelTransferResponse })
  async shipInterHotelTransfer(@Param('id') id: string, @Body() body: ShipInterHotelTransferRequest, @Req() req: any) {
    const result = await this.stockService.shipInterHotelTransfer({
      ...body, id,
      shippedBy: body.shippedBy || req.user?.sub,
      shippedByName: body.shippedByName || req.user?.name || req.user?.email || '',
    }) as any;
    if (result?.success === false) {
      const msg = result.message;
      throw new HttpException({
        statusCode: 400,
        message: typeof msg === 'object' ? (msg.vi || msg.en) : msg,
        messageVi: typeof msg === 'object' ? msg.vi : undefined,
        messageEn: typeof msg === 'object' ? msg.en : undefined,
      }, HttpStatus.BAD_REQUEST);
    }
    return handleNatsResponse(result, 'Failed to ship transfer', HttpStatus.BAD_REQUEST);
  }

  @Post('inter-hotel-transfers/:id/receive')
  @Resource(CasbinResource.STOCK_INTER_HOTEL_TRANSFER)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Receive inter-hotel transfer (adds stock at destination)' })
  @ApiParam({ name: 'id' })
  @ApiBody({ type: ReceiveInterHotelTransferRequest })
  @ApiResponse({ status: 200, type: InterHotelTransferResponse })
  async receiveInterHotelTransfer(@Param('id') id: string, @Body() body: ReceiveInterHotelTransferRequest, @Req() req: any) {
    const result = await this.stockService.receiveInterHotelTransfer({
      ...body, id,
      receivedBy: body.receivedBy || req.user?.sub,
      receivedByName: body.receivedByName || req.user?.name || req.user?.email || '',
    });
    return handleNatsResponse(result, 'Failed to receive transfer');
  }

  @Post('inter-hotel-transfers/:id/reject')
  @Resource(CasbinResource.STOCK_INTER_HOTEL_TRANSFER)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Reject inter-hotel transfer' })
  @ApiParam({ name: 'id' })
  @ApiBody({ type: RejectInterHotelTransferRequest })
  @ApiResponse({ status: 200, type: InterHotelTransferResponse })
  async rejectInterHotelTransfer(@Param('id') id: string, @Body() body: RejectInterHotelTransferRequest, @Req() req: any) {
    const result = await this.stockService.rejectInterHotelTransfer({
      ...body, id,
      rejectedBy: req.user?.sub,
    });
    return handleNatsResponse(result, 'Failed to reject transfer');
  }

  // ─── Stock Transfers ───

  @Get('transfers')
  @Resource(CasbinResource.STOCK_TRANSFER)
  @Action(CasbinAction.LIST)
  @ApiOperation({ summary: 'List stock transfers' })
  @ApiQuery({ name: 'fromWarehouseId', required: false })
  @ApiQuery({ name: 'toWarehouseId', required: false })
  @ApiQuery({ name: 'dateFrom', required: false })
  @ApiQuery({ name: 'dateTo', required: false })
  @ApiResponse({ status: 200, description: 'Paginated list of stock transfers' })
  async findStockTransfers(@Query() query: any) {
    const result = await this.stockService.findStockTransfers(query);
    return result;
  }

  @Get('transfers/:id')
  @Resource(CasbinResource.STOCK_TRANSFER)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get stock transfer detail' })
  @ApiParam({ name: 'id', description: 'Stock Transfer ID' })
  @ApiResponse({ status: 200, description: 'Stock transfer detail', type: StockTransferResponse })
  async findOneStockTransfer(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ) {
    const result = await this.stockService.findOneStockTransfer({ id, tenantId, hotelId });
    return handleNatsResponse(result, 'Stock transfer not found');
  }

  @Post('transfers')
  @Resource(CasbinResource.STOCK_TRANSFER)
  @Action(CasbinAction.CREATE)
  @ApiOperation({ summary: 'Create stock transfer between warehouses' })
  @ApiBody({ type: CreateStockTransferRequest })
  @ApiResponse({ status: 201, description: 'Stock transfer created', type: StockTransferResponse })
  async createStockTransfer(@Body() body: CreateStockTransferRequest, @Req() req: any) {
    const userName = req.user?.name || req.user?.email || '';
    const result = await this.stockService.createStockTransfer({
      ...body,
      transferredBy: body.transferredBy || req.user?.sub,
      transferredByName: body.transferredByName || userName,
    });
    return handleNatsResponse(result, 'Failed to create stock transfer');
  }
}
