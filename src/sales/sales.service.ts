import { Injectable, HttpException, HttpStatus, Logger, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom, timeout, catchError, throwError } from 'rxjs';
import type { NatsResponse } from '@hotel/contracts/common';
import { MarkWonDto, MarkLostDto, ReportFiltersDto, SalesLeadResponse } from '@hotel/contracts/sales/rest';
import {
  WinLossSummaryReport,
  LossAnalysisReport,
  WinAnalysisReport,
  PipelineForecastReport,
  PerformanceScorecardReport,
} from '@hotel/contracts/sales/types';
import type {
  CreateCorporateAccountNatsRequest,
  UpdateCorporateAccountNatsRequest,
  FindCorporateAccountsNatsRequest,
  GetCorporateAccountNatsRequest,
  DeleteCorporateAccountNatsRequest,
  CreateSalesActivityNatsRequest,
  FindSalesActivitiesNatsRequest,
  GetSalesActivityNatsRequest,
  UpdateSalesActivityNatsRequest,
  DeleteSalesActivityNatsRequest,
  CreateSalesTargetNatsRequest,
  FindSalesTargetsNatsRequest,
  UpdateSalesTargetNatsRequest,
  DeleteSalesTargetNatsRequest,
  RecalculateSalesTargetNatsRequest,
  GetSalesDashboardNatsRequest,
  CreateARTransactionNatsRequest,
  FindARTransactionsNatsRequest,
  GetARSummaryNatsRequest,
  GenerateARStatementNatsRequest,
  GetAROverviewNatsRequest,
  GetARBySalesNatsRequest,
  CreateSalesLeadRequest,
  UpdateSalesLeadRequest,
  FindSalesLeadsRequest,
  GetSalesLeadRequest,
  DeleteSalesLeadRequest,
  ConvertSalesLeadRequest,
  PipelineSummaryRequest,
  CreateSalesCommissionRuleRequest,
  UpdateSalesCommissionRuleRequest,
  FindSalesCommissionRulesRequest,
  GetSalesCommissionRuleRequest,
  DeleteSalesCommissionRuleRequest,
  FindSalesCommissionRecordsRequest,
  SalesCommissionSummaryRequest,
  SalesProductionRequest,
} from '@hotel/contracts/sales/nats';

@Injectable()
export class SalesService {
  private readonly logger = new Logger(SalesService.name);

  constructor(
    @Inject('BOOKING_SERVICE') private readonly bookingClient: ClientProxy,
  ) {}

  // ========================
  // Corporate Account
  // ========================

  async createCorporateAccount(dto: CreateCorporateAccountNatsRequest) {
    return this.send('corporate-account.create', dto);
  }

  async updateCorporateAccount(dto: UpdateCorporateAccountNatsRequest) {
    return this.send('corporate-account.update', dto);
  }

  async getCorporateAccount(dto: GetCorporateAccountNatsRequest) {
    return this.send('corporate-account.find_one', dto);
  }

  async findCorporateAccounts(dto: FindCorporateAccountsNatsRequest) {
    return this.send('corporate-account.find_all', dto);
  }

  async deleteCorporateAccount(dto: DeleteCorporateAccountNatsRequest) {
    return this.send('corporate-account.delete', dto);
  }

  // ========================
  // Sales Activity
  // ========================

  async createSalesActivity(dto: CreateSalesActivityNatsRequest) {
    return this.send('sales-activity.create', dto);
  }

  async findSalesActivities(dto: FindSalesActivitiesNatsRequest) {
    return this.send('sales-activity.find_all', dto);
  }

  async getSalesActivity(dto: GetSalesActivityNatsRequest) {
    return this.send('sales-activity.find_one', dto);
  }

  async updateSalesActivity(dto: UpdateSalesActivityNatsRequest) {
    return this.send('sales-activity.update', dto);
  }

  async deleteSalesActivity(dto: DeleteSalesActivityNatsRequest) {
    return this.send('sales-activity.delete', dto);
  }

  // ========================
  // Sales Target
  // ========================

  async createSalesTarget(dto: CreateSalesTargetNatsRequest) {
    return this.send('sales-target.create', dto);
  }

  async findSalesTargets(dto: FindSalesTargetsNatsRequest) {
    return this.send('sales-target.find_all', dto);
  }

  async updateSalesTarget(dto: UpdateSalesTargetNatsRequest) {
    return this.send('sales-target.update', dto);
  }

  async deleteSalesTarget(dto: DeleteSalesTargetNatsRequest) {
    return this.send('sales-target.delete', dto);
  }

  async recalculateSalesTargets(dto: RecalculateSalesTargetNatsRequest) {
    return this.send('sales-target.recalculate', dto);
  }

  // ========================
  // Sales Dashboard
  // ========================

  async getSalesDashboard(dto: GetSalesDashboardNatsRequest) {
    return this.send('sales-dashboard.get', dto);
  }

  async getPickupReport(dto: { tenantId: string; hotelId?: string; days: number }) {
    return this.send('sales-pickup.get', dto);
  }

  // ========================
  // Allotments
  // ========================

  async createAllotment(dto: any) { return this.send('allotment.create', dto); }
  async findAllotments(dto: any) { return this.send('allotment.find_all', dto); }
  async getAllotment(dto: any) { return this.send('allotment.find_one', dto); }
  async updateAllotment(dto: any) { return this.send('allotment.update', dto); }
  async deleteAllotment(dto: any) { return this.send('allotment.delete', dto); }
  async releaseAllotment(dto: any) { return this.send('allotment.release', dto); }
  async stopSellAllotment(dto: any) { return this.send('allotment.stop-sell', dto); }
  async getAllotmentPickup(dto: any) { return this.send('allotment.pickup', dto); }
  async checkAllotmentAvailability(dto: any) { return this.send('allotment.check-availability', dto); }
  async getAllotmentSummary(dto: any) { return this.send('allotment.summary', dto); }

  // ========================
  // AR Transactions
  // ========================

  async createARTransaction(dto: CreateARTransactionNatsRequest) {
    return this.send('ar-transaction.create', dto);
  }

  async findARTransactions(dto: FindARTransactionsNatsRequest) {
    return this.send('ar-transaction.find_all', dto);
  }

  async getARSummary(dto: GetARSummaryNatsRequest) {
    return this.send('ar-summary.get', dto);
  }

  async generateARStatement(dto: GenerateARStatementNatsRequest) {
    return this.send('ar-statement.generate', dto);
  }

  async getAROverview(dto: GetAROverviewNatsRequest) {
    return this.send('ar-overview.get', dto);
  }

  async getARBySales(dto: GetARBySalesNatsRequest) {
    return this.send('ar-by-sales.get', dto);
  }

  // ========================
  // Sales Lead
  // ========================

  async createSalesLead(dto: CreateSalesLeadRequest) {
    return this.send('sales-lead.create', dto);
  }

  async findSalesLeads(dto: FindSalesLeadsRequest) {
    return this.send('sales-lead.find_all', dto);
  }

  async getSalesLead(dto: GetSalesLeadRequest) {
    return this.send('sales-lead.find_one', dto);
  }

  async updateSalesLead(dto: UpdateSalesLeadRequest) {
    return this.send('sales-lead.update', dto);
  }

  async deleteSalesLead(dto: DeleteSalesLeadRequest) {
    return this.send('sales-lead.delete', dto);
  }

  async convertSalesLead(dto: ConvertSalesLeadRequest) {
    return this.send('sales-lead.convert', dto);
  }

  async getSalesLeadPipelineSummary(dto: PipelineSummaryRequest) {
    return this.send('sales-lead.pipeline-summary', dto);
  }

  // ========================
  // Sales Commission
  // ========================

  async createCommissionRule(dto: CreateSalesCommissionRuleRequest) {
    return this.send('sales-commission-rule.create', dto);
  }

  async updateCommissionRule(dto: UpdateSalesCommissionRuleRequest) {
    return this.send('sales-commission-rule.update', dto);
  }

  async findCommissionRules(dto: FindSalesCommissionRulesRequest) {
    return this.send('sales-commission-rule.find_all', dto);
  }

  async getCommissionRule(dto: GetSalesCommissionRuleRequest) {
    return this.send('sales-commission-rule.find_one', dto);
  }

  async deleteCommissionRule(dto: DeleteSalesCommissionRuleRequest) {
    return this.send('sales-commission-rule.delete', dto);
  }

  async findCommissionRecords(dto: FindSalesCommissionRecordsRequest) {
    return this.send('sales-commission-record.find_all', dto);
  }

  async getCommissionSummary(dto: SalesCommissionSummaryRequest) {
    return this.send('sales-commission.summary', dto);
  }

  async getSalesProduction(dto: SalesProductionRequest) {
    return this.send('sales-production.summary', dto);
  }

  // ========================
  // Shared NATS helpers
  // ========================

  private async send<T>(pattern: string, data: T) {
    try {
      return await firstValueFrom(
        this.bookingClient.send<NatsResponse, T>(pattern, data).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this)),
        ),
      );
    } catch (error) {
      this.logger.error(`Failed ${pattern}: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  private handleServiceError(error: any): HttpException {
    if (error instanceof HttpException) {
      return error;
    }
    if (error.response) {
      const status = error.response.status || HttpStatus.INTERNAL_SERVER_ERROR;
      const message = error.response.data?.message || 'Service error occurred';
      return new HttpException(message, status);
    }
    if (error.code === 'ECONNREFUSED') {
      return new HttpException('Booking service unavailable', HttpStatus.SERVICE_UNAVAILABLE);
    }
    return new HttpException(
      error.message || 'Internal server error',
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }

  // ========================
  // Win/Loss Reports
  // ========================

  async markWon(dto: MarkWonDto): Promise<NatsResponse<SalesLeadResponse>> {
    return this.send('sales-lead.mark-won', dto);
  }

  async markLost(dto: MarkLostDto): Promise<NatsResponse<SalesLeadResponse>> {
    return this.send('sales-lead.mark-lost', dto);
  }

  async getLossReasons(dto: { tenantId: string }): Promise<NatsResponse<any[]>> {
    return this.send('sales.loss-reasons', dto);
  }

  async getPendingLeads(dto: { tenantId: string; hotelId?: string; staffId?: string }): Promise<NatsResponse<SalesLeadResponse[]>> {
    return this.send('sales-lead.pending', dto);
  }

  async getWinLossSummary(dto: ReportFiltersDto): Promise<NatsResponse<WinLossSummaryReport>> {
    return this.send('sales-report.win-loss-summary', dto);
  }

  async getLossAnalysis(dto: ReportFiltersDto): Promise<NatsResponse<LossAnalysisReport>> {
    return this.send('sales-report.loss-analysis', dto);
  }

  async getWinAnalysis(dto: ReportFiltersDto): Promise<NatsResponse<WinAnalysisReport>> {
    return this.send('sales-report.win-analysis', dto);
  }

  async getPipelineForecast(dto: ReportFiltersDto): Promise<NatsResponse<PipelineForecastReport>> {
    return this.send('sales-report.pipeline-forecast', dto);
  }

  async getPerformanceScorecard(dto: ReportFiltersDto): Promise<NatsResponse<PerformanceScorecardReport>> {
    return this.send('sales-report.performance-scorecard', dto);
  }

  private handleNatsError(error: any) {
    this.logger.error('NATS communication error:', error);
    if (error.code === 'TIMEOUT') {
      return throwError(() => new HttpException('Booking service timeout', HttpStatus.GATEWAY_TIMEOUT));
    }
    if (error.code === 'NO_RESPONDERS') {
      return throwError(() => new HttpException('Booking service unavailable', HttpStatus.SERVICE_UNAVAILABLE));
    }
    return throwError(() => new HttpException(
      error.message || 'Service communication error',
      HttpStatus.INTERNAL_SERVER_ERROR,
    ));
  }
}
