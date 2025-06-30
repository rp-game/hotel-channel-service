import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { AxiosError } from 'axios';

@Injectable()
export class FinancialService {
  private readonly financialServiceUrl: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.financialServiceUrl = this.configService.get<string>('FINANCIAL_SERVICE_URL') || 'http://localhost:3006';
  }

  // Invoice operations
  async createInvoice(invoiceData: any) {
    try {
      const response = await firstValueFrom(
        this.httpService.post(`${this.financialServiceUrl}/invoices`, invoiceData)
      );
      return response.data;
    } catch (error) {
      this.handleError(error);
    }
  }

  async getInvoices(params: any) {
    try {
      const response = await firstValueFrom(
        this.httpService.get(`${this.financialServiceUrl}/invoices`, { params })
      );
      return response.data;
    } catch (error) {
      this.handleError(error);
    }
  }

  async getInvoice(id: string, params: any) {
    try {
      const response = await firstValueFrom(
        this.httpService.get(`${this.financialServiceUrl}/invoices/${id}`, { params })
      );
      return response.data;
    } catch (error) {
      this.handleError(error);
    }
  }

  async updateInvoice(id: string, invoiceData: any, params: any) {
    try {
      const response = await firstValueFrom(
        this.httpService.patch(`${this.financialServiceUrl}/invoices/${id}`, invoiceData, { params })
      );
      return response.data;
    } catch (error) {
      this.handleError(error);
    }
  }

  async deleteInvoice(id: string, params: any) {
    try {
      const response = await firstValueFrom(
        this.httpService.delete(`${this.financialServiceUrl}/invoices/${id}`, { params })
      );
      return response.data;
    } catch (error) {
      this.handleError(error);
    }
  }

  async markInvoiceAsPaid(id: string, paidAmount: number, params: any) {
    try {
      const response = await firstValueFrom(
        this.httpService.post(`${this.financialServiceUrl}/invoices/${id}/mark-paid`, { paidAmount }, { params })
      );
      return response.data;
    } catch (error) {
      this.handleError(error);
    }
  }

  async getFinancialStats(params: any) {
    try {
      const response = await firstValueFrom(
        this.httpService.get(`${this.financialServiceUrl}/invoices/stats`, { params })
      );
      return response.data;
    } catch (error) {
      this.handleError(error);
    }
  }

  // Additional services operations
  async createAdditionalService(serviceData: any) {
    try {
      const response = await firstValueFrom(
        this.httpService.post(`${this.financialServiceUrl}/billing/additional-services`, serviceData)
      );
      return response.data;
    } catch (error) {
      this.handleError(error);
    }
  }

  async getAdditionalServices(params: any) {
    try {
      const response = await firstValueFrom(
        this.httpService.get(`${this.financialServiceUrl}/billing/additional-services`, { params })
      );
      return response.data;
    } catch (error) {
      this.handleError(error);
    }
  }

  async getAdditionalService(id: string, params: any) {
    try {
      const response = await firstValueFrom(
        this.httpService.get(`${this.financialServiceUrl}/billing/additional-services/${id}`, { params })
      );
      return response.data;
    } catch (error) {
      this.handleError(error);
    }
  }

  async updateAdditionalService(id: string, serviceData: any, params: any) {
    try {
      const response = await firstValueFrom(
        this.httpService.patch(`${this.financialServiceUrl}/billing/additional-services/${id}`, serviceData, { params })
      );
      return response.data;
    } catch (error) {
      this.handleError(error);
    }
  }

  async deleteAdditionalService(id: string, params: any) {
    try {
      const response = await firstValueFrom(
        this.httpService.delete(`${this.financialServiceUrl}/billing/additional-services/${id}`, { params })
      );
      return response.data;
    } catch (error) {
      this.handleError(error);
    }
  }

  async getServiceCategories(params: any) {
    try {
      const response = await firstValueFrom(
        this.httpService.get(`${this.financialServiceUrl}/billing/additional-services/categories`, { params })
      );
      return response.data;
    } catch (error) {
      this.handleError(error);
    }
  }

  private handleError(error: any) {
    if (error.response) {
      const axiosError = error as AxiosError;
      throw new HttpException(
        axiosError.response?.data || 'Financial service error',
        axiosError.response?.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
    throw new HttpException(
      'Financial service unavailable',
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}