/**
 * Analytics DTOs - Centralized in Contracts
 *
 * All analytics DTOs have been moved to @hotel/contracts/channel
 * This file now only re-exports them for backward compatibility.
 *
 * Centralization completed: 2026-02-14
 *
 * Migrated DTOs:
 * - AnalyticsDashboardDto (was 126-164)
 * - GetAnalyticsQueryDto (was 166-203)
 * - GetSyncHistoryQueryDto (was 205-255)
 * - RealTimeMetricsDto (was 259-296)
 * - ProviderPerformanceDto (was 24-73)
 * - AlertDto (was 77-124)
 * - TimeRange enum (was 7-13)
 * - MetricType enum (was 15-22)
 *
 * Total lines removed: 270+
 */

// Re-export all analytics DTOs from contracts
export {
  // Response DTOs
  AnalyticsDashboardDto,
  RealTimeMetricsDto,
  RealTimeMetricsSummary,
  AlertDto,
  ProviderPerformanceDto,
  ProviderStatusSummary,
  ChartDataDto,
  // Request DTOs
  GetAnalyticsQueryDto,
  GetSyncHistoryQueryDto,
  // Enums
  TimeRange,
  MetricType,
} from '@hotel/contracts/channel';
