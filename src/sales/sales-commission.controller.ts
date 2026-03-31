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
import {
  CreateSalesCommissionRuleRequest,
  UpdateSalesCommissionRuleDto,
  FindSalesCommissionRulesRequest,
  FindSalesCommissionRecordsRequest,
  SalesCommissionRuleResponse,
  SalesCommissionRuleListResponse,
  DeleteSalesCommissionRuleResponse,
  SalesCommissionRecordListResponse,
  SalesCommissionSummaryResponse,
  SalesProductionResponse,
} from '@hotel/contracts/sales/rest';

@ApiTags('Sales - Commission')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('sales/commission')
export class SalesCommissionController {
  constructor(private readonly salesService: SalesService) {}

  // ========================
  // Commission Rules
  // ========================

  @Post('rules')
  @Resource(CasbinResource.SALES_COMMISSION)
  @Action(CasbinAction.CREATE)
  @ApiOperation({ summary: 'Create a sales commission rule' })
  @ApiBody({ type: CreateSalesCommissionRuleRequest })
  @ApiResponse({ status: 201, description: 'Commission rule created', type: SalesCommissionRuleResponse })
  async createRule(
    @Body(new ValidationPipe({ transform: true })) dto: CreateSalesCommissionRuleRequest,
    @Req() req: any,
  ) {
    const natsRequest = {
      ...dto,
      tenantId: req.user.tenantId,
      hotelId: dto.hotelId || req.user.hotelId,
      createdBy: req.user.sub || req.user.id,
      createdByName: req.user.name || req.user.email,
    };
    const response = await this.salesService.createCommissionRule(natsRequest);
    return handleNatsResponse(response, 'Failed to create commission rule');
  }

  @Get('rules')
  @Resource(CasbinResource.SALES_COMMISSION)
  @Action(CasbinAction.LIST)
  @ApiOperation({ summary: 'List commission rules with filters' })
  @ApiResponse({ status: 200, description: 'Paginated list of commission rules', type: SalesCommissionRuleListResponse })
  async findRules(
    @Query(new ValidationPipe({ transform: true })) query: FindSalesCommissionRulesRequest,
    @Req() req: any,
  ) {
    const natsRequest = {
      ...query,
      tenantId: req.user.tenantId,
      hotelId: query.hotelId || req.user.hotelId,
      ...(req.isOwnerOnly ? { salesPersonId: req.user.sub || req.user.id } : {}),
    };
    const response = await this.salesService.findCommissionRules(natsRequest);
    return handleNatsResponse(response, 'Failed to find commission rules');
  }

  @Get('rules/:id')
  @Resource(CasbinResource.SALES_COMMISSION)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get a commission rule by ID' })
  @ApiParam({ name: 'id', description: 'Commission Rule ID' })
  @ApiResponse({ status: 200, description: 'Commission rule details', type: SalesCommissionRuleResponse })
  async getRule(
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const natsRequest = {
      tenantId: req.user.tenantId,
      id,
    };
    const response = await this.salesService.getCommissionRule(natsRequest);
    return handleNatsResponse(response, 'Commission rule not found');
  }

  @Put('rules/:id')
  @Resource(CasbinResource.SALES_COMMISSION)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Update a commission rule' })
  @ApiParam({ name: 'id', description: 'Commission Rule ID' })
  @ApiBody({ type: UpdateSalesCommissionRuleDto })
  @ApiResponse({ status: 200, description: 'Commission rule updated', type: SalesCommissionRuleResponse })
  async updateRule(
    @Param('id') id: string,
    @Body(new ValidationPipe({ transform: true })) dto: UpdateSalesCommissionRuleDto,
    @Req() req: any,
  ) {
    const natsRequest = {
      tenantId: req.user.tenantId,
      id,
      dto,
    };
    const response = await this.salesService.updateCommissionRule(natsRequest);
    return handleNatsResponse(response, 'Failed to update commission rule');
  }

  @Delete('rules/:id')
  @Resource(CasbinResource.SALES_COMMISSION)
  @Action(CasbinAction.DELETE)
  @ApiOperation({ summary: 'Delete a commission rule' })
  @ApiParam({ name: 'id', description: 'Commission Rule ID' })
  @ApiResponse({ status: 200, description: 'Commission rule deleted', type: DeleteSalesCommissionRuleResponse })
  async deleteRule(
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const natsRequest = {
      tenantId: req.user.tenantId,
      id,
    };
    const response = await this.salesService.deleteCommissionRule(natsRequest);
    return handleNatsResponse(response, 'Failed to delete commission rule');
  }

  // ========================
  // Commission Records
  // ========================

  @Get('records')
  @Resource(CasbinResource.SALES_COMMISSION)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'List commission records with filters' })
  @ApiResponse({ status: 200, description: 'Paginated list of commission records', type: SalesCommissionRecordListResponse })
  async findRecords(
    @Query(new ValidationPipe({ transform: true })) query: FindSalesCommissionRecordsRequest,
    @Req() req: any,
  ) {
    const natsRequest = {
      ...query,
      tenantId: req.user.tenantId,
      hotelId: query.hotelId || req.user.hotelId,
      ...(req.isOwnerOnly ? { salesPersonId: req.user.sub || req.user.id } : {}),
    };
    const response = await this.salesService.findCommissionRecords(natsRequest);
    return handleNatsResponse(response, 'Failed to find commission records');
  }

  // ========================
  // Sales Production Report
  // ========================

  @Get('production')
  @Resource(CasbinResource.SALES_COMMISSION)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get sales production report (on-the-fly revenue per sales person)' })
  @ApiResponse({ status: 200, description: 'Sales production report', type: SalesProductionResponse })
  async getSalesProduction(
    @Query('salesPersonId') salesPersonId: string,
    @Query('dateFrom') dateFrom: string,
    @Query('dateTo') dateTo: string,
    @Req() req: any,
  ) {
    const natsRequest = {
      tenantId: req.user.tenantId,
      hotelId: req.user.hotelId,
      salesPersonId: req.isOwnerOnly ? (req.user.sub || req.user.id) : (salesPersonId || undefined),
      dateFrom,
      dateTo,
    };
    const response = await this.salesService.getSalesProduction(natsRequest);
    return handleNatsResponse(response, 'Failed to get sales production report');
  }

  // ========================
  // Summary
  // ========================

  @Get('summary')
  @Resource(CasbinResource.SALES_COMMISSION)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get commission summary with per-salesperson breakdown' })
  @ApiResponse({ status: 200, description: 'Commission summary', type: SalesCommissionSummaryResponse })
  async getSummary(
    @Query('salesPersonId') salesPersonId: string,
    @Query('dateFrom') dateFrom: string,
    @Query('dateTo') dateTo: string,
    @Req() req: any,
  ) {
    const natsRequest = {
      tenantId: req.user.tenantId,
      hotelId: req.user.hotelId,
      salesPersonId: req.isOwnerOnly ? (req.user.sub || req.user.id) : (salesPersonId || undefined),
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
    };
    const response = await this.salesService.getCommissionSummary(natsRequest);
    return handleNatsResponse(response, 'Failed to get commission summary');
  }
}
