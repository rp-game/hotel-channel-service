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
  // Import contracts directly (centralized)
  ChannelProvider,
  DeleteProviderResponse,
  RoomMapping,
  RateMapping,
  CreateRoomMappingRequest,
  CreateRateMappingRequest,
  UpdateRoomMappingRequest,
  UpdateRateMappingRequest,
  DeleteMappingResponse,
} from '@hotel/contracts/channel';
import {
  // Provider Configuration DTOs (keep for backward compatibility)
  ProviderConfigurationDto,
  ProviderStatusDto,
  CreateProviderConfigDto,
  UpdateProviderConfigDto,

  // Mapping DTOs (re-exported from contracts for backward compatibility)
  RoomMappingDto,
  RateMappingDto,
  CreateRoomMappingDto,
  CreateRateMappingDto,
  UpdateRoomMappingDto,
  UpdateRateMappingDto,
  GetMappingsQueryDto,

  // Analytics DTOs moved to contracts (imported directly below)
  // ProviderPerformanceDto,
  // AnalyticsDashboardDto,
  // GetAnalyticsQueryDto,
  // GetSyncHistoryQueryDto,
  // AlertDto,
  // RealTimeMetricsDto,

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
  LoadBalancingConfigDto,

  // OTA Management DTOs (moved to direct import from contracts below)
  // OTAAccountConfigurationDto,
  // ConfigureOTAAccountDto,
  // TestOTAConnectionDto,
  // OTAConnectionTestDto,

  // Chain Management DTOs (moved to contracts below)
  // ChainChannelConfigurationDto,
  // UpdateChainConfigurationDto,
  // ApplyChainConfigDto,
  // ChainHotelConfigurationDto,
  // SyncChainConfigDto,
  // ChainSyncResponseDto
} from './dto';

// Import DTOs directly from contracts (required for Swagger @ApiProperty to work)
import {
  ApplyChainConfigDto,
  ChainHotelConfigurationDto,
  SyncChainConfigDto,
  ChainSyncResponseDto,
  ChainChannelConfigurationDto,
  UpdateChainConfigurationDto,
} from '@hotel/contracts/channel';
import {
  // Sync Request DTOs
  InventoryUpdateDto,
  BulkInventoryUpdateDto,
  RateUpdateDto,
  SyncRequestDto,
  SyncFromProviderDto,
  PromotionSyncDto,
  // Sync Response DTOs
  SyncResponseDto,
  SyncStatusDto,
  SyncHistoryDto,
  SyncHistoryListResponseDto,
  // Analytics Request DTOs
  GetAnalyticsQueryDto,
  GetSyncHistoryQueryDto,
  // Analytics Response DTOs
  AnalyticsDashboardDto,
  RealTimeMetricsDto,
  AlertDto,
  ProviderPerformanceDto,
  // Analytics Nested DTOs (required for Swagger schema generation)
  RealTimeMetricsSummary,
  ChartDataDto,
  ProviderStatusSummary,
  // OTA Management DTOs (centralized in contracts)
  OTAAccountConfigurationDto,
  ConfigureOTAAccountDto,
  TestOTAConnectionDto,
  OTAConnectionTestDto,
  OTACredentialsDto,
  // Provider REST DTOs (for validation and testing before creation)
  ValidateProviderConfigDto,
  ValidationResponseDto,
  TestConnectionRequestDto,
  TestConnectionResponseDto,
} from '@hotel/contracts/channel';

@ApiTags('channel-management')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('channel-management')
export class ChannelManagementController {
  constructor(private readonly channelManagementService: ChannelManagementService) {}

  // =====================================
  // Provider Configuration Management
  // =====================================

  /**
   * @endpoint GET /channel-management/providers
   * @summary Get all configured channel management providers
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiQuery(tenantId, hotelId, providerType, status - all optional), @ApiResponse(200, type: [ChannelProviderDto])
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input tenantId?: string, hotelId?: string, providerType?: string, status?: string, req?: any
   * @function_output Promise<ChannelProviderDto[]>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 208)
   * @nats_pattern channel.providers.list
   * @nats_request { tenantId, hotelId, providerType, status }
   * @nats_response ListProvidersNatsResponse (NatsResponse<ChannelProvider[]>)
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<ChannelProviderDto[]>
   * @uses_handleNatsResponse YES (service line 214)
   * @response_transformation YES - ChannelProvider[] → ChannelProviderDto[] via contractToDto (service line 217)
   *
   * @contract_match PARTIAL
   * @mismatch_details Response transformation from contract type to DTO type
   * @context_autofill tenantId/hotelId from JWT if not provided (lines 160-161)
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Get('providers')
  @ApiOperation({
    summary: 'Get all configured channel management providers',
    description: 'Retrieve a list of all configured CMS providers for the authenticated user\'s tenant and hotel'
  })
  @ApiResponse({
    status: 200,
    description: 'Returns list of configured providers (unwrapped array of provider entities)',
    type: [ChannelProvider]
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
  ): Promise<ChannelProvider[]> {
    const query = {
      tenantId: tenantId || req.user?.tenantId,
      hotelId: hotelId || req.user?.hotelId,
      providerType,
      status
    };
    return this.channelManagementService.getProviders(query);
  }

  /**
   * @endpoint GET /channel-management/providers/:providerId
   * @summary Get a single channel management provider by ID
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiParam(providerId), @ApiResponse(200, type: ProviderConfigurationDto)
   * @swagger_match YES - All decorators present and correct ✅
   *
   * @function_input providerId: string, req: any
   * @function_output Promise<ProviderConfigurationDto>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS
   * @nats_pattern channel.providers.get
   * @nats_request GetProviderNatsRequest (from @hotel/contracts/channel/nats)
   * @nats_response GetProviderNatsResponse = NatsResponse<ChannelProvider>
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<ProviderConfigurationDto> ✅
   * @uses_handleNatsResponse YES with firstValueFrom wrapper
   * @contracts_unified YES - Using shared contract class for both REST and NATS ✅
   *
   * @contract_match YES ✅
   * @contract_details All layers use GetProviderNatsRequest from @hotel/contracts/channel/nats
   *
   * @deep_verify yes
   * @verified_date 2026-02-15
   * @unified_contracts YES - Class-based DTO with @ApiProperty decorators
   */
  @Get('providers/:providerId')
  @ApiOperation({
    summary: 'Get a single channel management provider by ID',
    description: 'Retrieve detailed configuration for a specific CMS provider'
  })
  @ApiParam({
    name: 'providerId',
    description: 'Provider ID',
    type: String
  })
  @ApiResponse({
    status: 200,
    description: 'Provider configuration retrieved successfully',
    type: ProviderConfigurationDto
  })
  @ApiResponse({
    status: 404,
    description: 'Provider not found'
  })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.READ)
  async getProvider(
    @Param('providerId') providerId: string,
    @Req() req: any
  ): Promise<ProviderConfigurationDto> {
    return this.channelManagementService.getProvider(providerId, req.user?.tenantId);
  }

  /**
   * @endpoint POST /channel-management/providers
   * @summary Configure a new channel management provider
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiBody(CreateProviderConfigDto), @ApiResponse(201, type: ProviderConfigurationDto)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input createProviderDto: CreateProviderConfigDto, req: any
   * @function_output Promise<ProviderConfigurationDto>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 248)
   * @nats_pattern channel.providers.create
   * @nats_request createProviderDto (with tenantId/hotelId injected if missing)
   * @nats_response CreateProviderNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<ProviderConfigurationDto>
   * @uses_handleNatsResponse YES (service line 256)
   * @code_issues Service casts return to 'as any' (service line 256) - type safety issue
   *
   * @contract_match PARTIAL
   * @mismatch_details 1. Service uses 'as any' type cast
   *                   2. DTO mutation in controller (lines 196-201) - adds tenantId/hotelId from JWT
   * @context_autofill tenantId/hotelId from JWT if not in DTO (lines 196-201)
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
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

  /**
   * @endpoint POST /channel-management/providers/validate
   * @summary Validate provider configuration without persisting
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiBody(ValidateProviderConfigDto), @ApiResponse(200, type: ValidationResponseDto)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input validateDto: ValidateProviderConfigDto
   * @function_output Promise<ValidationResponseDto>
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<ValidationResponseDto>
   *
   * @deep_verify yes
   * @verified_date 2026-02-15
   */
  @Post('providers/validate')
  @ApiOperation({
    summary: 'Validate provider configuration without persisting',
    description: 'Validates provider configuration structure and credentials format without saving to database'
  })
  @ApiResponse({
    status: 200,
    description: 'Validation results',
    type: ValidationResponseDto
  })
  @ApiBody({ type: ValidateProviderConfigDto })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.READ)
  async validateProviderConfiguration(
    @Body() validateDto: ValidateProviderConfigDto
  ): Promise<ValidationResponseDto> {
    return this.channelManagementService.validateProviderConfiguration(validateDto);
  }

  /**
   * @endpoint POST /channel-management/providers/test-connection
   * @summary Test provider connection without creating provider
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiBody(TestConnectionRequestDto), @ApiResponse(200, type: TestConnectionResponseDto)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input testDto: TestConnectionRequestDto
   * @function_output Promise<TestConnectionResponseDto>
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<TestConnectionResponseDto>
   *
   * @deep_verify yes
   * @verified_date 2026-02-15
   */
  @Post('providers/test-connection')
  @ApiOperation({
    summary: 'Test provider connection without creating provider',
    description: 'Tests provider connection and credentials without persisting configuration'
  })
  @ApiResponse({
    status: 200,
    description: 'Connection test results',
    type: TestConnectionResponseDto
  })
  @ApiBody({ type: TestConnectionRequestDto })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.READ)
  async testProviderConnectionBeforeCreation(
    @Body() testDto: TestConnectionRequestDto
  ): Promise<TestConnectionResponseDto> {
    return this.channelManagementService.testProviderConnectionBeforeCreation(testDto);
  }

  /**
   * @endpoint PUT /channel-management/providers/:providerId
   * @summary Update provider configuration
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiParam(providerId), @ApiBody(UpdateProviderConfigDto), @ApiResponse(200, type: ProviderConfigurationDto)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input providerId: string (validated with ParseUUIDPipe), updateProviderDto: UpdateProviderConfigDto
   * @function_output Promise<ProviderConfigurationDto>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 264)
   * @nats_pattern channel.providers.update
   * @nats_request { id: providerId, ...updateProviderDto }
   * @nats_response UpdateProviderNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<ProviderConfigurationDto>
   * @uses_handleNatsResponse YES (service line 272)
   * @code_issues Service casts return to 'as any' (service line 272) - type safety issue
   *
   * @contract_match PARTIAL
   * @mismatch_details Service uses 'as any' type cast
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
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

  /**
   * @endpoint DELETE /channel-management/providers/:providerId
   * @summary Remove provider configuration
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiParam(providerId), @ApiResponse(200)
   * @swagger_match PARTIAL - @ApiResponse missing type specification
   *
   * @function_input providerId: string (validated with ParseUUIDPipe)
   * @function_output Promise<{ message: string }>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 280)
   * @nats_pattern channel.providers.delete
   * @nats_request { providerId }
   * @nats_response DeleteProviderNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<{ message: string }>
   * @uses_handleNatsResponse YES (service line 285)
   * @code_issues Service casts return to 'as any' (service line 285) - type safety issue
   *
   * @contract_match PARTIAL
   * @mismatch_details 1. @ApiResponse missing type specification (line 298)
   *                   2. Service uses 'as any' type cast
   * @notes Stops all sync operations for this provider
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Delete('providers/:providerId')
  @ApiOperation({
    summary: 'Remove provider configuration',
    description: 'Remove a CMS provider configuration (this will stop all sync operations)'
  })
  @ApiResponse({
    status: 200,
    description: 'Provider removed successfully',
    type: DeleteProviderResponse
  })
  @ApiParam({ name: 'providerId', description: 'Provider ID' })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.DELETE)
  async removeProvider(
    @Param('providerId', ParseUUIDPipe) providerId: string
  ): Promise<DeleteProviderResponse> {
    return this.channelManagementService.removeProvider(providerId);
  }

  /**
   * @endpoint GET /channel-management/providers/:providerId/status
   * @summary Get provider health status
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiParam(providerId), @ApiResponse(200, type: ProviderStatusDto)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input providerId: string (validated with ParseUUIDPipe)
   * @function_output Promise<ProviderStatusDto>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 293)
   * @nats_pattern channel.providers.status
   * @nats_request { providerId }
   * @nats_response GetProviderStatusNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<ProviderStatusDto>
   * @uses_handleNatsResponse YES (service line 298)
   * @code_issues Service casts return to 'as any' (service line 298) - type safety issue
   *
   * @contract_match PARTIAL
   * @mismatch_details Service uses 'as any' type cast
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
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

  /**
   * @endpoint POST /channel-management/providers/:providerId/test-connection
   * @summary Test provider connection
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiParam(providerId), @ApiResponse(200)
   * @swagger_match PARTIAL - @ApiResponse missing type specification
   *
   * @function_input providerId: string (validated with ParseUUIDPipe)
   * @function_output Promise<{ success: boolean; message: string; responseTime: number }>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 306)
   * @nats_pattern channel.providers.test
   * @nats_request { providerId }
   * @nats_response TestProviderNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<{ success: boolean; message: string; responseTime: number }>
   * @uses_handleNatsResponse YES (service line 311)
   * @code_issues Service casts return to 'as any' (service line 311) - type safety issue
   *
   * @contract_match PARTIAL
   * @mismatch_details 1. @ApiResponse missing type specification (line 388)
   *                   2. Service uses 'as any' type cast
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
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

  /**
   * @endpoint GET /channel-management/room-mappings
   * @summary Get room mappings for providers
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiQuery(providerId, roomId, tenantId, hotelId, page, limit - all optional), @ApiResponse(200, type: [RoomMappingDto])
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input query: GetMappingsQueryDto, req: any
   * @function_output Promise<RoomMappingDto[]>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 323)
   * @nats_pattern inventory.mappings.get
   * @nats_request query (GetMappingsQueryDto with tenantId/hotelId from context)
   * @nats_response GetRoomMappingsNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<RoomMappingDto[]>
   * @uses_handleNatsResponse YES (service line 328)
   * @code_issues Service casts return to 'as RoomMappingDto[]' (service line 328) - type cast
   *
   * @contract_match PARTIAL
   * @mismatch_details Service uses type cast 'as RoomMappingDto[]'
   * @context_autofill tenantId/hotelId from JWT if not in query (lines 451-454)
   * @notes Supports pagination via page/limit query params
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Get('room-mappings')
  @ApiOperation({
    summary: 'Get room mappings for providers',
    description: 'Retrieve room mappings between internal room IDs and external provider room IDs'
  })
  @ApiResponse({
    status: 200,
    description: 'Returns room mappings',
    type: [RoomMapping]
  })
  @ApiQuery({ name: 'providerId', required: false, description: 'Filter by provider ID' })
  @ApiQuery({ name: 'roomId', required: false, description: 'Filter by room ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number', type: 'number' })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page', type: 'number' })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.READ)
  async getRoomMappings(
    @Query() query: GetMappingsQueryDto,
    @Req() req: any
  ): Promise<RoomMapping[]> {
    const mappingQuery = {
      ...query,
      tenantId: query.tenantId || req.user?.tenantId,
      hotelId: query.hotelId || req.user?.hotelId
    };
    return this.channelManagementService.getRoomMappings(mappingQuery);
  }

  /**
   * @endpoint POST /channel-management/room-mappings
   * @summary Create room mapping
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiBody(CreateRoomMappingDto), @ApiResponse(201, type: RoomMappingDto)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input createMappingDto: CreateRoomMappingDto, req: any
   * @function_output Promise<RoomMappingDto>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 336)
   * @nats_pattern inventory.mapping.upsert
   * @nats_request createMappingDto (with tenantId/hotelId injected if missing)
   * @nats_response UpsertRoomMappingNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<RoomMappingDto>
   * @uses_handleNatsResponse YES (service line 341)
   * @code_issues Service casts return to 'as RoomMappingDto' (service line 341) - type cast
   *
   * @contract_match PARTIAL
   * @mismatch_details 1. Service uses type cast 'as RoomMappingDto'
   *                   2. DTO mutation in controller (lines 507-513) - adds tenantId/hotelId from JWT
   * @context_autofill tenantId/hotelId from JWT if not in DTO (lines 507-513)
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Post('room-mappings')
  @ApiOperation({
    summary: 'Create room mapping',
    description: 'Create a new mapping between internal room and external provider room'
  })
  @ApiResponse({
    status: 201,
    description: 'Room mapping created successfully',
    type: RoomMapping
  })
  @ApiBody({ type: CreateRoomMappingRequest })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.CREATE)
  async createRoomMapping(
    @Body() createMappingDto: CreateRoomMappingRequest,
    @Req() req: any
  ): Promise<RoomMapping> {
    if (!createMappingDto.tenantId && req.user?.tenantId) {
      createMappingDto.tenantId = req.user.tenantId;
    }
    if (!createMappingDto.hotelId && req.user?.hotelId) {
      createMappingDto.hotelId = req.user.hotelId;
    }
    return this.channelManagementService.createRoomMapping(createMappingDto);
  }

  /**
   * @endpoint GET /channel-management/room-mappings/:mappingId
   * @summary Get room mapping by ID
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiParam(mappingId), @ApiResponse(200, type: RoomMappingDto)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input mappingId: string (validated with ParseUUIDPipe)
   * @function_output Promise<RoomMappingDto>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 349)
   * @nats_pattern inventory.mapping.get
   * @nats_request { mappingId }
   * @nats_response GetRoomMappingNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<RoomMappingDto>
   * @uses_handleNatsResponse YES (service line 354)
   * @code_issues Service casts return to 'as RoomMappingDto' (service line 354) - type cast
   *
   * @contract_match PARTIAL
   * @mismatch_details Service uses type cast 'as RoomMappingDto'
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Get('room-mappings/:mappingId')
  @ApiOperation({
    summary: 'Get room mapping by ID',
    description: 'Retrieve a specific room mapping by its ID'
  })
  @ApiResponse({
    status: 200,
    description: 'Returns room mapping',
    type: RoomMapping
  })
  @ApiParam({ name: 'mappingId', description: 'Room mapping ID' })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.READ)
  async getRoomMapping(
    @Param('mappingId', ParseUUIDPipe) mappingId: string
  ): Promise<RoomMapping | null> {
    return this.channelManagementService.getRoomMapping(mappingId);
  }

  /**
   * @endpoint PUT /channel-management/room-mappings/:mappingId
   * @summary Update room mapping
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiParam(mappingId), @ApiBody(UpdateRoomMappingDto), @ApiResponse(200, type: RoomMappingDto)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input mappingId: string (validated with ParseUUIDPipe), updateMappingDto: UpdateRoomMappingDto
   * @function_output Promise<RoomMappingDto>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 362)
   * @nats_pattern inventory.mapping.update
   * @nats_request { mappingId, ...updateMappingDto }
   * @nats_response UpdateRoomMappingNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<RoomMappingDto>
   * @uses_handleNatsResponse YES (service line 370)
   * @code_issues Service casts return to 'as RoomMappingDto' (service line 370) - type cast
   *
   * @contract_match PARTIAL
   * @mismatch_details Service uses type cast 'as RoomMappingDto'
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Put('room-mappings/:mappingId')
  @ApiOperation({
    summary: 'Update room mapping',
    description: 'Update an existing room mapping configuration'
  })
  @ApiResponse({
    status: 200,
    description: 'Room mapping updated successfully',
    type: RoomMapping
  })
  @ApiParam({ name: 'mappingId', description: 'Room mapping ID' })
  @ApiBody({ type: UpdateRoomMappingRequest })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.UPDATE)
  async updateRoomMapping(
    @Param('mappingId', ParseUUIDPipe) mappingId: string,
    @Body() updateMappingDto: UpdateRoomMappingRequest
  ): Promise<RoomMapping | null> {
    return this.channelManagementService.updateRoomMapping(mappingId, updateMappingDto);
  }

  /**
   * @endpoint POST /channel-management/room-mappings/bulk
   * @summary Bulk create room mappings
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiBody([CreateRoomMappingDto]), @ApiResponse(201, type: [RoomMappingDto])
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input createMappingDtos: CreateRoomMappingDto[], req: any
   * @function_output Promise<RoomMappingDto[]>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 391)
   * @nats_pattern inventory.mappings.bulk_create
   * @nats_request { mappings: createMappingDtos } (array with tenantId/hotelId injected)
   * @nats_response BulkCreateRoomMappingsNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<RoomMappingDto[]>
   * @uses_handleNatsResponse YES (service line 396)
   * @code_issues Service casts return to 'as RoomMappingDto[]' (service line 396) - type cast
   *
   * @contract_match PARTIAL
   * @mismatch_details 1. Service uses type cast 'as RoomMappingDto[]'
   *                   2. Controller maps array to inject tenantId/hotelId from JWT (lines 655-659)
   * @context_autofill tenantId/hotelId from JWT for each mapping if not provided
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Post('room-mappings/bulk')
  @ApiOperation({
    summary: 'Bulk create room mappings',
    description: 'Create multiple room mappings at once'
  })
  @ApiResponse({
    status: 201,
    description: 'Room mappings created successfully',
    type: [RoomMapping]
  })
  @ApiBody({ type: [CreateRoomMappingRequest] })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.CREATE)
  async bulkCreateRoomMappings(
    @Body() createMappingDtos: CreateRoomMappingRequest[],
    @Req() req: any
  ): Promise<RoomMapping[]> {
    // Inject tenantId/hotelId from JWT if not provided
    const mappingsWithContext = createMappingDtos.map(dto => ({
      ...dto,
      tenantId: dto.tenantId || req.user?.tenantId,
      hotelId: dto.hotelId || req.user?.hotelId
    }));

    return this.channelManagementService.bulkCreateRoomMappings(mappingsWithContext);
  }

  /**
   * @endpoint DELETE /channel-management/room-mappings/:mappingId
   * @summary Delete room mapping
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiParam(mappingId), @ApiResponse(200, schema with inline type)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input mappingId: string (validated with ParseUUIDPipe)
   * @function_output Promise<{ message: string }>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 378)
   * @nats_pattern inventory.mapping.delete
   * @nats_request { mappingId }
   * @nats_response DeleteRoomMappingNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<{ message: string }>
   * @uses_handleNatsResponse YES (service line 383)
   * @code_issues Service casts return to 'as { message: string }' (service line 383) - type cast
   *
   * @contract_match PARTIAL
   * @mismatch_details Service uses type cast 'as { message: string }'
   * @notes Stops sync for this room to the provider
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Delete('room-mappings/:mappingId')
  @ApiOperation({
    summary: 'Delete room mapping',
    description: 'Remove a room mapping (this will stop sync for this room to the provider)'
  })
  @ApiResponse({
    status: 200,
    description: 'Room mapping deleted successfully',
    type: DeleteMappingResponse
  })
  @ApiParam({ name: 'mappingId', description: 'Room mapping ID' })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.DELETE)
  async deleteRoomMapping(
    @Param('mappingId', ParseUUIDPipe) mappingId: string
  ): Promise<DeleteMappingResponse> {
    return this.channelManagementService.deleteRoomMapping(mappingId);
  }

  /**
   * @endpoint GET /channel-management/rate-mappings
   * @summary Get rate mappings for providers
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiQuery(providerId, rateId, tenantId, hotelId, page, limit - all optional), @ApiResponse(200, type: [RateMapping])
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input query: GetMappingsQueryDto, req: any
   * @function_output Promise<RateMapping[]>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 404)
   * @nats_pattern inventory.rate_mappings.get
   * @nats_request query (GetMappingsQueryDto with tenantId/hotelId from context)
   * @nats_response GetRateMappingsNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<RateMapping[]>
   * @uses_handleNatsResponse YES (service line 409)
   * @code_issues NONE - Using centralized RateMapping class
   *
   * @contract_match YES
   * @mismatch_details NONE - Fully centralized
   * @context_autofill tenantId/hotelId from JWT if not in query (lines 764-767)
   * @notes Supports pagination via page/limit query params
   *
   * @deep_verify yes
   * @verified_date 2026-02-14
   */
  @Get('rate-mappings')
  @ApiOperation({
    summary: 'Get rate mappings for providers',
    description: 'Retrieve rate plan mappings between internal and external provider systems'
  })
  @ApiResponse({
    status: 200,
    description: 'Returns rate mappings',
    type: [RateMapping]
  })
  @ApiQuery({ name: 'providerId', required: false, description: 'Filter by provider ID' })
  @ApiQuery({ name: 'rateId', required: false, description: 'Filter by rate plan ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number', type: 'number' })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page', type: 'number' })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.READ)
  async getRateMappings(
    @Query() query: GetMappingsQueryDto,
    @Req() req: any
  ): Promise<RateMapping[]> {
    const mappingQuery = {
      ...query,
      tenantId: query.tenantId || req.user?.tenantId,
      hotelId: query.hotelId || req.user?.hotelId
    };
    return this.channelManagementService.getRateMappings(mappingQuery);
  }

  /**
   * @endpoint GET /channel-management/rate-mappings/:mappingId
   * @summary Get rate mapping by ID
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiParam(mappingId), @ApiResponse(200, type: RateMapping)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input mappingId: string (validated with ParseUUIDPipe)
   * @function_output Promise<RateMapping | null>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 459)
   * @nats_pattern inventory.rate_mapping.get
   * @nats_request { mappingId }
   * @nats_response GetRateMappingNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<RateMapping | null>
   * @uses_handleNatsResponse YES (service line 464)
   * @code_issues NONE - Using centralized RateMapping class
   *
   * @contract_match YES
   * @mismatch_details NONE - Fully centralized
   *
   * @deep_verify yes
   * @verified_date 2026-02-14
   */
  @Get('rate-mappings/:mappingId')
  @ApiOperation({
    summary: 'Get rate mapping by ID',
    description: 'Retrieve a specific rate mapping by its ID'
  })
  @ApiResponse({
    status: 200,
    description: 'Returns rate mapping',
    type: RateMapping
  })
  @ApiParam({ name: 'mappingId', description: 'Rate mapping ID' })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.READ)
  async getRateMapping(
    @Param('mappingId', ParseUUIDPipe) mappingId: string
  ): Promise<RateMapping | null> {
    return this.channelManagementService.getRateMapping(mappingId);
  }

  /**
   * @endpoint POST /channel-management/rate-mappings
   * @summary Create rate mapping
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiBody(CreateRateMappingDto), @ApiResponse(201, type: RateMappingDto)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input createMappingDto: CreateRateMappingDto, req: any
   * @function_output Promise<RateMappingDto>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 417)
   * @nats_pattern inventory.rate_mapping.upsert
   * @nats_request createMappingDto (with tenantId/hotelId injected if missing)
   * @nats_response UpsertRateMappingNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<RateMappingDto>
   * @uses_handleNatsResponse YES (service line 422)
   * @code_issues Service casts return to 'as RateMappingDto' (service line 422) - type cast
   *
   * @contract_match PARTIAL
   * @mismatch_details 1. Service uses type cast 'as RateMappingDto'
   *                   2. DTO mutation in controller (lines 868-873) - adds tenantId/hotelId from JWT
   * @context_autofill tenantId/hotelId from JWT if not in DTO (lines 868-873)
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Post('rate-mappings')
  @ApiOperation({
    summary: 'Create rate mapping',
    description: 'Create a new mapping between internal rate plan and external provider rate'
  })
  @ApiResponse({
    status: 201,
    description: 'Rate mapping created successfully',
    type: RateMapping
  })
  @ApiBody({ type: CreateRateMappingDto })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.CREATE)
  async createRateMapping(
    @Body() createMappingDto: CreateRateMappingDto,
    @Req() req: any
  ): Promise<RateMapping> {
    if (!createMappingDto.tenantId && req.user?.tenantId) {
      createMappingDto.tenantId = req.user.tenantId;
    }
    if (!createMappingDto.hotelId && req.user?.hotelId) {
      createMappingDto.hotelId = req.user.hotelId;
    }
    return this.channelManagementService.createRateMapping(createMappingDto);
  }

  /**
   * @endpoint PUT /channel-management/rate-mappings/:mappingId
   * @summary Update rate mapping
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiParam(mappingId), @ApiBody(UpdateRateMappingDto), @ApiResponse(200, type: RateMapping)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input mappingId: string (validated with ParseUUIDPipe), updateMappingDto: UpdateRateMappingDto
   * @function_output Promise<RateMapping | null>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 430)
   * @nats_pattern inventory.rate_mapping.update
   * @nats_request { mappingId, ...updateMappingDto }
   * @nats_response UpdateRateMappingNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<RateMapping | null>
   * @uses_handleNatsResponse YES (service line 438)
   * @code_issues NONE - Using centralized RateMapping class
   *
   * @contract_match YES
   * @mismatch_details NONE - Fully centralized
   *
   * @deep_verify yes
   * @verified_date 2026-02-14
   */
  @Put('rate-mappings/:mappingId')
  @ApiOperation({
    summary: 'Update rate mapping',
    description: 'Update an existing rate mapping configuration'
  })
  @ApiResponse({
    status: 200,
    description: 'Rate mapping updated successfully',
    type: RateMapping
  })
  @ApiParam({ name: 'mappingId', description: 'Rate mapping ID' })
  @ApiBody({ type: UpdateRateMappingDto })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.UPDATE)
  async updateRateMapping(
    @Param('mappingId', ParseUUIDPipe) mappingId: string,
    @Body() updateMappingDto: UpdateRateMappingDto
  ): Promise<RateMapping | null> {
    return this.channelManagementService.updateRateMapping(mappingId, updateMappingDto);
  }

  /**
   * @endpoint POST /channel-management/rate-mappings/bulk
   * @summary Bulk create rate mappings
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiBody([CreateRateMappingDto]), @ApiResponse(201, type: [RateMappingDto])
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input createMappingDtos: CreateRateMappingDto[], req: any
   * @function_output Promise<RateMappingDto[]>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 466)
   * @nats_pattern inventory.rate_mappings.bulk_create
   * @nats_request { mappings: createMappingDtos } (array with tenantId/hotelId injected)
   * @nats_response BulkCreateRateMappingsNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<RateMappingDto[]>
   * @uses_handleNatsResponse YES (service line 471)
   * @code_issues Service casts return to 'as RateMappingDto[]' (service line 471) - type cast
   *
   * @contract_match PARTIAL
   * @mismatch_details 1. Service uses type cast 'as RateMappingDto[]'
   *                   2. Controller maps array to inject tenantId/hotelId from JWT (lines 962-966)
   * @context_autofill tenantId/hotelId from JWT for each mapping if not provided
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Post('rate-mappings/bulk')
  @ApiOperation({
    summary: 'Bulk create rate mappings',
    description: 'Create multiple rate mappings at once'
  })
  @ApiResponse({
    status: 201,
    description: 'Rate mappings created successfully',
    type: [RateMapping]
  })
  @ApiBody({ type: [CreateRateMappingDto] })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.CREATE)
  async bulkCreateRateMappings(
    @Body() createMappingDtos: CreateRateMappingDto[],
    @Req() req: any
  ): Promise<RateMapping[]> {
    // Inject tenantId/hotelId from JWT if not provided
    const mappingsWithContext = createMappingDtos.map(dto => ({
      ...dto,
      tenantId: dto.tenantId || req.user?.tenantId,
      hotelId: dto.hotelId || req.user?.hotelId
    }));

    return this.channelManagementService.bulkCreateRateMappings(mappingsWithContext);
  }

  /**
   * @endpoint DELETE /channel-management/rate-mappings/:mappingId
   * @summary Delete rate mapping
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiParam(mappingId), @ApiResponse(200)
   * @swagger_match PARTIAL - @ApiResponse missing type specification
   *
   * @function_input mappingId: string (validated with ParseUUIDPipe)
   * @function_output Promise<{ message: string }>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 450)
   * @nats_pattern inventory.rate_mapping.delete
   * @nats_request { mappingId }
   * @nats_response DeleteRateMappingNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<{ message: string }>
   * @uses_handleNatsResponse YES (service line 451)
   * @code_issues Service casts return to 'as { message: string }' (service line 451) - type cast
   *
   * @contract_match PARTIAL
   * @mismatch_details 1. @ApiResponse missing type specification (line 998)
   *                   2. Service uses type cast 'as { message: string }'
   * @notes Stops rate sync for this rate plan to the provider
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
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

  /**
   * @endpoint POST /channel-management/sync/inventory
   * @summary Trigger manual inventory sync
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiBody(InventoryUpdateDto), @ApiResponse(200, type: SyncResponseDto)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input inventoryUpdateDto: InventoryUpdateDto, req: any
   * @function_output Promise<SyncResponseDto>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 538)
   * @nats_pattern inventory.sync.trigger
   * @nats_request inventoryUpdateDto (with tenantId/hotelId injected if missing)
   * @nats_response TriggerInventorySyncNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<SyncResponseDto>
   * @uses_handleNatsResponse YES (service line 543)
   * @code_issues Service casts return to 'as SyncResponseDto' (service line 543) - type cast
   *
   * @contract_match PARTIAL
   * @mismatch_details 1. Service uses type cast 'as SyncResponseDto'
   *                   2. DTO mutation in controller (lines 1041-1046) - adds tenantId/hotelId from JWT
   * @context_autofill tenantId/hotelId from JWT if not in DTO (lines 1041-1046)
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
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

  /**
   * @endpoint POST /channel-management/sync/bulk-inventory
   * @summary Trigger bulk inventory sync
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiBody(BulkInventoryUpdateDto), @ApiResponse(200, type: SyncResponseDto)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input bulkInventoryDto: BulkInventoryUpdateDto, req: any
   * @function_output Promise<SyncResponseDto>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 558)
   * @nats_pattern inventory.sync.bulk
   * @nats_request bulkInventoryDto (with tenantId/hotelId injected if missing)
   * @nats_response BulkInventorySyncNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<SyncResponseDto>
   * @uses_handleNatsResponse YES (service line 563)
   * @code_issues Service casts return to 'as SyncResponseDto' (service line 563) - type cast
   *
   * @contract_match PARTIAL
   * @mismatch_details 1. Service uses type cast 'as SyncResponseDto'
   *                   2. DTO mutation in controller (lines 1115-1120) - adds tenantId/hotelId from JWT
   * @context_autofill tenantId/hotelId from JWT if not in DTO (lines 1115-1120)
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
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

  /**
   * @endpoint GET /channel-management/sync/status/:syncId
   * @summary Get sync operation status
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiParam(syncId), @ApiResponse(200, type: SyncStatusDto)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input syncId: string
   * @function_output Promise<SyncStatusDto>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 598)
   * @nats_pattern inventory.sync.status
   * @nats_request { syncId }
   * @nats_response GetSyncStatusNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<SyncStatusDto>
   * @uses_handleNatsResponse YES (service line 603)
   * @code_issues Service casts return to 'as SyncStatusDto' (service line 603) - type cast
   *
   * @contract_match PARTIAL
   * @mismatch_details Service uses type cast 'as SyncStatusDto'
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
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

  /**
   * @endpoint POST /channel-management/sync/from-provider
   * @summary Pull inventory from specific provider
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiBody(SyncFromProviderDto), @ApiResponse(200, type: SyncResponseDto)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input syncFromProviderDto: SyncFromProviderDto, req: any
   * @function_output Promise<SyncResponseDto>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 618)
   * @nats_pattern inventory.sync.from_provider
   * @nats_request syncFromProviderDto (with tenantId/hotelId injected if missing)
   * @nats_response SyncFromProviderNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<SyncResponseDto>
   * @uses_handleNatsResponse YES (service line 623)
   * @code_issues Service casts return to 'as SyncResponseDto' (service line 623) - type cast
   *
   * @contract_match PARTIAL
   * @mismatch_details 1. Service uses type cast 'as SyncResponseDto'
   *                   2. DTO mutation in controller - adds tenantId/hotelId from JWT
   * @context_autofill tenantId/hotelId from JWT if not in DTO
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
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

  /**
   * @endpoint POST /channel-management/sync/rates
   * @summary Trigger rate sync across providers
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiBody(RateUpdateDto), @ApiResponse(200, type: SyncResponseDto)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input rateUpdateDto: RateUpdateDto, req: any
   * @function_output Promise<SyncResponseDto>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 638)
   * @nats_pattern rates.sync.trigger
   * @nats_request rateUpdateDto (with tenantId/hotelId injected if missing)
   * @nats_response TriggerRateSyncNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<SyncResponseDto>
   * @uses_handleNatsResponse YES (service line 643)
   * @code_issues Service casts return to 'as SyncResponseDto' (service line 643) - type cast
   *
   * @contract_match PARTIAL
   * @mismatch_details 1. Service uses type cast 'as SyncResponseDto'
   *                   2. DTO mutation in controller (lines 1285-1290) - adds tenantId/hotelId from JWT
   * @context_autofill tenantId/hotelId from JWT if not in DTO (lines 1285-1290)
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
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

  /**
   * @endpoint POST /channel-management/sync/promotions
   * @summary Sync promotional rates
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiBody(PromotionSyncDto), @ApiResponse(200, type: SyncResponseDto)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input promotionSyncDto: PromotionSyncDto, req: any
   * @function_output Promise<SyncResponseDto>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 658)
   * @nats_pattern rates.promotions.sync
   * @nats_request promotionSyncDto (with tenantId/hotelId injected if missing)
   * @nats_response SyncPromotionNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<SyncResponseDto>
   * @uses_handleNatsResponse YES (service line 663)
   * @code_issues Service casts return to 'as SyncResponseDto' (service line 663) - type cast
   *
   * @contract_match PARTIAL
   * @mismatch_details 1. Service uses type cast 'as SyncResponseDto'
   *                   2. DTO mutation in controller (lines 1324-1329) - adds tenantId/hotelId from JWT
   * @context_autofill tenantId/hotelId from JWT if not in DTO (lines 1324-1329)
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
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

  /**
   * @endpoint POST /channel-management/sync/dynamic-rates
   * @summary Handle AI-powered dynamic pricing updates
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiBody(missing!), @ApiResponse(200, type: SyncResponseDto)
   * @swagger_match PARTIAL - Missing @ApiBody decorator
   *
   * @function_input syncRequestDto: SyncRequestDto, req: any
   * @function_output Promise<SyncResponseDto>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 678)
   * @nats_pattern rates.dynamic.sync
   * @nats_request syncRequestDto (with tenantId/hotelId injected if missing)
   * @nats_response SyncDynamicRatesNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<SyncResponseDto>
   * @uses_handleNatsResponse YES (service line 683)
   * @code_issues Service casts return to 'as SyncResponseDto' (service line 683) - type cast
   *
   * @contract_match PARTIAL
   * @mismatch_details 1. Missing @ApiBody(SyncRequestDto) decorator (line 1356)
   *                   2. Service uses type cast 'as SyncResponseDto'
   *                   3. DTO mutation in controller (lines 1364-1369) - adds tenantId/hotelId from JWT
   * @context_autofill tenantId/hotelId from JWT if not in DTO (lines 1364-1369)
   * @notes AI-generated rate recommendations
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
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

  /**
   * @endpoint POST /channel-management/sync/cancel/:syncId
   * @summary Cancel running sync operation
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiParam(syncId), @ApiResponse(200, schema with inline type)
   * @swagger_match PARTIAL - Function returns Promise<any>
   *
   * @function_input syncId: string (validated with ParseUUIDPipe), req: any
   * @function_output Promise<any>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 698)
   * @nats_pattern inventory.sync.cancel
   * @nats_request { syncId, tenantId, hotelId }
   * @nats_response CancelSyncNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type NO - Promise<any>!!!
   * @uses_handleNatsResponse YES (service line 703)
   * @code_issues 1. Function returns Promise<any> - should be specific type
   *              2. Service casts return to 'as any' (service line 703)
   *
   * @contract_match PARTIAL
   * @mismatch_details 1. CRITICAL: Function returns Promise<any> instead of specific type
   *                   2. @ApiResponse has inline schema but not typed DTO
   *                   3. Service uses 'as any' type cast
   * @context_autofill tenantId/hotelId from JWT (passed to service)
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Post('sync/cancel/:syncId')
  @ApiOperation({
    summary: 'Cancel running sync operation',
    description: 'Cancels an in-progress sync operation'
  })
  @ApiResponse({
    status: 200,
    description: 'Sync operation cancelled successfully',
    schema: {
      type: 'object',
      properties: {
        syncId: { type: 'string' },
        status: { type: 'string' },
        message: { type: 'string' },
        cancelledAt: { type: 'string', format: 'date-time' }
      }
    }
  })
  @ApiParam({ name: 'syncId', description: 'Sync operation ID' })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.UPDATE)
  async cancelSyncOperation(
    @Param('syncId', ParseUUIDPipe) syncId: string,
    @Req() req: any
  ): Promise<any> {
    return this.channelManagementService.cancelSyncOperation(
      syncId,
      req.user?.tenantId,
      req.user?.hotelId
    );
  }

  /**
   * @endpoint POST /channel-management/sync/retry/:syncId
   * @summary Retry failed sync operation
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiParam(syncId), @ApiResponse(200, type: SyncResponseDto)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input syncId: string (validated with ParseUUIDPipe), req: any
   * @function_output Promise<SyncResponseDto>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 718)
   * @nats_pattern inventory.sync.retry
   * @nats_request { syncId, tenantId, hotelId }
   * @nats_response RetrySyncNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<SyncResponseDto>
   * @uses_handleNatsResponse YES (service line 723)
   * @code_issues Service casts return to 'as SyncResponseDto' (service line 723) - type cast
   *
   * @contract_match PARTIAL
   * @mismatch_details Service uses type cast 'as SyncResponseDto'
   * @context_autofill tenantId/hotelId from JWT (passed to service)
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Post('sync/retry/:syncId')
  @ApiOperation({
    summary: 'Retry failed sync operation',
    description: 'Retries a previously failed sync operation with the same parameters'
  })
  @ApiResponse({
    status: 200,
    description: 'Sync retry initiated successfully',
    type: SyncResponseDto
  })
  @ApiParam({ name: 'syncId', description: 'Failed sync operation ID' })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.CREATE)
  async retrySyncOperation(
    @Param('syncId', ParseUUIDPipe) syncId: string,
    @Req() req: any
  ): Promise<SyncResponseDto> {
    return this.channelManagementService.retrySyncOperation(
      syncId,
      req.user?.tenantId,
      req.user?.hotelId
    );
  }

  // =====================================
  // Multi-Provider Operations
  // =====================================

  /**
   * @endpoint POST /channel-management/failover/execute
   * @summary Execute provider failover
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiBody(ExecuteFailoverDto), @ApiResponse(200, type: ProviderFailoverDto)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input executeFailoverDto: ExecuteFailoverDto
   * @function_output Promise<ProviderFailoverDto>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 738)
   * @nats_pattern channel.failover.execute
   * @nats_request executeFailoverDto
   * @nats_response ExecuteFailoverNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<ProviderFailoverDto>
   * @uses_handleNatsResponse YES (service line 743)
   * @code_issues Service casts return to 'as ProviderFailoverDto' (service line 743) - type cast
   *
   * @contract_match PARTIAL
   * @mismatch_details Service uses type cast 'as ProviderFailoverDto'
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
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

  /**
   * @endpoint GET /channel-management/providers/performance
   * @summary Get provider performance comparison
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiResponse(200, type: ProviderComparisonDto), NO @ApiQuery decorators
   * @swagger_match PARTIAL - Missing @ApiQuery decorators for query params
   *
   * @function_input query: GetProviderComparisonQueryDto, req: any
   * @function_output Promise<ProviderComparisonDto>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 758)
   * @nats_pattern channel.providers.performance
   * @nats_request comparisonQuery (with tenantId/hotelId from context)
   * @nats_response GetProviderPerformanceNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<ProviderComparisonDto>
   * @uses_handleNatsResponse YES (service line 763)
   * @code_issues Service casts return to 'as ProviderComparisonDto' (service line 763) - type cast
   *
   * @contract_match PARTIAL
   * @mismatch_details 1. Missing @ApiQuery decorators for query parameters
   *                   2. Service uses type cast 'as ProviderComparisonDto'
   * @context_autofill tenantId/hotelId from JWT if not in query (lines 1617-1620)
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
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

  /**
   * @endpoint POST /channel-management/ab-test/configure
   * @summary Configure A/B testing between providers
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiBody(CreateABTestDto), @ApiResponse(201, type: ABTestConfigurationDto)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input createABTestDto: CreateABTestDto
   * @function_output Promise<ABTestConfigurationDto>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 778)
   * @nats_pattern channel.abtest.create
   * @nats_request createABTestDto
   * @nats_response CreateABTestNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<ABTestConfigurationDto>
   * @uses_handleNatsResponse YES (service line 783)
   * @code_issues Service casts return to 'as ABTestConfigurationDto' (service line 783) - type cast
   *
   * @contract_match PARTIAL
   * @mismatch_details Service uses type cast 'as ABTestConfigurationDto'
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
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

  /**
   * @endpoint GET /channel-management/ab-tests
   * @summary Get active A/B tests
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiResponse(200, type: [ABTestConfigurationDto])
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input none
   * @function_output Promise<ABTestConfigurationDto[]>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 798)
   * @nats_pattern channel.abtest.list
   * @nats_request empty object
   * @nats_response ListABTestsNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<ABTestConfigurationDto[]>
   * @uses_handleNatsResponse YES (service line 803)
   * @code_issues Service casts return to 'as ABTestConfigurationDto[]' (service line 803) - type cast
   *
   * @contract_match PARTIAL
   * @mismatch_details Service uses type cast 'as ABTestConfigurationDto[]'
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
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

  /**
   * @endpoint PUT /channel-management/ab-tests/:testId/status
   * @summary Update A/B test status
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiParam(testId), NO @ApiBody, @ApiResponse(200, type: ABTestConfigurationDto)
   * @swagger_match PARTIAL - Missing @ApiBody decorator for statusUpdate
   *
   * @function_input testId: string (validated with ParseUUIDPipe), statusUpdate: { status: string }
   * @function_output Promise<ABTestConfigurationDto>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 818)
   * @nats_pattern channel.abtest.status
   * @nats_request { testId, status: statusUpdate.status }
   * @nats_response UpdateABTestStatusNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<ABTestConfigurationDto>
   * @uses_handleNatsResponse YES (service line 823)
   * @code_issues Service casts return to 'as ABTestConfigurationDto' (service line 823) - type cast
   *
   * @contract_match PARTIAL
   * @mismatch_details 1. Missing @ApiBody decorator for statusUpdate parameter
   *                   2. Service uses type cast 'as ABTestConfigurationDto'
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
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

  /**
   * @endpoint GET /channel-management/analytics/dashboard
   * @summary Get real-time provider performance dashboard
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiQuery(tenantId, hotelId, period, providerId - all optional), @ApiResponse(200, type: AnalyticsDashboardDto)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input query: GetAnalyticsQueryDto, req: any
   * @function_output Promise<AnalyticsDashboardDto>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 838)
   * @nats_pattern channel.analytics.dashboard
   * @nats_request analyticsQuery (with tenantId/hotelId from context)
   * @nats_response GetAnalyticsDashboardNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<AnalyticsDashboardDto>
   * @uses_handleNatsResponse YES (service line 843)
   * @code_issues Service casts return to 'as AnalyticsDashboardDto' (service line 843) - type cast
   *
   * @contract_match PARTIAL
   * @mismatch_details Service uses type cast 'as AnalyticsDashboardDto'
   * @context_autofill tenantId/hotelId from JWT if not in query (lines 1812-1815)
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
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
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiQuery({ name: 'period', required: false, description: 'Dashboard period (TODAY, WEEK, MONTH, YEAR)' })
  @ApiQuery({ name: 'providerId', required: false, description: 'Filter by specific provider ID' })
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

  /**
   * @endpoint GET /channel-management/analytics/real-time
   * @summary Get real-time metrics
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiResponse(200, type: RealTimeMetricsDto)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input req: any
   * @function_output Promise<RealTimeMetricsDto>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 858)
   * @nats_pattern channel.analytics.real-time
   * @nats_request { tenantId, hotelId }
   * @nats_response GetRealTimeMetricsNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<RealTimeMetricsDto>
   * @uses_handleNatsResponse YES (service line 863)
   * @code_issues Service casts return to 'as RealTimeMetricsDto' (service line 863) - type cast
   *
   * @contract_match PARTIAL
   * @mismatch_details Service uses type cast 'as RealTimeMetricsDto'
   * @context_autofill tenantId/hotelId from JWT (lines 1849-1852)
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Get('analytics/real-time')
  @ApiOperation({
    summary: 'Get real-time metrics',
    description: 'Retrieve real-time performance metrics and system health status'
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
    return this.channelManagementService.getRealTimeMetrics({
      tenantId: req.user?.tenantId,
      hotelId: req.user?.hotelId
    });
  }

  /**
   * @endpoint GET /channel-management/sync-history
   * @summary Get comprehensive sync history with filters
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiQuery(providerId, syncType, status, startDate, endDate, page, limit - all optional), @ApiResponse(200, type: SyncHistoryListResponseDto)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input query: GetSyncHistoryQueryDto, req: any
   * @function_output Promise<SyncHistoryListResponseDto>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 706)
   * @nats_pattern inventory.sync_history.get
   * @nats_request historyQuery (with tenantId/hotelId from context)
   * @nats_response GetSyncHistoryNatsResponse
   * @nats_handler inventory-sync-nats.controller.ts line 596 - Maps CMSSyncHistory to SyncHistoryDto
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<SyncHistoryListResponseDto>
   * @uses_handleNatsResponse YES (service line 706-717)
   * @code_issues FIXED - Removed all type casts, proper entity→DTO mapping
   *
   * @contract_match YES
   * @contract_location @hotel/contracts/channel/types (SyncHistoryDto, SyncHistoryListResponseDto)
   * @contracts_centralized YES - Classes with @ApiProperty decorators
   * @context_autofill tenantId/hotelId from JWT if not in query
   * @notes Supports pagination via page/limit query params
   *
   * @deep_verify yes
   * @verified_date 2026-02-14
   */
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
  @ApiQuery({ name: 'providerId', required: false, description: 'Filter by provider ID' })
  @ApiQuery({ name: 'syncType', required: false, description: 'Filter by sync type (inventory, rates, promotions, etc)' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter by sync status (PENDING, IN_PROGRESS, SUCCESS, FAILED)' })
  @ApiQuery({ name: 'startDate', required: false, description: 'Filter from date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'endDate', required: false, description: 'Filter to date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number', type: 'number' })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page', type: 'number' })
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

  /**
   * @endpoint GET /channel-management/alerts
   * @summary Get system alerts for provider issues
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiQuery(severity, providerId, acknowledged - all optional), @ApiResponse(200, type: [AlertDto])
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input severity?: string, providerId?: string, acknowledged?: boolean, req?: any
   * @function_output Promise<AlertDto[]>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 898)
   * @nats_pattern channel.alerts.list
   * @nats_request { severity, providerId, acknowledged, tenantId, hotelId }
   * @nats_response GetAlertsNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<AlertDto[]>
   * @uses_handleNatsResponse YES (service line 903)
   * @code_issues Service casts return to 'as AlertDto[]' (service line 903) - type cast
   *
   * @contract_match PARTIAL
   * @mismatch_details Service uses type cast 'as AlertDto[]'
   * @context_autofill tenantId/hotelId from JWT
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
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

  /**
   * @endpoint PUT /channel-management/alerts/:alertId/acknowledge
   * @summary Acknowledge an alert
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiParam(alertId), @ApiResponse(200, type: AlertDto)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input alertId: string (validated with ParseUUIDPipe)
   * @function_output Promise<AlertDto>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 918)
   * @nats_pattern channel.alerts.acknowledge
   * @nats_request { alertId }
   * @nats_response AcknowledgeAlertNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<AlertDto>
   * @uses_handleNatsResponse YES (service line 923)
   * @code_issues Service casts return to 'as AlertDto' (service line 923) - type cast
   *
   * @contract_match PARTIAL
   * @mismatch_details Service uses type cast 'as AlertDto'
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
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

  // =====================================
  // Error Handling & Recovery
  // =====================================

  /**
   * @endpoint POST /channel-management/recovery/retry-failed
   * @summary Retry failed sync operations
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiBody(RetryFailedOperationsDto), @ApiResponse(200, type: RetryResponseDto)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input retryDto: RetryFailedOperationsDto
   * @function_output Promise<RetryResponseDto>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 938)
   * @nats_pattern channel.recovery.retry
   * @nats_request retryDto
   * @nats_response RetryFailedOperationsNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<RetryResponseDto>
   * @uses_handleNatsResponse YES (service line 943)
   * @code_issues Service casts return to 'as RetryResponseDto' (service line 943) - type cast
   *
   * @contract_match PARTIAL
   * @mismatch_details Service uses type cast 'as RetryResponseDto'
   * @notes Uses exponential backoff for retries
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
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

  /**
   * @endpoint GET /channel-management/error-logs
   * @summary Get error logs
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators NO @ApiQuery decorators, @ApiResponse(200, type: ErrorListResponseDto)
   * @swagger_match PARTIAL - Missing @ApiQuery decorators for query params
   *
   * @function_input query: GetErrorsQueryDto, req: any
   * @function_output Promise<ErrorListResponseDto>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 958)
   * @nats_pattern channel.errors.sync
   * @nats_request errorQuery (with tenantId/hotelId from context)
   * @nats_response GetSyncErrorsNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<ErrorListResponseDto>
   * @uses_handleNatsResponse YES (service line 963)
   * @code_issues Service casts return to 'as ErrorListResponseDto' (service line 963) - type cast
   *
   * @contract_match PARTIAL
   * @mismatch_details 1. Missing @ApiQuery decorators for query parameters
   *                   2. Service uses type cast 'as ErrorListResponseDto'
   * @context_autofill tenantId/hotelId from JWT (lines 2120-2123)
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Get('error-logs')
  @ApiOperation({
    summary: 'Get error logs',
    description: 'Retrieve error logs with filtering and pagination options'
  })
  @ApiResponse({
    status: 200,
    description: 'Returns error logs',
    type: ErrorListResponseDto
  })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.READ)
  async getErrorLogs(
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

  /**
   * @endpoint GET /channel-management/errors/sync
   * @summary Get sync operation errors
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators NO @ApiQuery decorators, @ApiResponse(200, type: ErrorListResponseDto)
   * @swagger_match PARTIAL - Missing @ApiQuery decorators for query params
   *
   * @function_input query: GetErrorsQueryDto, req: any
   * @function_output Promise<ErrorListResponseDto>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 958)
   * @nats_pattern channel.errors.sync
   * @nats_request errorQuery (with tenantId/hotelId from context)
   * @nats_response GetSyncErrorsNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<ErrorListResponseDto>
   * @uses_handleNatsResponse YES (service line 963)
   * @code_issues Service casts return to 'as ErrorListResponseDto' (service line 963) - type cast
   *
   * @contract_match PARTIAL
   * @mismatch_details 1. Missing @ApiQuery decorators for query parameters
   *                   2. Service uses type cast 'as ErrorListResponseDto'
   *                   3. Same NATS pattern as error-logs endpoint - duplicate functionality
   * @context_autofill tenantId/hotelId from JWT
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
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

  /**
   * @endpoint GET /channel-management/errors/mapping
   * @summary Get data mapping errors
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiQuery(providerId, resolved - both optional), @ApiResponse(200, type: [MappingErrorDto])
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input providerId?: string, resolved?: boolean, req?: any
   * @function_output Promise<MappingErrorDto[]>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 978)
   * @nats_pattern channel.errors.mapping
   * @nats_request { providerId, resolved, tenantId, hotelId }
   * @nats_response GetMappingErrorsNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<MappingErrorDto[]>
   * @uses_handleNatsResponse YES (service line 983)
   * @code_issues Service casts return to 'as MappingErrorDto[]' (service line 983) - type cast
   *
   * @contract_match PARTIAL
   * @mismatch_details Service uses type cast 'as MappingErrorDto[]'
   * @context_autofill tenantId/hotelId from JWT (lines 2242-2245)
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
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

  /**
   * @endpoint POST /channel-management/errors/resolve
   * @summary Resolve specific error conditions
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiBody(ResolveErrorDto), @ApiResponse(200, type: ErrorResolutionResponseDto)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input resolveErrorDto: ResolveErrorDto
   * @function_output Promise<ErrorResolutionResponseDto>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 998)
   * @nats_pattern channel.errors.resolve
   * @nats_request resolveErrorDto
   * @nats_response ResolveErrorNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<ErrorResolutionResponseDto>
   * @uses_handleNatsResponse YES (service line 1003)
   * @code_issues Service casts return to 'as ErrorResolutionResponseDto' (service line 1003) - type cast
   *
   * @contract_match PARTIAL
   * @mismatch_details Service uses type cast 'as ErrorResolutionResponseDto'
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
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

  // =====================================
  // OTA Account Management
  // =====================================

  /**
   * @endpoint GET /channel-management/ota-accounts
   * @summary Get all OTA account configurations
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiQuery(providerId, otaName, enabled - all optional), @ApiResponse(200, type: [OTAAccountConfigurationDto])
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input providerId?: string, otaName?: string, enabled?: boolean, req?: any
   * @function_output Promise<OTAAccountConfigurationDto[]>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 1018)
   * @nats_pattern channel.ota.accounts.list
   * @nats_request { providerId, otaName, enabled, tenantId, hotelId }
   * @nats_response GetOTAAccountsNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<OTAAccountConfigurationDto[]>
   * @uses_handleNatsResponse YES (service line 1023)
   * @code_issues Service casts return to 'as OTAAccountConfigurationDto[]' (service line 1023) - type cast
   *
   * @contract_match PARTIAL
   * @mismatch_details Service uses type cast 'as OTAAccountConfigurationDto[]'
   * @context_autofill tenantId/hotelId from JWT (lines 2330-2333)
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Get('ota-accounts')
  @ApiOperation({
    summary: 'Get all OTA account configurations',
    description: 'Retrieve OTA account configurations for all providers or specific provider'
  })
  @ApiResponse({
    status: 200,
    description: 'Returns OTA account configurations',
    type: [OTAAccountConfigurationDto]
  })
  @ApiQuery({ name: 'providerId', required: false, description: 'Filter by provider ID' })
  @ApiQuery({ name: 'otaName', required: false, description: 'Filter by OTA name' })
  @ApiQuery({ name: 'enabled', required: false, description: 'Filter by enabled status' })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.READ)
  async getOTAAccounts(
    @Query('providerId') providerId?: string,
    @Query('otaName') otaName?: string,
    @Query('enabled') enabled?: boolean,
    @Req() req?: any
  ): Promise<OTAAccountConfigurationDto[]> {
    const query = {
      providerId,
      otaName,
      enabled,
      tenantId: req.user?.tenantId,
      hotelId: req.user?.hotelId
    };
    return this.channelManagementService.getOTAAccounts(query);
  }

  /**
   * @endpoint PUT /channel-management/ota-accounts/:otaName
   * @summary Configure OTA account for a provider
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiParam(otaName), @ApiBody(ConfigureOTAAccountDto), @ApiResponse(200, type: OTAAccountConfigurationDto)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input otaName: string, configureOTADto: ConfigureOTAAccountDto, req: any
   * @function_output Promise<OTAAccountConfigurationDto>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 1038)
   * @nats_pattern channel.ota.accounts.configure
   * @nats_request { otaName, configureOTADto } (with tenant_id/hotel_id injected if missing)
   * @nats_response ConfigureOTAAccountNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<OTAAccountConfigurationDto>
   * @uses_handleNatsResponse YES (service line 1043)
   * @code_issues Service casts return to 'as OTAAccountConfigurationDto' (service line 1043) - type cast
   *
   * @contract_match PARTIAL
   * @mismatch_details 1. Service uses type cast 'as OTAAccountConfigurationDto'
   *                   2. DTO mutation in controller (lines 2388-2393) - adds tenant_id/hotel_id from JWT
   * @context_autofill tenant_id/hotel_id from JWT if not in DTO (lines 2388-2393)
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Put('ota-accounts/:otaName')
  @ApiOperation({
    summary: 'Configure OTA account for a provider',
    description: 'Configure or update OTA account settings for a specific provider and OTA'
  })
  @ApiResponse({
    status: 200,
    description: 'OTA account configured successfully',
    type: OTAAccountConfigurationDto
  })
  @ApiParam({ name: 'otaName', description: 'OTA name (booking_com, expedia, agoda, etc.)' })
  @ApiBody({ type: ConfigureOTAAccountDto })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.UPDATE)
  async configureOTAAccount(
    @Param('otaName') otaName: string,
    @Body() configureOTADto: ConfigureOTAAccountDto,
    @Req() req: any
  ): Promise<OTAAccountConfigurationDto> {
    if (!configureOTADto.tenant_id && req.user?.tenantId) {
      configureOTADto.tenant_id = req.user.tenantId;
    }
    if (!configureOTADto.hotel_id && req.user?.hotelId) {
      configureOTADto.hotel_id = req.user.hotelId;
    }
    return this.channelManagementService.configureOTAAccount(otaName, configureOTADto);
  }

  /**
   * @endpoint POST /channel-management/ota-accounts/:otaName/test
   * @summary Test OTA account connection
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiParam(otaName), @ApiBody(TestOTAConnectionDto), @ApiResponse(200, type: OTAConnectionTestDto)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input otaName: string, testOTADto: TestOTAConnectionDto, req: any
   * @function_output Promise<OTAConnectionTestDto>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 1058)
   * @nats_pattern channel.ota.accounts.test
   * @nats_request { otaName, testOTADto } (with tenant_id/hotel_id injected if missing)
   * @nats_response TestOTAConnectionNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<OTAConnectionTestDto>
   * @uses_handleNatsResponse YES (service line 1063)
   * @code_issues Service casts return to 'as OTAConnectionTestDto' (service line 1063) - type cast
   *
   * @contract_match PARTIAL
   * @mismatch_details 1. Service uses type cast 'as OTAConnectionTestDto'
   *                   2. DTO mutation in controller (lines 2465-2470) - adds tenant_id/hotel_id from JWT
   * @context_autofill tenant_id/hotel_id from JWT if not in DTO (lines 2465-2470)
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Post('ota-accounts/:otaName/test')
  @ApiOperation({
    summary: 'Test OTA account connection',
    description: 'Test connectivity and credentials for a specific OTA account'
  })
  @ApiResponse({
    status: 200,
    description: 'Returns OTA connection test results',
    type: OTAConnectionTestDto
  })
  @ApiParam({ name: 'otaName', description: 'OTA name' })
  @ApiBody({ type: TestOTAConnectionDto })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.EXECUTE)
  async testOTAConnection(
    @Param('otaName') otaName: string,
    @Body() testOTADto: TestOTAConnectionDto,
    @Req() req: any
  ): Promise<OTAConnectionTestDto> {
    if (!testOTADto.tenant_id && req.user?.tenantId) {
      testOTADto.tenant_id = req.user.tenantId;
    }
    if (!testOTADto.hotel_id && req.user?.hotelId) {
      testOTADto.hotel_id = req.user.hotelId;
    }
    return this.channelManagementService.testOTAConnection(otaName, testOTADto);
  }

  /**
   * @endpoint DELETE /channel-management/ota-accounts/:otaName
   * @summary Disable OTA account
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiParam(otaName), @ApiQuery(providerId, required: true), @ApiResponse(200)
   * @swagger_match PARTIAL - @ApiResponse missing type specification
   *
   * @function_input otaName: string, providerId: string (validated with ParseUUIDPipe), req: any
   * @function_output Promise<{ message: string }>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 1078)
   * @nats_pattern channel.ota.accounts.disable
   * @nats_request { otaName, providerId, tenantId, hotelId }
   * @nats_response DisableOTAAccountNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<{ message: string }>
   * @uses_handleNatsResponse YES (service line 1083)
   * @code_issues Service casts return to 'as { message: string }' (service line 1083) - type cast
   *
   * @contract_match PARTIAL
   * @mismatch_details 1. @ApiResponse missing type specification (line 2500)
   *                   2. Service uses type cast 'as { message: string }'
   * @context_autofill tenantId/hotelId from JWT (lines 2509-2512)
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Delete('ota-accounts/:otaName')
  @ApiOperation({
    summary: 'Disable OTA account',
    description: 'Disable and remove OTA account configuration'
  })
  @ApiResponse({ status: 200, description: 'OTA account disabled successfully' })
  @ApiParam({ name: 'otaName', description: 'OTA name' })
  @ApiQuery({ name: 'providerId', required: true, description: 'Provider ID' })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.DELETE)
  async disableOTAAccount(
    @Param('otaName') otaName: string,
    @Query('providerId', ParseUUIDPipe) providerId: string,
    @Req() req: any
  ): Promise<{ message: string }> {
    const query = {
      providerId,
      tenantId: req.user?.tenantId,
      hotelId: req.user?.hotelId
    };
    return this.channelManagementService.disableOTAAccount(otaName, query);
  }

  // =====================================
  // Hotel Chain Configuration
  // =====================================

  /**
   * @endpoint GET /channel-management/chains/:chainId/configuration
   * @summary Get chain-level channel configuration
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiParam(chainId), @ApiResponse(200, type: ChainChannelConfigurationDto)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input chainId: string
   * @function_output Promise<ChainChannelConfigurationDto>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 1098)
   * @nats_pattern channel.chains.config.get
   * @nats_request { chainId }
   * @nats_response GetChainConfigNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<ChainChannelConfigurationDto>
   * @uses_handleNatsResponse YES (service line 1103)
   * @code_issues Service casts return to 'as ChainChannelConfigurationDto' (service line 1103) - type cast
   *
   * @contract_match PARTIAL
   * @mismatch_details Service uses type cast 'as ChainChannelConfigurationDto'
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Get('chains/:chainId/configuration')
  @ApiOperation({
    summary: 'Get chain-level channel configuration',
    description: 'Retrieve channel provider configuration templates for a hotel chain'
  })
  @ApiResponse({
    status: 200,
    description: 'Returns chain channel configuration',
    type: ChainChannelConfigurationDto
  })
  @ApiParam({ name: 'chainId', description: 'Hotel Chain ID' })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.READ)
  async getChainConfiguration(
    @Param('chainId', ParseUUIDPipe) chainId: string
  ): Promise<ChainChannelConfigurationDto> {
    return this.channelManagementService.getChainConfiguration(chainId);
  }

  /**
   * @endpoint PUT /channel-management/chains/:chainId/configuration
   * @summary Update chain-level channel configuration
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiParam(chainId), @ApiBody(UpdateChainConfigurationDto), @ApiResponse(200, type: ChainChannelConfigurationDto)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input chainId: string (validated with ParseUUIDPipe), updateChainDto: UpdateChainConfigurationDto
   * @function_output Promise<ChainChannelConfigurationDto>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 1118)
   * @nats_pattern channel.chains.config.update
   * @nats_request { chainId, updateChainDto }
   * @nats_response UpdateChainConfigNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<ChainChannelConfigurationDto>
   * @uses_handleNatsResponse YES (service line 1123)
   * @code_issues Service casts return to 'as ChainChannelConfigurationDto' (service line 1123) - type cast
   *
   * @contract_match PARTIAL
   * @mismatch_details Service uses type cast 'as ChainChannelConfigurationDto'
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Put('chains/:chainId/configuration')
  @ApiOperation({
    summary: 'Update chain-level channel configuration',
    description: 'Update channel provider configuration templates for a hotel chain'
  })
  @ApiResponse({
    status: 200,
    description: 'Chain configuration updated successfully',
    type: ChainChannelConfigurationDto
  })
  @ApiParam({ name: 'chainId', description: 'Hotel Chain ID' })
  @ApiBody({ type: UpdateChainConfigurationDto })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.UPDATE)
  async updateChainConfiguration(
    @Param('chainId', ParseUUIDPipe) chainId: string,
    @Body() updateChainDto: UpdateChainConfigurationDto
  ): Promise<ChainChannelConfigurationDto> {
    return this.channelManagementService.updateChainConfiguration(chainId, updateChainDto);
  }

  /**
   * @endpoint POST /channel-management/chains/:chainId/apply-to-hotel
   * @summary Apply chain configuration to hotel
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiParam(chainId), @ApiBody(ApplyChainConfigDto), @ApiResponse(200, type: ChainHotelConfigurationDto)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input chainId: string (validated with ParseUUIDPipe), applyChainDto: ApplyChainConfigDto
   * @function_output Promise<ChainHotelConfigurationDto>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 1138)
   * @nats_pattern channel.chains.apply
   * @nats_request { chainId, applyChainDto }
   * @nats_response ApplyChainConfigNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<ChainHotelConfigurationDto>
   * @uses_handleNatsResponse YES (service line 1143)
   * @code_issues Service casts return to 'as ChainHotelConfigurationDto' (service line 1143) - type cast
   *
   * @contract_match PARTIAL
   * @mismatch_details Service uses type cast 'as ChainHotelConfigurationDto'
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Post('chains/:chainId/apply-to-hotel')
  @ApiOperation({
    summary: 'Apply chain configuration to hotel',
    description: 'Apply chain-level channel configuration template to a specific hotel'
  })
  @ApiResponse({
    status: 200,
    description: 'Chain configuration applied to hotel successfully',
    type: ChainHotelConfigurationDto
  })
  @ApiParam({ name: 'chainId', description: 'Hotel Chain ID' })
  @ApiBody({ type: ApplyChainConfigDto })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.CREATE)
  async applyChainToHotel(
    @Param('chainId', ParseUUIDPipe) chainId: string,
    @Body() applyChainDto: ApplyChainConfigDto
  ): Promise<ChainHotelConfigurationDto> {
    return this.channelManagementService.applyChainToHotel(chainId, applyChainDto);
  }

  /**
   * @endpoint GET /channel-management/chains/:chainId/hotels
   * @summary Get chain hotels with channel configurations
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiParam(chainId), @ApiQuery(includeInactive, optional), @ApiResponse(200, type: [ChainHotelConfigurationDto])
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input chainId: string (validated with ParseUUIDPipe), includeInactive?: boolean
   * @function_output Promise<ChainHotelConfigurationDto[]>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 1158)
   * @nats_pattern channel.chains.hotels.list
   * @nats_request { chainId, includeInactive }
   * @nats_response GetChainHotelsNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<ChainHotelConfigurationDto[]>
   * @uses_handleNatsResponse YES (service line 1163)
   * @code_issues 1. Service casts return to 'as ChainHotelConfigurationDto[]' (service line 1163) - type cast
   *              2. Controller casts { includeInactive } to 'as any' (line 2720) - type cast
   *
   * @contract_match PARTIAL
   * @mismatch_details 1. Service uses type cast 'as ChainHotelConfigurationDto[]'
   *                   2. Controller uses 'as any' cast for query object
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Get('chains/:chainId/hotels')
  @ApiOperation({
    summary: 'Get chain hotels with channel configurations',
    description: 'Get all hotels in a chain with their channel provider configurations'
  })
  @ApiResponse({
    status: 200,
    description: 'Returns chain hotels with configurations',
    type: [ChainHotelConfigurationDto]
  })
  @ApiParam({ name: 'chainId', description: 'Hotel Chain ID' })
  @ApiQuery({ name: 'includeInactive', required: false, description: 'Include inactive hotels' })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.READ)
  async getChainHotelsConfiguration(
    @Param('chainId', ParseUUIDPipe) chainId: string,
    @Query('includeInactive') includeInactive?: boolean
  ): Promise<ChainHotelConfigurationDto[]> {
    return this.channelManagementService.getChainHotelsConfiguration(chainId, { includeInactive } as any);
  }

  /**
   * @endpoint POST /channel-management/chains/:chainId/sync-to-hotels
   * @summary Sync chain configuration to all hotels
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiParam(chainId), @ApiBody(type: SyncChainConfigDto), @ApiResponse(200, type: ChainSyncResponseDto)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input chainId: string, syncChainDto: SyncChainConfigDto
   * @function_output Promise<ChainSyncResponseDto>
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 1074)
   * @nats_pattern channel.chains.sync
   * @nats_request { chainId, tenantId: tenantId || '', hotelIds: config.hotel_ids, dryRun: config.force_override }
   * @nats_response SyncChainNatsResponse (NatsResponse<any>)
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<ChainSyncResponseDto>
   * @uses_handleNatsResponse YES (service line 1082) - handleNatsResponse<any>
   * @type_cast YES - Controller casts return as Promise<ChainSyncResponseDto>
   *
   * @contract_match PARTIAL
   * @mismatch_details 1) handleNatsResponse uses any type; 2) Field transformations (hotel_ids → hotelIds, force_override → dryRun); 3) Manual response construction in service; 4) Controller uses type cast
   * @field_transformation hotel_ids → hotelIds, force_override → dryRun (semantic mismatch: force_override maps to dryRun)
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Applies updated chain configuration to all hotels in the chain. Service manually constructs response DTO from NATS data.
   */
  @Post('chains/:chainId/sync-to-hotels')
  @ApiOperation({
    summary: 'Sync chain configuration to all hotels',
    description: 'Apply updated chain configuration to all hotels in the chain'
  })
  @ApiResponse({
    status: 200,
    description: 'Chain configuration synced to hotels successfully',
    type: ChainSyncResponseDto
  })
  @ApiParam({ name: 'chainId', description: 'Hotel Chain ID' })
  @ApiBody({ type: SyncChainConfigDto })
  @Resource(CasbinResource.CHANNEL_MANAGEMENT)
  @Action(CasbinAction.EXECUTE)
  async syncChainToHotels(
    @Param('chainId', ParseUUIDPipe) chainId: string,
    @Body() syncChainDto: SyncChainConfigDto
  ): Promise<ChainSyncResponseDto> {
    return this.channelManagementService.syncChainToHotels(chainId, syncChainDto) as Promise<ChainSyncResponseDto>;
  }
}