import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class PaymentBaseResponseDto {
  @ApiProperty({ description: 'Response status' })
  status: string;

  @ApiProperty({ description: 'Response message' })
  message: string;
}

export class PaymentInvoiceDto {
  @ApiProperty({ description: 'Invoice ID' })
  id: string;

  @ApiProperty({ description: 'Invoice number' })
  invoiceNumber: string;

  @ApiProperty({ description: 'Booking ID' })
  bookingId: string;

  @ApiProperty({ description: 'Guest ID' })
  guestId: string;

  @ApiProperty({ description: 'Guest name' })
  guestName: string;

  @ApiProperty({ description: 'Total amount' })
  totalAmount: number;

  @ApiProperty({ description: 'Paid amount' })
  paidAmount: number;

  @ApiProperty({ description: 'Outstanding amount' })
  outstandingAmount: number;

  @ApiProperty({ description: 'Currency' })
  currency: string;

  @ApiProperty({ description: 'Invoice status' })
  status: 'DRAFT' | 'SENT' | 'PAID' | 'PARTIALLY_PAID' | 'OVERDUE' | 'CANCELLED';

  @ApiProperty({ description: 'Due date' })
  dueDate: string;

  @ApiProperty({ description: 'Created date' })
  createdAt: string;

  @ApiProperty({ description: 'Invoice items' })
  items: Array<{
    id: string;
    description: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
  }>;
}

export class CreatePaymentInvoiceResponseDto extends PaymentBaseResponseDto {
  @ApiProperty({ type: PaymentInvoiceDto, description: 'Created invoice data' })
  data: PaymentInvoiceDto;
}

export class PaymentInvoiceListResponseDto extends PaymentBaseResponseDto {
  @ApiProperty({ type: [PaymentInvoiceDto], description: 'List of invoices' })
  data: PaymentInvoiceDto[];

  @ApiProperty({ description: 'Total count' })
  totalCount: number;

  @ApiProperty({ description: 'Current page' })
  currentPage: number;

  @ApiProperty({ description: 'Items per page' })
  limit: number;
}

export class PaymentInvoiceDetailsResponseDto extends PaymentBaseResponseDto {
  @ApiProperty({ type: PaymentInvoiceDto, description: 'Invoice details' })
  data: PaymentInvoiceDto;
}

export class SendInvoiceResponseDto extends PaymentBaseResponseDto {
  @ApiProperty({ description: 'Invoice sent confirmation' })
  data: {
    invoiceId: string;
    sentTo: string;
    sentAt: string;
    deliveryMethod: 'EMAIL' | 'SMS' | 'PRINT';
  };
}

export class PaymentTransactionDto {
  @ApiProperty({ description: 'Transaction ID' })
  id: string;

  @ApiProperty({ description: 'Invoice ID' })
  invoiceId: string;

  @ApiProperty({ description: 'Amount' })
  amount: number;

  @ApiProperty({ description: 'Currency' })
  currency: string;

  @ApiProperty({ description: 'Payment method' })
  paymentMethod: 'CASH' | 'CARD' | 'BANK_TRANSFER' | 'DIGITAL_WALLET' | 'CRYPTO';

  @ApiProperty({ description: 'Transaction status' })
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'CANCELLED' | 'REFUNDED';

  @ApiProperty({ description: 'Gateway reference' })
  gatewayReference?: string;

  @ApiProperty({ description: 'Processing fee' })
  processingFee: number;

  @ApiProperty({ description: 'Net amount' })
  netAmount: number;

  @ApiProperty({ description: 'Transaction date' })
  transactionDate: string;

  @ApiProperty({ description: 'Created date' })
  createdAt: string;
}

export class PaymentTransactionListResponseDtoWrapped extends PaymentBaseResponseDto {
  @ApiProperty({ type: [PaymentTransactionDto], description: 'List of transactions' })
  data: PaymentTransactionDto[];

  @ApiProperty({ description: 'Total count' })
  totalCount: number;

  @ApiProperty({ description: 'Current page' })
  currentPage: number;

  @ApiProperty({ description: 'Items per page' })
  limit: number;
}

export class PaymentTransactionListResponseDto {
  @ApiProperty({ type: [PaymentTransactionDto], description: 'List of transactions' })
  data: PaymentTransactionDto[];

  @ApiProperty({ description: 'Total count' })
  totalCount: number;

  @ApiProperty({ description: 'Current page' })
  currentPage: number;

  @ApiProperty({ description: 'Items per page' })
  limit: number;
}

export class RetryTransactionDataDto {
  @ApiProperty({ description: 'Transaction ID' })
  transactionId: string;

  @ApiProperty({ description: 'Retry attempt number' })
  retryAttempt: number;

  @ApiProperty({ description: 'Retry status' })
  status: 'RETRY_INITIATED' | 'RETRY_SUCCESSFUL' | 'RETRY_FAILED';

  @ApiPropertyOptional({ description: 'New transaction ID if retry created new transaction' })
  newTransactionId?: string;
}

export class RetryTransactionResponseDtoWrapped extends PaymentBaseResponseDto {
  @ApiProperty({ type: RetryTransactionDataDto, description: 'Transaction retry result' })
  data: RetryTransactionDataDto;
}

export class RetryTransactionResponseDto {
  @ApiProperty({ description: 'Transaction ID' })
  transactionId: string;

  @ApiProperty({ description: 'Retry attempt number' })
  retryAttempt: number;

  @ApiProperty({ description: 'Retry status' })
  status: 'RETRY_INITIATED' | 'RETRY_SUCCESSFUL' | 'RETRY_FAILED';

  @ApiPropertyOptional({ description: 'New transaction ID if retry created new transaction' })
  newTransactionId?: string;
}

export class ProcessRefundDataDto {
  @ApiProperty({ description: 'Refund ID' })
  refundId: string;

  @ApiProperty({ description: 'Original transaction ID' })
  originalTransactionId: string;

  @ApiProperty({ description: 'Refund amount' })
  refundAmount: number;

  @ApiProperty({ description: 'Currency' })
  currency: string;

  @ApiProperty({ description: 'Refund status' })
  refundStatus: 'INITIATED' | 'PROCESSING' | 'COMPLETED' | 'FAILED';

  @ApiProperty({ description: 'Refund date' })
  refundDate: string;

  @ApiProperty({ description: 'Estimated completion date' })
  estimatedCompletionDate: string;
}

export class ProcessRefundResponseDtoWrapped extends PaymentBaseResponseDto {
  @ApiProperty({ type: ProcessRefundDataDto, description: 'Refund processing result' })
  data: ProcessRefundDataDto;
}

export class ProcessRefundResponseDto {
  @ApiProperty({ description: 'Refund ID' })
  refundId: string;

  @ApiProperty({ description: 'Original transaction ID' })
  originalTransactionId: string;

  @ApiProperty({ description: 'Refund amount' })
  refundAmount: number;

  @ApiProperty({ description: 'Currency' })
  currency: string;

  @ApiProperty({ description: 'Refund status' })
  refundStatus: 'INITIATED' | 'PROCESSING' | 'COMPLETED' | 'FAILED';

  @ApiProperty({ description: 'Refund date' })
  refundDate: string;

  @ApiProperty({ description: 'Estimated completion date' })
  estimatedCompletionDate: string;
}

export class UpdateInvoiceStatusResponseDto extends PaymentBaseResponseDto {
  @ApiProperty({ description: 'Invoice status update result' })
  data: {
    invoiceId: string;
    previousStatus: string;
    newStatus: string;
    updatedAt: string;
  };
}

export class PaymentMethodBreakdownDto {
  @ApiProperty({ description: 'Payment method' })
  method: string;

  @ApiProperty({ description: 'Transaction count' })
  count: number;

  @ApiProperty({ description: 'Total amount' })
  amount: number;

  @ApiProperty({ description: 'Percentage of total' })
  percentage: number;
}

export class DailyPaymentStatsDto {
  @ApiProperty({ description: 'Date' })
  date: string;

  @ApiProperty({ description: 'Number of transactions' })
  transactions: number;

  @ApiProperty({ description: 'Daily revenue' })
  revenue: number;

  @ApiProperty({ description: 'Success rate' })
  successRate: number;
}

export class PaymentStatsDataDto {
  @ApiProperty({ description: 'Total revenue' })
  totalRevenue: number;

  @ApiProperty({ description: 'Total transactions' })
  totalTransactions: number;

  @ApiProperty({ description: 'Successful transactions' })
  successfulTransactions: number;

  @ApiProperty({ description: 'Failed transactions' })
  failedTransactions: number;

  @ApiProperty({ description: 'Average transaction amount' })
  averageTransactionAmount: number;

  @ApiProperty({ description: 'Success rate percentage' })
  successRate: number;

  @ApiProperty({ description: 'Total refunds' })
  totalRefunds: number;

  @ApiProperty({ description: 'Refund rate percentage' })
  refundRate: number;

  @ApiProperty({ type: [PaymentMethodBreakdownDto], description: 'Payment method breakdown' })
  paymentMethodBreakdown: PaymentMethodBreakdownDto[];

  @ApiProperty({ type: [DailyPaymentStatsDto], description: 'Daily statistics' })
  dailyStats: DailyPaymentStatsDto[];
}

export class PaymentStatsResponseDtoWrapped extends PaymentBaseResponseDto {
  @ApiProperty({ type: PaymentStatsDataDto, description: 'Payment statistics' })
  data: PaymentStatsDataDto;
}

export class PaymentStatsResponseDto {
  @ApiProperty({ description: 'Total revenue' })
  totalRevenue: number;

  @ApiProperty({ description: 'Total transactions' })
  totalTransactions: number;

  @ApiProperty({ description: 'Successful transactions' })
  successfulTransactions: number;

  @ApiProperty({ description: 'Failed transactions' })
  failedTransactions: number;

  @ApiProperty({ description: 'Average transaction amount' })
  averageTransactionAmount: number;

  @ApiProperty({ description: 'Success rate percentage' })
  successRate: number;

  @ApiProperty({ description: 'Total refunds' })
  totalRefunds: number;

  @ApiProperty({ description: 'Refund rate percentage' })
  refundRate: number;

  @ApiProperty({ type: [PaymentMethodBreakdownDto], description: 'Payment method breakdown' })
  paymentMethodBreakdown: PaymentMethodBreakdownDto[];

  @ApiProperty({ type: [DailyPaymentStatsDto], description: 'Daily statistics' })
  dailyStats: DailyPaymentStatsDto[];
}

export class PaymentGatewayDto {
  @ApiProperty({ description: 'Gateway ID' })
  id: string;

  @ApiProperty({ description: 'Gateway name' })
  name: string;

  @ApiProperty({ description: 'Gateway type' })
  type: string;

  @ApiProperty({ description: 'Is active' })
  isActive: boolean;

  @ApiProperty({ description: 'Supported currencies' })
  supportedCurrencies: string[];

  @ApiProperty({ description: 'Processing fee' })
  processingFee: number;

  @ApiProperty({ description: 'Configuration' })
  configuration: Record<string, any>;
}

export class PaymentGatewayListResponseDtoWrapped extends PaymentBaseResponseDto {
  @ApiProperty({ type: [PaymentGatewayDto], description: 'List of payment gateways' })
  data: PaymentGatewayDto[];
}

export class PaymentGatewayListResponseDto {
  @ApiProperty({ type: [PaymentGatewayDto], description: 'List of payment gateways' })
  data: PaymentGatewayDto[];
}

export class UpdateGatewayResponseDto extends PaymentBaseResponseDto {
  @ApiProperty({ type: PaymentGatewayDto, description: 'Updated gateway data' })
  data: PaymentGatewayDto;
}

export class TestGatewayResponseDto extends PaymentBaseResponseDto {
  @ApiProperty({ description: 'Gateway test result' })
  data: {
    gatewayId: string;
    testResult: 'SUCCESS' | 'FAILURE';
    responseTime: number;
    errorMessage?: string;
    testedAt: string;
    connectionStatus: 'CONNECTED' | 'DISCONNECTED';
  };
}

export class PaymentSettingsResponseDto {
  @ApiProperty({ description: 'Auto-charge enabled' })
  autoChargeEnabled: boolean;

  @ApiProperty({ description: 'Default payment method' })
  defaultPaymentMethod: string;

  @ApiProperty({ description: 'Invoice due days' })
  invoiceDueDays: number;

  @ApiProperty({ description: 'Late fee rate' })
  lateFeeRate: number;

  @ApiProperty({ description: 'Currency' })
  currency: string;

  @ApiProperty({ description: 'Tax rate' })
  taxRate: number;

  @ApiProperty({ description: 'Allowed payment methods' })
  allowedPaymentMethods: string[];
}

export class GetPaymentSettingsResponseDto extends PaymentBaseResponseDto {
  @ApiProperty({ type: PaymentSettingsResponseDto, description: 'Payment settings' })
  data: PaymentSettingsResponseDto;
}

export class UpdateSettingsResponseDto extends PaymentBaseResponseDto {
  @ApiProperty({ type: PaymentSettingsResponseDto, description: 'Updated payment settings' })
  data: PaymentSettingsResponseDto;
}

export class CreateManualInvoiceResponseDto extends PaymentBaseResponseDto {
  @ApiProperty({ type: PaymentInvoiceDto, description: 'Created manual invoice data' })
  data: PaymentInvoiceDto;
}

// Offline Payment Response DTOs
export enum OfflinePaymentStatus {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  REJECTED = 'REJECTED',
}

export class OfflinePaymentDto {
  @ApiProperty({ description: 'Offline payment ID' })
  id: string;

  @ApiProperty({ description: 'Payment ID' })
  paymentId: string;

  @ApiProperty({ description: 'Booking ID' })
  bookingId: string;

  @ApiProperty({ description: 'Payment method', enum: ['CASH', 'BANK_TRANSFER'] })
  method: string;

  @ApiProperty({ description: 'Payment amount' })
  amount: number;

  @ApiProperty({ description: 'Currency code' })
  currency: string;

  @ApiProperty({ description: 'Payment status', enum: OfflinePaymentStatus })
  status: OfflinePaymentStatus;

  @ApiPropertyOptional({ description: 'Bank transaction reference' })
  referenceNumber?: string;

  @ApiPropertyOptional({ description: 'Receipt number' })
  receiptNumber?: string;

  @ApiPropertyOptional({ description: 'Date received' })
  receivedAt?: string;

  @ApiPropertyOptional({ description: 'Received by user ID' })
  receivedBy?: string;

  @ApiPropertyOptional({ description: 'Date confirmed' })
  confirmedAt?: string;

  @ApiPropertyOptional({ description: 'Confirmed by user ID' })
  confirmedBy?: string;

  @ApiPropertyOptional({ description: 'Notes' })
  notes?: string;

  @ApiProperty({ description: 'Created date' })
  createdAt: string;

  @ApiProperty({ description: 'Updated date' })
  updatedAt: string;
}

export class OfflinePaymentResponseDto extends PaymentBaseResponseDto {
  @ApiProperty({ type: OfflinePaymentDto, description: 'Offline payment data' })
  data: OfflinePaymentDto;
}

export class OfflinePaymentListResponseDto extends PaymentBaseResponseDto {
  @ApiProperty({ type: [OfflinePaymentDto], description: 'List of offline payments' })
  data: OfflinePaymentDto[];
}