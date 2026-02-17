import { Injectable, Logger, HttpStatus, HttpException } from '@nestjs/common';
import { ClientProxy, ClientProxyFactory, Transport } from '@nestjs/microservices';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { handleNatsResponse } from '../common/utils/nats-response.util';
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

  // Analytics DTOs (non-sync)
  ProviderPerformanceDto,
  AnalyticsDashboardDto,
  GetAnalyticsQueryDto,
  GetSyncHistoryQueryDto,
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
  GetProviderComparisonQueryDto,

  // OTA Account DTOs
  OTAAccountConfigurationDto,
  OTAConnectionTestDto,

  // Chain Management DTOs (moved to contracts import below)
  // ChainChannelConfigurationDto,
  // UpdateChainConfigurationDto,
  // ApplyChainConfigDto,
  // ChainHotelConfigurationDto,
  // SyncChainConfigDto,
  // ChainSyncResponseDto,
} from './dto';

// Import sync DTOs and chain DTOs directly from contracts
import {
  InventoryUpdateDto,
  BulkInventoryUpdateDto,
  RateUpdateDto,
  SyncRequestDto,
  SyncResponseDto,
  SyncFromProviderDto,
  SyncStatusDto,
  PromotionSyncDto,
  SyncHistoryListResponseDto,

  // Chain Management DTOs
  ApplyChainConfigDto,
  ChainHotelConfigurationDto,
  SyncChainConfigDto,
  ChainSyncResponseDto,
  ChainChannelConfigurationDto,
  UpdateChainConfigurationDto,

  // Provider REST DTOs
  ValidateProviderConfigDto,
  ValidationResponseDto,
  TestConnectionRequestDto,
  TestConnectionResponseDto,
} from '@hotel/contracts/channel';

import {
  // Provider contracts
  ListProvidersNatsRequest,
  ListProvidersNatsResponse,
  GetProviderNatsRequest,
  GetProviderNatsResponse,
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
  GetRoomMappingNatsRequest,
  GetRoomMappingNatsResponse,
  UpsertRoomMappingNatsRequest,
  UpsertRoomMappingNatsResponse,
  UpdateRoomMappingNatsRequest,
  UpdateRoomMappingNatsResponse,
  DeleteRoomMappingNatsRequest,
  DeleteRoomMappingNatsResponse,
  BulkCreateRoomMappingsNatsRequest,
  BulkCreateRoomMappingsNatsResponse,
  GetRateMappingsNatsRequest,
  GetRateMappingsNatsResponse,
  UpsertRateMappingNatsRequest,
  UpsertRateMappingNatsResponse,
  UpdateRateMappingNatsRequest,
  UpdateRateMappingNatsResponse,
  DeleteRateMappingNatsRequest,
  DeleteRateMappingNatsResponse,
  GetRateMappingNatsRequest,
  GetRateMappingNatsResponse,
  BulkCreateRateMappingsNatsRequest,
  BulkCreateRateMappingsNatsResponse,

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
  ResolveErrorNatsRequest,
  ResolveErrorNatsResponse,
  RetryFailedOperationsNatsRequest,
  RetryFailedOperationsNatsResponse,

  // Analytics & A/B Testing contracts
  GetAnalyticsDashboardNatsRequest,
  GetAnalyticsDashboardNatsResponse,
  GetRealTimeMetricsNatsRequest,
  GetRealTimeMetricsNatsResponse,
  ListAlertsNatsRequest,
  ListAlertsNatsResponse,
  AcknowledgeAlertNatsRequest,
  AcknowledgeAlertNatsResponse,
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
import {
  // Chain Configuration Types
  GetChainConfigResponse,
  UpdateChainConfigRequest,
  ApplyChainResponse,
  ListChainHotelsResponse,
  ChainSyncResult,
} from '@hotel/contracts/channel/types';
import { ProviderType } from '@hotel/contracts/channel/enums';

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

  async getProviders(query: any): Promise<ChannelProvider[]> {
    this.logger.log(`Getting providers with query: ${JSON.stringify(query)}`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<ListProvidersNatsResponse, ListProvidersNatsRequest>(
        'channel.providers.list',
        query
      )
    );

    const providers = handleNatsResponse(response, 'Failed to get providers', HttpStatus.INTERNAL_SERVER_ERROR);

    // Return contracts directly (no transformation needed)
    return providers;
  }

  async getProvider(providerId: string, tenantId?: string): Promise<ProviderConfigurationDto> {
    this.logger.log(`Getting provider: ${providerId}`);

    const request: GetProviderNatsRequest = new GetProviderNatsRequest();
    request.providerId = providerId;
    if (tenantId) {
      request.tenantId = tenantId;
    }

    const response = await firstValueFrom(
      this.channelServiceClient.send<GetProviderNatsResponse, GetProviderNatsRequest>(
        'channel.providers.get',
        request
      )
    );

    return handleNatsResponse(response, 'Failed to get provider', HttpStatus.NOT_FOUND) as any;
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

  async validateProviderConfiguration(validateDto: ValidateProviderConfigDto): Promise<ValidationResponseDto> {
    this.logger.log(`Validating provider configuration: ${validateDto.providerName}`);

    const errors: string[] = [];
    const warnings: string[] = [];

    // Validate required fields
    if (!validateDto.providerType) {
      errors.push('Provider type is required');
    }

    if (!validateDto.providerName) {
      errors.push('Provider name is required');
    }

    if (!validateDto.credentials) {
      errors.push('Provider credentials are required');
    }

    // Validate endpoints if provided
    if (validateDto.endpoints) {
      if (!validateDto.endpoints.baseUrl) {
        errors.push('Provider base URL is required in endpoints configuration');
      } else {
        // Validate URL format
        try {
          new URL(validateDto.endpoints.baseUrl);
        } catch (error) {
          errors.push('Invalid base URL format');
        }
      }
    } else {
      warnings.push('Provider endpoints configuration not provided - will use defaults');
    }

    // Validate provider-specific credential requirements
    if (validateDto.credentials) {
      switch (validateDto.providerType) {
        case ProviderType.STAAH:
          if (!validateDto.credentials.hotelCode || !validateDto.credentials.apiKey) {
            errors.push('STAAH provider requires hotelCode and apiKey in credentials');
          }
          break;
        case ProviderType.SITEMINDER:
          if (!validateDto.credentials.propertyId || !validateDto.credentials.apiKey) {
            errors.push('SiteMinder provider requires propertyId and apiKey in credentials');
          }
          break;
        case ProviderType.RATEGAIN:
          if (!validateDto.credentials.clientId || !validateDto.credentials.clientSecret) {
            errors.push('RateGain provider requires clientId and clientSecret in credentials');
          }
          break;
        case ProviderType.BEDS24:
          if (!validateDto.credentials.propKey || !validateDto.credentials.apiKey) {
            errors.push('Beds24 provider requires propKey and apiKey in credentials');
          }
          break;
      }
    }

    // Validate settings if provided
    if (validateDto.settings) {
      if (validateDto.settings.syncFrequency &&
          !['realtime', 'hourly', 'daily'].includes(validateDto.settings.syncFrequency)) {
        warnings.push('Invalid sync frequency - must be realtime, hourly, or daily');
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
      details: {
        providerType: validateDto.providerType,
        hasCredentials: !!validateDto.credentials,
        hasEndpoints: !!validateDto.endpoints,
        hasSettings: !!validateDto.settings
      }
    };
  }

  async testProviderConnectionBeforeCreation(testDto: TestConnectionRequestDto): Promise<TestConnectionResponseDto> {
    this.logger.log(`Testing provider connection: ${testDto.providerType}`);

    const testResults: any[] = [];
    const startTime = Date.now();

    // Test 1: Authentication credentials format validation
    if (!testDto.testTypes || testDto.testTypes.includes('authentication')) {
      const authTest = {
        testType: 'authentication',
        success: false,
        message: '',
        details: {}
      };

      try {
        // Validate credentials structure based on provider type
        switch (testDto.providerType) {
          case ProviderType.STAAH:
            if (testDto.credentials.hotelCode && testDto.credentials.apiKey) {
              authTest.success = true;
              authTest.message = 'STAAH credentials structure is valid';
            } else {
              authTest.message = 'Missing required STAAH credentials';
            }
            break;
          case ProviderType.SITEMINDER:
            if (testDto.credentials.propertyId && testDto.credentials.apiKey) {
              authTest.success = true;
              authTest.message = 'SiteMinder credentials structure is valid';
            } else {
              authTest.message = 'Missing required SiteMinder credentials';
            }
            break;
          case ProviderType.RATEGAIN:
            if (testDto.credentials.clientId && testDto.credentials.clientSecret) {
              authTest.success = true;
              authTest.message = 'RateGain credentials structure is valid';
            } else {
              authTest.message = 'Missing required RateGain credentials';
            }
            break;
          case ProviderType.BEDS24:
            if (testDto.credentials.propKey && testDto.credentials.apiKey) {
              authTest.success = true;
              authTest.message = 'Beds24 credentials structure is valid';
            } else {
              authTest.message = 'Missing required Beds24 credentials';
            }
            break;
          default:
            authTest.message = 'Unknown provider type';
        }
      } catch (error) {
        authTest.message = `Credential validation failed: ${error.message}`;
      }

      testResults.push(authTest);
    }

    // Test 2: Connection endpoint validation
    if (!testDto.testTypes || testDto.testTypes.includes('connection')) {
      const connTest = {
        testType: 'connection',
        success: false,
        message: '',
        details: {}
      };

      try {
        if (!testDto.endpoints || !testDto.endpoints.baseUrl) {
          connTest.message = 'Base URL not provided';
        } else {
          // Validate URL format
          const url = new URL(testDto.endpoints.baseUrl);
          connTest.success = true;
          connTest.message = `Base URL format is valid: ${url.protocol}//${url.host}`;
          connTest.details = { protocol: url.protocol, host: url.host };
        }
      } catch (error) {
        connTest.message = `Invalid base URL: ${error.message}`;
      }

      testResults.push(connTest);
    }

    const executionTimeMs = Date.now() - startTime;
    const allSuccess = testResults.every(r => r.success);

    return {
      success: allSuccess,
      message: allSuccess
        ? 'All connection tests passed successfully'
        : 'Some connection tests failed',
      executionTimeMs,
      testResults
    };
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

  async removeProvider(providerId: string): Promise<DeleteProviderResponse> {
    this.logger.log(`Removing provider: ${providerId}`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<DeleteProviderNatsResponse, DeleteProviderNatsRequest>(
        'channel.providers.delete',
        { providerId }
      )
    );

    return handleNatsResponse(response, 'Failed to remove provider', HttpStatus.BAD_REQUEST);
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

  async getRoomMappings(query: GetMappingsQueryDto): Promise<RoomMapping[]> {
    this.logger.log(`Getting room mappings with query: ${JSON.stringify(query)}`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<GetRoomMappingsNatsResponse, GetRoomMappingsNatsRequest>(
        'inventory.mappings.get',
        query
      )
    );

    return handleNatsResponse(response, 'Failed to get room mappings', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  async createRoomMapping(createMappingDto: CreateRoomMappingRequest): Promise<RoomMapping> {
    this.logger.log(`Creating room mapping for room: ${createMappingDto.internalRoomId}`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<UpsertRoomMappingNatsResponse, UpsertRoomMappingNatsRequest>(
        'inventory.mapping.upsert',
        createMappingDto
      )
    );

    return handleNatsResponse(response, 'Failed to create room mapping', HttpStatus.BAD_REQUEST);
  }

  async getRoomMapping(mappingId: string): Promise<RoomMapping | null> {
    this.logger.log(`Getting room mapping: ${mappingId}`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<GetRoomMappingNatsResponse, GetRoomMappingNatsRequest>(
        'inventory.mapping.get',
        { mappingId }
      )
    );

    return handleNatsResponse(response, 'Failed to get room mapping', HttpStatus.NOT_FOUND);
  }

  async updateRoomMapping(mappingId: string, updateMappingDto: UpdateRoomMappingRequest): Promise<RoomMapping | null> {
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

    return handleNatsResponse(response, 'Failed to update room mapping', HttpStatus.BAD_REQUEST);
  }

  async deleteRoomMapping(mappingId: string): Promise<DeleteMappingResponse> {
    this.logger.log(`Deleting room mapping: ${mappingId}`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<DeleteRoomMappingNatsResponse, DeleteRoomMappingNatsRequest>(
        'inventory.mapping.delete',
        { mappingId }
      )
    );

    return handleNatsResponse(response, 'Failed to delete room mapping', HttpStatus.BAD_REQUEST);
  }

  async bulkCreateRoomMappings(createMappingDtos: CreateRoomMappingRequest[]): Promise<RoomMapping[]> {
    this.logger.log(`Bulk creating ${createMappingDtos.length} room mappings`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<BulkCreateRoomMappingsNatsResponse, BulkCreateRoomMappingsNatsRequest>(
        'inventory.mappings.bulk_create',
        { mappings: createMappingDtos }
      )
    );

    return handleNatsResponse(response, 'Failed to bulk create room mappings', HttpStatus.BAD_REQUEST);
  }

  async getRateMappings(query: GetMappingsQueryDto): Promise<RateMapping[]> {
    this.logger.log(`Getting rate mappings with query: ${JSON.stringify(query)}`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<GetRateMappingsNatsResponse, GetRateMappingsNatsRequest>(
        'inventory.rate_mappings.get',
        query
      )
    );

    return handleNatsResponse(response, 'Failed to get rate mappings', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  async createRateMapping(createMappingDto: CreateRateMappingDto): Promise<RateMapping> {
    this.logger.log(`Creating rate mapping for rate: ${createMappingDto.internalRateId}`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<UpsertRateMappingNatsResponse, UpsertRateMappingNatsRequest>(
        'inventory.rate_mapping.upsert',
        createMappingDto
      )
    );

    return handleNatsResponse(response, 'Failed to create rate mapping', HttpStatus.BAD_REQUEST);
  }

  async updateRateMapping(mappingId: string, updateMappingDto: UpdateRateMappingDto): Promise<RateMapping | null> {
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

    return handleNatsResponse(response, 'Failed to update rate mapping', HttpStatus.BAD_REQUEST);
  }

  async deleteRateMapping(mappingId: string): Promise<{ message: string }> {
    this.logger.log(`Deleting rate mapping: ${mappingId}`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<DeleteRateMappingNatsResponse, DeleteRateMappingNatsRequest>(
        'inventory.rate_mapping.delete',
        { mappingId }
      )
    );

    return handleNatsResponse(response, 'Failed to delete rate mapping', HttpStatus.BAD_REQUEST) as { message: string };
  }

  async getRateMapping(mappingId: string): Promise<RateMapping | null> {
    this.logger.log(`Getting rate mapping: ${mappingId}`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<GetRateMappingNatsResponse, GetRateMappingNatsRequest>(
        'inventory.rate_mapping.get',
        { mappingId }
      )
    );

    return handleNatsResponse(response, 'Failed to get rate mapping', HttpStatus.NOT_FOUND);
  }

  async bulkCreateRateMappings(createMappingDtos: CreateRateMappingDto[]): Promise<RateMapping[]> {
    this.logger.log(`Bulk creating ${createMappingDtos.length} rate mappings`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<BulkCreateRateMappingsNatsResponse, BulkCreateRateMappingsNatsRequest>(
        'inventory.rate_mappings.bulk_create',
        { mappings: createMappingDtos }
      )
    );

    return handleNatsResponse(response, 'Failed to bulk create rate mappings', HttpStatus.BAD_REQUEST);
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

  async cancelSyncOperation(
    syncId: string,
    tenantId: string,
    hotelId: string
  ): Promise<any> {
    this.logger.log(`Cancelling sync operation: ${syncId}`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<any, any>(
        'inventory.sync.cancel',
        { syncId, tenantId, hotelId }
      )
    );

    return handleNatsResponse(
      response,
      'Failed to cancel sync operation',
      HttpStatus.BAD_REQUEST
    );
  }

  async retrySyncOperation(
    syncId: string,
    tenantId: string,
    hotelId: string
  ): Promise<SyncResponseDto> {
    this.logger.log(`Retrying sync operation: ${syncId}`);

    const response = await firstValueFrom(
      this.channelServiceClient.send<any, any>(
        'inventory.sync.retry',
        { syncId, tenantId, hotelId }
      )
    );

    return handleNatsResponse(
      response,
      'Failed to retry sync operation',
      HttpStatus.BAD_REQUEST
    );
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

  async getRealTimeMetrics(query: GetAnalyticsQueryDto): Promise<RealTimeMetricsDto> {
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
      this.channelServiceClient.send<AcknowledgeAlertNatsResponse, AcknowledgeAlertNatsRequest>(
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
      this.channelServiceClient.send<RetryFailedOperationsNatsResponse, RetryFailedOperationsNatsRequest>(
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

    const response = await firstValueFrom(
      this.channelServiceClient.send<ResolveErrorNatsResponse, ResolveErrorNatsRequest>(
        'channel.errors.resolve',
        resolveErrorDto as ResolveErrorNatsRequest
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

  async getOTAAccounts(query: any) {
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

  async configureOTAAccount(otaName: string, config: any) {
    try {
      // Transform snake_case DTO to camelCase NATS request
      const payload: ConfigureOTAAccountNatsRequest = {
        otaName,
        providerId: config.provider_id,
        tenantId: config.tenant_id,
        hotelId: config.hotel_id,
        credentials: config.credentials,
        enabled: config.enabled
      };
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

  async testOTAConnection(otaName: string, config: any): Promise<OTAConnectionTestDto> {
    try {
      // Transform snake_case DTO to camelCase NATS request
      const payload: TestOTAAccountNatsRequest = {
        otaName,
        providerId: config.provider_id,
        tenantId: config.tenant_id,
        hotelId: config.hotel_id
      };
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

  async disableOTAAccount(otaName: string, query: any): Promise<{ message: string }> {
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

  async getChainConfiguration(chainId: string): Promise<ChainChannelConfigurationDto> {
    try {
      const response = await firstValueFrom(
        this.channelServiceClient.send<GetChainConfigNatsResponse, GetChainConfigNatsRequest>(
          'channel.chains.config.get',
          { chainId }
        )
      );
      const natsData = handleNatsResponse<any>(response);
      return {
        chain_id: natsData.chain_id || chainId,
        chain_name: natsData.chain_name || chainId,
        provider_templates: (natsData.provider_templates || []).map((pt: any) => ({
          provider_type: pt.provider_type as any,
          provider_name: pt.provider_name,
          api_credentials_template: {},
          endpoints: {},
          default_settings: {},
          ota_account_templates: {},
          active: pt.active
        })),
        inheritance_rules: {
          required_settings: natsData.inheritance_rules?.required_settings || [],
          optional_settings: natsData.inheritance_rules?.optional_settings || [],
          hotel_overrides_allowed: natsData.inheritance_rules?.hotel_overrides_allowed || [],
          force_inheritance: natsData.inheritance_rules?.force_inheritance || false
        },
        global_settings: {},
        created_at: natsData.created_at,
        updated_at: natsData.updated_at
      };
    } catch (error) {
      this.logger.error('Failed to get chain configuration', error);
      throw new HttpException('Failed to get chain configuration', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  async updateChainConfiguration(
    chainId: string,
    configuration: UpdateChainConfigurationDto
  ): Promise<ChainChannelConfigurationDto> {
    try {
      const response = await firstValueFrom(
        this.channelServiceClient.send<UpdateChainConfigNatsResponse, UpdateChainConfigNatsRequest>(
          'channel.chains.config.update',
          {
            chainId,
            configuration: {
              chainId,
              provider_templates: configuration.provider_templates?.map(pt => ({
                provider_type: pt.provider_type,
                provider_name: pt.provider_name,
                active: pt.active
              })) || [],
              inheritance_rules: configuration.inheritance_rules
            } as any
          }
        )
      );
      const natsData = handleNatsResponse<any>(response);
      return {
        chain_id: natsData.chain_id || chainId,
        chain_name: natsData.chain_name || chainId,
        provider_templates: (natsData.provider_templates || []).map((pt: any) => ({
          provider_type: pt.provider_type as any,
          provider_name: pt.provider_name,
          api_credentials_template: {},
          endpoints: {},
          default_settings: {},
          ota_account_templates: {},
          active: pt.active
        })),
        inheritance_rules: {
          required_settings: natsData.inheritance_rules?.required_settings || [],
          optional_settings: natsData.inheritance_rules?.optional_settings || [],
          hotel_overrides_allowed: natsData.inheritance_rules?.hotel_overrides_allowed || [],
          force_inheritance: natsData.inheritance_rules?.force_inheritance || false
        },
        global_settings: configuration.global_settings,
        created_at: natsData.created_at,
        updated_at: natsData.updated_at
      };
    } catch (error) {
      this.logger.error('Failed to update chain configuration', error);
      throw new HttpException('Failed to update chain configuration', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  async applyChainToHotel(
    chainId: string,
    config: ApplyChainConfigDto,
    tenantId?: string
  ): Promise<ChainHotelConfigurationDto> {
    try {
      const response = await firstValueFrom(
        this.channelServiceClient.send<ApplyChainToHotelNatsResponse, ApplyChainToHotelNatsRequest>(
          'channel.chains.apply',
          {
            chainId,
            tenantId: tenantId || '',
            ...config  // Pass through directly - field names now match
          }
        )
      );
      const natsData = handleNatsResponse<ChainHotelConfigurationDto>(response);
      return natsData;  // Return directly - already correct type
    } catch (error) {
      this.logger.error('Failed to apply chain to hotel', error);
      throw new HttpException('Failed to apply chain to hotel', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  async getChainHotelsConfiguration(
    chainId: string,
    options?: { includeInactive?: boolean },
    tenantId?: string
  ): Promise<ChainHotelConfigurationDto[]> {
    try {
      const response = await firstValueFrom(
        this.channelServiceClient.send<ListChainHotelsNatsResponse, ListChainHotelsNatsRequest>(
          'channel.chains.hotels.list',
          { chainId, tenantId: tenantId || '' }
        )
      );
      const natsData = handleNatsResponse<ListChainHotelsResponse>(response);
      return (natsData?.data || []).map(hotel => ({
        hotel_id: hotel.hotelId,
        hotel_name: hotel.hotelName,
        inherits_from_chain: true,
        inherited_settings: [],
        hotel_overrides: hotel.overrideSettings || {},
        active_providers: [],
        status: 'ACTIVE',
        last_chain_sync: hotel.appliedAt
      }));
    } catch (error) {
      this.logger.error('Failed to get chain hotels configuration', error);
      throw new HttpException('Failed to get chain hotels configuration', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  async syncChainToHotels(
    chainId: string,
    config: SyncChainConfigDto,
    tenantId?: string
  ): Promise<ChainSyncResponseDto> {
    try {
      const response = await firstValueFrom(
        this.channelServiceClient.send<SyncChainNatsResponse, SyncChainNatsRequest>(
          'channel.chains.sync',
          {
            chainId,
            tenantId: tenantId || '',
            ...config  // Pass through directly - field names now match
          }
        )
      );
      const natsData = handleNatsResponse<any>(response);
      return {
        chain_id: natsData.chain_id || chainId,
        sync_id: `sync-${Date.now()}`,
        success: natsData.success !== false,
        total_hotels: natsData.total_hotels || 0,
        successful_syncs: natsData.successful_syncs || 0,
        failed_syncs: natsData.failed_syncs || 0,
        results: natsData.results || [],
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      this.logger.error('Failed to sync chain to hotels', error);
      throw new HttpException('Failed to sync chain to hotels', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
}