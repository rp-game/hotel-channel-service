import { Injectable, Logger, HttpStatus, HttpException } from '@nestjs/common';
import { ClientProxy, ClientProxyFactory, Transport } from '@nestjs/microservices';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { handleNatsResponse } from '../common/utils/nats-response.util';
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
  GetProviderComparisonQueryDto
} from './dto';
import {
  // Provider contracts
  ListProvidersNatsRequest,
  ListProvidersNatsResponse,
  CreateProviderNatsRequest,
  CreateProviderNatsResponse,
  UpdateProviderNatsRequest,
  UpdateProviderNatsResponse,
  DeleteProviderNatsRequest,
  DeleteProviderNatsResponse,
  GetProviderStatusNatsRequest,
  GetProviderStatusNatsResponse,
  TestProviderNatsRequest,
  TestProviderNatsResponse,
  GetProviderPerformanceNatsRequest,
  GetProviderPerformanceNatsResponse,

  // Mapping contracts
  GetRoomMappingsNatsRequest,
  GetRoomMappingsNatsResponse,
  UpsertRoomMappingNatsRequest,
  UpsertRoomMappingNatsResponse,
  UpdateRoomMappingNatsRequest,
  UpdateRoomMappingNatsResponse,
  DeleteRoomMappingNatsRequest,
  DeleteRoomMappingNatsResponse,
  GetRateMappingsNatsRequest,
  GetRateMappingsNatsResponse,
  UpsertRateMappingNatsRequest,
  UpsertRateMappingNatsResponse,
  UpdateRateMappingNatsRequest,
  UpdateRateMappingNatsResponse,
  DeleteRateMappingNatsRequest,
  DeleteRateMappingNatsResponse,

  // Inventory sync contracts
  TriggerSyncNatsRequest,
  TriggerSyncNatsResponse,
  BulkSyncNatsRequest,
  BulkSyncNatsResponse,
  GetSyncStatusNatsRequest,
  GetSyncStatusNatsResponse,
  SyncFromProviderNatsRequest,
  SyncFromProviderNatsResponse,
  GetSyncHistoryNatsRequest,
  GetSyncHistoryNatsResponse,

  // Rate sync contracts
  TriggerRateSyncNatsRequest,
  TriggerRateSyncNatsResponse,
  SyncPromotionNatsRequest,
  SyncPromotionNatsResponse,
  SyncDynamicRatesNatsRequest,
  SyncDynamicRatesNatsResponse,

  // Failover contracts
  ExecuteFailoverNatsRequest,
  ExecuteFailoverNatsResponse,
  GetSyncErrorsNatsRequest,
  GetSyncErrorsNatsResponse,
  GetMappingErrorsNatsRequest,
  GetMappingErrorsNatsResponse,
  // TODO: Create ResolveErrorNatsRequest and ResolveErrorNatsResponse contracts

  // Analytics & A/B Testing contracts
  GetAnalyticsDashboardNatsRequest,
  GetAnalyticsDashboardNatsResponse,
  GetRealTimeMetricsNatsRequest,
  GetRealTimeMetricsNatsResponse,
  ListAlertsNatsRequest,
  ListAlertsNatsResponse,
  CreateABTestNatsRequest,
  CreateABTestNatsResponse,
  ListABTestsNatsRequest,
  ListABTestsNatsResponse,
  UpdateABTestStatusNatsRequest,
  UpdateABTestStatusNatsResponse,

  // OTA Account contracts
  ListOTAAccountsNatsRequest,
  ListOTAAccountsNatsResponse,
  ConfigureOTAAccountNatsRequest,
  ConfigureOTAAccountNatsResponse,
  TestOTAAccountNatsRequest,
  TestOTAAccountNatsResponse,
  DisableOTAAccountNatsRequest,
  DisableOTAAccountNatsResponse,

  // Chain Management contracts
  GetChainConfigNatsRequest,
  GetChainConfigNatsResponse,
  UpdateChainConfigNatsRequest,
  UpdateChainConfigNatsResponse,
  ApplyChainToHotelNatsRequest,
  ApplyChainToHotelNatsResponse,
  ListChainHotelsNatsRequest,
  ListChainHotelsNatsResponse,
  SyncChainNatsRequest,
  SyncChainNatsResponse,
} from '@hotel/contracts/channel';

@Injectable()
export class ChannelManagementService {
  private readonly logger = new Logger(ChannelManagementService.name);
  private channelServiceClient: ClientProxy;

  constructor(private configService: ConfigService) {
    this.channelServiceClient = ClientProxyFactory.create({
      transport: Transport.NATS,
      options: {
        servers: [this.configService.get<string>('NATS_URL', 'nats://localhost:4222')],
      },
    });
  }

  // =====================================
  // Provider Configuration Management
  // =====================================

  async getProviders(query: any): Promise<ProviderConfigurationDto[]> {
    this.logger.log(`Getting providers with query: ${JSON.stringify(query)}`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<ListProvidersNatsResponse, ListProvidersNatsRequest>(
        'channel.providers.list',
        query
      )
    );

    return handleNatsResponse(response, 'Failed to get providers', HttpStatus.INTERNAL_SERVER_ERROR) as any;
  }

  async createProvider(createProviderDto: CreateProviderConfigDto): Promise<ProviderConfigurationDto> {
    this.logger.log(`Creating provider: ${createProviderDto.providerName}`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<CreateProviderNatsResponse, CreateProviderNatsRequest>(
        'channel.providers.create',
        createProviderDto
      )
    );

    return handleNatsResponse(response, 'Failed to create provider', HttpStatus.BAD_REQUEST) as any;
  }

  async updateProvider(providerId: string, updateProviderDto: UpdateProviderConfigDto): Promise<ProviderConfigurationDto> {
    this.logger.log(`Updating provider: ${providerId}`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<UpdateProviderNatsResponse, UpdateProviderNatsRequest>(
        'channel.providers.update',
        {
          id: providerId,
          ...updateProviderDto
        }
      )
    );

    return handleNatsResponse(response, 'Failed to update provider', HttpStatus.BAD_REQUEST) as any;
  }

  async removeProvider(providerId: string): Promise<{ message: string }> {
    this.logger.log(`Removing provider: ${providerId}`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<DeleteProviderNatsResponse, DeleteProviderNatsRequest>(
        'channel.providers.delete',
        { providerId }
      )
    );

    return handleNatsResponse(response, 'Failed to remove provider', HttpStatus.BAD_REQUEST) as any;
  }

  async getProviderStatus(providerId: string): Promise<ProviderStatusDto> {
    this.logger.log(`Getting status for provider: ${providerId}`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<GetProviderStatusNatsResponse, GetProviderStatusNatsRequest>(
        'channel.providers.status',
        { providerId }
      )
    );

    return handleNatsResponse(response, 'Failed to get provider status', HttpStatus.INTERNAL_SERVER_ERROR) as any;
  }

  async testProviderConnection(providerId: string): Promise<{ success: boolean; message: string; responseTime: number }> {
    this.logger.log(`Testing connection for provider: ${providerId}`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<TestProviderNatsResponse, TestProviderNatsRequest>(
        'channel.providers.test',
        { providerId }
      )
    );

    return handleNatsResponse(response, 'Failed to test provider connection', HttpStatus.INTERNAL_SERVER_ERROR) as any;
  }

  // =====================================
  // Room & Rate Mapping Management
  // =====================================

  async getRoomMappings(query: GetMappingsQueryDto): Promise<RoomMappingDto[]> {
    this.logger.log(`Getting room mappings with query: ${JSON.stringify(query)}`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<GetRoomMappingsNatsResponse, GetRoomMappingsNatsRequest>(
        'inventory.mappings.get',
        query
      )
    );

    return handleNatsResponse(response, 'Failed to get room mappings', HttpStatus.INTERNAL_SERVER_ERROR) as any;
  }

  async createRoomMapping(createMappingDto: CreateRoomMappingDto): Promise<RoomMappingDto> {
    this.logger.log(`Creating room mapping for room: ${createMappingDto.internalRoomId}`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<UpsertRoomMappingNatsResponse, UpsertRoomMappingNatsRequest>(
        'inventory.mapping.upsert',
        createMappingDto
      )
    );

    return handleNatsResponse(response, 'Failed to create room mapping', HttpStatus.BAD_REQUEST) as any;
  }

  async updateRoomMapping(mappingId: string, updateMappingDto: UpdateRoomMappingDto): Promise<RoomMappingDto> {
    this.logger.log(`Updating room mapping: ${mappingId}`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<UpdateRoomMappingNatsResponse, UpdateRoomMappingNatsRequest>(
        'inventory.mapping.update',
        {
          mappingId,
          ...updateMappingDto
        }
      )
    );

    return handleNatsResponse(response, 'Failed to update room mapping', HttpStatus.BAD_REQUEST) as any;
  }

  async deleteRoomMapping(mappingId: string): Promise<{ message: string }> {
    this.logger.log(`Deleting room mapping: ${mappingId}`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<DeleteRoomMappingNatsResponse, DeleteRoomMappingNatsRequest>(
        'inventory.mapping.delete',
        { mappingId }
      )
    );

    return handleNatsResponse(response, 'Failed to delete room mapping', HttpStatus.BAD_REQUEST) as any;
  }

  async getRateMappings(query: GetMappingsQueryDto): Promise<RateMappingDto[]> {
    this.logger.log(`Getting rate mappings with query: ${JSON.stringify(query)}`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<GetRateMappingsNatsResponse, GetRateMappingsNatsRequest>(
        'inventory.rate_mappings.get',
        query
      )
    );

    return handleNatsResponse(response, 'Failed to get rate mappings', HttpStatus.INTERNAL_SERVER_ERROR) as any;
  }

  async createRateMapping(createMappingDto: CreateRateMappingDto): Promise<RateMappingDto> {
    this.logger.log(`Creating rate mapping for rate: ${createMappingDto.internalRateId}`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<UpsertRateMappingNatsResponse, UpsertRateMappingNatsRequest>(
        'inventory.rate_mapping.upsert',
        createMappingDto
      )
    );

    return handleNatsResponse(response, 'Failed to create rate mapping', HttpStatus.BAD_REQUEST) as any;
  }

  async updateRateMapping(mappingId: string, updateMappingDto: UpdateRateMappingDto): Promise<RateMappingDto> {
    this.logger.log(`Updating rate mapping: ${mappingId}`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<UpdateRateMappingNatsResponse, UpdateRateMappingNatsRequest>(
        'inventory.rate_mapping.update',
        {
          mappingId,
          ...updateMappingDto
        }
      )
    );

    return handleNatsResponse(response, 'Failed to update rate mapping', HttpStatus.BAD_REQUEST) as any;
  }

  async deleteRateMapping(mappingId: string): Promise<{ message: string }> {
    this.logger.log(`Deleting rate mapping: ${mappingId}`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<DeleteRateMappingNatsResponse, DeleteRateMappingNatsRequest>(
        'inventory.rate_mapping.delete',
        { mappingId }
      )
    );

    return handleNatsResponse(response, 'Failed to delete rate mapping', HttpStatus.BAD_REQUEST) as any;
  }

  // =====================================
  // Real-time Inventory Sync
  // =====================================

  async syncInventory(inventoryUpdateDto: InventoryUpdateDto): Promise<SyncResponseDto> {
    this.logger.log(`Syncing inventory for room: ${inventoryUpdateDto.roomId} on ${inventoryUpdateDto.date}`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<TriggerSyncNatsResponse, TriggerSyncNatsRequest>(
        'inventory.sync.trigger',
        inventoryUpdateDto
      )
    );

    return handleNatsResponse(response, 'Failed to trigger inventory sync', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  async syncBulkInventory(bulkInventoryDto: BulkInventoryUpdateDto): Promise<SyncResponseDto> {
    this.logger.log(`Syncing bulk inventory from ${bulkInventoryDto.startDate} to ${bulkInventoryDto.endDate}`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<BulkSyncNatsResponse, BulkSyncNatsRequest>(
        'inventory.sync.bulk',
        bulkInventoryDto
      )
    );

    return handleNatsResponse(response, 'Failed to trigger bulk inventory sync', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  async getSyncStatus(syncId: string): Promise<SyncStatusDto> {
    this.logger.log(`Getting sync status for: ${syncId}`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<GetSyncStatusNatsResponse, GetSyncStatusNatsRequest>(
        'inventory.sync.status',
        { syncId }
      )
    );

    return handleNatsResponse(response, 'Failed to get sync status', HttpStatus.NOT_FOUND);
  }

  async syncFromProvider(syncFromProviderDto: SyncFromProviderDto): Promise<SyncResponseDto> {
    this.logger.log(`Syncing from provider: ${syncFromProviderDto.providerId}`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<SyncFromProviderNatsResponse, SyncFromProviderNatsRequest>(
        'inventory.sync.from_provider',
        syncFromProviderDto
      )
    );

    return handleNatsResponse(response, 'Failed to sync from provider', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  // =====================================
  // Rate Management Sync
  // =====================================

  async syncRates(rateUpdateDto: RateUpdateDto): Promise<SyncResponseDto> {
    this.logger.log(`Syncing rates for room: ${rateUpdateDto.roomId} on ${rateUpdateDto.date}`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<TriggerRateSyncNatsResponse, TriggerRateSyncNatsRequest>(
        'rates.sync.trigger',
        rateUpdateDto
      )
    );

    return handleNatsResponse(response, 'Failed to trigger rate sync', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  async syncPromotions(promotionSyncDto: PromotionSyncDto): Promise<SyncResponseDto> {
    this.logger.log(`Syncing promotion: ${promotionSyncDto.promotionCode}`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<SyncPromotionNatsResponse, SyncPromotionNatsRequest>(
        'rates.promotions.sync',
        promotionSyncDto
      )
    );

    return handleNatsResponse(response, 'Failed to sync promotion', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  async syncDynamicRates(syncRequestDto: SyncRequestDto): Promise<SyncResponseDto> {
    this.logger.log(`Syncing dynamic rates for hotel: ${syncRequestDto.hotelId}`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<SyncDynamicRatesNatsResponse, SyncDynamicRatesNatsRequest>(
        'rates.dynamic.sync',
        syncRequestDto
      )
    );

    return handleNatsResponse(response, 'Failed to sync dynamic rates', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  // =====================================
  // Multi-Provider Operations
  // =====================================

  async executeFailover(executeFailoverDto: ExecuteFailoverDto): Promise<ProviderFailoverDto> {
    this.logger.log(`Executing failover from provider: ${executeFailoverDto.sourceProviderId}`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<ExecuteFailoverNatsResponse, ExecuteFailoverNatsRequest>(
        'channel.failover.execute',
        executeFailoverDto
      )
    );

    return handleNatsResponse(response, 'Failed to execute provider failover', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  async getProviderPerformance(query: GetProviderComparisonQueryDto): Promise<ProviderComparisonDto> {
    this.logger.log(`Getting provider performance comparison`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<GetProviderPerformanceNatsResponse, GetProviderPerformanceNatsRequest>(
        'channel.providers.performance',
        query
      )
    );

    return handleNatsResponse(response, 'Failed to get provider performance', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  async configureABTest(createABTestDto: CreateABTestDto): Promise<ABTestConfigurationDto> {
    this.logger.log(`Configuring A/B test: ${createABTestDto.testName}`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<CreateABTestNatsResponse, CreateABTestNatsRequest>(
        'channel.abtest.create',
        createABTestDto
      )
    );

    return handleNatsResponse(response, 'Failed to configure A/B test', HttpStatus.BAD_REQUEST);
  }

  async getABTests(): Promise<ABTestConfigurationDto[]> {
    this.logger.log(`Getting active A/B tests`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<ListABTestsNatsResponse, ListABTestsNatsRequest>(
        'channel.abtest.list',
        {}
      )
    );

    return handleNatsResponse(response, 'Failed to get A/B tests', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  async updateABTestStatus(testId: string, status: string): Promise<ABTestConfigurationDto> {
    this.logger.log(`Updating A/B test status: ${testId} -> ${status}`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<UpdateABTestStatusNatsResponse, UpdateABTestStatusNatsRequest>(
        'channel.abtest.status',
        { testId, status }
      )
    );

    return handleNatsResponse(response, 'Failed to update A/B test status', HttpStatus.BAD_REQUEST);
  }

  // =====================================
  // Monitoring & Analytics
  // =====================================

  async getAnalyticsDashboard(query: GetAnalyticsQueryDto): Promise<AnalyticsDashboardDto> {
    this.logger.log(`Getting analytics dashboard`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<GetAnalyticsDashboardNatsResponse, GetAnalyticsDashboardNatsRequest>(
        'channel.analytics.dashboard',
        query
      )
    );

    return handleNatsResponse(response, 'Failed to get analytics dashboard', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  async getRealTimeMetrics(query: any): Promise<any> {
    this.logger.log(`Getting real-time metrics`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<GetRealTimeMetricsNatsResponse, GetRealTimeMetricsNatsRequest>(
        'channel.analytics.real-time',
        query
      )
    );

    return handleNatsResponse(response, 'Failed to get real-time metrics', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  async getSyncHistory(query: GetSyncHistoryQueryDto): Promise<SyncHistoryListResponseDto> {
    this.logger.log(`Getting sync history with query: ${JSON.stringify(query)}`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<GetSyncHistoryNatsResponse, GetSyncHistoryNatsRequest>(
        'inventory.sync_history.get',
        query
      )
    );

    return handleNatsResponse(response, 'Failed to get sync history', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  async getAlerts(alertQuery: any): Promise<AlertDto[]> {
    this.logger.log(`Getting alerts with query: ${JSON.stringify(alertQuery)}`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<ListAlertsNatsResponse, ListAlertsNatsRequest>(
        'channel.alerts.list',
        alertQuery
      )
    );

    return handleNatsResponse(response, 'Failed to get alerts', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  async acknowledgeAlert(alertId: string): Promise<AlertDto> {
    this.logger.log(`Acknowledging alert: ${alertId}`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<any, any>(
        'channel.alerts.acknowledge',
        { alertId }
      )
    );

    return handleNatsResponse(response, 'Failed to acknowledge alert', HttpStatus.BAD_REQUEST);
  }

  // =====================================
  // Error Handling & Recovery
  // =====================================

  async retryFailedOperations(retryDto: RetryFailedOperationsDto): Promise<RetryResponseDto> {
    this.logger.log(`Retrying ${retryDto.syncIds.length} failed operations`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<any, any>(
        'channel.recovery.retry',
        retryDto
      )
    );

    return handleNatsResponse(response, 'Failed to queue retry operations', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  async getSyncErrors(query: GetErrorsQueryDto): Promise<ErrorListResponseDto> {
    this.logger.log(`Getting sync errors with query: ${JSON.stringify(query)}`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<GetSyncErrorsNatsResponse, GetSyncErrorsNatsRequest>(
        'channel.errors.sync',
        query
      )
    );

    return handleNatsResponse(response, 'Failed to get sync errors', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  async getMappingErrors(errorQuery: any): Promise<MappingErrorDto[]> {
    this.logger.log(`Getting mapping errors with query: ${JSON.stringify(errorQuery)}`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<GetMappingErrorsNatsResponse, GetMappingErrorsNatsRequest>(
        'channel.errors.mapping',
        errorQuery
      )
    );

    return handleNatsResponse(response, 'Failed to get mapping errors', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  async resolveError(resolveErrorDto: ResolveErrorDto): Promise<ErrorResolutionResponseDto> {
    this.logger.log(`Resolving error: ${resolveErrorDto.errorId} with action: ${resolveErrorDto.action}`);

    // TODO: Create ResolveErrorNatsRequest and ResolveErrorNatsResponse contracts
    const response = await firstValueFrom(
      this.channelServiceClient.send<any, any>(
        'channel.errors.resolve',
        resolveErrorDto
      )
    );

    return handleNatsResponse(response, 'Failed to resolve error', HttpStatus.BAD_REQUEST);
  }

  async onModuleDestroy() {
    await this.channelServiceClient.close();
  }

  /**
   * Map channel service provider types to frontend-expected types
   */
  private mapProviderType(channelServiceType: string): string {
    const typeMapping = {
      'beds24': 'BEDS24',
      'sirvoy': 'SITEMINDER', // Map Sirvoy to SiteMinder for frontend compatibility
      'ezee_absolute': 'RATEGAIN', // Map eZee to RateGain for frontend compatibility
      'cloudbeds': 'STAAH', // Map CloudBeds to STAAH for frontend compatibility
      'booking_com_direct': 'BEDS24', // Map Booking.com to BEDS24 as fallback
      'expedia_direct': 'BEDS24' // Map Expedia to BEDS24 as fallback
    };

    return typeMapping[channelServiceType] || 'BEDS24';
  }

  // ========== OTA ACCOUNT MANAGEMENT ==========

  async getOTAAccounts(query: any): Promise<any[]> {
    try {
      const response = await firstValueFrom(
        this.channelServiceClient.send<ListOTAAccountsNatsResponse, ListOTAAccountsNatsRequest>(
          'channel.ota.accounts.list',
          query
        )
      );
      return handleNatsResponse(response);
    } catch (error) {
      this.logger.error('Failed to get OTA accounts', error);
      throw new HttpException('Failed to get OTA accounts', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  async configureOTAAccount(otaName: string, config: any): Promise<any> {
    try {
      const payload = { otaName, ...config };
      const response = await firstValueFrom(
        this.channelServiceClient.send<ConfigureOTAAccountNatsResponse, ConfigureOTAAccountNatsRequest>(
          'channel.ota.accounts.configure',
          payload
        )
      );
      return handleNatsResponse(response);
    } catch (error) {
      this.logger.error('Failed to configure OTA account', error);
      throw new HttpException('Failed to configure OTA account', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  async testOTAConnection(otaName: string, config: any): Promise<any> {
    try {
      const payload = { otaName, ...config };
      const response = await firstValueFrom(
        this.channelServiceClient.send<TestOTAAccountNatsResponse, TestOTAAccountNatsRequest>(
          'channel.ota.accounts.test',
          payload
        )
      );
      return handleNatsResponse(response);
    } catch (error) {
      this.logger.error('Failed to test OTA connection', error);
      throw new HttpException('Failed to test OTA connection', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  async disableOTAAccount(otaName: string, query: any): Promise<any> {
    try {
      const payload = { otaName, ...query };
      const response = await firstValueFrom(
        this.channelServiceClient.send<DisableOTAAccountNatsResponse, DisableOTAAccountNatsRequest>(
          'channel.ota.accounts.disable',
          payload
        )
      );
      return handleNatsResponse(response);
    } catch (error) {
      this.logger.error('Failed to disable OTA account', error);
      throw new HttpException('Failed to disable OTA account', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  // ========== CHAIN CONFIGURATION MANAGEMENT ==========

  async getChainConfiguration(chainId: string): Promise<any> {
    try {
      const response = await firstValueFrom(
        this.channelServiceClient.send<GetChainConfigNatsResponse, GetChainConfigNatsRequest>(
          'channel.chains.config.get',
          { chainId }
        )
      );
      return handleNatsResponse(response);
    } catch (error) {
      this.logger.error('Failed to get chain configuration', error);
      throw new HttpException('Failed to get chain configuration', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  async updateChainConfiguration(chainId: string, configuration: any): Promise<any> {
    try {
      const payload = { chainId, configuration };
      const response = await firstValueFrom(
        this.channelServiceClient.send<UpdateChainConfigNatsResponse, UpdateChainConfigNatsRequest>(
          'channel.chains.config.update',
          payload
        )
      );
      return handleNatsResponse(response);
    } catch (error) {
      this.logger.error('Failed to update chain configuration', error);
      throw new HttpException('Failed to update chain configuration', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  async applyChainToHotel(chainId: string, config: any): Promise<any> {
    try {
      const payload = { chainId, ...config };
      const response = await firstValueFrom(
        this.channelServiceClient.send<ApplyChainToHotelNatsResponse, ApplyChainToHotelNatsRequest>(
          'channel.chains.apply',
          payload
        )
      );
      return handleNatsResponse(response);
    } catch (error) {
      this.logger.error('Failed to apply chain to hotel', error);
      throw new HttpException('Failed to apply chain to hotel', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  async getChainHotelsConfiguration(chainId: string, options: any = {}): Promise<any[]> {
    try {
      const payload = { chainId, ...options };
      const response = await firstValueFrom(
        this.channelServiceClient.send<ListChainHotelsNatsResponse, ListChainHotelsNatsRequest>(
          'channel.chains.hotels.list',
          payload
        )
      );
      return handleNatsResponse(response);
    } catch (error) {
      this.logger.error('Failed to get chain hotels configuration', error);
      throw new HttpException('Failed to get chain hotels configuration', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  async syncChainToHotels(chainId: string, config: any): Promise<any> {
    try {
      const payload = { chainId, ...config };
      const response = await firstValueFrom(
        this.channelServiceClient.send<SyncChainNatsResponse, SyncChainNatsRequest>(
          'channel.chains.sync',
          payload
        )
      );
      return handleNatsResponse(response);
    } catch (error) {
      this.logger.error('Failed to sync chain to hotels', error);
      throw new HttpException('Failed to sync chain to hotels', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
}