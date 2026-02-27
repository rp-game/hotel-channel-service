import { Injectable, Logger, Inject } from '@nestjs/common';
import type { NatsResponse } from '@hotel/contracts/common';
import { firstValueFrom } from 'rxjs';
import { ClientProxy } from '@nestjs/microservices';
import type {
  RevenueReportData,
  OccupancyReportData,
  GuestReportData,
  FinancialReportData,
  PerformanceReportData,
  ExportReportData,
  DashboardReportData,
  ComparativeReportData,
} from '@hotel/contracts/report/nats';

/**
 * Report Service - Proxies requests to report-service via NATS.
 *
 * Response types use contract classes from @hotel/contracts/report/nats
 * to ensure type consistency across all layers.
 *
 * Params use `Record<string, any>` because the API gateway query DTOs
 * may include extra fields (granularity, includeForecast, etc.) that
 * the report-service simply ignores.
 */
@Injectable()
export class ReportService {
  private readonly logger = new Logger(ReportService.name);

  constructor(
    @Inject('REPORT_SERVICE') private readonly reportClient: ClientProxy,
  ) {}

  async getRevenueReport(params: Record<string, any>): Promise<NatsResponse<RevenueReportData>> {
    try {
      return await firstValueFrom(
        this.reportClient.send<NatsResponse<RevenueReportData>>('report.revenue', params),
      );
    } catch (error) {
      this.logger.error(`Failed to get revenue report: ${error.message}`);
      throw error;
    }
  }

  async getOccupancyReport(params: Record<string, any>): Promise<NatsResponse<OccupancyReportData>> {
    try {
      return await firstValueFrom(
        this.reportClient.send<NatsResponse<OccupancyReportData>>('report.occupancy', params),
      );
    } catch (error) {
      this.logger.error(`Failed to get occupancy report: ${error.message}`);
      throw error;
    }
  }

  async getGuestAnalyticsReport(params: Record<string, any>): Promise<NatsResponse<GuestReportData>> {
    try {
      return await firstValueFrom(
        this.reportClient.send<NatsResponse<GuestReportData>>('report.guest-analytics', params),
      );
    } catch (error) {
      this.logger.error(`Failed to get guest analytics report: ${error.message}`);
      throw error;
    }
  }

  async getFinancialReport(params: Record<string, any>): Promise<NatsResponse<FinancialReportData>> {
    try {
      return await firstValueFrom(
        this.reportClient.send<NatsResponse<FinancialReportData>>('report.financial', params),
      );
    } catch (error) {
      this.logger.error(`Failed to get financial report: ${error.message}`);
      throw error;
    }
  }

  async getPerformanceReport(params: Record<string, any>): Promise<NatsResponse<PerformanceReportData>> {
    try {
      return await firstValueFrom(
        this.reportClient.send<NatsResponse<PerformanceReportData>>('report.performance', params),
      );
    } catch (error) {
      this.logger.error(`Failed to get performance report: ${error.message}`);
      throw error;
    }
  }

  async exportReport(params: Record<string, any>): Promise<NatsResponse<ExportReportData>> {
    try {
      return await firstValueFrom(
        this.reportClient.send<NatsResponse<ExportReportData>>('report.export', params),
      );
    } catch (error) {
      this.logger.error(`Failed to export report: ${error.message}`);
      throw error;
    }
  }

  async getDashboardData(params: Record<string, any>): Promise<NatsResponse<DashboardReportData>> {
    try {
      return await firstValueFrom(
        this.reportClient.send<NatsResponse<DashboardReportData>>('report.dashboard', params),
      );
    } catch (error) {
      this.logger.error(`Failed to get dashboard data: ${error.message}`);
      throw error;
    }
  }

  async getComparativeReport(params: Record<string, any>): Promise<NatsResponse<ComparativeReportData>> {
    try {
      return await firstValueFrom(
        this.reportClient.send<NatsResponse<ComparativeReportData>>('report.comparative', params),
      );
    } catch (error) {
      this.logger.error(`Failed to get comparative report: ${error.message}`);
      throw error;
    }
  }
}
