import { Injectable, Logger, Inject } from '@nestjs/common';
import { firstValueFrom } from 'rxjs';
import { ClientProxy } from '@nestjs/microservices';

// Types from report-service
export interface NatsResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    vi: string;
    en: string;
  };
}

export interface RevenueReportRequestDto {
  tenantId: string;
  hotelId: string;
  startDate: string;
  endDate: string;
  groupBy?: string;
}

export interface OccupancyReportRequestDto {
  tenantId: string;
  hotelId: string;
  startDate: string;
  endDate: string;
  roomTypeId?: string;
}

export interface DashboardDataRequestDto {
  tenantId: string;
  hotelId: string;
  period?: string;
  metrics?: string[];
}

export interface RevenueReportResponseDto {
  success: boolean;
  data: {
    totalRevenue: number;
    period: any;
    message: string;
  };
}

export interface OccupancyReportResponseDto {
  success: boolean;
  data: {
    occupancyRate: number;
    period: any;
    message: string;
  };
}

export interface DashboardDataResponseDto {
  success: boolean;
  data: {
    revenue: RevenueReportResponseDto;
    occupancy: OccupancyReportResponseDto;
    adr: any;
    revpar: any;
    period: any;
    message: string;
  };
}

export interface GuestAnalyticsRequestDto {
  tenantId: string;
  hotelId: string;
  startDate: string;
  endDate: string;
  guestType?: string;
}

export interface FinancialReportRequestDto {
  tenantId: string;
  hotelId: string;
  startDate: string;
  endDate: string;
  reportType?: string;
}

export interface PerformanceReportRequestDto {
  tenantId: string;
  hotelId: string;
  startDate: string;
  endDate: string;
  metric?: string;
}

export interface ExportReportRequestDto {
  tenantId: string;
  hotelId: string;
  reportType: string;
  format: string;
  startDate?: string;
  endDate?: string;
}

export interface ComparativeReportRequestDto {
  tenantId: string;
  hotelId: string;
  startDate: string;
  endDate: string;
  compareStartDate: string;
  compareEndDate: string;
}

export interface GuestAnalyticsResponseDto {
  success: boolean;
  data: {
    totalGuests: number;
    newGuests: number;
    returningGuests: number;
    period: any;
    message: string;
  };
}

export interface FinancialReportResponseDto {
  success: boolean;
  data: {
    totalIncome: number;
    totalExpenses: number;
    netProfit: number;
    period: any;
    message: string;
  };
}

export interface PerformanceReportResponseDto {
  success: boolean;
  data: {
    metrics: any[];
    summary: any;
    period: any;
    message: string;
  };
}

export interface ExportReportResponseDto {
  success: boolean;
  data: {
    downloadUrl: string;
    filename: string;
    expiresAt: string;
    message: string;
  };
}

export interface ComparativeReportResponseDto {
  success: boolean;
  data: {
    currentPeriod: any;
    comparePeriod: any;
    variance: any;
    message: string;
  };
}

@Injectable()
export class ReportService {
  private readonly logger = new Logger(ReportService.name);

  constructor(
    @Inject('REPORT_SERVICE') private readonly reportClient: ClientProxy,
  ) {}

  async getRevenueReport(params: any) {
    try {
      const result = await firstValueFrom(
        this.reportClient.send<NatsResponse<RevenueReportResponseDto>, RevenueReportRequestDto>('report.revenue', params)
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to get revenue report: ${error.message}`);
      throw error;
    }
  }

  async getOccupancyReport(params: any) {
    try {
      const result = await firstValueFrom(
        this.reportClient.send<NatsResponse<OccupancyReportResponseDto>, OccupancyReportRequestDto>('report.occupancy', params)
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to get occupancy report: ${error.message}`);
      throw error;
    }
  }

  async getGuestAnalyticsReport(params: any) {
    try {
      const result = await firstValueFrom(
        this.reportClient.send<NatsResponse<GuestAnalyticsResponseDto>, GuestAnalyticsRequestDto>('report.guest-analytics', params)
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to get guest analytics report: ${error.message}`);
      throw error;
    }
  }

  async getFinancialReport(params: any) {
    try {
      const result = await firstValueFrom(
        this.reportClient.send<NatsResponse<FinancialReportResponseDto>, FinancialReportRequestDto>('report.financial', params)
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to get financial report: ${error.message}`);
      throw error;
    }
  }

  async getPerformanceReport(params: any) {
    try {
      const result = await firstValueFrom(
        this.reportClient.send<NatsResponse<PerformanceReportResponseDto>, PerformanceReportRequestDto>('report.performance', params)
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to get performance report: ${error.message}`);
      throw error;
    }
  }

  async exportReport(params: any) {
    try {
      const result = await firstValueFrom(
        this.reportClient.send<NatsResponse<ExportReportResponseDto>, ExportReportRequestDto>('report.export', params)
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to export report: ${error.message}`);
      throw error;
    }
  }

  async getDashboardData(params: any) {
    try {
      const result = await firstValueFrom(
        this.reportClient.send<NatsResponse<DashboardDataResponseDto>, DashboardDataRequestDto>('report.dashboard', params)
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to get dashboard data: ${error.message}`);
      throw error;
    }
  }

  async getComparativeReport(params: any) {
    try {
      const result = await firstValueFrom(
        this.reportClient.send<NatsResponse<ComparativeReportResponseDto>, ComparativeReportRequestDto>('report.comparative', params)
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to get comparative report: ${error.message}`);
      throw error;
    }
  }
}