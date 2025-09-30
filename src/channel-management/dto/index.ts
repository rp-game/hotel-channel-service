// Re-export all DTOs for easy importing
export * from './provider-config.dto';
export * from './provider-management.dto';
export * from './mapping.dto';
export * from './sync-operations.dto';
export * from './analytics.dto';
export * from './error-recovery.dto';
export * from './multi-provider.dto';
export * from './ota-management.dto';
export * from './chain-management.dto';

// Import necessary enums for re-export
import { SyncOperation, SyncStatus, SyncDirection } from './sync-operations.dto';
import { ErrorType, ErrorSeverity, RecoveryAction } from './error-recovery.dto';
import { FailoverTrigger, FailoverStatus, ABTestStatus } from './multi-provider.dto';
import { ProviderType, ProviderStatus } from './provider-config.dto';
import { TimeRange, MetricType } from './analytics.dto';
import { OTAName } from './ota-management.dto';

// Re-export commonly used enums
export {
  SyncOperation,
  SyncStatus,
  SyncDirection,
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