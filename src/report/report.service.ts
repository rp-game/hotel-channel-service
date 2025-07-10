import { Injectable, Logger, Inject } from '@nestjs/common';
import { firstValueFrom } from 'rxjs';
import { ClientProxy } from '@nestjs/microservices';

@Injectable()
export class ReportService {
  private readonly logger = new Logger(ReportService.name);

  constructor(
    @Inject('REPORT_SERVICE') private readonly reportClient: ClientProxy,
  ) {}

  async getRevenueReport(params: any) {
    try {
      const result = await firstValueFrom(
        this.reportClient.send('report.revenue', params)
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
        this.reportClient.send('report.occupancy', params)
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
        this.reportClient.send('report.guest-analytics', params)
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
        this.reportClient.send('report.financial', params)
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
        this.reportClient.send('report.performance', params)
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
        this.reportClient.send('report.export', params)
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
        this.reportClient.send('report.dashboard', params)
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
        this.reportClient.send('report.comparative', params)
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to get comparative report: ${error.message}`);
      throw error;
    }
  }
}