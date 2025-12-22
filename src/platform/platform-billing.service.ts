import { Injectable, Logger, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom, timeout, catchError, throwError } from 'rxjs';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import {
  GetDashboardOverviewNatsRequest,
  GetDashboardOverviewNatsResponse,
  GetTenantBillingNatsRequest,
  GetTenantBillingNatsResponse,
  ListInvoicesNatsRequest,
  ListInvoicesNatsResponse,
  GetInvoiceByIdNatsRequest,
  GetInvoiceByIdNatsResponse,
  CreateInvoiceNatsRequest,
  CreateInvoiceNatsResponse,
  ListPaymentsNatsRequest,
  ListPaymentsNatsResponse,
  CreatePaymentNatsRequest,
  CreatePaymentNatsResponse,
  GetRevenueStatsNatsRequest,
  GetRevenueStatsNatsResponse,
} from '@hotel/contracts/billing';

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
      const params: GetDashboardOverviewNatsRequest = tenantId ? { tenantId } : {};
      const response = await firstValueFrom(
        this.financialClient.send<GetDashboardOverviewNatsResponse, GetDashboardOverviewNatsRequest>('billing.invoice.list', params).pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response.data;
    } catch (error) {
      this.logger.error('Failed to get dashboard overview', error.message);
      throw error;
    }
  }

  async getTenantBilling(tenantId: string) {
    try {
      const request: GetTenantBillingNatsRequest = { tenantId };
      const response = await firstValueFrom(
        this.financialClient.send<GetTenantBillingNatsResponse, GetTenantBillingNatsRequest>('billing.tenant.get', request).pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to get tenant billing for ${tenantId}`, error.message);
      throw error;
    }
  }

  async getInvoices(query: any) {
    const natsRequest: ListInvoicesNatsRequest = {
      ...query,
      invoiceStartDate: query.invoiceStartDate ? new Date(query.invoiceStartDate) : undefined,
      invoiceEndDate: query.invoiceEndDate ? new Date(query.invoiceEndDate) : undefined,
    };

    const response = await firstValueFrom(
      this.financialClient.send<ListInvoicesNatsResponse, ListInvoicesNatsRequest>('billing.invoices.list', natsRequest).pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
    );

    return handleNatsResponse(response, 'Failed to get invoices');
  }

  async getInvoiceById(id: string) {
    try {
      const request: GetInvoiceByIdNatsRequest = { id };
      const response = await firstValueFrom(
        this.financialClient.send<GetInvoiceByIdNatsResponse, GetInvoiceByIdNatsRequest>('billing.invoices.findOne', request).pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to get invoice ${id}`, error.message);
      throw error;
    }
  }

  async createInvoice(createInvoiceDto: any) {
    try {
      const natsRequest: CreateInvoiceNatsRequest = {
        ...createInvoiceDto,
        dueDate: new Date(createInvoiceDto.dueDate),
        billingPeriodStart: new Date(createInvoiceDto.billingPeriodStart),
        billingPeriodEnd: new Date(createInvoiceDto.billingPeriodEnd),
      };

      const response = await firstValueFrom(
        this.financialClient.send<CreateInvoiceNatsResponse, CreateInvoiceNatsRequest>('billing.invoices.create', natsRequest).pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response.data;
    } catch (error) {
      this.logger.error('Failed to create invoice', error.message);
      throw error;
    }
  }

  async getPayments(query: any) {
    const natsRequest: ListPaymentsNatsRequest = {
      ...query,
      paymentStartDate: query.paymentStartDate ? new Date(query.paymentStartDate) : undefined,
      paymentEndDate: query.paymentEndDate ? new Date(query.paymentEndDate) : undefined,
    };

    const response = await firstValueFrom(
      this.financialClient.send<ListPaymentsNatsResponse, ListPaymentsNatsRequest>('billing.payments.list', natsRequest).pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
    );

    return handleNatsResponse(response, 'Failed to get payments');
  }

  async createPayment(createPaymentDto: any) {
    try {
      const natsRequest: CreatePaymentNatsRequest = {
        ...createPaymentDto,
        paymentDate: new Date(createPaymentDto.paymentDate),
        nextRetryAt: createPaymentDto.nextRetryAt ? new Date(createPaymentDto.nextRetryAt) : undefined,
      };

      const response = await firstValueFrom(
        this.financialClient.send<CreatePaymentNatsResponse, CreatePaymentNatsRequest>('billing.payments.create', natsRequest).pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response.data;
    } catch (error) {
      this.logger.error('Failed to create payment', error.message);
      throw error;
    }
  }

  async getRevenueStats(query: any) {
    try {
      const natsRequest: GetRevenueStatsNatsRequest = {
        ...query,
        startDate: query.startDate ? new Date(query.startDate) : undefined,
        endDate: query.endDate ? new Date(query.endDate) : undefined,
      };

      const response = await firstValueFrom(
        this.financialClient.send<GetRevenueStatsNatsResponse, GetRevenueStatsNatsRequest>('billing.revenue.stats', natsRequest).pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response.data;
    } catch (error) {
      this.logger.error('Failed to get revenue stats', error.message);
      throw error;
    }
  }
}