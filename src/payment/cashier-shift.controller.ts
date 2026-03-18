import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
  ParseUUIDPipe,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiParam, ApiBearerAuth } from '@nestjs/swagger';
import { PaymentService } from './payment.service';
import { HotelsService } from '../tenants/hotels.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource, CasbinAction } from '../casbin/interfaces/casbin.constants';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import {
  OpenCashierShiftDto,
  CloseCashierShiftDto,
  ForceCloseCashierShiftDto,
  CashierShiftDto,
  CashierShiftDetailDto,
} from '@hotel/contracts/payment';

@ApiTags('Cashier Shifts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('payment/cashier-shifts')
export class CashierShiftController {
  constructor(
    private readonly paymentService: PaymentService,
    private readonly hotelsService: HotelsService,
  ) {}

  private getTenantAndHotelId(req: any, queryOrBody: any): { tenantId: string; hotelId: string } {
    const tenantId = queryOrBody.tenantId || req.user?.tenantId;
    const hotelId = queryOrBody.hotelId || req.user?.hotelId;
    return { tenantId, hotelId };
  }

  @Post('open')
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.CREATE)
  @ApiOperation({ summary: 'Open a new cashier shift' })
  @ApiResponse({ status: 201, description: 'Shift opened', type: CashierShiftDto })
  async openShift(@Body() body: OpenCashierShiftDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, body);
    const staffId = req.user?.id || req.user?.sub;
    const staffName = req.user?.name || req.user?.email || 'Unknown';

    // Fetch hotel settings for timezone and shift config
    let timezone = 'Asia/Ho_Chi_Minh';
    let shiftConfig: any;
    if (hotelId) {
      try {
        const settingsResponse = await this.hotelsService.getSettings(hotelId);
        if (settingsResponse?.success && settingsResponse?.data?.operationSettings) {
          timezone = settingsResponse.data.operationSettings.timezone || timezone;
          shiftConfig = settingsResponse.data.operationSettings.shiftConfig;
        }
      } catch {
        // Use defaults if settings fetch fails
      }
    }

    const response = await this.paymentService.openCashierShift({
      tenantId,
      hotelId,
      staffId,
      staffName,
      openingBalance: body.openingBalance,
      timezone,
      shiftConfig,
    });
    return handleNatsResponse(response, 'Failed to open cashier shift', HttpStatus.BAD_REQUEST);
  }

  @Get('active')
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get current staff\'s active (open) shift' })
  @ApiResponse({ status: 200, description: 'Active shift or null', type: CashierShiftDto })
  async getActiveShift(@Query() query: any, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const staffId = req.user?.id || req.user?.sub;

    const response = await this.paymentService.getActiveCashierShift({
      tenantId,
      hotelId,
      staffId,
    });
    return handleNatsResponse(response, 'Failed to get active shift', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get()
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.LIST)
  @ApiOperation({ summary: 'List cashier shifts with filters' })
  @ApiQuery({ name: 'staffId', required: false })
  @ApiQuery({ name: 'status', required: false, enum: ['OPEN', 'CLOSED', 'FORCE_CLOSED'] })
  @ApiQuery({ name: 'dateFrom', required: false })
  @ApiQuery({ name: 'dateTo', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  async findShifts(@Query() query: any, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);

    const response = await this.paymentService.findCashierShifts({
      tenantId,
      hotelId,
      staffId: query.staffId,
      status: query.status,
      dateFrom: query.dateFrom,
      dateTo: query.dateTo,
      page: query.page ? parseInt(query.page, 10) : undefined,
      limit: query.limit ? parseInt(query.limit, 10) : undefined,
    });
    return handleNatsResponse(response, 'Failed to find cashier shifts', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get(':id')
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get a cashier shift by ID with payment summary' })
  @ApiParam({ name: 'id', description: 'Shift ID' })
  @ApiResponse({ status: 200, description: 'Shift details', type: CashierShiftDetailDto })
  async getShiftById(@Param('id', ParseUUIDPipe) id: string, @Query() query: any, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);

    const response = await this.paymentService.getCashierShiftById({
      tenantId,
      hotelId,
      id,
    });
    return handleNatsResponse(response, 'Failed to get cashier shift', HttpStatus.NOT_FOUND);
  }

  @Post(':id/close')
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Close a cashier shift' })
  @ApiParam({ name: 'id', description: 'Shift ID' })
  @ApiResponse({ status: 200, description: 'Shift closed', type: CashierShiftDto })
  async closeShift(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: CloseCashierShiftDto,
    @Req() req: any,
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, body);
    const closedBy = req.user?.id || req.user?.sub;

    const response = await this.paymentService.closeCashierShift({
      tenantId,
      hotelId,
      shiftId: id,
      closingBalance: body.closingBalance,
      notes: body.notes,
      closedBy,
    });
    return handleNatsResponse(response, 'Failed to close cashier shift', HttpStatus.BAD_REQUEST);
  }

  @Post(':id/force-close')
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Force-close a cashier shift (manager action)' })
  @ApiParam({ name: 'id', description: 'Shift ID' })
  @ApiResponse({ status: 200, description: 'Shift force-closed', type: CashierShiftDto })
  async forceCloseShift(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: ForceCloseCashierShiftDto,
    @Req() req: any,
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, body);
    const closedBy = req.user?.id || req.user?.sub;

    const response = await this.paymentService.forceCloseCashierShift({
      tenantId,
      hotelId,
      shiftId: id,
      closingBalance: body.closingBalance,
      reason: body.reason,
      closedBy,
    });
    return handleNatsResponse(response, 'Failed to force-close cashier shift', HttpStatus.BAD_REQUEST);
  }
}
