import {
  Controller, Get, Post, Put, Delete, Body, Param, Query,
  UseGuards, Req, ParseUUIDPipe, HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource, CasbinAction } from '../casbin/interfaces/casbin.constants';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { PricingService } from './pricing.service';

@ApiTags('Vouchers')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('pricing/vouchers')
export class VouchersController {
  constructor(private readonly pricingService: PricingService) {}

  @Post()
  @ApiOperation({ summary: 'Create a single voucher' })
  @ApiResponse({ status: 201, description: 'Voucher created' })
  @Resource(CasbinResource.VOUCHER)
  @Action(CasbinAction.CREATE)
  async create(@Body() dto: any, @Req() req: any) {
    const tenantId = dto.tenantId || req.user?.tenantId;
    const hotelId = dto.hotelId || req.user?.hotelId;
    const response = await this.pricingService.createVoucher({
      ...dto, tenantId, hotelId, createdBy: req.user?.userId || req.user?.id,
    });
    return handleNatsResponse(response, 'Failed to create voucher', HttpStatus.BAD_REQUEST);
  }

  @Post('batch')
  @ApiOperation({ summary: 'Create vouchers in batch' })
  @ApiResponse({ status: 201, description: 'Batch of vouchers created' })
  @Resource(CasbinResource.VOUCHER)
  @Action(CasbinAction.CREATE)
  async createBatch(@Body() dto: any, @Req() req: any) {
    const tenantId = dto.tenantId || req.user?.tenantId;
    const hotelId = dto.hotelId || req.user?.hotelId;
    const response = await this.pricingService.createVoucherBatch({
      ...dto, tenantId, hotelId, createdBy: req.user?.userId || req.user?.id,
    });
    return handleNatsResponse(response, 'Failed to create voucher batch', HttpStatus.BAD_REQUEST);
  }

  @Get()
  @ApiOperation({ summary: 'List vouchers with filters' })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'batchId', required: false })
  @ApiQuery({ name: 'source', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiResponse({ status: 200, description: 'Vouchers list' })
  @Resource(CasbinResource.VOUCHER)
  @Action(CasbinAction.LIST)
  async findAll(@Query() query: any, @Req() req: any) {
    const tenantId = query.tenantId || req.user?.tenantId;
    const hotelId = query.hotelId || req.user?.hotelId;
    const response = await this.pricingService.getVouchers({
      ...query, tenantId, hotelId,
    });
    return handleNatsResponse(response, 'Failed to list vouchers');
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get voucher by ID' })
  @ApiParam({ name: 'id', description: 'Voucher ID' })
  @ApiResponse({ status: 200, description: 'Voucher details' })
  @Resource(CasbinResource.VOUCHER)
  @Action(CasbinAction.READ)
  async findOne(@Param('id', ParseUUIDPipe) id: string, @Req() req: any) {
    const tenantId = req.user?.tenantId;
    const response = await this.pricingService.getVoucherById({ id, tenantId });
    return handleNatsResponse(response, 'Voucher not found', HttpStatus.NOT_FOUND);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a voucher (only when ACTIVE)' })
  @ApiParam({ name: 'id', description: 'Voucher ID' })
  @ApiResponse({ status: 200, description: 'Voucher updated' })
  @Resource(CasbinResource.VOUCHER)
  @Action(CasbinAction.UPDATE)
  async update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: any, @Req() req: any) {
    const tenantId = req.user?.tenantId;
    const response = await this.pricingService.updateVoucher({ ...dto, id, tenantId });
    return handleNatsResponse(response, 'Failed to update voucher', HttpStatus.BAD_REQUEST);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Cancel a voucher' })
  @ApiParam({ name: 'id', description: 'Voucher ID' })
  @ApiResponse({ status: 200, description: 'Voucher cancelled' })
  @Resource(CasbinResource.VOUCHER)
  @Action(CasbinAction.DELETE)
  async delete(@Param('id', ParseUUIDPipe) id: string, @Req() req: any) {
    const tenantId = req.user?.tenantId;
    const response = await this.pricingService.deleteVoucher({ id, tenantId });
    return handleNatsResponse(response, 'Failed to cancel voucher', HttpStatus.BAD_REQUEST);
  }

  @Post('validate')
  @ApiOperation({ summary: 'Validate a voucher code' })
  @ApiResponse({ status: 200, description: 'Validation result' })
  @Resource(CasbinResource.VOUCHER)
  @Action(CasbinAction.READ)
  async validate(@Body() dto: any, @Req() req: any) {
    const tenantId = dto.tenantId || req.user?.tenantId;
    const hotelId = dto.hotelId || req.user?.hotelId;
    const response = await this.pricingService.validateVoucher({ ...dto, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to validate voucher', HttpStatus.BAD_REQUEST);
  }
}
