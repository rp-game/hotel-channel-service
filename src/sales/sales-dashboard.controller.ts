import {
  Controller,
  Get,
  Query,
  Req,
  UseGuards,
  ValidationPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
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
  GetSalesDashboardQueryDto,
  SalesDashboardResponseDto,
  GetPickupReportDto,
  PickupReportResponseDto,
} from '@hotel/contracts/sales/rest';
import type { GetSalesDashboardNatsRequest } from '@hotel/contracts/sales/nats';

@ApiTags('Sales - Dashboard')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('sales/dashboard')
export class SalesDashboardController {
  constructor(private readonly salesService: SalesService) {}

  @Get()
  @Resource(CasbinResource.SALES_DASHBOARD)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get sales dashboard data' })
  @ApiResponse({ status: 200, type: SalesDashboardResponseDto })
  async getDashboard(
    @Query(new ValidationPipe({ transform: true })) query: GetSalesDashboardQueryDto,
    @Req() req: any,
  ) {
    const natsRequest: GetSalesDashboardNatsRequest = {
      ...query,
      tenantId: req.user.tenantId,
      hotelId: parseOptionalId(query.hotelId) ?? parseOptionalId(req.user.hotelId) ?? '',
    };
    const response = await this.salesService.getSalesDashboard(natsRequest);
    return handleNatsResponse(response, 'Failed to get sales dashboard');
  }

  @Get('pickup')
  @Resource(CasbinResource.SALES_DASHBOARD)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Pickup report: new bookings for future stay dates' })
  @ApiResponse({ status: 200, description: 'Pickup report data', type: PickupReportResponseDto })
  async getPickup(
    @Query(new ValidationPipe({ transform: true })) query: GetPickupReportDto,
    @Req() req: any,
  ) {
    const result = await this.salesService.getPickupReport({
      ...query,
      tenantId: req.user.tenantId,
      hotelId: parseOptionalId(query.hotelId) ?? parseOptionalId(req.user.hotelId) ?? 'null',
    });
    return handleNatsResponse(result, 'Failed to get pickup report');
  }
}
