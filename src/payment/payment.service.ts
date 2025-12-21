import { Injectable, Logger, Inject } from '@nestjs/common';
import type { NatsResponse } from '@hotel/contracts/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';

// Response Types
export { NatsResponse } from '@hotel/contracts/common';

export interface PaymentInvoice {
  id: string;
  tenantId: string;
  hotelId: string;
  bookingId?: string;
  customerId?: string;
  invoiceNumber: string;
  amount: number;
  currency: string;
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';
  dueDate: string;
  paidAt?: string;
  items: PaymentInvoiceItem[];
}

export interface PaymentInvoiceItem {
  description: string;
  quantity: number;
  unitPrice: number;
  amount: number;
}

export interface PaymentTransaction {
  id: string;
  tenantId: string;
  hotelId: string;
  invoiceId?: string;
  amount: number;
  currency: string;
  status: 'pending' | 'success' | 'failed' | 'cancelled' | 'refunded';
  gatewayTransactionId?: string;
  paymentMethod: string;
  createdAt: string;
  completedAt?: string;
}

export interface PaymentGateway {
  id: string;
  name: string;
  provider: string;
  isActive: boolean;
  supportedCurrencies: string[];
  processingFee: number;
  configuration: { [key: string]: string };
}

export interface PaymentStats {
  totalRevenue: number;
  successfulTransactions: number;
  failedTransactions: number;
  pendingTransactions: number;
  refundedAmount: number;
  averageTransactionAmount: number;
}

export interface PaymentSettings {
  id: string;
  tenantId: string;
  hotelId?: string;
  chainId?: string;
  defaultGateway: string;
  autoSendInvoices: boolean;
  invoiceReminderDays: number;
  lateFeePercentage: number;
  acceptedCurrencies: string[];
}

@Injectable()
export class PaymentService {
  private readonly logger = new Logger(PaymentService.name);

  constructor(@Inject('PAYMENT_SERVICE') private readonly paymentClient: ClientProxy) {}

  // Invoice APIs
  async createInvoice(invoiceData: Omit<PaymentInvoice, 'id'>) {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send<NatsResponse<PaymentInvoice>, Omit<PaymentInvoice, 'id'>>(
          'invoice.create',
          invoiceData,
        ),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to create invoice: ${(error as Error).message}`);
      throw error;
    }
  }

  async createManualInvoice(invoiceData: Omit<PaymentInvoice, 'id'>) {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send<NatsResponse<PaymentInvoice>, Omit<PaymentInvoice, 'id'>>(
          'invoice.createManual',
          invoiceData,
        ),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to create manual invoice: ${(error as Error).message}`);
      throw error;
    }
  }

  async getInvoices(params: {
    tenantId: string;
    hotelId?: string;
    status?: string;
    customerId?: string;
    page?: number;
    limit?: number;
  }) {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send<
          NatsResponse<{ invoices: PaymentInvoice[]; total: number; page: number; limit: number }>,
          { tenantId: string; hotelId?: string; status?: string; customerId?: string; page?: number; limit?: number }
        >('invoice.findAll', params),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to get invoices: ${(error as Error).message}`);
      throw error;
    }
  }

  async getInvoice(id: string, params: { tenantId: string; hotelId?: string }) {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send<NatsResponse<PaymentInvoice>, { id: string; tenantId: string; hotelId?: string }>(
          'invoice.findOne',
          { id, ...params },
        ),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to get invoice: ${(error as Error).message}`);
      throw error;
    }
  }

  async sendInvoice(id: string, params: { tenantId: string; hotelId?: string; sendToEmail?: string }) {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send<
          NatsResponse<{ success: boolean; sentAt: string; message: string }>,
          { id: string; tenantId: string; hotelId?: string; sendToEmail?: string }
        >('invoice.send', { id, ...params }),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to send invoice: ${(error as Error).message}`);
      throw error;
    }
  }

  async downloadInvoicePdf(id: string, params: { tenantId: string; hotelId?: string }) {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send<
          NatsResponse<{ pdfUrl: string; filename: string }>,
          { id: string; tenantId: string; hotelId?: string }
        >('invoice.pdf', { id, ...params }),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to download invoice PDF: ${(error as Error).message}`);
      throw error;
    }
  }

  async updateInvoiceStatus(
    id: string,
    status: PaymentInvoice['status'],
    params: { tenantId: string; hotelId?: string },
  ) {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send<
          NatsResponse<PaymentInvoice>,
          { id: string; status: PaymentInvoice['status']; tenantId: string; hotelId?: string }
        >('invoice.updateStatus', { id, status, ...params }),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to update invoice status: ${(error as Error).message}`);
      throw error;
    }
  }

  // Transaction APIs
  async getTransactions(params: {
    tenantId: string;
    hotelId?: string;
    status?: string;
    paymentMethod?: string;
    page?: number;
    limit?: number;
  }) {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send<
          NatsResponse<{ transactions: PaymentTransaction[]; total: number; page: number; limit: number }>,
          { tenantId: string; hotelId?: string; status?: string; paymentMethod?: string; page?: number; limit?: number }
        >('transaction.findAll', params),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to get transactions: ${(error as Error).message}`);
      throw error;
    }
  }

  async retryTransaction(id: string, params: { tenantId: string; hotelId?: string }) {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send<NatsResponse<PaymentTransaction>, { id: string; tenantId: string; hotelId?: string }>(
          'transaction.retry',
          { id, ...params },
        ),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to retry transaction: ${(error as Error).message}`);
      throw error;
    }
  }

  async refundTransaction(
    id: string,
    refundData: { amount?: number; reason?: string },
    params: { tenantId: string; hotelId?: string },
  ) {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send<
          NatsResponse<{
            refundTransaction: PaymentTransaction;
            originalTransaction: PaymentTransaction;
            message: string;
          }>,
          { id: string; amount?: number; reason?: string; tenantId: string; hotelId?: string }
        >('transaction.refund', { id, ...refundData, ...params }),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to refund transaction: ${(error as Error).message}`);
      throw error;
    }
  }

  // Payment Statistics
  async getPaymentStats(params: { tenantId: string; hotelId?: string; startDate?: string; endDate?: string }) {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send<
          NatsResponse<PaymentStats>,
          { tenantId: string; hotelId?: string; startDate?: string; endDate?: string }
        >('payment.stats', params),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to get payment stats: ${(error as Error).message}`);
      throw error;
    }
  }

  // Payment Gateway Management
  async getPaymentGateways(params: { tenantId: string; hotelId?: string; provider?: string; isActive?: boolean }) {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send<
          NatsResponse<PaymentGateway[]>,
          { tenantId: string; hotelId?: string; provider?: string; isActive?: boolean }
        >('gateway.findAll', params),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to get payment gateways: ${(error as Error).message}`);
      throw error;
    }
  }

  async getHotelPaymentGateways(params: { tenantId: string; hotelId: string }) {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send<NatsResponse<PaymentGateway[]>, { tenantId: string; hotelId: string }>(
          'gateway.findHotel',
          params,
        ),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to get hotel payment gateways: ${(error as Error).message}`);
      throw error;
    }
  }

  async getChainPaymentGateways(params: { tenantId: string; chainId: string }) {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send<NatsResponse<PaymentGateway[]>, { tenantId: string; chainId: string }>(
          'gateway.findChain',
          params,
        ),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to get chain payment gateways: ${(error as Error).message}`);
      throw error;
    }
  }

  async updateHotelPaymentGateway(
    gatewayId: string,
    gatewayData: Partial<PaymentGateway> & { tenantId: string; hotelId: string },
  ) {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send<
          NatsResponse<PaymentGateway>,
          { gatewayId: string } & Partial<PaymentGateway> & { tenantId: string; hotelId: string }
        >('gateway.updateHotel', { gatewayId, ...gatewayData }),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to update hotel payment gateway: ${(error as Error).message}`);
      throw error;
    }
  }

  async updateChainPaymentGateway(
    gatewayId: string,
    gatewayData: Partial<PaymentGateway> & { tenantId: string; chainId: string },
  ) {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send<
          NatsResponse<PaymentGateway>,
          { gatewayId: string } & Partial<PaymentGateway> & { tenantId: string; chainId: string }
        >('gateway.updateChain', { gatewayId, ...gatewayData }),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to update chain payment gateway: ${(error as Error).message}`);
      throw error;
    }
  }

  async testPaymentGateway(id: string, testData: { amount: number; currency: string; tenantId: string }) {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send<
          NatsResponse<{ success: boolean; responseTime: number; message: string; testTransactionId?: string }>,
          { id: string; amount: number; currency: string; tenantId: string }
        >('gateway.test', { id, ...testData }),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to test payment gateway: ${(error as Error).message}`);
      throw error;
    }
  }

  // Payment Settings
  async getPaymentSettings(params: { tenantId: string; hotelId?: string; chainId?: string }) {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send<
          NatsResponse<PaymentSettings>,
          { tenantId: string; hotelId?: string; chainId?: string }
        >('settings.find', params),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to get payment settings: ${(error as Error).message}`);
      throw error;
    }
  }

  async updatePaymentSettings(settingsData: Partial<PaymentSettings> & { tenantId: string }) {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send<NatsResponse<PaymentSettings>, Partial<PaymentSettings> & { tenantId: string }>(
          'settings.update',
          settingsData,
        ),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to update payment settings: ${(error as Error).message}`);
      throw error;
    }
  }

  // Offline Payments
  async createOfflinePayment(paymentData: {
    paymentId?: string; // Optional - will be created if not provided
    bookingId: string;
    tenantId: string;
    hotelId: string;
    method: string;
    amount: number;
    currency: string;
    referenceNumber?: string;
    receiptNumber?: string;
    notes?: string;
    receivedBy?: string;
  }) {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send<NatsResponse<OfflinePayment>, typeof paymentData>('offline-payment.create', paymentData),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to create offline payment: ${(error as Error).message}`);
      throw error;
    }
  }

  async getOfflinePayments(params: { bookingId?: string; tenantId: string; hotelId: string; status?: string }) {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send<NatsResponse<OfflinePayment[]>, typeof params>('offline-payment.find', params),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to get offline payments: ${(error as Error).message}`);
      throw error;
    }
  }

  async getOfflinePaymentById(id: string) {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send<NatsResponse<OfflinePayment>, { id: string }>('offline-payment.findById', { id }),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to get offline payment by ID: ${(error as Error).message}`);
      throw error;
    }
  }
}

// Offline Payment Interface
export interface OfflinePayment {
  id: string;
  paymentId: string;
  bookingId: string;
  method: string;
  amount: number;
  currency: string;
  status: string;
  referenceNumber?: string;
  receiptNumber?: string;
  receivedAt?: string;
  receivedBy?: string;
  confirmedAt?: string;
  confirmedBy?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}
