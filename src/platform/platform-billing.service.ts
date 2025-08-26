import { Injectable, Logger, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom, timeout, catchError, throwError } from 'rxjs';

@Injectable()
export class PlatformBillingService {
  private readonly logger = new Logger(PlatformBillingService.name);

  constructor(
    @Inject('USER_SERVICE') private readonly userClient: ClientProxy,
  ) {}

  private handleNatsError(error: any) {
    this.logger.error(`NATS request failed: ${error.message}`, error.stack);
    return throwError(() => error);
  }

  async getDashboardOverview(tenantId?: string) {
    try {
      const params = tenantId ? { tenantId } : {};
      const response = await firstValueFrom(
        this.userClient.send('billing.invoice.list', params).pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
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
        this.httpService.get(`${this.financialServiceUrl}/platform-billing/dashboard/tenant/${tenantId}`)
      );
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to get tenant billing for ${tenantId}`, error.message);
      throw error;
    }
  }

  async getInvoices(query: any) {
    try {
      const response = await firstValueFrom(
        this.httpService.get(`${this.financialServiceUrl}/platform-billing/invoices`, { params: query })
      );
      return response.data;
    } catch (error) {
      this.logger.error('Failed to get invoices', error.message);
      throw error;
    }
  }

  async getInvoiceById(id: string) {
    try {
      const response = await firstValueFrom(
        this.httpService.get(`${this.financialServiceUrl}/platform-billing/invoices/${id}`)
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
        this.httpService.post(`${this.financialServiceUrl}/platform-billing/invoices`, createInvoiceDto)
      );
      return response.data;
    } catch (error) {
      this.logger.error('Failed to create invoice', error.message);
      throw error;
    }
  }

  async getPayments(query: any) {
    try {
      const response = await firstValueFrom(
        this.httpService.get(`${this.financialServiceUrl}/platform-billing/payments`, { params: query })
      );
      return response.data;
    } catch (error) {
      this.logger.error('Failed to get payments', error.message);
      throw error;
    }
  }

  async createPayment(createPaymentDto: any) {
    try {
      const response = await firstValueFrom(
        this.httpService.post(`${this.financialServiceUrl}/platform-billing/payments`, createPaymentDto)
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
        this.httpService.get(`${this.financialServiceUrl}/platform-billing/revenue-stats`, { params: query })
      );
      return response.data;
    } catch (error) {
      this.logger.error('Failed to get revenue stats', error.message);
      throw error;
    }
  }
}