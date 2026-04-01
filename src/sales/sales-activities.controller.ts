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
  CreateSalesActivityDto,
  UpdateSalesActivityDto,
  FindSalesActivitiesQueryDto,
  SalesActivityResponseDto,
  SalesActivityListResponseDto,
} from '@hotel/contracts/sales/rest';
import type {
  CreateSalesActivityNatsRequest,
  FindSalesActivitiesNatsRequest,
  GetSalesActivityNatsRequest,
  UpdateSalesActivityNatsRequest,
  DeleteSalesActivityNatsRequest,
} from '@hotel/contracts/sales/nats';

@ApiTags('Sales - Activities')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('sales/activities')
export class SalesActivitiesController {
  constructor(private readonly salesService: SalesService) {}

  @Post()
  @Resource(CasbinResource.SALES_ACTIVITY)
  @Action(CasbinAction.CREATE)
  @ApiOperation({ summary: 'Create a new sales activity' })
  @ApiBody({ type: CreateSalesActivityDto })
  @ApiResponse({ status: 201, type: SalesActivityResponseDto })
  async create(
    @Body(new ValidationPipe({ transform: true })) dto: CreateSalesActivityDto,
    @Req() req: any,
  ) {
    const natsRequest: CreateSalesActivityNatsRequest = {
      ...dto,
      tenantId: req.user.tenantId,
      hotelId: parseOptionalId(dto.hotelId) ?? parseOptionalId(req.user.hotelId),
      createdBy: req.user.sub || req.user.id,
      createdByName: req.user.name || req.user.email,
    };
    const response = await this.salesService.createSalesActivity(natsRequest);
    return handleNatsResponse(response, 'Failed to create sales activity');
  }

  @Get()
  @Resource(CasbinResource.SALES_ACTIVITY)
  @Action(CasbinAction.LIST)
  @ApiOperation({ summary: 'List sales activities with filters' })
  @ApiResponse({ status: 200, type: SalesActivityListResponseDto })
  async findAll(
    @Query(new ValidationPipe({ transform: true })) query: FindSalesActivitiesQueryDto,
    @Req() req: any,
  ) {
    const natsRequest: FindSalesActivitiesNatsRequest = {
      ...query,
      tenantId: req.user.tenantId,
      hotelId: parseOptionalId(query.hotelId) ?? parseOptionalId(req.user.hotelId),
      ...(req.isOwnerOnly ? { salesPersonId: req.user.sub || req.user.id } : {}),
    };
    const response = await this.salesService.findSalesActivities(natsRequest);
    return handleNatsResponse(response, 'Failed to find sales activities');
  }

  @Get(':id')
  @Resource(CasbinResource.SALES_ACTIVITY)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get a sales activity by ID' })
  @ApiParam({ name: 'id', description: 'Sales Activity ID' })
  @ApiResponse({ status: 200, type: SalesActivityResponseDto })
  async findOne(
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const natsRequest: GetSalesActivityNatsRequest = {
      tenantId: req.user.tenantId,
      activityId: id,
    };
    const response = await this.salesService.getSalesActivity(natsRequest);
    return handleNatsResponse(response, 'Sales activity not found');
  }

  @Put(':id')
  @Resource(CasbinResource.SALES_ACTIVITY)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Update a sales activity' })
  @ApiParam({ name: 'id', description: 'Sales Activity ID' })
  @ApiBody({ type: UpdateSalesActivityDto })
  @ApiResponse({ status: 200, type: SalesActivityResponseDto })
  async update(
    @Param('id') id: string,
    @Body(new ValidationPipe({ transform: true })) dto: UpdateSalesActivityDto,
    @Req() req: any,
  ) {
    const natsRequest: UpdateSalesActivityNatsRequest = {
      ...dto,
      tenantId: req.user.tenantId,
      activityId: id,
    };
    const response = await this.salesService.updateSalesActivity(natsRequest);
    return handleNatsResponse(response, 'Failed to update sales activity');
  }

  @Delete(':id')
  @Resource(CasbinResource.SALES_ACTIVITY)
  @Action(CasbinAction.DELETE)
  @ApiOperation({ summary: 'Delete (soft) a sales activity' })
  @ApiParam({ name: 'id', description: 'Sales Activity ID' })
  async delete(
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const natsRequest: DeleteSalesActivityNatsRequest = {
      tenantId: req.user.tenantId,
      activityId: id,
    };
    const response = await this.salesService.deleteSalesActivity(natsRequest);
    return handleNatsResponse(response, 'Failed to delete sales activity');
  }
}
