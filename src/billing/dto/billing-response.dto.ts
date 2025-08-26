import { ApiProperty } from '@nestjs/swagger';

export class BillingBaseResponseDto {
  @ApiProperty({ description: 'Response status' })
  status: string;

  @ApiProperty({ description: 'Response message' })
  message: string;
}

export class SubscriptionDto {
  @ApiProperty({ description: 'Subscription ID' })
  id: string;

  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Plan ID' })
  planId: string;

  @ApiProperty({ description: 'Plan name' })
  planName: string;

  @ApiProperty({ description: 'Subscription status' })
  status: 'ACTIVE' | 'SUSPENDED' | 'CANCELLED' | 'EXPIRED';

  @ApiProperty({ description: 'Billing cycle' })
  billingCycle: 'MONTHLY' | 'QUARTERLY' | 'ANNUALLY';

  @ApiProperty({ description: 'Current period start' })
  currentPeriodStart: string;

  @ApiProperty({ description: 'Current period end' })
  currentPeriodEnd: string;

  @ApiProperty({ description: 'Next billing date' })
  nextBillingDate: string;

  @ApiProperty({ description: 'Monthly cost' })
  monthlyCost: number;

  @ApiProperty({ description: 'Currency' })
  currency: string;

  @ApiProperty({ description: 'Created at' })
  createdAt: string;

  @ApiProperty({ description: 'Updated at' })
  updatedAt: string;

  @ApiProperty({ description: 'Plan features' })
  planFeatures: Record<string, any>;
}

export class CreateSubscriptionResponseDto extends BillingBaseResponseDto {
  @ApiProperty({ type: SubscriptionDto, description: 'Created subscription data' })
  data: SubscriptionDto;
}

export class SubscriptionListResponseDto extends BillingBaseResponseDto {
  @ApiProperty({ type: [SubscriptionDto], description: 'List of subscriptions' })
  data: SubscriptionDto[];

  @ApiProperty({ description: 'Total count' })
  totalCount: number;

  @ApiProperty({ description: 'Current page' })
  currentPage: number;

  @ApiProperty({ description: 'Items per page' })
  limit: number;
}

export class SubscriptionDetailsResponseDto extends BillingBaseResponseDto {
  @ApiProperty({ type: SubscriptionDto, description: 'Subscription details' })
  data: SubscriptionDto;
}

export class UpdateSubscriptionResponseDto extends BillingBaseResponseDto {
  @ApiProperty({ type: SubscriptionDto, description: 'Updated subscription data' })
  data: SubscriptionDto;
}

export class ChangePlanResponseDto extends BillingBaseResponseDto {
  @ApiProperty({ description: 'Plan change result' })
  data: {
    subscriptionId: string;
    previousPlanId: string;
    newPlanId: string;
    effectiveDate: string;
    prorationAmount?: number;
    nextBillingAmount: number;
  };
}

export class CancelSubscriptionResponseDto extends BillingBaseResponseDto {
  @ApiProperty({ description: 'Cancellation result' })
  data: {
    subscriptionId: string;
    cancelledAt: string;
    effectiveDate: string;
    reason?: string;
    refundAmount?: number;
  };
}

export class UsageDataDto {
  @ApiProperty({ description: 'Usage type' })
  usageType: string;

  @ApiProperty({ description: 'Total usage' })
  totalUsage: number;

  @ApiProperty({ description: 'Usage limit' })
  usageLimit?: number;

  @ApiProperty({ description: 'Usage percentage' })
  usagePercentage: number;

  @ApiProperty({ description: 'Current period usage' })
  currentPeriodUsage: number;

  @ApiProperty({ description: 'Previous period usage' })
  previousPeriodUsage: number;

  @ApiProperty({ description: 'Usage cost' })
  usageCost: number;
}

export class UsageResponseDto extends BillingBaseResponseDto {
  @ApiProperty({ type: [UsageDataDto], description: 'Usage data' })
  data: UsageDataDto[];

  @ApiProperty({ description: 'Total cost' })
  totalCost: number;

  @ApiProperty({ description: 'Period start' })
  periodStart: string;

  @ApiProperty({ description: 'Period end' })
  periodEnd: string;
}

export class TrackUsageResponseDto extends BillingBaseResponseDto {
  @ApiProperty({ description: 'Usage tracking result' })
  data: {
    tenantId: string;
    usageType: string;
    amount: number;
    trackedAt: string;
    totalUsage: number;
    remainingAllowance?: number;
  };
}

export class PaymentMethodDto {
  @ApiProperty({ description: 'Payment method ID' })
  id: string;

  @ApiProperty({ description: 'Payment method type' })
  type: 'CARD' | 'BANK_ACCOUNT' | 'DIGITAL_WALLET';

  @ApiProperty({ description: 'Masked details' })
  maskedDetails: {
    last4?: string;
    brand?: string;
    expiryMonth?: number;
    expiryYear?: number;
    accountLast4?: string;
    bankName?: string;
    walletProvider?: string;
  };

  @ApiProperty({ description: 'Is default' })
  isDefault: boolean;

  @ApiProperty({ description: 'Is verified' })
  isVerified: boolean;

  @ApiProperty({ description: 'Created at' })
  createdAt: string;
}

export class CreatePaymentMethodResponseDto extends BillingBaseResponseDto {
  @ApiProperty({ type: PaymentMethodDto, description: 'Created payment method data' })
  data: PaymentMethodDto;
}

export class PaymentMethodListResponseDto extends BillingBaseResponseDto {
  @ApiProperty({ type: [PaymentMethodDto], description: 'List of payment methods' })
  data: PaymentMethodDto[];
}

export class InvoiceDto {
  @ApiProperty({ description: 'Invoice ID' })
  id: string;

  @ApiProperty({ description: 'Invoice number' })
  invoiceNumber: string;

  @ApiProperty({ description: 'Subscription ID' })
  subscriptionId: string;

  @ApiProperty({ description: 'Amount' })
  amount: number;

  @ApiProperty({ description: 'Currency' })
  currency: string;

  @ApiProperty({ description: 'Status' })
  status: 'DRAFT' | 'SENT' | 'PAID' | 'OVERDUE' | 'CANCELLED';

  @ApiProperty({ description: 'Issue date' })
  issueDate: string;

  @ApiProperty({ description: 'Due date' })
  dueDate: string;

  @ApiProperty({ description: 'Paid date' })
  paidDate?: string;

  @ApiProperty({ description: 'Description' })
  description?: string;

  @ApiProperty({ description: 'Invoice items' })
  items: Array<{
    description: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
  }>;

  @ApiProperty({ description: 'Tax amount' })
  taxAmount?: number;

  @ApiProperty({ description: 'Total amount' })
  totalAmount: number;
}

export class CreateInvoiceResponseDto extends BillingBaseResponseDto {
  @ApiProperty({ type: InvoiceDto, description: 'Created invoice data' })
  data: InvoiceDto;
}

export class InvoiceListResponseDto extends BillingBaseResponseDto {
  @ApiProperty({ type: [InvoiceDto], description: 'List of invoices' })
  data: InvoiceDto[];

  @ApiProperty({ description: 'Total count' })
  totalCount: number;

  @ApiProperty({ description: 'Current page' })
  currentPage: number;

  @ApiProperty({ description: 'Items per page' })
  limit: number;
}

export class PayInvoiceResponseDto extends BillingBaseResponseDto {
  @ApiProperty({ description: 'Payment result' })
  data: {
    invoiceId: string;
    paymentId: string;
    paidAmount: number;
    paymentDate: string;
    paymentMethod: string;
    transactionId: string;
  };
}