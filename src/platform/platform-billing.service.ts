import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class PlatformBillingService {
  private readonly logger = new Logger(PlatformBillingService.name);
  private readonly financialServiceUrl: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.financialServiceUrl = this.configService.get<string>('FINANCIAL_SERVICE_URL') || 'http://financial-service:3006';
  }

  async getDashboardOverview(tenantId?: string) {
    try {
      const params = tenantId ? { tenantId } : {};
      const response = await firstValueFrom(
        this.httpService.get(`${this.financialServiceUrl}/platform-billing/dashboard/overview`, { params })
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