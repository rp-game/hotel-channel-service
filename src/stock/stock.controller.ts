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
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource, CasbinAction } from '../casbin/interfaces/casbin.constants';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { StockService } from './stock.service';

@ApiTags('stock')
@Controller('stock')
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
export class StockController {
  constructor(private readonly stockService: StockService) {}

  // ─── Items ───

  @Get('items')
  @Resource(CasbinResource.STOCK_ITEM)
  @Action(CasbinAction.LIST)
  @ApiOperation({ summary: 'List stock items' })
  async findItems(@Query() query: any) {
    const result = await this.stockService.findItems(query);
    return result;
  }

  @Get('items/:id')
  @Resource(CasbinResource.STOCK_ITEM)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get item detail with movement history' })
  async findOneItem(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ) {
    const result = await this.stockService.findOneItem({
      id,
      tenantId,
      hotelId,
    });
    return handleNatsResponse(result, 'Item not found');
  }

  @Post('items')
  @Resource(CasbinResource.STOCK_ITEM)
  @Action(CasbinAction.CREATE)
  @ApiOperation({ summary: 'Create stock item' })
  async createItem(@Body() body: any) {
    const result = await this.stockService.createItem(body);
    return handleNatsResponse(result, 'Failed to create item');
  }

  @Put('items/:id')
  @Resource(CasbinResource.STOCK_ITEM)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Update stock item' })
  async updateItem(@Param('id') id: string, @Body() body: any) {
    const result = await this.stockService.updateItem({ ...body, id });
    return handleNatsResponse(result, 'Failed to update item');
  }

  @Delete('items/:id')
  @Resource(CasbinResource.STOCK_ITEM)
  @Action(CasbinAction.DELETE)
  @ApiOperation({ summary: 'Soft delete stock item' })
  async deleteItem(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ) {
    const result = await this.stockService.deleteItem({
      id,
      tenantId,
      hotelId,
    });
    return handleNatsResponse(result, 'Failed to delete item');
  }

  // ─── Suppliers ───

  @Get('suppliers')
  @Resource(CasbinResource.STOCK_SUPPLIER)
  @Action(CasbinAction.LIST)
  @ApiOperation({ summary: 'List suppliers' })
  async findSuppliers(@Query() query: any) {
    const result = await this.stockService.findSuppliers(query);
    return result;
  }

  @Get('suppliers/:id')
  @Resource(CasbinResource.STOCK_SUPPLIER)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get supplier detail' })
  async findOneSupplier(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ) {
    const result = await this.stockService.findOneSupplier({
      id,
      tenantId,
      hotelId,
    });
    return handleNatsResponse(result, 'Supplier not found');
  }

  @Post('suppliers')
  @Resource(CasbinResource.STOCK_SUPPLIER)
  @Action(CasbinAction.CREATE)
  @ApiOperation({ summary: 'Create supplier' })
  async createSupplier(@Body() body: any) {
    const result = await this.stockService.createSupplier(body);
    return handleNatsResponse(result, 'Failed to create supplier');
  }

  @Put('suppliers/:id')
  @Resource(CasbinResource.STOCK_SUPPLIER)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Update supplier' })
  async updateSupplier(@Param('id') id: string, @Body() body: any) {
    const result = await this.stockService.updateSupplier({ ...body, id });
    return handleNatsResponse(result, 'Failed to update supplier');
  }

  @Delete('suppliers/:id')
  @Resource(CasbinResource.STOCK_SUPPLIER)
  @Action(CasbinAction.DELETE)
  @ApiOperation({ summary: 'Soft delete supplier' })
  async deleteSupplier(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ) {
    const result = await this.stockService.deleteSupplier({
      id,
      tenantId,
      hotelId,
    });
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
  async createGoodsReceipt(@Body() body: any, @Req() req: any) {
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
    return handleNatsResponse(result, 'Failed to create stock issue');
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
  async getInOutBalanceReport(@Query() query: any) {
    const result = await this.stockService.getInOutBalanceReport(query);
    return handleNatsResponse(
      result,
      'Failed to generate in-out balance report',
    );
  }
}
