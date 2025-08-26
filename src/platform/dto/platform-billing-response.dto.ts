import { ApiProperty } from '@nestjs/swagger';

export class PlatformBillingBaseResponseDto {
  @ApiProperty({ description: 'Response status' })
  status: string;

  @ApiProperty({ description: 'Response message' })
  message: string;
}

export class PlatformDashboardOverviewResponseDto extends PlatformBillingBaseResponseDto {
  @ApiProperty({ description: 'Platform dashboard overview data' })
  data: {
    totalRevenue: number;
    monthlyRevenue: number;
    activeTenants: number;
    totalSubscriptions: number;
    pendingInvoices: number;
    overdueInvoices: number;
    revenueGrowth: number;
    churnRate: number;
    averageRevenuePerTenant: number;
    topTenants: Array<{
      tenantId: string;
      tenantName: string;
      revenue: number;
      subscriptionPlan: string;
    }>;
    revenueByPlan: Array<{
      planName: string;
      revenue: number;
      tenantCount: number;
    }>;
  };
}

export class TenantBillingResponseDto extends PlatformBillingBaseResponseDto {
  @ApiProperty({ description: 'Tenant billing dashboard data' })
  data: {
    tenantId: string;
    tenantName: string;
    currentPlan: string;
    billingCycle: string;
    nextBillingDate: string;
    monthlySpend: number;
    totalSpend: number;
    outstandingBalance: number;
    creditBalance: number;
    paymentStatus: string;
    recentInvoices: Array<{
      invoiceId: string;
      amount: number;
      dueDate: string;
      status: string;
      items: string[];
    }>;
    usageMetrics: {
      apiCalls: number;
      storage: number;
      users: number;
      transactions: number;
    };
  };
}

export class PlatformInvoiceResponseDto {
  @ApiProperty({ description: 'Invoice ID' })
  id: string;

  @ApiProperty({ description: 'Invoice number' })
  invoiceNumber: string;

  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Tenant name' })
  tenantName: string;

  @ApiProperty({ description: 'Billing period start' })
  periodStart: string;

  @ApiProperty({ description: 'Billing period end' })
  periodEnd: string;

  @ApiProperty({ description: 'Total amount' })
  amount: number;

  @ApiProperty({ description: 'Currency' })
  currency: string;

  @ApiProperty({ description: 'Invoice status' })
  status: string;

  @ApiProperty({ description: 'Due date' })
  dueDate: string;

  @ApiProperty({ description: 'Created date' })
  createdAt: string;

  @ApiProperty({ description: 'Line items' })
  lineItems: Array<{
    description: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
  }>;
}

export class PlatformInvoiceListResponseDto extends PlatformBillingBaseResponseDto {
  @ApiProperty({ type: [PlatformInvoiceResponseDto], description: 'List of platform invoices' })
  data: PlatformInvoiceResponseDto[];

  @ApiProperty({ description: 'Total count' })
  totalCount: number;

  @ApiProperty({ description: 'Current page' })
  currentPage: number;

  @ApiProperty({ description: 'Items per page' })
  limit: number;
}

export class CreatePlatformInvoiceResponseDto extends PlatformBillingBaseResponseDto {
  @ApiProperty({ type: PlatformInvoiceResponseDto, description: 'Created invoice data' })
  data: PlatformInvoiceResponseDto;
}

export class PlatformPaymentResponseDto {
  @ApiProperty({ description: 'Payment ID' })
  id: string;

  @ApiProperty({ description: 'Invoice ID' })
  invoiceId: string;

  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Amount paid' })
  amount: number;

  @ApiProperty({ description: 'Currency' })
  currency: string;

  @ApiProperty({ description: 'Payment method' })
  paymentMethod: string;

  @ApiProperty({ description: 'Payment status' })
  status: string;

  @ApiProperty({ description: 'Transaction ID' })
  transactionId: string;

  @ApiProperty({ description: 'Payment date' })
  paymentDate: string;

  @ApiProperty({ description: 'Created date' })
  createdAt: string;
}

export class PlatformPaymentListResponseDto extends PlatformBillingBaseResponseDto {
  @ApiProperty({ type: [PlatformPaymentResponseDto], description: 'List of platform payments' })
  data: PlatformPaymentResponseDto[];

  @ApiProperty({ description: 'Total count' })
  totalCount: number;

  @ApiProperty({ description: 'Current page' })
  currentPage: number;

  @ApiProperty({ description: 'Items per page' })
  limit: number;
}

export class CreatePlatformPaymentResponseDto extends PlatformBillingBaseResponseDto {
  @ApiProperty({ type: PlatformPaymentResponseDto, description: 'Created payment data' })
  data: PlatformPaymentResponseDto;
}

export class PlatformRevenueStatsResponseDto extends PlatformBillingBaseResponseDto {
  @ApiProperty({ description: 'Platform revenue statistics' })
  data: {
    totalRevenue: number;
    recurringRevenue: number;
    oneTimeRevenue: number;
    monthlyRecurringRevenue: number;
    annualRecurringRevenue: number;
    revenueGrowthRate: number;
    averageRevenuePerUser: number;
    lifetimeValue: number;
    churnRate: number;
    revenueByPeriod: Array<{
      period: string;
      revenue: number;
      growth: number;
    }>;
    revenueByTenant: Array<{
      tenantId: string;
      tenantName: string;
      revenue: number;
      percentage: number;
    }>;
    revenueBySubscriptionPlan: Array<{
      planName: string;
      revenue: number;
      subscribers: number;
    }>;
  };
}