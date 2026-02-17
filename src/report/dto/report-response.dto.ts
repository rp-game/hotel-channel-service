/**
 * Report Response DTOs - Centralized in Contracts
 *
 * All report response types are now unified in @hotel/contracts/report/nats
 * to ensure consistency between NATS handlers and REST API responses.
 *
 * This file re-exports contract classes with backward-compatible names
 * to maintain compatibility with existing API Gateway code.
 */

export {
  RevenueReportNatsResponse as RevenueReportResponseDto,
  RevenueReportData,
  RevenueReportDailyItem,
  RevenueReportMonthlyItem,
  OccupancyReportNatsResponse as OccupancyReportResponseDto,
  OccupancyReportData,
  OccupancyReportPeriodItem,
  GuestAnalyticsReportNatsResponse as GuestReportResponseDto,
  GuestReportData,
  GuestDemographicsItem,
  FinancialReportNatsResponse as FinancialReportResponseDto,
  FinancialReportData,
  FinancialReportRevenueBreakdown,
  FinancialReportExpenseBreakdown,
  FinancialReportKPIs,
  HousekeepingReportNatsResponse as HousekeepingReportResponseDto,
  HousekeepingReportData,
  HousekeepingStaffPerformanceItem,
  HousekeepingRoomStatusItem,
  PerformanceReportNatsResponse as StaffPerformanceReportResponseDto,
  PerformanceReportData,
  DepartmentPerformanceItem,
  StaffPerformanceItem,
  ExportReportApiResponse as ExportReportResponseDto,
  ExportReportData,
  DashboardReportNatsResponse,
  DashboardReportData,
  DashboardKPIData,
  ComparativeReportNatsResponse,
  ComparativeReportData,
  ComparativePeriodData,
  ComparativeVarianceData,
  // Request DTOs
  GetRevenueReportNatsRequest as GetRevenueReportRequestDto,
  GetOccupancyReportNatsRequest as GetOccupancyReportRequestDto,
  GetGuestAnalyticsReportNatsRequest as GetGuestAnalyticsReportRequestDto,
  GetFinancialReportNatsRequest as GetFinancialReportRequestDto,
  GetPerformanceReportNatsRequest as GetPerformanceReportRequestDto,
  ExportReportNatsRequest as ExportReportRequestDto,
  GetDashboardDataNatsRequest as GetDashboardDataRequestDto,
  GetComparativeReportNatsRequest as GetComparativeReportRequestDto,
} from '@hotel/contracts/report/nats';

// Keep a placeholder for backward compatibility with any code expecting ReportBaseResponseDto
// All report response classes now inherit status and message from their base contracts
export interface ReportBaseResponseDto {
  status: string;
  message: string;
}
