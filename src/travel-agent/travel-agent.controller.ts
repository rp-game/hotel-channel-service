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
import { TravelAgentService } from './travel-agent.service';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import {
  CreateTravelAgentDto,
  UpdateTravelAgentDto,
  FindTravelAgentsQueryDto,
  FindCommissionRecordsQueryDto,
  TravelAgentResponseDto,
  TravelAgentListResponseDto,
  CommissionRecordListResponseDto,
} from '@hotel/contracts/travel-agent/rest';
import type {
  CreateTravelAgentNatsRequest,
  UpdateTravelAgentNatsRequest,
  FindTravelAgentsNatsRequest,
  GetTravelAgentNatsRequest,
  DeleteTravelAgentNatsRequest,
  FindCommissionRecordsNatsRequest,
} from '@hotel/contracts/travel-agent/nats';

@ApiTags('Travel Agents')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('travel-agents')
export class TravelAgentController {
  constructor(private readonly travelAgentService: TravelAgentService) {}

  @Post()
  @Resource(CasbinResource.TRAVEL_AGENT)
  @Action(CasbinAction.CREATE)
  @ApiOperation({ summary: 'Create a new travel agent' })
  @ApiBody({ type: CreateTravelAgentDto })
  @ApiResponse({ status: 201, description: 'Travel agent created', type: TravelAgentResponseDto })
  async create(
    @Body(new ValidationPipe({ transform: true })) dto: CreateTravelAgentDto,
    @Req() req: any,
  ) {
    const natsRequest: CreateTravelAgentNatsRequest = {
      ...dto,
      tenantId: req.user.tenantId,
      // NO hotelId — chain-level entity
      createdBy: req.user.sub || req.user.id,
      createdByName: req.user.name || req.user.email,
    };
    const response = await this.travelAgentService.createTravelAgent(natsRequest);
    return handleNatsResponse(response, 'Failed to create travel agent');
  }

  @Get()
  @Resource(CasbinResource.TRAVEL_AGENT)
  @Action(CasbinAction.LIST)
  @ApiOperation({ summary: 'List travel agents with filters and pagination' })
  @ApiResponse({ status: 200, description: 'Paginated list of travel agents', type: TravelAgentListResponseDto })
  async findAll(
    @Query(new ValidationPipe({ transform: true })) query: FindTravelAgentsQueryDto,
    @Req() req: any,
  ) {
    const natsRequest: FindTravelAgentsNatsRequest = {
      ...query,
      tenantId: req.user.tenantId,
      // NO hotelId — chain-level entity
    };
    const response = await this.travelAgentService.findTravelAgents(natsRequest);
    return handleNatsResponse(response, 'Failed to find travel agents');
  }

  @Get(':id')
  @Resource(CasbinResource.TRAVEL_AGENT)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get a travel agent by ID' })
  @ApiParam({ name: 'id', description: 'Travel Agent ID' })
  @ApiResponse({ status: 200, description: 'Travel agent details', type: TravelAgentResponseDto })
  async findOne(
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const natsRequest: GetTravelAgentNatsRequest = {
      tenantId: req.user.tenantId,
      travelAgentId: id,
    };
    const response = await this.travelAgentService.getTravelAgent(natsRequest);
    return handleNatsResponse(response, 'Travel agent not found');
  }

  @Put(':id')
  @Resource(CasbinResource.TRAVEL_AGENT)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Update a travel agent' })
  @ApiParam({ name: 'id', description: 'Travel Agent ID' })
  @ApiBody({ type: UpdateTravelAgentDto })
  @ApiResponse({ status: 200, description: 'Travel agent updated', type: TravelAgentResponseDto })
  async update(
    @Param('id') id: string,
    @Body(new ValidationPipe({ transform: true })) dto: UpdateTravelAgentDto,
    @Req() req: any,
  ) {
    const natsRequest: UpdateTravelAgentNatsRequest = {
      ...dto,
      tenantId: req.user.tenantId,
      travelAgentId: id,
      updatedBy: req.user.sub || req.user.id,
    };
    const response = await this.travelAgentService.updateTravelAgent(natsRequest);
    return handleNatsResponse(response, 'Failed to update travel agent');
  }

  @Delete(':id')
  @Resource(CasbinResource.TRAVEL_AGENT)
  @Action(CasbinAction.DELETE)
  @ApiOperation({ summary: 'Delete (soft) a travel agent' })
  @ApiParam({ name: 'id', description: 'Travel Agent ID' })
  async delete(
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const natsRequest: DeleteTravelAgentNatsRequest = {
      tenantId: req.user.tenantId,
      travelAgentId: id,
      deletedBy: req.user.sub || req.user.id,
    };
    const response = await this.travelAgentService.deleteTravelAgent(natsRequest);
    return handleNatsResponse(response, 'Failed to delete travel agent');
  }

  @Get(':id/commissions')
  @Resource(CasbinResource.COMMISSION)
  @Action(CasbinAction.LIST)
  @ApiOperation({ summary: 'List commission records for a travel agent' })
  @ApiParam({ name: 'id', description: 'Travel Agent ID' })
  @ApiResponse({ status: 200, description: 'Commission records', type: CommissionRecordListResponseDto })
  async findCommissions(
    @Param('id') id: string,
    @Query(new ValidationPipe({ transform: true })) query: FindCommissionRecordsQueryDto,
    @Req() req: any,
  ) {
    const natsRequest: FindCommissionRecordsNatsRequest = {
      ...query,
      tenantId: req.user.tenantId,
      travelAgentId: id,
    };
    const response = await this.travelAgentService.findCommissionRecords(natsRequest);
    return handleNatsResponse(response, 'Failed to find commission records');
  }
}
