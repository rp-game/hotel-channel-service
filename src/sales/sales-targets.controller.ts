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
  ValidationPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBody,
  ApiResponse,
  ApiParam,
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
  CreateSalesTargetDto,
  UpdateSalesTargetDto,
  FindSalesTargetsQueryDto,
  RecalculateSalesTargetsDto,
  SalesTargetResponseDto,
  SalesTargetListResponseDto,
} from '@hotel/contracts/sales/rest';
import type {
  CreateSalesTargetNatsRequest,
  FindSalesTargetsNatsRequest,
  UpdateSalesTargetNatsRequest,
  DeleteSalesTargetNatsRequest,
  RecalculateSalesTargetNatsRequest,
} from '@hotel/contracts/sales/nats';

@ApiTags('Sales - Targets')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('sales/targets')
export class SalesTargetsController {
  constructor(private readonly salesService: SalesService) {}

  @Post()
  @Resource(CasbinResource.SALES_TARGET)
  @Action(CasbinAction.CREATE)
  @ApiOperation({ summary: 'Create a new sales target' })
  @ApiBody({ type: CreateSalesTargetDto })
  @ApiResponse({ status: 201, type: SalesTargetResponseDto })
  async create(
    @Body(new ValidationPipe({ transform: true })) dto: CreateSalesTargetDto,
    @Req() req: any,
  ) {
    const natsRequest: CreateSalesTargetNatsRequest = {
      ...dto,
      tenantId: req.user.tenantId,
      createdBy: req.user.sub || req.user.id,
      createdByName: req.user.name || req.user.email,
    };
    const response = await this.salesService.createSalesTarget(natsRequest);
    return handleNatsResponse(response, 'Failed to create sales target');
  }

  @Get()
  @Resource(CasbinResource.SALES_TARGET)
  @Action(CasbinAction.LIST)
  @ApiOperation({ summary: 'List sales targets with filters' })
  @ApiResponse({ status: 200, type: SalesTargetListResponseDto })
  async findAll(
    @Query(new ValidationPipe({ transform: true })) query: FindSalesTargetsQueryDto,
    @Req() req: any,
  ) {
    const natsRequest: FindSalesTargetsNatsRequest = {
      ...query,
      tenantId: req.user.tenantId,
      hotelId: parseOptionalId(query.hotelId) ?? parseOptionalId(req.user.hotelId),
      ...(req.isOwnerOnly ? { salesPersonId: req.user.sub || req.user.id } : {}),
    };
    const response = await this.salesService.findSalesTargets(natsRequest);
    return handleNatsResponse(response, 'Failed to find sales targets');
  }

  @Put(':id')
  @Resource(CasbinResource.SALES_TARGET)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Update a sales target' })
  @ApiParam({ name: 'id', description: 'Sales Target ID' })
  @ApiBody({ type: UpdateSalesTargetDto })
  @ApiResponse({ status: 200, type: SalesTargetResponseDto })
  async update(
    @Param('id') id: string,
    @Body(new ValidationPipe({ transform: true })) dto: UpdateSalesTargetDto,
    @Req() req: any,
  ) {
    const natsRequest: UpdateSalesTargetNatsRequest = {
      ...dto,
      tenantId: req.user.tenantId,
      targetId: id,
    };
    const response = await this.salesService.updateSalesTarget(natsRequest);
    return handleNatsResponse(response, 'Failed to update sales target');
  }

  @Delete(':id')
  @Resource(CasbinResource.SALES_TARGET)
  @Action(CasbinAction.DELETE)
  @ApiOperation({ summary: 'Delete (soft) a sales target' })
  @ApiParam({ name: 'id', description: 'Sales Target ID' })
  async delete(
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const natsRequest: DeleteSalesTargetNatsRequest = {
      tenantId: req.user.tenantId,
      targetId: id,
    };
    const response = await this.salesService.deleteSalesTarget(natsRequest);
    return handleNatsResponse(response, 'Failed to delete sales target');
  }

  @Post('recalculate')
  @Resource(CasbinResource.SALES_TARGET)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Trigger recalculation of sales targets' })
  @ApiBody({ type: RecalculateSalesTargetsDto })
  async recalculate(
    @Body(new ValidationPipe({ transform: true })) dto: RecalculateSalesTargetsDto,
    @Req() req: any,
  ) {
    const natsRequest: RecalculateSalesTargetNatsRequest = {
      ...dto,
      tenantId: req.user.tenantId,
    };
    const response = await this.salesService.recalculateSalesTargets(natsRequest);
    return handleNatsResponse(response, 'Failed to recalculate sales targets');
  }
}
