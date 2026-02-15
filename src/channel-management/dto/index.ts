// Re-export all DTOs for easy importing
export * from './provider-config.dto';
export * from './provider-management.dto';
export * from './mapping.dto';
export * from './sync-operations.dto';
export * from './analytics.dto';
export * from './error-recovery.dto';
export * from './multi-provider.dto';
export * from './ota-management.dto';

// Re-export chain management DTOs from contracts (centralized)
export {
  ApplyChainConfigDto,
  ChainHotelConfigurationDto,
  SyncChainConfigDto,
  ChainSyncResponseDto,
  ChainSyncResultDto,
  ChainProviderTemplateDto,
  ChainInheritanceRulesDto,
  ChainChannelConfigurationDto,
  UpdateChainConfigurationDto,
} from '@hotel/contracts/channel';

// Re-export sync DTOs from contracts (centralized)
export {
  // Request DTOs
  InventoryUpdateDto,
  BulkInventoryUpdateDto,
  RateUpdateDto,
  SyncRequestDto,
  SyncFromProviderDto,
  PromotionSyncDto,
  // Response DTOs
  SyncResponseDto,
  SyncStatusDto,
  SyncHistoryDto,
  SyncHistoryListResponseDto,
} from '@hotel/contracts/channel/types';

// Re-export sync enums from contracts
export {
  SyncOperation,
  SyncStatus,
  SyncDirection,
} from '@hotel/contracts/channel';

// Import necessary enums for re-export
// SyncOperation, SyncStatus, SyncDirection already exported from contracts above
import { ErrorType, ErrorSeverity, RecoveryAction } from './error-recovery.dto';
import { FailoverTrigger, FailoverStatus, ABTestStatus } from './multi-provider.dto';
import { ProviderType, ProviderStatus } from './provider-config.dto';
import { TimeRange, MetricType } from './analytics.dto';
import { OTAName } from './ota-management.dto';

// Re-export commonly used enums (Sync enums already exported from contracts above)
export {
  ErrorType,
  ErrorSeverity,
  RecoveryAction,
  FailoverTrigger,
  FailoverStatus,
  ABTestStatus,
  ProviderType,
  ProviderStatus,
  TimeRange,
  MetricType,
  OTAName
};