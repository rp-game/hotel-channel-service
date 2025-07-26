import { Injectable, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { Observable } from 'rxjs';

@Injectable()
export class BillingService {
  constructor(
    @Inject('USER_SERVICE')
    private readonly userServiceClient: ClientProxy,
  ) {}

  // Subscription Management
  createSubscription(data: any): Observable<any> {
    return this.userServiceClient.send('billing.subscription.create', data);
  }

  getSubscription(data: { tenantId?: string; subscriptionId?: string }): Observable<any> {
    return this.userServiceClient.send('billing.subscription.get', data);
  }

  updateSubscription(subscriptionId: string, updateData: any): Observable<any> {
    return this.userServiceClient.send('billing.subscription.update', {
      subscriptionId,
      ...updateData,
    });
  }

  changePlan(subscriptionId: string, planData: any): Observable<any> {
    return this.userServiceClient.send('billing.subscription.change_plan', {
      subscriptionId,
      ...planData,
    });
  }

  cancelSubscription(subscriptionId: string, cancelData: any): Observable<any> {
    return this.userServiceClient.send('billing.subscription.cancel', {
      subscriptionId,
      ...cancelData,
    });
  }

  reactivateSubscription(subscriptionId: string): Observable<any> {
    return this.userServiceClient.send('billing.subscription.reactivate', {
      subscriptionId,
    });
  }

  listSubscriptions(filters?: any): Observable<any> {
    return this.userServiceClient.send('billing.subscription.list', filters || {});
  }

  // Usage Tracking
  trackUsage(data: any): Observable<any> {
    return this.userServiceClient.send('billing.usage.track', data);
  }

  getUsage(tenantId: string, metric?: string, period?: string): Observable<any> {
    return this.userServiceClient.send('billing.usage.get', {
      tenantId,
      metric,
      period,
    });
  }

  checkLimits(tenantId: string, metric?: string): Observable<any> {
    return this.userServiceClient.send('billing.usage.check_limits', {
      tenantId,
      metric,
    });
  }

  enforceLimits(tenantId: string, metric: string, currentUsage: number): Observable<any> {
    return this.userServiceClient.send('billing.usage.enforce_limits', {
      tenantId,
      metric,
      currentUsage,
    });
  }

  // Payment Methods
  createPaymentMethod(data: any): Observable<any> {
    return this.userServiceClient.send('billing.payment_method.create', data);
  }

  getPaymentMethods(subscriptionId: string): Observable<any> {
    return this.userServiceClient.send('billing.payment_method.get', {
      subscriptionId,
    });
  }

  setDefaultPaymentMethod(subscriptionId: string, paymentMethodId: string): Observable<any> {
    return this.userServiceClient.send('billing.payment_method.set_default', {
      subscriptionId,
      paymentMethodId,
    });
  }

  deletePaymentMethod(paymentMethodId: string): Observable<any> {
    return this.userServiceClient.send('billing.payment_method.delete', {
      paymentMethodId,
    });
  }

  // Invoices
  createInvoice(data: any): Observable<any> {
    return this.userServiceClient.send('billing.invoice.create', data);
  }

  getInvoice(invoiceId: string): Observable<any> {
    return this.userServiceClient.send('billing.invoice.get', {
      invoiceId,
    });
  }

  listInvoices(subscriptionId: string, filters?: any): Observable<any> {
    return this.userServiceClient.send('billing.invoice.list', {
      subscriptionId,
      ...filters,
    });
  }

  payInvoice(invoiceId: string, paymentData: any): Observable<any> {
    return this.userServiceClient.send('billing.invoice.pay', {
      invoiceId,
      ...paymentData,
    });
  }

  markInvoicePaymentFailed(invoiceId: string, failureReason: string): Observable<any> {
    return this.userServiceClient.send('billing.invoice.fail', {
      invoiceId,
      failureReason,
    });
  }

  // Analytics and Reporting
  getBillingAnalytics(tenantId?: string, period?: string): Observable<any> {
    return this.userServiceClient.send('billing.analytics.get', {
      tenantId,
      period,
    });
  }

  getRevenueReport(startDate: string, endDate: string, groupBy?: string): Observable<any> {
    return this.userServiceClient.send('billing.analytics.revenue', {
      startDate,
      endDate,
      groupBy,
    });
  }

  getUsageReport(tenantId: string, startDate: string, endDate: string): Observable<any> {
    return this.userServiceClient.send('billing.analytics.usage', {
      tenantId,
      startDate,
      endDate,
    });
  }
}