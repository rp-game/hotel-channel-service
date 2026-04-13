import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsUUID, IsString, IsNumber, IsOptional, IsEnum, IsBoolean, IsObject, IsArray, IsDateString, Min } from 'class-validator';

export class CreatePaymentInvoiceDto {
  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Hotel ID' })
  @IsOptional()
  @IsUUID()
  hotelId?: string;

  @ApiPropertyOptional({ description: 'Booking ID' })
  @IsOptional()
  @IsUUID()
  bookingId?: string;

  @ApiPropertyOptional({ description: 'Customer ID' })
  @IsOptional()
  @IsUUID()
  customerId?: string;

  @ApiProperty({ description: 'Invoice number' })
  @IsString()
  invoiceNumber: string;

  @ApiProperty({ description: 'Invoice amount' })
  @IsNumber()
  @Min(0)
  amount: number;

  @ApiProperty({ description: 'Currency code' })
  @IsString()
  currency: string;

  @ApiProperty({ description: 'Invoice status', enum: ['draft', 'sent', 'paid', 'overdue', 'cancelled'] })
  @IsEnum(['draft', 'sent', 'paid', 'overdue', 'cancelled'])
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';

  @ApiProperty({ description: 'Due date' })
  @IsDateString()
  dueDate: string;

  @ApiPropertyOptional({ description: 'Paid date' })
  @IsOptional()
  @IsDateString()
  paidAt?: string;

  @ApiProperty({ description: 'Invoice items' })
  @IsArray()
  items: {
    description: string;
    quantity: number;
    unitPrice: number;
    amount: number;
  }[];
}

export class CreateManualInvoiceDto {
  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Hotel ID' })
  @IsOptional()
  @IsUUID()
  hotelId?: string;

  @ApiPropertyOptional({ description: 'Customer ID' })
  @IsOptional()
  @IsUUID()
  customerId?: string;

  @ApiProperty({ description: 'Invoice number' })
  @IsString()
  invoiceNumber: string;

  @ApiProperty({ description: 'Invoice amount' })
  @IsNumber()
  @Min(0)
  amount: number;

  @ApiProperty({ description: 'Currency code' })
  @IsString()
  currency: string;

  @ApiProperty({ description: 'Invoice status', enum: ['draft', 'sent', 'paid', 'overdue', 'cancelled'] })
  @IsEnum(['draft', 'sent', 'paid', 'overdue', 'cancelled'])
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';

  @ApiProperty({ description: 'Due date' })
  @IsDateString()
  dueDate: string;

  @ApiPropertyOptional({ description: 'Paid date' })
  @IsOptional()
  @IsDateString()
  paidAt?: string;

  @ApiProperty({ description: 'Invoice items' })
  @IsArray()
  items: {
    description: string;
    quantity: number;
    unitPrice: number;
    amount: number;
  }[];
}

export class UpdateGatewayDto {
  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Hotel ID' })
  @IsOptional()
  @IsUUID()
  hotelId?: string;

  @ApiProperty({ description: 'Gateway name' })
  @IsString()
  name: string;

  @ApiProperty({ description: 'Gateway type', enum: ['stripe', 'paypal', 'square', 'braintree', 'onepay', 'vnpay'] })
  @IsEnum(['stripe', 'paypal', 'square', 'braintree', 'onepay', 'vnpay'])
  type: string;

  @ApiPropertyOptional({ description: 'Merchant ID (database column)' })
  @IsOptional()
  @IsString()
  merchantId?: string;

  @ApiPropertyOptional({ description: 'API Key / Access Code (database column)' })
  @IsOptional()
  @IsString()
  apiKey?: string;

  @ApiPropertyOptional({ description: 'Secret Key (database column)' })
  @IsOptional()
  @IsString()
  secretKey?: string;

  @ApiProperty({ description: 'Gateway configuration' })
  @IsObject()
  configuration: {
    apiKey?: string;
    secretKey?: string;
    publicKey?: string;
    merchantId?: string;
    environment?: 'sandbox' | 'production';
    webhookUrl?: string;
    [key: string]: any;
  };

  @ApiPropertyOptional({ description: 'Gateway status' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'Gateway priority order' })
  @IsOptional()
  @IsNumber()
  @Min(1)
  priority?: number;

  @ApiPropertyOptional({ description: 'Supported currencies' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  supportedCurrencies?: string[];

  @ApiPropertyOptional({ description: 'Fee configuration' })
  @IsOptional()
  @IsObject()
  feeConfiguration?: {
    fixedFee?: number;
    percentageFee?: number;
    minimumFee?: number;
    maximumFee?: number;
  };
}

export class PaymentSettingsRequestDto {
  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiProperty({ description: 'Default currency' })
  @IsString()
  defaultCurrency: string;

  @ApiPropertyOptional({ description: 'Auto payment processing enabled' })
  @IsOptional()
  @IsBoolean()
  autoProcessPayments?: boolean;

  @ApiPropertyOptional({ description: 'Payment retry settings' })
  @IsOptional()
  @IsObject()
  retrySettings?: {
    maxRetries: number;
    retryIntervalHours: number;
    exponentialBackoff: boolean;
  };

  @ApiPropertyOptional({ description: 'Notification settings' })
  @IsOptional()
  @IsObject()
  notificationSettings?: {
    sendPaymentConfirmation: boolean;
    sendPaymentFailure: boolean;
    sendInvoiceReminders: boolean;
    reminderDaysBefore: number[];
  };

  @ApiPropertyOptional({ description: 'Payment terms in days' })
  @IsOptional()
  @IsNumber()
  @Min(1)
  paymentTermsDays?: number;

  @ApiPropertyOptional({ description: 'Late payment fee percentage' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  latePaymentFeePercentage?: number;

  @ApiPropertyOptional({ description: 'Minimum payment amount' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  minimumPaymentAmount?: number;
}

// Offline Payment DTOs
export enum OfflinePaymentMethod {
  CASH = 'CASH',
  BANK_TRANSFER = 'BANK_TRANSFER',
}

export class CreateOfflinePaymentDto {
  @ApiPropertyOptional({ description: 'Payment ID (optional - will be created if not provided)' })
  @IsOptional()
  @IsUUID()
  paymentId?: string;

  @ApiProperty({ description: 'Booking ID' })
  @IsUUID()
  bookingId: string;

  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Hotel ID' })
  @IsOptional()
  @IsUUID()
  hotelId?: string;

  @ApiProperty({ description: 'Payment method', enum: OfflinePaymentMethod })
  @IsEnum(OfflinePaymentMethod)
  method: OfflinePaymentMethod;

  @ApiProperty({ description: 'Payment amount' })
  @IsNumber()
  @Min(0.01)
  amount: number;

  @ApiProperty({ description: 'Currency code' })
  @IsString()
  currency: string;

  @ApiPropertyOptional({ description: 'Bank transaction reference number (for BANK_TRANSFER)' })
  @IsOptional()
  @IsString()
  referenceNumber?: string;

  @ApiPropertyOptional({ description: 'Receipt number' })
  @IsOptional()
  @IsString()
  receiptNumber?: string;

  @ApiPropertyOptional({ description: 'Additional notes' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ description: 'Staff ID who recorded the payment' })
  @IsOptional()
  @IsUUID()
  receivedBy?: string;

  @ApiPropertyOptional({ description: 'Original amount in foreign currency (e.g. 100 for 100 USD). When provided, backend calculates amount = round(originalAmount × exchangeRate).' })
  @IsOptional()
  @IsNumber()
  @Min(0.01)
  originalAmount?: number;

  @ApiPropertyOptional({ description: 'Original currency code (e.g. USD, EUR). Must be accompanied by exchangeRate.' })
  @IsOptional()
  @IsString()
  originalCurrency?: string;

  @ApiPropertyOptional({ description: 'Exchange rate from originalCurrency to VND (e.g. 25000 for 1 USD = 25000 VND). Required when originalCurrency is provided.' })
  @IsOptional()
  @IsNumber()
  @Min(0.000001)
  exchangeRate?: number;

  @ApiPropertyOptional({ description: 'Rounding unit for the converted VND amount (e.g. 1 for VND, 0.01 for USD). Defaults to 1.' })
  @IsOptional()
  @IsNumber()
  @Min(0.000001)
  rounding?: number;
}

export class RefundTransactionDto {
  @ApiProperty({ description: 'Refund amount' })
  @IsString()
  amount: string;

  @ApiProperty({ description: 'Reason for refund' })
  @IsString()
  reason: string;
}

// Cashier Shift DTOs → imported from @hotel/contracts/payment