import { Injectable, Logger, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom, timeout, catchError, throwError } from 'rxjs';
import { handleNatsResponse } from '../common/utils/nats-response.util';

@Injectable()
export class PlatformBillingService {
  private readonly logger = new Logger(PlatformBillingService.name);

  constructor(
    @Inject('FINANCIAL_SERVICE') private readonly financialClient: ClientProxy,
  ) {}

  private handleNatsError(error: any) {
    this.logger.error(`NATS request failed: ${error.message}`, error.stack);
    return throwError(() => error);
  }

  async getDashboardOverview(tenantId?: string) {
    try {
      const params = tenantId ? { tenantId } : {};
      const response = await firstValueFrom(
        this.financialClient.send('billing.invoice.list', params).pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response.data;
    } catch (error) {
      this.logger.error('Failed to get dashboard overview', error.message);
      throw error;
    }
  }

  async getTenantBilling(tenantId: string) {
    try {
      const response = await firstValueFrom(
        this.financialClient.send('billing.tenant.get', { tenantId }).pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to get tenant billing for ${tenantId}`, error.message);
      throw error;
    }
  }

  async getInvoices(query: any) {
    const response = await firstValueFrom(
      this.financialClient.send('billing.invoices.list', query).pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
    );

    return handleNatsResponse(response, 'Failed to get invoices');
  }

  async getInvoiceById(id: string) {
    try {
      const response = await firstValueFrom(
        this.financialClient.send('billing.invoices.findOne', { id }).pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to get invoice ${id}`, error.message);
      throw error;
    }
  }

  async createInvoice(createInvoiceDto: any) {
    try {
      const response = await firstValueFrom(
        this.financialClient.send('billing.invoices.create', createInvoiceDto).pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response.data;
    } catch (error) {
      this.logger.error('Failed to create invoice', error.message);
      throw error;
    }
  }

  async getPayments(query: any) {
    const response = await firstValueFrom(
      this.financialClient.send('billing.payments.list', query).pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
    );

    return handleNatsResponse(response, 'Failed to get payments');
  }

  async createPayment(createPaymentDto: any) {
    try {
      const response = await firstValueFrom(
        this.financialClient.send('billing.payments.create', createPaymentDto).pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response.data;
    } catch (error) {
      this.logger.error('Failed to create payment', error.message);
      throw error;
    }
  }

  async getRevenueStats(query: any) {
    try {
      const response = await firstValueFrom(
        this.financialClient.send('billing.revenue.stats', query).pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response.data;
    } catch (error) {
      this.logger.error('Failed to get revenue stats', error.message);
      throw error;
    }
  }
}