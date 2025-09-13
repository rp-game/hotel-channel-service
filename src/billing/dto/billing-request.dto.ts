import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsUUID, IsOptional, IsEnum, IsNumber, IsArray, IsBoolean, IsDateString, IsEmail, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateBillingSubscriptionDto {
  @ApiProperty({ description: 'Tenant ID' })
  @IsUUID()
  tenantId: string;

  @ApiProperty({ description: 'Plan ID' })
  @IsUUID()
  planId: string;

  @ApiProperty({ description: 'Subscription status', enum: ['active', 'cancelled', 'suspended', 'expired'] })
  @IsEnum(['active', 'cancelled', 'suspended', 'expired'])
  status: 'active' | 'cancelled' | 'suspended' | 'expired';

  @ApiProperty({ description: 'Start date' })
  @IsDateString()
  startDate: string;

  @ApiPropertyOptional({ description: 'End date' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiProperty({ description: 'Auto renew subscription' })
  @IsBoolean()
  autoRenew: boolean;

  @ApiProperty({ description: 'Current period start' })
  @IsDateString()
  currentPeriodStart: string;

  @ApiProperty({ description: 'Current period end' })
  @IsDateString()
  currentPeriodEnd: string;

  @ApiPropertyOptional({ description: 'Trial end date' })
  @IsOptional()
  @IsDateString()
  trialEnd?: string;
}

export class UpdateBillingSubscriptionDto {
  @ApiPropertyOptional({ description: 'Plan ID' })
  @IsOptional()
  @IsUUID()
  planId?: string;

  @ApiPropertyOptional({ description: 'Subscription status' })
  @IsOptional()
  @IsEnum(['active', 'cancelled', 'suspended', 'expired'])
  status?: 'active' | 'cancelled' | 'suspended' | 'expired';

  @ApiPropertyOptional({ description: 'Auto renew setting' })
  @IsOptional()
  @IsBoolean()
  autoRenew?: boolean;

  @ApiPropertyOptional({ description: 'End date' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Current period start' })
  @IsOptional()
  @IsDateString()
  currentPeriodStart?: string;

  @ApiPropertyOptional({ description: 'Current period end' })
  @IsOptional()
  @IsDateString()
  currentPeriodEnd?: string;

  @ApiPropertyOptional({ description: 'Trial end date' })
  @IsOptional()
  @IsDateString()
  trialEnd?: string;
}

export class ChangePlanDto {
  @ApiProperty({ description: 'New plan ID' })
  @IsUUID()
  planId: string;

  @ApiPropertyOptional({ description: 'Effective date for plan change' })
  @IsOptional()
  @IsDateString()
  effectiveDate?: string;
}

export class CancelSubscriptionDto {
  @ApiPropertyOptional({ description: 'Reason for cancellation' })
  @IsOptional()
  @IsString()
  reason?: string;

  @ApiPropertyOptional({ description: 'When to cancel subscription' })
  @IsOptional()
  @IsDateString()
  cancelAt?: string;

  @ApiPropertyOptional({ description: 'Refund amount' })
  @IsOptional()
  @IsNumber()
  refundAmount?: number;
}

export class TrackUsageDto {
  @ApiProperty({ description: 'Subscription ID' })
  @IsUUID()
  subscriptionId: string;

  @ApiProperty({ description: 'Metric name' })
  @IsString()
  metricName: string;

  @ApiProperty({ description: 'Usage quantity' })
  @IsNumber()
  quantity: number;

  @ApiProperty({ description: 'Usage timestamp' })
  @IsDateString()
  timestamp: string;

  @ApiProperty({ description: 'Period start' })
  @IsDateString()
  periodStart: string;

  @ApiProperty({ description: 'Period end' })
  @IsDateString()
  periodEnd: string;
}

export class CreatePaymentMethodDto {
  @ApiProperty({ description: 'Tenant ID' })
  @IsUUID()
  tenantId: string;

  @ApiProperty({ description: 'Payment method type', enum: ['card', 'bank_account'] })
  @IsEnum(['card', 'bank_account'])
  type: 'card' | 'bank_account';

  @ApiPropertyOptional({ description: 'Last 4 digits' })
  @IsOptional()
  @IsString()
  last4?: string;

  @ApiPropertyOptional({ description: 'Card brand' })
  @IsOptional()
  @IsString()
  brand?: string;

  @ApiPropertyOptional({ description: 'Expiry month' })
  @IsOptional()
  @IsNumber()
  expiryMonth?: number;

  @ApiPropertyOptional({ description: 'Expiry year' })
  @IsOptional()
  @IsNumber()
  expiryYear?: number;

  @ApiProperty({ description: 'Is default payment method' })
  @IsBoolean()
  isDefault: boolean;
}

export class CreateBillingInvoiceDto {
  @ApiProperty({ description: 'Tenant ID' })
  @IsUUID()
  tenantId: string;

  @ApiProperty({ description: 'Invoice amount' })
  @IsNumber()
  amount: number;

  @ApiProperty({ description: 'Currency code' })
  @IsString()
  currency: string;

  @ApiProperty({ description: 'Invoice status', enum: ['draft', 'open', 'paid', 'void', 'uncollectible'] })
  @IsEnum(['draft', 'open', 'paid', 'void', 'uncollectible'])
  status: 'draft' | 'open' | 'paid' | 'void' | 'uncollectible';

  @ApiProperty({ description: 'Due date' })
  @IsDateString()
  dueDate: string;

  @ApiPropertyOptional({ description: 'Paid at timestamp' })
  @IsOptional()
  @IsDateString()
  paidAt?: string;

  @ApiProperty({ description: 'Invoice items', type: 'array' })
  @IsArray()
  items: {
    id: string;
    description: string;
    quantity: number;
    unitPrice: number;
    amount: number;
  }[];
}

export class PayInvoiceDto {
  @ApiProperty({ description: 'Payment method ID' })
  @IsUUID()
  paymentMethodId: string;

  @ApiPropertyOptional({ description: 'Amount to pay' })
  @IsOptional()
  @IsNumber()
  amount?: number;
}