import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsEnum, IsDateString, IsNumber, IsUUID, IsBoolean } from 'class-validator';
import { Type } from 'class-transformer';

export class BasePaymentQueryDto {
  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Hotel ID' })
  @IsOptional()
  @IsUUID()
  hotelId?: string;
}

export class GetInvoicesQueryDto extends BasePaymentQueryDto {
  @ApiPropertyOptional({ description: 'Filter by invoice status' })
  @IsOptional()
  @IsEnum(['PENDING', 'PAID', 'CANCELLED', 'OVERDUE'])
  status?: string;

  @ApiPropertyOptional({ description: 'Start date for filtering' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for filtering' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Filter by booking ID' })
  @IsOptional()
  @IsUUID()
  bookingId?: string;

  @ApiPropertyOptional({ description: 'Page number for pagination', minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  page?: number;

  @ApiPropertyOptional({ description: 'Items per page', minimum: 1, maximum: 100, default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  limit?: number;
}

export class GetInvoiceQueryDto extends BasePaymentQueryDto {}

export class SendInvoiceQueryDto extends BasePaymentQueryDto {
  @ApiPropertyOptional({ description: 'Email address to send to' })
  @IsOptional()
  @IsString()
  email?: string;
}

export class DownloadInvoicePdfQueryDto extends BasePaymentQueryDto {}

export class GetInvoiceItemsQueryDto extends BasePaymentQueryDto {}

export class GetTransactionsQueryDto extends BasePaymentQueryDto {
  @ApiPropertyOptional({ description: 'Filter by transaction type' })
  @IsOptional()
  @IsEnum(['PAYMENT', 'REFUND', 'ADJUSTMENT'])
  type?: string;

  @ApiPropertyOptional({ description: 'Filter by payment method' })
  @IsOptional()
  @IsEnum(['CASH', 'CREDIT_CARD', 'BANK_TRANSFER', 'ONLINE'])
  paymentMethod?: string;

  @ApiPropertyOptional({ description: 'Start date for filtering' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for filtering' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Filter by booking ID' })
  @IsOptional()
  @IsUUID()
  bookingId?: string;

  @ApiPropertyOptional({ description: 'Page number for pagination', minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  page?: number;

  @ApiPropertyOptional({ description: 'Items per page', minimum: 1, maximum: 100, default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  limit?: number;
}

export class GetTransactionQueryDto extends BasePaymentQueryDto {}

export class DownloadTransactionReceiptQueryDto extends BasePaymentQueryDto {}

export class GetPaymentStatsQueryDto extends BasePaymentQueryDto {
  @ApiPropertyOptional({ description: 'Start date for statistics period' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for statistics period' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Group by period', enum: ['day', 'week', 'month', 'year'] })
  @IsOptional()
  @IsEnum(['day', 'week', 'month', 'year'])
  groupBy?: string;
}

export class GetPaymentGatewaysQueryDto extends BasePaymentQueryDto {
  @ApiPropertyOptional({ description: 'Filter by gateway type' })
  @IsOptional()
  @IsEnum(['STRIPE', 'PAYPAL', 'VNPAY', 'MOMO', 'ZALOPAY'])
  type?: string;

  @ApiPropertyOptional({ description: 'Filter by active status' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class GetHotelPaymentGatewaysQueryDto extends BasePaymentQueryDto {
  @ApiPropertyOptional({ description: 'Filter by gateway type' })
  @IsOptional()
  @IsEnum(['STRIPE', 'PAYPAL', 'VNPAY', 'MOMO', 'ZALOPAY'])
  type?: string;

  @ApiPropertyOptional({ description: 'Filter by active status' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class GetChainPaymentGatewaysQueryDto extends BasePaymentQueryDto {
  @ApiPropertyOptional({ description: 'Chain ID' })
  @IsOptional()
  @IsUUID()
  chainId?: string;

  @ApiPropertyOptional({ description: 'Filter by gateway type' })
  @IsOptional()
  @IsEnum(['STRIPE', 'PAYPAL', 'VNPAY', 'MOMO', 'ZALOPAY'])
  type?: string;

  @ApiPropertyOptional({ description: 'Filter by active status' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class GetPaymentSettingsQueryDto extends BasePaymentQueryDto {}

// Offline Payment Query DTOs
export class GetOfflinePaymentsQueryDto extends BasePaymentQueryDto {
  @ApiPropertyOptional({ description: 'Filter by booking ID' })
  @IsOptional()
  @IsUUID()
  bookingId?: string;

  @ApiPropertyOptional({ description: 'Filter by payment status' })
  @IsOptional()
  @IsEnum(['PENDING', 'CONFIRMED', 'REJECTED'])
  status?: string;
}

export class GetOfflinePaymentQueryDto extends BasePaymentQueryDto {}