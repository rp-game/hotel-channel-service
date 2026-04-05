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
  ForbiddenException,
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
  CreateSalesLeadRequest,
  UpdateSalesLeadDto,
  FindSalesLeadsRequest,
  SalesLeadResponse,
  SalesLeadListResponse,
  PipelineSummaryResponse,
  DeleteSalesLeadResponse,
  ConvertSalesLeadResponse,
} from '@hotel/contracts/sales/rest';

@ApiTags('Sales - Leads')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('sales/leads')
export class SalesLeadsController {
  constructor(private readonly salesService: SalesService) {}

  @Post()
  @Resource(CasbinResource.SALES_LEAD)
  @Action(CasbinAction.CREATE)
  @ApiOperation({ summary: 'Create a new sales lead' })
  @ApiBody({ type: CreateSalesLeadRequest })
  @ApiResponse({ status: 201, description: 'Sales lead created', type: SalesLeadResponse })
  async create(
    @Body(new ValidationPipe({ transform: true })) dto: CreateSalesLeadRequest,
    @Req() req: any,
  ) {
    const natsRequest = {
      ...dto,
      tenantId: req.user.tenantId,
      hotelId: parseOptionalId(dto.hotelId) ?? parseOptionalId(req.user.hotelId),
      createdBy: req.user.sub || req.user.id,
      createdByName: req.user.name || req.user.email,
    };
    const response = await this.salesService.createSalesLead(natsRequest);
    return handleNatsResponse(response, 'Failed to create sales lead');
  }

  @Get()
  @Resource(CasbinResource.SALES_LEAD)
  @Action(CasbinAction.LIST)
  @ApiOperation({ summary: 'List sales leads with filters and pagination' })
  @ApiResponse({ status: 200, description: 'Paginated list of sales leads', type: SalesLeadListResponse })
  async findAll(
    @Query(new ValidationPipe({ transform: true })) query: FindSalesLeadsRequest,
    @Req() req: any,
  ) {
    const natsRequest = {
      ...query,
      tenantId: req.user.tenantId,
      hotelId: parseOptionalId(query.hotelId) ?? parseOptionalId(req.user.hotelId),
      ...(req.isOwnerOnly ? { salesPersonId: req.user.sub || req.user.id } : {}),
    };
    const response = await this.salesService.findSalesLeads(natsRequest);
    return handleNatsResponse(response, 'Failed to find sales leads');
  }

  @Get('pipeline-summary')
  @Resource(CasbinResource.SALES_LEAD)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get pipeline summary metrics' })
  @ApiResponse({ status: 200, description: 'Pipeline summary', type: PipelineSummaryResponse })
  async pipelineSummary(
    @Query('hotelId') hotelId: string,
    @Req() req: any,
  ) {
    const natsRequest = {
      tenantId: req.user.tenantId,
      hotelId: parseOptionalId(hotelId) ?? parseOptionalId(req.user.hotelId),
    };
    const response = await this.salesService.getSalesLeadPipelineSummary(natsRequest);
    return handleNatsResponse(response, 'Failed to get pipeline summary');
  }

  @Get('pending')
  @Resource(CasbinResource.SALES_LEAD)
  @Action(CasbinAction.LIST)
  @ApiOperation({ summary: 'Get pending leads for win/loss marking' })
  @ApiResponse({ status: 200, description: 'Pending leads list' })
  async getPendingLeads(
    @Req() req: any,
    @Query('hotelId') hotelId?: string,
    @Query('staffId') staffId?: string,
  ) {
    const response = await this.salesService.getPendingLeads({
      tenantId: req.user.tenantId,
      hotelId: parseOptionalId(hotelId),
      staffId: parseOptionalId(staffId),
    });
    return handleNatsResponse(response, 'Failed to get pending leads');
  }

  @Get(':id')
  @Resource(CasbinResource.SALES_LEAD)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get a sales lead by ID' })
  @ApiParam({ name: 'id', description: 'Sales Lead ID' })
  @ApiResponse({ status: 200, description: 'Sales lead details', type: SalesLeadResponse })
  async findOne(
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const natsRequest = {
      tenantId: req.user.tenantId,
      id,
    };
    const response = await this.salesService.getSalesLead(natsRequest);
    const lead = handleNatsResponse<SalesLeadResponse>(response, 'Sales lead not found');
    if (req.isOwnerOnly && lead?.salesPersonId !== (req.user.sub || req.user.id)) {
      throw new ForbiddenException('You can only view leads assigned to you');
    }
    return lead;
  }

  @Put(':id')
  @Resource(CasbinResource.SALES_LEAD)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Update a sales lead' })
  @ApiParam({ name: 'id', description: 'Sales Lead ID' })
  @ApiBody({ type: UpdateSalesLeadDto })
  @ApiResponse({ status: 200, description: 'Sales lead updated', type: SalesLeadResponse })
  async update(
    @Param('id') id: string,
    @Body(new ValidationPipe({ transform: true })) dto: UpdateSalesLeadDto,
    @Req() req: any,
  ) {
    if (req.isOwnerOnly) {
      const existing = await this.salesService.getSalesLead({ tenantId: req.user.tenantId, id });
      const existingLead = handleNatsResponse<SalesLeadResponse>(existing, 'Sales lead not found');
      if (existingLead?.salesPersonId !== (req.user.sub || req.user.id)) {
        throw new ForbiddenException('You can only update leads assigned to you');
      }
    }
    const natsRequest = {
      tenantId: req.user.tenantId,
      id,
      dto,
    };
    const response = await this.salesService.updateSalesLead(natsRequest);
    return handleNatsResponse(response, 'Failed to update sales lead');
  }

  @Delete(':id')
  @Resource(CasbinResource.SALES_LEAD)
  @Action(CasbinAction.DELETE)
  @ApiOperation({ summary: 'Delete a sales lead' })
  @ApiParam({ name: 'id', description: 'Sales Lead ID' })
  @ApiResponse({ status: 200, description: 'Sales lead deleted', type: DeleteSalesLeadResponse })
  async delete(
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const natsRequest = {
      tenantId: req.user.tenantId,
      id,
    };
    const response = await this.salesService.deleteSalesLead(natsRequest);
    return handleNatsResponse(response, 'Failed to delete sales lead');
  }

  @Post(':id/convert')
  @Resource(CasbinResource.SALES_LEAD)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Convert a sales lead to a corporate account' })
  @ApiParam({ name: 'id', description: 'Sales Lead ID' })
  @ApiResponse({ status: 201, description: 'Lead converted to corporate account', type: ConvertSalesLeadResponse })
  async convert(
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const natsRequest = {
      tenantId: req.user.tenantId,
      leadId: id,
      convertedBy: req.user.sub || req.user.id,
      convertedByName: req.user.name || req.user.email,
    };
    const response = await this.salesService.convertSalesLead(natsRequest);
    return handleNatsResponse(response, 'Failed to convert sales lead');
  }
}
