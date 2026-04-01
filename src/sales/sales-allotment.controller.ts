import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Query,
  Param,
  Body,
  Req,
  UseGuards,
  ValidationPipe,
  ParseUUIDPipe,
  BadRequestException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource, CasbinAction } from '../casbin/interfaces/casbin.constants';
import { SalesService } from './sales.service';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { parseOptionalId } from '../common/utils/parse-optional-id.util';
import {
  CreateAllotmentDto,
  UpdateAllotmentDto,
  FindAllotmentsQueryDto,
  AllotmentResponseDto,
  AllotmentListResponseDto,
  AllotmentReleaseDto,
  AllotmentStopSellDto,
  AllotmentPickupResponseDto,
  AllotmentSummaryResponseDto,
  AllotmentAvailabilityResponseDto,
  CheckAllotmentAvailabilityQueryDto,
} from '@hotel/contracts/sales/rest';

@ApiTags('Sales - Allotments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('sales/allotments')
export class SalesAllotmentController {
  constructor(private readonly salesService: SalesService) {}

  @Post()
  @Resource(CasbinResource.ALLOTMENT)
  @Action(CasbinAction.CREATE)
  @ApiOperation({ summary: 'Create a new allotment' })
  @ApiResponse({ status: 201, type: AllotmentResponseDto })
  async create(
    @Body(new ValidationPipe({ transform: true })) dto: CreateAllotmentDto,
    @Req() req: any,
  ) {
    const hotelId = dto.hotelId ?? req.user.hotelId;
    if (!hotelId) {
      throw new BadRequestException('hotelId is required');
    }
    const result = await this.salesService.createAllotment({
      ...dto,
      tenantId: req.user.tenantId,
      hotelId,
      createdBy: req.user.sub || req.user.id,
      createdByName: req.user.name || req.user.email,
    });
    return handleNatsResponse(result, 'Failed to create allotment');
  }

  @Get()
  @Resource(CasbinResource.ALLOTMENT)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'List allotments with filters' })
  @ApiResponse({ status: 200, type: AllotmentListResponseDto })
  async findAll(
    @Query(new ValidationPipe({ transform: true })) query: FindAllotmentsQueryDto,
    @Req() req: any,
  ) {
    const result = await this.salesService.findAllotments({
      ...query,
      tenantId: req.user.tenantId,
      hotelId: parseOptionalId(query.hotelId) ?? (req.user.hotelId || undefined),
    });
    return handleNatsResponse(result, 'Failed to list allotments');
  }

  @Get('summary')
  @Resource(CasbinResource.ALLOTMENT)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get allotment summary statistics' })
  @ApiResponse({ status: 200, type: AllotmentSummaryResponseDto })
  async getSummary(@Req() req: any) {
    const result = await this.salesService.getAllotmentSummary({
      tenantId: req.user.tenantId,
      hotelId: req.user.hotelId || undefined,
    });
    return handleNatsResponse(result, 'Failed to get allotment summary');
  }

  @Get('check-availability')
  @Resource(CasbinResource.ALLOTMENT)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Check allotment availability for a partner' })
  @ApiResponse({ status: 200, type: AllotmentAvailabilityResponseDto })
  async checkAvailability(
    @Query(new ValidationPipe({ transform: true })) query: CheckAllotmentAvailabilityQueryDto,
    @Req() req: any,
  ) {
    const result = await this.salesService.checkAllotmentAvailability({
      ...query,
      tenantId: req.user.tenantId,
      hotelId: req.user.hotelId,
    });
    return handleNatsResponse(result, 'Failed to check availability');
  }

  @Get(':id')
  @Resource(CasbinResource.ALLOTMENT)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get allotment details' })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({ status: 200, type: AllotmentResponseDto })
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: any,
  ) {
    const result = await this.salesService.getAllotment({
      tenantId: req.user.tenantId,
      allotmentId: id,
    });
    return handleNatsResponse(result, 'Failed to get allotment');
  }

  @Put(':id')
  @Resource(CasbinResource.ALLOTMENT)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Update allotment' })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({ status: 200, type: AllotmentResponseDto })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ValidationPipe({ transform: true })) dto: UpdateAllotmentDto,
    @Req() req: any,
  ) {
    const result = await this.salesService.updateAllotment({
      ...dto,
      tenantId: req.user.tenantId,
      allotmentId: id,
    });
    return handleNatsResponse(result, 'Failed to update allotment');
  }

  @Delete(':id')
  @Resource(CasbinResource.ALLOTMENT)
  @Action(CasbinAction.DELETE)
  @ApiOperation({ summary: 'Close allotment' })
  @ApiParam({ name: 'id', type: String })
  async delete(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: any,
  ) {
    const result = await this.salesService.deleteAllotment({
      tenantId: req.user.tenantId,
      allotmentId: id,
    });
    return handleNatsResponse(result, 'Failed to close allotment');
  }

  @Post(':id/release')
  @Resource(CasbinResource.ALLOTMENT)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Manual early release' })
  @ApiParam({ name: 'id', type: String })
  async release(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ValidationPipe({ transform: true })) dto: AllotmentReleaseDto,
    @Req() req: any,
  ) {
    const result = await this.salesService.releaseAllotment({
      ...dto,
      tenantId: req.user.tenantId,
      allotmentId: id,
    });
    return handleNatsResponse(result, 'Failed to release allotment');
  }

  @Post(':id/stop-sell')
  @Resource(CasbinResource.ALLOTMENT)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Stop sell / resume sell for specific dates' })
  @ApiParam({ name: 'id', type: String })
  async stopSell(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ValidationPipe({ transform: true })) dto: AllotmentStopSellDto,
    @Req() req: any,
  ) {
    const result = await this.salesService.stopSellAllotment({
      ...dto,
      tenantId: req.user.tenantId,
      allotmentId: id,
    });
    return handleNatsResponse(result, 'Failed to update stop-sell');
  }

  @Get(':id/pickup')
  @Resource(CasbinResource.ALLOTMENT)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get pickup report for allotment' })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({ status: 200, type: AllotmentPickupResponseDto })
  async getPickup(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('roomTypeId') roomTypeId?: string,
    @Req() req?: any,
  ) {
    const result = await this.salesService.getAllotmentPickup({
      tenantId: req.user.tenantId,
      allotmentId: id,
      startDate,
      endDate,
      roomTypeId,
    });
    return handleNatsResponse(result, 'Failed to get pickup report');
  }
}
