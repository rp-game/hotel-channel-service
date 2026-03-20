import { Injectable, HttpException, HttpStatus, Logger, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom, timeout, catchError, throwError } from 'rxjs';
import type { NatsResponse } from '@hotel/contracts/common';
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
