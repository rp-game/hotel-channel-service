import { Injectable, Logger, Inject } from '@nestjs/common';
import type { NatsResponse } from '@hotel/contracts/common';
import {
  // Offline Payment contracts
  CreateOfflinePaymentNatsRequest,
  CreateOfflinePaymentNatsResponse,
  FindOfflinePaymentsNatsRequest,
  FindOfflinePaymentsNatsResponse,
  GetOfflinePaymentByIdNatsRequest,
  GetOfflinePaymentByIdNatsResponse,
  ConfirmOfflinePaymentNatsRequest,
  ConfirmOfflinePaymentNatsResponse,
  RejectOfflinePaymentNatsRequest,
  RejectOfflinePaymentNatsResponse,
  // OnePay config
  GetOnePayConfigNatsRequest,
  GetOnePayConfigNatsResponse,
  // OnePay contracts
  CreateOnePayPaymentRequest,
  CreateOnePayPaymentNatsResponse,
  VerifyOnePayPaymentRequest,
  VerifyOnePayPaymentNatsResponse,
  QueryOnePayPaymentRequest,
  QueryOnePayPaymentNatsResponse,
  RefundOnePayPaymentRequest,
  RefundOnePayPaymentNatsResponse,
  GetOnePayPaymentStatusNatsRequest,
  GetOnePayPaymentStatusNatsResponse,
  BulkUpdatePaymentGatewayNatsRequest,
  BulkUpdatePaymentGatewayNatsResponse,
  BulkGatewayUpdateFields,
  // Gateway Operation Contracts
  GetPaymentGatewaysNatsRequest,
  GetPaymentGatewaysNatsResponse,
  GetHotelPaymentGatewaysNatsRequest,
  GetHotelPaymentGatewaysNatsResponse,
  GetChainPaymentGatewaysNatsRequest,
  GetChainPaymentGatewaysNatsResponse,
  UpdateHotelPaymentGatewayNatsRequest,
  UpdateHotelPaymentGatewayNatsResponse,
  UpdateChainPaymentGatewayNatsRequest,
  UpdateChainPaymentGatewayNatsResponse,
  UpdatePaymentGatewayNatsRequest,
  UpdatePaymentGatewayNatsResponse,
  TestPaymentGatewayNatsRequest,
  TestPaymentGatewayNatsResponse,
  // Invoice contracts
  PaymentCreateInvoiceNatsRequest,
  PaymentCreateInvoiceNatsResponse,
  PaymentCreateManualInvoiceNatsRequest,
  PaymentCreateManualInvoiceNatsResponse,
  GetInvoicesNatsRequest,
  GetInvoicesNatsResponse,
  GetPaymentInvoicesData,
  GetInvoiceNatsRequest,
  GetInvoiceNatsResponse,
  SendInvoiceNatsRequest,
  SendInvoiceNatsResponse,
  DownloadInvoicePdfNatsRequest,
  DownloadInvoicePdfNatsResponse,
  UpdateInvoiceStatusNatsRequest,
  UpdateInvoiceStatusNatsResponse,
  // Transaction contracts
  GetTransactionsNatsRequest,
  GetTransactionsNatsResponse,
  RetryTransactionNatsRequest,
  RetryTransactionNatsResponse,
  RefundTransactionNatsRequest,
  RefundTransactionNatsResponse,
  // Settings contracts
  GetPaymentSettingsNatsRequest,
  GetPaymentSettingsNatsResponse,
  UpdatePaymentSettingsNatsRequest,
  UpdatePaymentSettingsNatsResponse,
  // Stats contracts
  GetPaymentStatsNatsRequest,
  GetPaymentStatsNatsResponse,
  // Cashier Shift contracts
  OpenCashierShiftNatsRequest,
  OpenCashierShiftNatsResponse,
  CloseCashierShiftNatsRequest,
  CloseCashierShiftNatsResponse,
  ForceCloseCashierShiftNatsRequest,
  ForceCloseCashierShiftNatsResponse,
  FindCashierShiftsNatsRequest,
  FindCashierShiftsNatsResponse,
  GetCashierShiftNatsRequest,
  GetCashierShiftNatsResponse,
  GetActiveCashierShiftNatsRequest,
  GetActiveCashierShiftNatsResponse,
} from '@hotel/contracts/payment';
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
  async createInvoice(invoiceData: PaymentCreateInvoiceNatsRequest): Promise<PaymentCreateInvoiceNatsResponse> {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send<PaymentCreateInvoiceNatsResponse, PaymentCreateInvoiceNatsRequest>(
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

  async createManualInvoice(invoiceData: PaymentCreateManualInvoiceNatsRequest): Promise<PaymentCreateManualInvoiceNatsResponse> {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send<PaymentCreateManualInvoiceNatsResponse, PaymentCreateManualInvoiceNatsRequest>(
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

  async getInvoices(params: GetInvoicesNatsRequest): Promise<GetInvoicesNatsResponse> {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send<GetInvoicesNatsResponse, GetInvoicesNatsRequest>('payment.invoice.findAll', params),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to get invoices: ${(error as Error).message}`);
      throw error;
    }
  }

  async getInvoice(id: string, params: { tenantId: string; hotelId?: string }): Promise<GetInvoiceNatsResponse> {
    try {
      const payload: GetInvoiceNatsRequest = { id, ...params };
      const result = await firstValueFrom(
        this.paymentClient.send<GetInvoiceNatsResponse, GetInvoiceNatsRequest>('invoice.findOne', payload),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to get invoice: ${(error as Error).message}`);
      throw error;
    }
  }

  async sendInvoice(
    id: string,
    params: { tenantId: string; hotelId?: string; sendToEmail?: string },
  ): Promise<SendInvoiceNatsResponse> {
    try {
      const payload: SendInvoiceNatsRequest = { id, ...params };
      const result = await firstValueFrom(
        this.paymentClient.send<SendInvoiceNatsResponse, SendInvoiceNatsRequest>('invoice.send', payload),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to send invoice: ${(error as Error).message}`);
      throw error;
    }
  }

  async downloadInvoicePdf(id: string, params: { tenantId: string; hotelId?: string }): Promise<DownloadInvoicePdfNatsResponse> {
    try {
      const payload: DownloadInvoicePdfNatsRequest = { id, ...params };
      const result = await firstValueFrom(
        this.paymentClient.send<DownloadInvoicePdfNatsResponse, DownloadInvoicePdfNatsRequest>(
          'invoice.pdf',
          payload,
        ),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to download invoice PDF: ${(error as Error).message}`);
      throw error;
    }
  }

  async updateInvoiceStatus(
    id: string,
    status: string,
    params: { tenantId: string; hotelId?: string },
  ): Promise<UpdateInvoiceStatusNatsResponse> {
    try {
      const payload: UpdateInvoiceStatusNatsRequest = { id, status, ...params };
      const result = await firstValueFrom(
        this.paymentClient.send<UpdateInvoiceStatusNatsResponse, UpdateInvoiceStatusNatsRequest>(
          'invoice.updateStatus',
          payload,
        ),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to update invoice status: ${(error as Error).message}`);
      throw error;
    }
  }

  // Transaction APIs
  async getTransactions(params: GetTransactionsNatsRequest): Promise<GetTransactionsNatsResponse> {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send<GetTransactionsNatsResponse, GetTransactionsNatsRequest>(
          'transaction.findAll',
          params,
        ),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to get transactions: ${(error as Error).message}`);
      throw error;
    }
  }

  async retryTransaction(id: string, params: { tenantId: string; hotelId?: string }): Promise<RetryTransactionNatsResponse> {
    try {
      const payload: RetryTransactionNatsRequest = { id, ...params };
      const result = await firstValueFrom(
        this.paymentClient.send<RetryTransactionNatsResponse, RetryTransactionNatsRequest>(
          'transaction.retry',
          payload,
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
  ): Promise<RefundTransactionNatsResponse> {
    try {
      const payload: RefundTransactionNatsRequest = { id, ...refundData, ...params };
      const result = await firstValueFrom(
        this.paymentClient.send<RefundTransactionNatsResponse, RefundTransactionNatsRequest>(
          'transaction.refund',
          payload,
        ),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to refund transaction: ${(error as Error).message}`);
      throw error;
    }
  }

  // Payment Statistics
  async getPaymentStats(params: GetPaymentStatsNatsRequest): Promise<GetPaymentStatsNatsResponse> {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send<GetPaymentStatsNatsResponse, GetPaymentStatsNatsRequest>(
          'payment.stats',
          params,
        ),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to get payment stats: ${(error as Error).message}`);
      throw error;
    }
  }

  // ============================================================================
  // Payment Gateway Management
  // ============================================================================

  /**
   * Get payment gateways with inheritance resolution
   * Pattern: gateway.findHotel
   */
  async getPaymentGateways(params: GetPaymentGatewaysNatsRequest): Promise<GetPaymentGatewaysNatsResponse> {
    try {
      // Use hotel-level gateway lookup with inheritance resolution
      // This respects the 3-level inheritance: PLATFORM -> CHAIN -> HOTEL
      const payload: GetPaymentGatewaysNatsRequest = {
        tenantId: params.tenantId,
        hotelId: params.hotelId || '',
        resolveInheritance: true,
      };
      const result = await firstValueFrom(
        this.paymentClient.send<GetPaymentGatewaysNatsResponse, GetPaymentGatewaysNatsRequest>(
          'gateway.findHotel',
          payload,
        ),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to get payment gateways: ${(error as Error).message}`);
      throw error;
    }
  }

  /**
   * Get hotel-specific payment gateways
   * Pattern: gateway.findHotel
   */
  async getHotelPaymentGateways(
    params: GetHotelPaymentGatewaysNatsRequest,
  ): Promise<GetHotelPaymentGatewaysNatsResponse> {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send<GetHotelPaymentGatewaysNatsResponse, GetHotelPaymentGatewaysNatsRequest>(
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

  /**
   * Get chain-level payment gateways
   * Pattern: gateway.findChain
   */
  async getChainPaymentGateways(
    params: GetChainPaymentGatewaysNatsRequest,
  ): Promise<GetChainPaymentGatewaysNatsResponse> {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send<GetChainPaymentGatewaysNatsResponse, GetChainPaymentGatewaysNatsRequest>(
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
  ): Promise<UpdateHotelPaymentGatewayNatsResponse> {
    try {
      // Transform to match gateway.update handler expectations
      const data = gatewayData as any;

      // Extract root-level fields (should NOT be nested in configuration)
      const { merchantId, apiKey, secretKey } = data.configuration || {};

      const transformedData: UpdateHotelPaymentGatewayNatsRequest = {
        id: gatewayId,
        tenantId: data.tenantId,
        hotelId: data.hotelId,
        isActive: data.isActive,
        // Root level credentials from database columns
        merchantId: data.merchantId || merchantId,
        apiKey: data.apiKey || apiKey,
        secretKey: data.secretKey || secretKey,
        configuration: {
          environment: data.configuration?.environment,
          currencies: data.supportedCurrencies,
          // Fee configuration
          ...(data.feeConfiguration ? {
            feePercentage: data.feeConfiguration.percentageFee,
            fixedAmount: String(data.feeConfiguration.fixedFee || 0),
            minimumFee: String(data.feeConfiguration.minimumFee || 0),
            maximumFee: String(data.feeConfiguration.maximumFee || 0),
          } : {}),
          // Spread configuration but exclude root-level fields to avoid duplication
          ...Object.fromEntries(
            Object.entries(data.configuration || {}).filter(
              ([key]) => !['merchantId', 'apiKey', 'secretKey'].includes(key)
            )
          ),
        },
      };

      const result = await firstValueFrom(
        this.paymentClient.send<UpdateHotelPaymentGatewayNatsResponse, UpdateHotelPaymentGatewayNatsRequest>(
          'gateway.update',
          transformedData,
        ),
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
  ): Promise<UpdateChainPaymentGatewayNatsResponse> {
    try {
      // Transform to match gateway.update handler expectations
      const data = gatewayData as any;

      // Extract root-level fields (should NOT be nested in configuration)
      const { merchantId, apiKey, secretKey } = data.configuration || {};

      const transformedData: UpdateChainPaymentGatewayNatsRequest = {
        id: gatewayId,
        tenantId: data.tenantId,
        chainId: data.chainId,
        isActive: data.isActive,
        // Root level credentials from database columns
        merchantId: data.merchantId || merchantId,
        apiKey: data.apiKey || apiKey,
        secretKey: data.secretKey || secretKey,
        configuration: {
          environment: data.configuration?.environment,
          currencies: data.supportedCurrencies,
          // Fee configuration
          ...(data.feeConfiguration ? {
            feePercentage: data.feeConfiguration.percentageFee,
            fixedAmount: String(data.feeConfiguration.fixedFee || 0),
            minimumFee: String(data.feeConfiguration.minimumFee || 0),
            maximumFee: String(data.feeConfiguration.maximumFee || 0),
          } : {}),
          // Spread configuration but exclude root-level fields to avoid duplication
          ...Object.fromEntries(
            Object.entries(data.configuration || {}).filter(
              ([key]) => !['merchantId', 'apiKey', 'secretKey'].includes(key)
            )
          ),
        },
      };

      const result = await firstValueFrom(
        this.paymentClient.send<UpdateChainPaymentGatewayNatsResponse, UpdateChainPaymentGatewayNatsRequest>(
          'gateway.update',
          transformedData,
        ),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to update chain payment gateway: ${(error as Error).message}`);
      throw error;
    }
  }

  /**
   * Test payment gateway connection and credentials
   * Pattern: gateway.test
   */
  async testPaymentGateway(testData: TestPaymentGatewayNatsRequest): Promise<TestPaymentGatewayNatsResponse> {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send<TestPaymentGatewayNatsResponse, TestPaymentGatewayNatsRequest>(
          'gateway.test',
          testData,
        ),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to test payment gateway: ${(error as Error).message}`);
      throw error;
    }
  }

  /**
   * Bulk update multiple payment gateways
   * Pattern: gateway.bulk-update
   */
  async bulkUpdatePaymentGateways(
    tenantId: string,
    hotelId: string | undefined,
    gatewayIds: string[],
    updates: BulkGatewayUpdateFields,
  ): Promise<BulkUpdatePaymentGatewayNatsResponse> {
    try {
      const payload: BulkUpdatePaymentGatewayNatsRequest = {
        tenantId,
        hotelId,
        gatewayIds,
        updates,
      };

      const result = await firstValueFrom(
        this.paymentClient.send<BulkUpdatePaymentGatewayNatsResponse, BulkUpdatePaymentGatewayNatsRequest>(
          'gateway.bulk-update',
          payload,
        ),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to bulk update payment gateways: ${(error as Error).message}`);
      throw error;
    }
  }

  // Payment Settings
  async getPaymentSettings(params: GetPaymentSettingsNatsRequest): Promise<GetPaymentSettingsNatsResponse> {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send<GetPaymentSettingsNatsResponse, GetPaymentSettingsNatsRequest>(
          'settings.find',
          params,
        ),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to get payment settings: ${(error as Error).message}`);
      throw error;
    }
  }

  async updatePaymentSettings(settingsData: UpdatePaymentSettingsNatsRequest): Promise<UpdatePaymentSettingsNatsResponse> {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send<UpdatePaymentSettingsNatsResponse, UpdatePaymentSettingsNatsRequest>(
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
  async createOfflinePayment(paymentData: CreateOfflinePaymentNatsRequest): Promise<CreateOfflinePaymentNatsResponse> {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send<CreateOfflinePaymentNatsResponse, CreateOfflinePaymentNatsRequest>(
          'offline-payment.create',
          paymentData,
        ),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to create offline payment: ${(error as Error).message}`);
      throw error;
    }
  }

  async getOfflinePayments(params: FindOfflinePaymentsNatsRequest): Promise<FindOfflinePaymentsNatsResponse> {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send<FindOfflinePaymentsNatsResponse, FindOfflinePaymentsNatsRequest>(
          'offline-payment.find',
          params,
        ),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to get offline payments: ${(error as Error).message}`);
      throw error;
    }
  }

  async getOfflinePaymentById(id: string, tenantId: string, hotelId: string) {
    try {
      const payload: GetOfflinePaymentByIdNatsRequest = { id, tenantId, hotelId };
      const result = await firstValueFrom(
        this.paymentClient.send<GetOfflinePaymentByIdNatsResponse, GetOfflinePaymentByIdNatsRequest>(
          'offline-payment.findById',
          payload
        ),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to get offline payment by ID: ${(error as Error).message}`);
      throw error;
    }
  }

  async confirmOfflinePayment(id: string, payload: Omit<ConfirmOfflinePaymentNatsRequest, 'id'> & { tenantId: string; hotelId: string }) {
    try {
      const request: ConfirmOfflinePaymentNatsRequest = { id, ...payload };
      const result = await firstValueFrom(
        this.paymentClient.send<ConfirmOfflinePaymentNatsResponse, ConfirmOfflinePaymentNatsRequest>(
          'offline-payment.confirm',
          request,
        ),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to confirm offline payment: ${(error as Error).message}`);
      throw error;
    }
  }

  async rejectOfflinePayment(id: string, payload: Omit<RejectOfflinePaymentNatsRequest, 'id'> & { tenantId: string; hotelId: string }) {
    try {
      const request: RejectOfflinePaymentNatsRequest = { id, ...payload };
      const result = await firstValueFrom(
        this.paymentClient.send<RejectOfflinePaymentNatsResponse, RejectOfflinePaymentNatsRequest>(
          'offline-payment.reject',
          request,
        ),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to reject offline payment: ${(error as Error).message}`);
      throw error;
    }
  }

  // ============================================================================
  // OnePay Payment Methods
  // ============================================================================

  /**
   * Create OnePay payment and get payment URL
   * Pattern: payment.onepay.create
   */
  async createOnePayPayment(data: CreateOnePayPaymentRequest): Promise<CreateOnePayPaymentNatsResponse> {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send<CreateOnePayPaymentNatsResponse, CreateOnePayPaymentRequest>(
          'payment.onepay.create',
          data,
        ),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to create OnePay payment: ${(error as Error).message}`);
      throw error;
    }
  }

  /**
   * Verify OnePay payment callback
   * Pattern: payment.onepay.verify
   */
  async verifyOnePayPayment(data: VerifyOnePayPaymentRequest): Promise<VerifyOnePayPaymentNatsResponse> {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send<VerifyOnePayPaymentNatsResponse, VerifyOnePayPaymentRequest>(
          'payment.onepay.verify',
          data,
        ),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to verify OnePay payment: ${(error as Error).message}`);
      throw error;
    }
  }

  /**
   * Query OnePay payment status
   * Pattern: payment.onepay.query
   */
  async queryOnePayPayment(data: QueryOnePayPaymentRequest): Promise<QueryOnePayPaymentNatsResponse> {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send<QueryOnePayPaymentNatsResponse, QueryOnePayPaymentRequest>(
          'payment.onepay.query',
          data,
        ),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to query OnePay payment: ${(error as Error).message}`);
      throw error;
    }
  }

  /**
   * Refund OnePay payment
   * Pattern: payment.onepay.refund
   */
  async refundOnePayPayment(data: RefundOnePayPaymentRequest): Promise<RefundOnePayPaymentNatsResponse> {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send<RefundOnePayPaymentNatsResponse, RefundOnePayPaymentRequest>(
          'payment.onepay.refund',
          data,
        ),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to refund OnePay payment: ${(error as Error).message}`);
      throw error;
    }
  }

  /**
   * Get payment status by ID (for polling during webhook verification)
   * Pattern: payment.onepay.paymentStatus
   */
  async getPaymentStatus(data: GetOnePayPaymentStatusNatsRequest): Promise<GetOnePayPaymentStatusNatsResponse> {
    try {
      const result = await firstValueFrom(
        this.paymentClient.send<GetOnePayPaymentStatusNatsResponse, GetOnePayPaymentStatusNatsRequest>(
          'payment.onepay.paymentStatus',
          data,
        ),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to get payment status: ${(error as Error).message}`);
      throw error;
    }
  }

  /**
   * Get OnePay configuration for a tenant/hotel
   * Pattern: onepay.config
   */
  async getOnePayConfig(tenantId: string, hotelId: string): Promise<GetOnePayConfigNatsResponse> {
    try {
      const payload: GetOnePayConfigNatsRequest = { tenantId, hotelId };
      const result = await firstValueFrom(
        this.paymentClient.send<GetOnePayConfigNatsResponse, GetOnePayConfigNatsRequest>(
          'onepay.config',
          payload
        ),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to get OnePay config: ${(error as Error).message}`);
      throw error;
    }
  }

  // ============================================================================
  // End OnePay Payment Methods
  // ============================================================================

  // ============================================================================
  // Cashier Shift Methods
  // ============================================================================

  async openCashierShift(data: OpenCashierShiftNatsRequest): Promise<OpenCashierShiftNatsResponse> {
    try {
      return await firstValueFrom(
        this.paymentClient.send<OpenCashierShiftNatsResponse, OpenCashierShiftNatsRequest>(
          'cashier-shift.open', data,
        ),
      );
    } catch (error) {
      this.logger.error(`Failed to open cashier shift: ${(error as Error).message}`);
      throw error;
    }
  }

  async closeCashierShift(data: CloseCashierShiftNatsRequest): Promise<CloseCashierShiftNatsResponse> {
    try {
      return await firstValueFrom(
        this.paymentClient.send<CloseCashierShiftNatsResponse, CloseCashierShiftNatsRequest>(
          'cashier-shift.close', data,
        ),
      );
    } catch (error) {
      this.logger.error(`Failed to close cashier shift: ${(error as Error).message}`);
      throw error;
    }
  }

  async forceCloseCashierShift(data: ForceCloseCashierShiftNatsRequest): Promise<ForceCloseCashierShiftNatsResponse> {
    try {
      return await firstValueFrom(
        this.paymentClient.send<ForceCloseCashierShiftNatsResponse, ForceCloseCashierShiftNatsRequest>(
          'cashier-shift.force-close', data,
        ),
      );
    } catch (error) {
      this.logger.error(`Failed to force-close cashier shift: ${(error as Error).message}`);
      throw error;
    }
  }

  async findCashierShifts(data: FindCashierShiftsNatsRequest): Promise<FindCashierShiftsNatsResponse> {
    try {
      return await firstValueFrom(
        this.paymentClient.send<FindCashierShiftsNatsResponse, FindCashierShiftsNatsRequest>(
          'cashier-shift.find', data,
        ),
      );
    } catch (error) {
      this.logger.error(`Failed to find cashier shifts: ${(error as Error).message}`);
      throw error;
    }
  }

  async getCashierShiftById(data: GetCashierShiftNatsRequest): Promise<GetCashierShiftNatsResponse> {
    try {
      return await firstValueFrom(
        this.paymentClient.send<GetCashierShiftNatsResponse, GetCashierShiftNatsRequest>(
          'cashier-shift.findById', data,
        ),
      );
    } catch (error) {
      this.logger.error(`Failed to get cashier shift: ${(error as Error).message}`);
      throw error;
    }
  }

  async getActiveCashierShift(data: GetActiveCashierShiftNatsRequest): Promise<GetActiveCashierShiftNatsResponse> {
    try {
      return await firstValueFrom(
        this.paymentClient.send<GetActiveCashierShiftNatsResponse, GetActiveCashierShiftNatsRequest>(
          'cashier-shift.findActive', data,
        ),
      );
    } catch (error) {
      this.logger.error(`Failed to get active cashier shift: ${(error as Error).message}`);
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
