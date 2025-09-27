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
  HttpStatus,
  ParseUUIDPipe
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBody,
  ApiParam,
  ApiQuery,
  ApiBearerAuth
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource, CasbinAction } from '../casbin/interfaces/casbin.constants';
import { ChannelManagementService } from './channel-management.service';
import {
  // Provider Configuration DTOs
  ProviderConfigurationDto,
  ProviderStatusDto,
  CreateProviderConfigDto,
  UpdateProviderConfigDto,

  // Mapping DTOs
  RoomMappingDto,
  RateMappingDto,
  CreateRoomMappingDto,
  CreateRateMappingDto,
  UpdateRoomMappingDto,
  UpdateRateMappingDto,
  GetMappingsQueryDto,
  MappingListResponseDto,

  // Sync Operations DTOs
  InventoryUpdateDto,
  BulkInventoryUpdateDto,
  RateUpdateDto,
  SyncRequestDto,
  SyncResponseDto,
  SyncFromProviderDto,
  SyncStatusDto,
  PromotionSyncDto,

  // Analytics DTOs
  ProviderPerformanceDto,
  AnalyticsDashboardDto,
  GetAnalyticsQueryDto,
  GetSyncHistoryQueryDto,
  SyncHistoryListResponseDto,
  AlertDto,
  RealTimeMetricsDto,

  // Error Recovery DTOs
  SyncErrorDto,
  RetryFailedOperationsDto,
  RetryResponseDto,
  MappingErrorDto,
  ResolveErrorDto,
  ErrorResolutionResponseDto,
  GetErrorsQueryDto,
  ErrorListResponseDto,

  // Multi-Provider DTOs
  ProviderFailoverDto,
  ExecuteFailoverDto,
  ABTestConfigurationDto,
  CreateABTestDto,
  ProviderComparisonDto,
  GetProviderComparisonQueryDto,
  LoadBalancingConfigDto
} from './dto';

@ApiTags('channel-management')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('channel-management')
export class ChannelManagementController {
  constructor(private readonly channelManagementService: ChannelManagementService) {}

  // =====================================
  // Provider Configuration Management
  // =====================================

  @Get('providers')
  @ApiOperation({
    summary: 'Get all configured channel management providers',
    description: 'Retrieve a list of all configured CMS providers for the authenticated user\'s tenant and hotel'
  })
  @ApiResponse({
    status: 200,
    description: 'Returns list of configured providers',
    type: [ProviderConfigurationDto]
  })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Filter by tenant ID' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Filter by hotel ID' })
  @ApiQuery({ name: 'providerType', required: false, description: 'Filter by provider type' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter by provider status' })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.READ)
  async getProviders(
    @Query('tenantId') tenantId?: string,
    @Query('hotelId') hotelId?: string,
    @Query('providerType') providerType?: string,
    @Query('status') status?: string,
    @Req() req?: any
  ): Promise<ProviderConfigurationDto[]> {
    const query = {
      tenantId: tenantId || req.user?.tenantId,
      hotelId: hotelId || req.user?.hotelId,
      providerType,
      status
    };
    return this.channelManagementService.getProviders(query);
  }

  @Post('providers')
  @ApiOperation({
    summary: 'Configure a new channel management provider',
    description: 'Add and configure a new CMS provider (STAAH, SiteMinder, RateGain, or Beds24)'
  })
  @ApiResponse({
    status: 201,
    description: 'Provider configured successfully',
    type: ProviderConfigurationDto
  })
  @ApiBody({ type: CreateProviderConfigDto })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.CREATE)
  async createProvider(
    @Body() createProviderDto: CreateProviderConfigDto,
    @Req() req: any
  ): Promise<ProviderConfigurationDto> {
    if (!createProviderDto.tenantId && req.user?.tenantId) {
      createProviderDto.tenantId = req.user.tenantId;
    }
    if (!createProviderDto.hotelId && req.user?.hotelId) {
      createProviderDto.hotelId = req.user.hotelId;
    }
    return this.channelManagementService.createProvider(createProviderDto);
  }

  @Put('providers/:providerId')
  @ApiOperation({
    summary: 'Update provider configuration',
    description: 'Update settings and credentials for an existing CMS provider'
  })
  @ApiResponse({
    status: 200,
    description: 'Provider updated successfully',
    type: ProviderConfigurationDto
  })
  @ApiParam({ name: 'providerId', description: 'Provider ID' })
  @ApiBody({ type: UpdateProviderConfigDto })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.UPDATE)
  async updateProvider(
    @Param('providerId', ParseUUIDPipe) providerId: string,
    @Body() updateProviderDto: UpdateProviderConfigDto
  ): Promise<ProviderConfigurationDto> {
    return this.channelManagementService.updateProvider(providerId, updateProviderDto);
  }

  @Delete('providers/:providerId')
  @ApiOperation({
    summary: 'Remove provider configuration',
    description: 'Remove a CMS provider configuration (this will stop all sync operations)'
  })
  @ApiResponse({ status: 200, description: 'Provider removed successfully' })
  @ApiParam({ name: 'providerId', description: 'Provider ID' })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.DELETE)
  async removeProvider(
    @Param('providerId', ParseUUIDPipe) providerId: string
  ): Promise<{ message: string }> {
    return this.channelManagementService.removeProvider(providerId);
  }

  @Get('providers/:providerId/status')
  @ApiOperation({
    summary: 'Get provider health status',
    description: 'Check the current health and connectivity status of a specific provider'
  })
  @ApiResponse({
    status: 200,
    description: 'Returns provider status information',
    type: ProviderStatusDto
  })
  @ApiParam({ name: 'providerId', description: 'Provider ID' })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.READ)
  async getProviderStatus(
    @Param('providerId', ParseUUIDPipe) providerId: string
  ): Promise<ProviderStatusDto> {
    return this.channelManagementService.getProviderStatus(providerId);
  }

  @Post('providers/:providerId/test-connection')
  @ApiOperation({
    summary: 'Test provider connection',
    description: 'Test connectivity and authentication with the specified provider'
  })
  @ApiResponse({ status: 200, description: 'Returns connection test results' })
  @ApiParam({ name: 'providerId', description: 'Provider ID' })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.EXECUTE)
  async testProviderConnection(
    @Param('providerId', ParseUUIDPipe) providerId: string
  ): Promise<{ success: boolean; message: string; responseTime: number }> {
    return this.channelManagementService.testProviderConnection(providerId);
  }

  // =====================================
  // Room & Rate Mapping Management
  // =====================================

  @Get('room-mappings')
  @ApiOperation({
    summary: 'Get room mappings for providers',
    description: 'Retrieve room mappings between internal room IDs and external provider room IDs'
  })
  @ApiResponse({
    status: 200,
    description: 'Returns room mappings',
    type: [RoomMappingDto]
  })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.READ)
  async getRoomMappings(
    @Query() query: GetMappingsQueryDto,
    @Req() req: any
  ): Promise<RoomMappingDto[]> {
    const mappingQuery = {
      ...query,
      tenantId: query.tenantId || req.user?.tenantId,
      hotelId: query.hotelId || req.user?.hotelId
    };
    return this.channelManagementService.getRoomMappings(mappingQuery);
  }

  @Post('room-mappings')
  @ApiOperation({
    summary: 'Create room mapping',
    description: 'Create a new mapping between internal room and external provider room'
  })
  @ApiResponse({
    status: 201,
    description: 'Room mapping created successfully',
    type: RoomMappingDto
  })
  @ApiBody({ type: CreateRoomMappingDto })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.CREATE)
  async createRoomMapping(
    @Body() createMappingDto: CreateRoomMappingDto,
    @Req() req: any
  ): Promise<RoomMappingDto> {
    if (!createMappingDto.tenantId && req.user?.tenantId) {
      createMappingDto.tenantId = req.user.tenantId;
    }
    if (!createMappingDto.hotelId && req.user?.hotelId) {
      createMappingDto.hotelId = req.user.hotelId;
    }
    return this.channelManagementService.createRoomMapping(createMappingDto);
  }

  @Put('room-mappings/:mappingId')
  @ApiOperation({
    summary: 'Update room mapping',
    description: 'Update an existing room mapping configuration'
  })
  @ApiResponse({
    status: 200,
    description: 'Room mapping updated successfully',
    type: RoomMappingDto
  })
  @ApiParam({ name: 'mappingId', description: 'Room mapping ID' })
  @ApiBody({ type: UpdateRoomMappingDto })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.UPDATE)
  async updateRoomMapping(
    @Param('mappingId', ParseUUIDPipe) mappingId: string,
    @Body() updateMappingDto: UpdateRoomMappingDto
  ): Promise<RoomMappingDto> {
    return this.channelManagementService.updateRoomMapping(mappingId, updateMappingDto);
  }

  @Delete('room-mappings/:mappingId')
  @ApiOperation({
    summary: 'Delete room mapping',
    description: 'Remove a room mapping (this will stop sync for this room to the provider)'
  })
  @ApiResponse({ status: 200, description: 'Room mapping deleted successfully' })
  @ApiParam({ name: 'mappingId', description: 'Room mapping ID' })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.DELETE)
  async deleteRoomMapping(
    @Param('mappingId', ParseUUIDPipe) mappingId: string
  ): Promise<{ message: string }> {
    return this.channelManagementService.deleteRoomMapping(mappingId);
  }

  @Get('rate-mappings')
  @ApiOperation({
    summary: 'Get rate mappings for providers',
    description: 'Retrieve rate plan mappings between internal and external provider systems'
  })
  @ApiResponse({
    status: 200,
    description: 'Returns rate mappings',
    type: [RateMappingDto]
  })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.READ)
  async getRateMappings(
    @Query() query: GetMappingsQueryDto,
    @Req() req: any
  ): Promise<RateMappingDto[]> {
    const mappingQuery = {
      ...query,
      tenantId: query.tenantId || req.user?.tenantId,
      hotelId: query.hotelId || req.user?.hotelId
    };
    return this.channelManagementService.getRateMappings(mappingQuery);
  }

  @Post('rate-mappings')
  @ApiOperation({
    summary: 'Create rate mapping',
    description: 'Create a new mapping between internal rate plan and external provider rate'
  })
  @ApiResponse({
    status: 201,
    description: 'Rate mapping created successfully',
    type: RateMappingDto
  })
  @ApiBody({ type: CreateRateMappingDto })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.CREATE)
  async createRateMapping(
    @Body() createMappingDto: CreateRateMappingDto,
    @Req() req: any
  ): Promise<RateMappingDto> {
    if (!createMappingDto.tenantId && req.user?.tenantId) {
      createMappingDto.tenantId = req.user.tenantId;
    }
    if (!createMappingDto.hotelId && req.user?.hotelId) {
      createMappingDto.hotelId = req.user.hotelId;
    }
    return this.channelManagementService.createRateMapping(createMappingDto);
  }

  @Put('rate-mappings/:mappingId')
  @ApiOperation({
    summary: 'Update rate mapping',
    description: 'Update an existing rate mapping configuration'
  })
  @ApiResponse({
    status: 200,
    description: 'Rate mapping updated successfully',
    type: RateMappingDto
  })
  @ApiParam({ name: 'mappingId', description: 'Rate mapping ID' })
  @ApiBody({ type: UpdateRateMappingDto })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.UPDATE)
  async updateRateMapping(
    @Param('mappingId', ParseUUIDPipe) mappingId: string,
    @Body() updateMappingDto: UpdateRateMappingDto
  ): Promise<RateMappingDto> {
    return this.channelManagementService.updateRateMapping(mappingId, updateMappingDto);
  }

  @Delete('rate-mappings/:mappingId')
  @ApiOperation({
    summary: 'Delete rate mapping',
    description: 'Remove a rate mapping (this will stop rate sync for this rate plan to the provider)'
  })
  @ApiResponse({ status: 200, description: 'Rate mapping deleted successfully' })
  @ApiParam({ name: 'mappingId', description: 'Rate mapping ID' })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.DELETE)
  async deleteRateMapping(
    @Param('mappingId', ParseUUIDPipe) mappingId: string
  ): Promise<{ message: string }> {
    return this.channelManagementService.deleteRateMapping(mappingId);
  }

  // =====================================
  // Real-time Inventory Sync
  // =====================================

  @Post('sync/inventory')
  @ApiOperation({
    summary: 'Trigger manual inventory sync',
    description: 'Manually trigger inventory synchronization to configured providers'
  })
  @ApiResponse({
    status: 200,
    description: 'Inventory sync triggered successfully',
    type: SyncResponseDto
  })
  @ApiBody({ type: InventoryUpdateDto })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.EXECUTE)
  async syncInventory(
    @Body() inventoryUpdateDto: InventoryUpdateDto,
    @Req() req: any
  ): Promise<SyncResponseDto> {
    if (!inventoryUpdateDto.tenantId && req.user?.tenantId) {
      inventoryUpdateDto.tenantId = req.user.tenantId;
    }
    if (!inventoryUpdateDto.hotelId && req.user?.hotelId) {
      inventoryUpdateDto.hotelId = req.user.hotelId;
    }
    return this.channelManagementService.syncInventory(inventoryUpdateDto);
  }

  @Post('sync/bulk-inventory')
  @ApiOperation({
    summary: 'Trigger bulk inventory sync',
    description: 'Sync inventory for multiple rooms and date ranges in bulk'
  })
  @ApiResponse({
    status: 200,
    description: 'Bulk inventory sync triggered successfully',
    type: SyncResponseDto
  })
  @ApiBody({ type: BulkInventoryUpdateDto })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.EXECUTE)
  async syncBulkInventory(
    @Body() bulkInventoryDto: BulkInventoryUpdateDto,
    @Req() req: any
  ): Promise<SyncResponseDto> {
    if (!bulkInventoryDto.tenantId && req.user?.tenantId) {
      bulkInventoryDto.tenantId = req.user.tenantId;
    }
    if (!bulkInventoryDto.hotelId && req.user?.hotelId) {
      bulkInventoryDto.hotelId = req.user.hotelId;
    }
    return this.channelManagementService.syncBulkInventory(bulkInventoryDto);
  }

  @Get('sync/status/:syncId')
  @ApiOperation({
    summary: 'Get sync operation status',
    description: 'Check the current status of a sync operation'
  })
  @ApiResponse({
    status: 200,
    description: 'Returns sync operation status',
    type: SyncStatusDto
  })
  @ApiParam({ name: 'syncId', description: 'Sync operation ID' })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.READ)
  async getSyncStatus(
    @Param('syncId') syncId: string
  ): Promise<SyncStatusDto> {
    return this.channelManagementService.getSyncStatus(syncId);
  }

  @Post('sync/from-provider')
  @ApiOperation({
    summary: 'Pull inventory from specific provider',
    description: 'Sync inventory data from external provider to hotel system'
  })
  @ApiResponse({
    status: 200,
    description: 'Provider sync initiated successfully',
    type: SyncResponseDto
  })
  @ApiBody({ type: SyncFromProviderDto })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.EXECUTE)
  async syncFromProvider(
    @Body() syncFromProviderDto: SyncFromProviderDto,
    @Req() req: any
  ): Promise<SyncResponseDto> {
    if (!syncFromProviderDto.tenantId && req.user?.tenantId) {
      syncFromProviderDto.tenantId = req.user.tenantId;
    }
    if (!syncFromProviderDto.hotelId && req.user?.hotelId) {
      syncFromProviderDto.hotelId = req.user.hotelId;
    }
    return this.channelManagementService.syncFromProvider(syncFromProviderDto);
  }

  // =====================================
  // Rate Management Sync
  // =====================================

  @Post('sync/rates')
  @ApiOperation({
    summary: 'Trigger rate sync across providers',
    description: 'Synchronize room rates to all configured providers'
  })
  @ApiResponse({
    status: 200,
    description: 'Rate sync triggered successfully',
    type: SyncResponseDto
  })
  @ApiBody({ type: RateUpdateDto })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.EXECUTE)
  async syncRates(
    @Body() rateUpdateDto: RateUpdateDto,
    @Req() req: any
  ): Promise<SyncResponseDto> {
    if (!rateUpdateDto.tenantId && req.user?.tenantId) {
      rateUpdateDto.tenantId = req.user.tenantId;
    }
    if (!rateUpdateDto.hotelId && req.user?.hotelId) {
      rateUpdateDto.hotelId = req.user.hotelId;
    }
    return this.channelManagementService.syncRates(rateUpdateDto);
  }

  @Post('sync/promotions')
  @ApiOperation({
    summary: 'Sync promotional rates',
    description: 'Distribute promotional rate campaigns across all providers'
  })
  @ApiResponse({
    status: 200,
    description: 'Promotion sync triggered successfully',
    type: SyncResponseDto
  })
  @ApiBody({ type: PromotionSyncDto })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.EXECUTE)
  async syncPromotions(
    @Body() promotionSyncDto: PromotionSyncDto,
    @Req() req: any
  ): Promise<SyncResponseDto> {
    if (!promotionSyncDto.tenantId && req.user?.tenantId) {
      promotionSyncDto.tenantId = req.user.tenantId;
    }
    if (!promotionSyncDto.hotelId && req.user?.hotelId) {
      promotionSyncDto.hotelId = req.user.hotelId;
    }
    return this.channelManagementService.syncPromotions(promotionSyncDto);
  }

  @Post('sync/dynamic-rates')
  @ApiOperation({
    summary: 'Handle AI-powered dynamic pricing updates',
    description: 'Process and distribute AI-generated rate recommendations from RateGain or similar providers'
  })
  @ApiResponse({
    status: 200,
    description: 'Dynamic rate sync completed',
    type: SyncResponseDto
  })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.EXECUTE)
  async syncDynamicRates(
    @Body() syncRequestDto: SyncRequestDto,
    @Req() req: any
  ): Promise<SyncResponseDto> {
    if (!syncRequestDto.tenantId && req.user?.tenantId) {
      syncRequestDto.tenantId = req.user.tenantId;
    }
    if (!syncRequestDto.hotelId && req.user?.hotelId) {
      syncRequestDto.hotelId = req.user.hotelId;
    }
    return this.channelManagementService.syncDynamicRates(syncRequestDto);
  }

  // =====================================
  // Multi-Provider Operations
  // =====================================

  @Post('failover/execute')
  @ApiOperation({
    summary: 'Execute provider failover',
    description: 'Failover from a failing provider to backup providers'
  })
  @ApiResponse({
    status: 200,
    description: 'Failover executed successfully',
    type: ProviderFailoverDto
  })
  @ApiBody({ type: ExecuteFailoverDto })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.EXECUTE)
  async executeFailover(
    @Body() executeFailoverDto: ExecuteFailoverDto
  ): Promise<ProviderFailoverDto> {
    return this.channelManagementService.executeFailover(executeFailoverDto);
  }

  @Get('providers/performance')
  @ApiOperation({
    summary: 'Get provider performance comparison',
    description: 'Compare performance metrics across all configured providers'
  })
  @ApiResponse({
    status: 200,
    description: 'Returns provider performance comparison',
    type: ProviderComparisonDto
  })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.READ)
  async getProviderPerformance(
    @Query() query: GetProviderComparisonQueryDto,
    @Req() req: any
  ): Promise<ProviderComparisonDto> {
    const comparisonQuery = {
      ...query,
      tenantId: query.tenantId || req.user?.tenantId,
      hotelId: query.hotelId || req.user?.hotelId
    };
    return this.channelManagementService.getProviderPerformance(comparisonQuery);
  }

  @Post('ab-test/configure')
  @ApiOperation({
    summary: 'Configure A/B testing between providers',
    description: 'Set up A/B testing to compare performance between different providers'
  })
  @ApiResponse({
    status: 201,
    description: 'A/B test configured successfully',
    type: ABTestConfigurationDto
  })
  @ApiBody({ type: CreateABTestDto })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.CREATE)
  async configureABTest(
    @Body() createABTestDto: CreateABTestDto
  ): Promise<ABTestConfigurationDto> {
    return this.channelManagementService.configureABTest(createABTestDto);
  }

  @Get('ab-tests')
  @ApiOperation({
    summary: 'Get active A/B tests',
    description: 'Retrieve all active A/B tests and their current results'
  })
  @ApiResponse({
    status: 200,
    description: 'Returns active A/B tests',
    type: [ABTestConfigurationDto]
  })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.READ)
  async getABTests(): Promise<ABTestConfigurationDto[]> {
    return this.channelManagementService.getABTests();
  }

  @Put('ab-tests/:testId/status')
  @ApiOperation({
    summary: 'Update A/B test status',
    description: 'Start, pause, or stop an A/B test'
  })
  @ApiResponse({
    status: 200,
    description: 'A/B test status updated successfully',
    type: ABTestConfigurationDto
  })
  @ApiParam({ name: 'testId', description: 'A/B test ID' })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.UPDATE)
  async updateABTestStatus(
    @Param('testId', ParseUUIDPipe) testId: string,
    @Body() statusUpdate: { status: string }
  ): Promise<ABTestConfigurationDto> {
    return this.channelManagementService.updateABTestStatus(testId, statusUpdate.status);
  }

  // =====================================
  // Monitoring & Analytics
  // =====================================

  @Get('analytics/dashboard')
  @ApiOperation({
    summary: 'Get real-time provider performance dashboard',
    description: 'Retrieve comprehensive dashboard data with real-time metrics'
  })
  @ApiResponse({
    status: 200,
    description: 'Returns analytics dashboard data',
    type: AnalyticsDashboardDto
  })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.READ)
  async getAnalyticsDashboard(
    @Query() query: GetAnalyticsQueryDto,
    @Req() req: any
  ): Promise<AnalyticsDashboardDto> {
    const analyticsQuery = {
      ...query,
      tenantId: query.tenantId || req.user?.tenantId,
      hotelId: query.hotelId || req.user?.hotelId
    };
    return this.channelManagementService.getAnalyticsDashboard(analyticsQuery);
  }

  @Get('sync-history')
  @ApiOperation({
    summary: 'Get comprehensive sync history with filters',
    description: 'Retrieve sync operation history with advanced filtering and pagination'
  })
  @ApiResponse({
    status: 200,
    description: 'Returns sync history data',
    type: SyncHistoryListResponseDto
  })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.READ)
  async getSyncHistory(
    @Query() query: GetSyncHistoryQueryDto,
    @Req() req: any
  ): Promise<SyncHistoryListResponseDto> {
    const historyQuery = {
      ...query,
      tenantId: query.tenantId || req.user?.tenantId,
      hotelId: query.hotelId || req.user?.hotelId
    };
    return this.channelManagementService.getSyncHistory(historyQuery);
  }

  @Get('alerts')
  @ApiOperation({
    summary: 'Get system alerts for provider issues',
    description: 'Retrieve active alerts and notifications about provider problems'
  })
  @ApiResponse({
    status: 200,
    description: 'Returns active alerts',
    type: [AlertDto]
  })
  @ApiQuery({ name: 'severity', required: false, description: 'Filter by alert severity' })
  @ApiQuery({ name: 'providerId', required: false, description: 'Filter by provider ID' })
  @ApiQuery({ name: 'acknowledged', required: false, description: 'Filter by acknowledgment status' })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.READ)
  async getAlerts(
    @Query('severity') severity?: string,
    @Query('providerId') providerId?: string,
    @Query('acknowledged') acknowledged?: boolean,
    @Req() req?: any
  ): Promise<AlertDto[]> {
    const alertQuery = {
      severity,
      providerId,
      acknowledged,
      tenantId: req.user?.tenantId,
      hotelId: req.user?.hotelId
    };
    return this.channelManagementService.getAlerts(alertQuery);
  }

  @Put('alerts/:alertId/acknowledge')
  @ApiOperation({
    summary: 'Acknowledge an alert',
    description: 'Mark an alert as acknowledged by the user'
  })
  @ApiResponse({
    status: 200,
    description: 'Alert acknowledged successfully',
    type: AlertDto
  })
  @ApiParam({ name: 'alertId', description: 'Alert ID' })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.UPDATE)
  async acknowledgeAlert(
    @Param('alertId', ParseUUIDPipe) alertId: string
  ): Promise<AlertDto> {
    return this.channelManagementService.acknowledgeAlert(alertId);
  }

  @Get('metrics/real-time')
  @ApiOperation({
    summary: 'Get real-time sync metrics',
    description: 'Retrieve current real-time performance metrics for all providers'
  })
  @ApiResponse({
    status: 200,
    description: 'Returns real-time metrics',
    type: RealTimeMetricsDto
  })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.READ)
  async getRealTimeMetrics(
    @Req() req: any
  ): Promise<RealTimeMetricsDto> {
    const metricsQuery = {
      tenantId: req.user?.tenantId,
      hotelId: req.user?.hotelId
    };
    return this.channelManagementService.getRealTimeMetrics(metricsQuery);
  }

  // =====================================
  // Error Handling & Recovery
  // =====================================

  @Post('recovery/retry-failed')
  @ApiOperation({
    summary: 'Retry failed sync operations',
    description: 'Retry previously failed sync operations with exponential backoff'
  })
  @ApiResponse({
    status: 200,
    description: 'Retry operations queued successfully',
    type: RetryResponseDto
  })
  @ApiBody({ type: RetryFailedOperationsDto })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.EXECUTE)
  async retryFailedOperations(
    @Body() retryDto: RetryFailedOperationsDto
  ): Promise<RetryResponseDto> {
    return this.channelManagementService.retryFailedOperations(retryDto);
  }

  @Get('errors/sync')
  @ApiOperation({
    summary: 'Get sync operation errors',
    description: 'Retrieve detailed information about sync errors with filtering options'
  })
  @ApiResponse({
    status: 200,
    description: 'Returns sync errors',
    type: ErrorListResponseDto
  })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.READ)
  async getSyncErrors(
    @Query() query: GetErrorsQueryDto,
    @Req() req: any
  ): Promise<ErrorListResponseDto> {
    const errorQuery = {
      ...query,
      tenantId: req.user?.tenantId,
      hotelId: req.user?.hotelId
    };
    return this.channelManagementService.getSyncErrors(errorQuery);
  }

  @Get('errors/mapping')
  @ApiOperation({
    summary: 'Get data mapping errors',
    description: 'Retrieve errors related to room and rate mapping mismatches'
  })
  @ApiResponse({
    status: 200,
    description: 'Returns mapping errors',
    type: [MappingErrorDto]
  })
  @ApiQuery({ name: 'providerId', required: false, description: 'Filter by provider ID' })
  @ApiQuery({ name: 'resolved', required: false, description: 'Filter by resolution status' })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.READ)
  async getMappingErrors(
    @Query('providerId') providerId?: string,
    @Query('resolved') resolved?: boolean,
    @Req() req?: any
  ): Promise<MappingErrorDto[]> {
    const errorQuery = {
      providerId,
      resolved,
      tenantId: req.user?.tenantId,
      hotelId: req.user?.hotelId
    };
    return this.channelManagementService.getMappingErrors(errorQuery);
  }

  @Post('errors/resolve')
  @ApiOperation({
    summary: 'Resolve specific error conditions',
    description: 'Take corrective action to resolve sync or mapping errors'
  })
  @ApiResponse({
    status: 200,
    description: 'Error resolution attempted',
    type: ErrorResolutionResponseDto
  })
  @ApiBody({ type: ResolveErrorDto })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.EXECUTE)
  async resolveError(
    @Body() resolveErrorDto: ResolveErrorDto
  ): Promise<ErrorResolutionResponseDto> {
    return this.channelManagementService.resolveError(resolveErrorDto);
  }
}