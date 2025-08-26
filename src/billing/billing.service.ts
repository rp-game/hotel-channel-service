import { Injectable, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { Observable } from 'rxjs';

// Response Types
export interface NatsResponse<T> {
  data?: T;
  status?: string;
  message?: string;
  error?: string;
}

export interface Subscription {
  id: string;
  tenantId: string;
  planId: string;
  status: 'active' | 'cancelled' | 'suspended' | 'expired';
  startDate: string;
  endDate?: string;
  autoRenew: boolean;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  trialEnd?: string;
}

export interface BillingPlan {
  id: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  interval: 'monthly' | 'yearly';
  features: string[];
  maxHotels: number;
  maxUsers: number;
  isActive: boolean;
}

export interface Invoice {
  id: string;
  subscriptionId: string;
  tenantId: string;
  amount: number;
  currency: string;
  status: 'draft' | 'open' | 'paid' | 'void' | 'uncollectible';
  dueDate: string;
  paidAt?: string;
  items: InvoiceItem[];
}

export interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  amount: number;
}

export interface PaymentMethod {
  id: string;
  tenantId: string;
  type: 'card' | 'bank_account';
  last4?: string;
  brand?: string;
  expiryMonth?: number;
  expiryYear?: number;
  isDefault: boolean;
}

export interface UsageRecord {
  id: string;
  tenantId: string;
  subscriptionId: string;
  metricName: string;
  quantity: number;
  timestamp: string;
  periodStart: string;
  periodEnd: string;
}

export interface BillingStats {
  totalRevenue: number;
  activeSubscriptions: number;
  churnRate: number;
  averageRevenuePer: number;
  growthRate: number;
}

@Injectable()
export class BillingService {
  constructor(
    @Inject('USER_SERVICE')
    private readonly userServiceClient: ClientProxy,
  ) {}

  // Subscription Management
  createSubscription(
    data: Omit<Subscription, 'id'> & { planId: string },
  ): Observable<NatsResponse<Subscription>> {
    return this.userServiceClient.send<
      NatsResponse<Subscription>,
      Omit<Subscription, 'id'> & { planId: string }
    >('billing.subscription.create', data);
  }

  getSubscription(data: {
    tenantId?: string;
    subscriptionId?: string;
  }): Observable<NatsResponse<Subscription>> {
    return this.userServiceClient.send<
      NatsResponse<Subscription>,
      { tenantId?: string; subscriptionId?: string }
    >('billing.subscription.get', data);
  }

  updateSubscription(
    subscriptionId: string,
    updateData: Partial<Subscription>,
  ): Observable<NatsResponse<Subscription>> {
    return this.userServiceClient.send<
      NatsResponse<Subscription>,
      { subscriptionId: string } & Partial<Subscription>
    >('billing.subscription.update', {
      subscriptionId,
      ...updateData,
    });
  }

  changePlan(
    subscriptionId: string,
    planData: { planId: string; effectiveDate?: string },
  ): Observable<NatsResponse<Subscription>> {
    return this.userServiceClient.send<
      NatsResponse<Subscription>,
      { subscriptionId: string; planId: string; effectiveDate?: string }
    >('billing.subscription.change_plan', {
      subscriptionId,
      ...planData,
    });
  }

  cancelSubscription(
    subscriptionId: string,
    cancelData: { reason?: string; cancelAt?: string; refundAmount?: number },
  ): Observable<NatsResponse<Subscription>> {
    return this.userServiceClient.send<
      NatsResponse<Subscription>,
      {
        subscriptionId: string;
        reason?: string;
        cancelAt?: string;
        refundAmount?: number;
      }
    >('billing.subscription.cancel', {
      subscriptionId,
      ...cancelData,
    });
  }

  reactivateSubscription(
    subscriptionId: string,
  ): Observable<NatsResponse<Subscription>> {
    return this.userServiceClient.send<
      NatsResponse<Subscription>,
      { subscriptionId: string }
    >('billing.subscription.reactivate', {
      subscriptionId,
    });
  }

  listSubscriptions(filters?: {
    tenantId?: string;
    status?: string;
    planId?: string;
    page?: number;
    limit?: number;
  }): Observable<
    NatsResponse<{
      subscriptions: Subscription[];
      total: number;
      page: number;
      limit: number;
    }>
  > {
    return this.userServiceClient.send<
      NatsResponse<{
        subscriptions: Subscription[];
        total: number;
        page: number;
        limit: number;
      }>,
      {
        tenantId?: string;
        status?: string;
        planId?: string;
        page?: number;
        limit?: number;
      }
    >('billing.subscription.list', filters || {});
  }

  // Usage Tracking
  trackUsage(
    data: Omit<UsageRecord, 'id'>,
  ): Observable<NatsResponse<UsageRecord>> {
    return this.userServiceClient.send<
      NatsResponse<UsageRecord>,
      Omit<UsageRecord, 'id'>
    >('billing.usage.track', data);
  }

  getUsage(
    tenantId: string,
    metric?: string,
    period?: string,
  ): Observable<
    NatsResponse<{
      records: UsageRecord[];
      total: number;
      summary: { [metric: string]: number };
    }>
  > {
    return this.userServiceClient.send<
      NatsResponse<{
        records: UsageRecord[];
        total: number;
        summary: { [metric: string]: number };
      }>,
      { tenantId: string; metric?: string; period?: string }
    >('billing.usage.get', {
      tenantId,
      metric,
      period,
    });
  }

  checkLimits(
    tenantId: string,
    metric?: string,
  ): Observable<
    NatsResponse<{
      isWithinLimits: boolean;
      currentUsage: number;
      limit: number;
      remaining: number;
    }>
  > {
    return this.userServiceClient.send<
      NatsResponse<{
        isWithinLimits: boolean;
        currentUsage: number;
        limit: number;
        remaining: number;
      }>,
      { tenantId: string; metric?: string }
    >('billing.usage.check_limits', {
      tenantId,
      metric,
    });
  }

  enforceLimits(
    tenantId: string,
    metric: string,
    currentUsage: number,
  ): Observable<
    NatsResponse<{ enforced: boolean; action: string; message: string }>
  > {
    return this.userServiceClient.send<
      NatsResponse<{ enforced: boolean; action: string; message: string }>,
      { tenantId: string; metric: string; currentUsage: number }
    >('billing.usage.enforce_limits', {
      tenantId,
      metric,
      currentUsage,
    });
  }

  // Payment Methods
  createPaymentMethod(
    data: Omit<PaymentMethod, 'id'>,
  ): Observable<NatsResponse<PaymentMethod>> {
    return this.userServiceClient.send<
      NatsResponse<PaymentMethod>,
      Omit<PaymentMethod, 'id'>
    >('billing.payment_method.create', data);
  }

  getPaymentMethods(
    subscriptionId: string,
  ): Observable<NatsResponse<PaymentMethod[]>> {
    return this.userServiceClient.send<
      NatsResponse<PaymentMethod[]>,
      { subscriptionId: string }
    >('billing.payment_method.get', {
      subscriptionId,
    });
  }

  setDefaultPaymentMethod(
    subscriptionId: string,
    paymentMethodId: string,
  ): Observable<NatsResponse<{ success: boolean; message: string }>> {
    return this.userServiceClient.send<
      NatsResponse<{ success: boolean; message: string }>,
      { subscriptionId: string; paymentMethodId: string }
    >('billing.payment_method.set_default', {
      subscriptionId,
      paymentMethodId,
    });
  }

  deletePaymentMethod(
    paymentMethodId: string,
  ): Observable<NatsResponse<{ success: boolean; message: string }>> {
    return this.userServiceClient.send<
      NatsResponse<{ success: boolean; message: string }>,
      { paymentMethodId: string }
    >('billing.payment_method.delete', {
      paymentMethodId,
    });
  }

  // Invoices
  createInvoice(data: Omit<Invoice, 'id'>): Observable<NatsResponse<Invoice>> {
    return this.userServiceClient.send<
      NatsResponse<Invoice>,
      Omit<Invoice, 'id'>
    >('billing.invoice.create', data);
  }

  getInvoice(invoiceId: string): Observable<NatsResponse<Invoice>> {
    return this.userServiceClient.send<
      NatsResponse<Invoice>,
      { invoiceId: string }
    >('billing.invoice.get', {
      invoiceId,
    });
  }

  listInvoices(
    subscriptionId: string,
    filters?: {
      status?: string;
      startDate?: string;
      endDate?: string;
      page?: number;
      limit?: number;
    },
  ): Observable<
    NatsResponse<{
      invoices: Invoice[];
      total: number;
      page: number;
      limit: number;
    }>
  > {
    return this.userServiceClient.send<
      NatsResponse<{
        invoices: Invoice[];
        total: number;
        page: number;
        limit: number;
      }>,
      {
        subscriptionId: string;
        status?: string;
        startDate?: string;
        endDate?: string;
        page?: number;
        limit?: number;
      }
    >('billing.invoice.list', {
      subscriptionId,
      ...filters,
    });
  }

  payInvoice(
    invoiceId: string,
    paymentData: { paymentMethodId: string; amount?: number },
  ): Observable<
    NatsResponse<{ success: boolean; transactionId: string; paidAt: string }>
  > {
    return this.userServiceClient.send<
      NatsResponse<{ success: boolean; transactionId: string; paidAt: string }>,
      { invoiceId: string; paymentMethodId: string; amount?: number }
    >('billing.invoice.pay', {
      invoiceId,
      ...paymentData,
    });
  }

  markInvoicePaymentFailed(
    invoiceId: string,
    failureReason: string,
  ): Observable<NatsResponse<{ success: boolean; message: string }>> {
    return this.userServiceClient.send<
      NatsResponse<{ success: boolean; message: string }>,
      { invoiceId: string; failureReason: string }
    >('billing.invoice.fail', {
      invoiceId,
      failureReason,
    });
  }

  // Analytics and Reporting
  getBillingAnalytics(
    tenantId?: string,
    period?: string,
  ): Observable<NatsResponse<BillingStats>> {
    return this.userServiceClient.send<
      NatsResponse<BillingStats>,
      { tenantId?: string; period?: string }
    >('billing.analytics.get', {
      tenantId,
      period,
    });
  }

  getRevenueReport(
    startDate: string,
    endDate: string,
    groupBy?: string,
  ): Observable<
    NatsResponse<{
      totalRevenue: number;
      revenueByPeriod: { [period: string]: number };
      revenueByPlan: { [plan: string]: number };
    }>
  > {
    return this.userServiceClient.send<
      NatsResponse<{
        totalRevenue: number;
        revenueByPeriod: { [period: string]: number };
        revenueByPlan: { [plan: string]: number };
      }>,
      { startDate: string; endDate: string; groupBy?: string }
    >('billing.analytics.revenue', {
      startDate,
      endDate,
      groupBy,
    });
  }

  getUsageReport(
    tenantId: string,
    startDate: string,
    endDate: string,
  ): Observable<
    NatsResponse<{
      totalUsage: number;
      usageByMetric: { [metric: string]: number };
      usageByPeriod: { [period: string]: number };
    }>
  > {
    return this.userServiceClient.send<
      NatsResponse<{
        totalUsage: number;
        usageByMetric: { [metric: string]: number };
        usageByPeriod: { [period: string]: number };
      }>,
      { tenantId: string; startDate: string; endDate: string }
    >('billing.analytics.usage', {
      tenantId,
      startDate,
      endDate,
    });
  }
}
