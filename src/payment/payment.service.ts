import { Injectable, Logger, Inject } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { catchError, firstValueFrom } from 'rxjs';
import { AxiosError } from 'axios';
import { ConfigService } from '@nestjs/config';
import { ClientProxy } from '@nestjs/microservices';

@Injectable()
export class PaymentService {
  private readonly logger = new Logger(PaymentService.name);

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
    @Inject('PAYMENT_SERVICE') private readonly paymentClient: ClientProxy,
  ) {}

  // Invoice APIs
  async createInvoice(invoiceData: any) {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send('invoice.create', invoiceData)
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to create invoice: ${error.message}`);
      throw error;
    }
  }

  async createManualInvoice(invoiceData: any) {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send('invoice.createManual', invoiceData)
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to create manual invoice: ${error.message}`);
      throw error;
    }
  }

  async getInvoices(params: any) {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send('invoice.findAll', params)
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to get invoices: ${error.message}`);
      throw error;
    }
  }

  async getInvoice(id: string, params: any) {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send('invoice.findOne', { id, ...params })
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to get invoice: ${error.message}`);
      throw error;
    }
  }

  async sendInvoice(id: string, params: any) {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send('invoice.send', { id, ...params })
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to send invoice: ${error.message}`);
      throw error;
    }
  }

  async downloadInvoicePdf(id: string, params: any) {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send('invoice.pdf', { id, ...params })
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to download invoice PDF: ${error.message}`);
      throw error;
    }
  }

  async updateInvoiceStatus(id: string, status: string, params: any) {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send('invoice.updateStatus', { id, status, ...params })
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to update invoice status: ${error.message}`);
      throw error;
    }
  }

  // Transaction APIs
  async getTransactions(params: any) {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send('transaction.findAll', params)
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to get transactions: ${error.message}`);
      throw error;
    }
  }

  async retryTransaction(id: string, params: any) {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send('transaction.retry', { id, ...params })
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to retry transaction: ${error.message}`);
      throw error;
    }
  }

  async refundTransaction(id: string, refundData: any, params: any) {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send('transaction.refund', { id, ...refundData, ...params })
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to refund transaction: ${error.message}`);
      throw error;
    }
  }

  // Payment Statistics
  async getPaymentStats(params: any) {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send('payment.stats', params)
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to get payment stats: ${error.message}`);
      throw error;
    }
  }

  // Payment Gateway Management
  async getPaymentGateways(params: any) {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send('gateway.findAll', params)
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to get payment gateways: ${error.message}`);
      throw error;
    }
  }

  async getHotelPaymentGateways(params: any) {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send('gateway.findHotel', params)
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to get hotel payment gateways: ${error.message}`);
      throw error;
    }
  }

  async getChainPaymentGateways(params: any) {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send('gateway.findChain', params)
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to get chain payment gateways: ${error.message}`);
      throw error;
    }
  }


  async updateHotelPaymentGateway(gatewayId: string, gatewayData: any) {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send('gateway.updateHotel', { gatewayId, ...gatewayData })
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to update hotel payment gateway: ${error.message}`);
      throw error;
    }
  }

  async updateChainPaymentGateway(gatewayId: string, gatewayData: any) {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send('gateway.updateChain', { gatewayId, ...gatewayData })
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to update chain payment gateway: ${error.message}`);
      throw error;
    }
  }

  async testPaymentGateway(id: string, testData: any) {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send('gateway.test', { id, ...testData })
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to test payment gateway: ${error.message}`);
      throw error;
    }
  }

  // Payment Settings
  async getPaymentSettings(params: any) {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send('settings.find', params)
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to get payment settings: ${error.message}`);
      throw error;
    }
  }

  async updatePaymentSettings(settingsData: any) {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send('settings.update', settingsData)
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to update payment settings: ${error.message}`);
      throw error;
    }
  }
}