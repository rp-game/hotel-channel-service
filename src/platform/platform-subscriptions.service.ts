import { Injectable, Logger, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom, timeout, catchError, throwError } from 'rxjs';

// NATS Response type
interface NatsResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    vi: string;
    en: string;
  };
}

// Billing/Subscription DTOs matching user service billing handlers
interface SubscriptionDto {
  id: string;
  tenantId: string;
  planId: string;
  status: 'ACTIVE' | 'INACTIVE' | 'CANCELLED' | 'PENDING';
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
  amount: number;
  currency: string;
}

interface CreateSubscriptionDto {
  tenantId: string;
  planId: string;
  paymentMethodId?: string;
  trialPeriodDays?: number;
}

interface UpdateSubscriptionDto {
  planId?: string;
  paymentMethodId?: string;
  status?: string;
}

interface PlanTemplateDto {
  id: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  billingPeriod: string;
  features: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

interface SubscriptionQueryDto {
  tenantId?: string;
  status?: string;
  planId?: string;
  page?: number;
  limit?: number;
}

@Injectable()
export class PlatformSubscriptionsService {
  private readonly logger = new Logger(PlatformSubscriptionsService.name);

  constructor(
    @Inject('USER_SERVICE') private readonly userClient: ClientProxy,
  ) {}

  private handleNatsError(error: any) {
    this.logger.error(`NATS request failed: ${error.message}`, error.stack);
    return throwError(() => error);
  }

  async getSubscriptions(query: SubscriptionQueryDto) {
    try {
      const response = await firstValueFrom(
        this.userClient.send<NatsResponse<SubscriptionDto[]>, SubscriptionQueryDto>('billing.subscription.list', query).pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response.data;
    } catch (error) {
      this.logger.error('Failed to get subscriptions', error.message);
      throw error;
    }
  }

  async getSubscriptionById(id: string) {
    try {
      const response = await firstValueFrom(
        this.userClient.send<any, any>('billing.subscription.get', { id }).pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to get subscription ${id}`, error.message);
      throw error;
    }
  }

  async createSubscription(createSubscriptionDto: any) {
    try {
      const response = await firstValueFrom(
        this.userClient.send<any, any>('billing.subscription.create', createSubscriptionDto).pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response.data;
    } catch (error) {
      this.logger.error('Failed to create subscription', error.message);
      throw error;
    }
  }

  async updateSubscription(id: string, updateSubscriptionDto: any) {
    try {
      const response = await firstValueFrom(
        this.userClient.send<any, any>('billing.subscription.update', { id, ...updateSubscriptionDto }).pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to update subscription ${id}`, error.message);
      throw error;
    }
  }

  async cancelSubscription(id: string) {
    try {
      const response = await firstValueFrom(
        this.userClient.send<any, any>('billing.subscription.cancel', { id }).pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to cancel subscription ${id}`, error.message);
      throw error;
    }
  }

  async changeSubscriptionPlan(id: string, changePlanDto: any) {
    try {
      const response = await firstValueFrom(
        this.userClient.send<NatsResponse<SubscriptionDto>, any>('platform.subscriptions.change-plan', { id, ...changePlanDto }).pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to change plan for subscription ${id}`, error.message);
      throw error;
    }
  }

  async getPlanTemplates(status?: string) {
    try {
      const params = status ? { status } : {};
      const response = await firstValueFrom(
        this.userClient.send<NatsResponse<PlanTemplateDto[]>, any>('platform.plan-templates.list', params).pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response.data;
    } catch (error) {
      this.logger.error('Failed to get plan templates', error.message);
      throw error;
    }
  }

  async getPlanTemplateById(id: string) {
    try {
      const response = await firstValueFrom(
        this.userClient.send<NatsResponse<PlanTemplateDto>, any>('platform.plan-templates.findOne', { id }).pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to get plan template ${id}`, error.message);
      throw error;
    }
  }

  async createPlanTemplate(createPlanTemplateDto: any) {
    try {
      const response = await firstValueFrom(
        this.userClient.send<NatsResponse<PlanTemplateDto>, any>('platform.plan-templates.create', createPlanTemplateDto).pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response.data;
    } catch (error) {
      this.logger.error('Failed to create plan template', error.message);
      throw error;
    }
  }

  async updatePlanTemplate(id: string, updatePlanTemplateDto: any) {
    try {
      const response = await firstValueFrom(
        this.userClient.send<NatsResponse<PlanTemplateDto>, any>('platform.plan-templates.update', { id, ...updatePlanTemplateDto }).pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to update plan template ${id}`, error.message);
      throw error;
    }
  }

  async archivePlanTemplate(id: string) {
    try {
      const response = await firstValueFrom(
        this.userClient.send<NatsResponse<any>, any>('platform.plan-templates.archive', { id }).pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to archive plan template ${id}`, error.message);
      throw error;
    }
  }

  async getSubscriptionAnalytics() {
    try {
      const response = await firstValueFrom(
        this.userClient.send<NatsResponse<any>, any>('platform.subscriptions.analytics.overview', {}).pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response.data;
    } catch (error) {
      this.logger.error('Failed to get subscription analytics', error.message);
      throw error;
    }
  }

  async getRevenueAnalytics(query: any) {
    try {
      const response = await firstValueFrom(
        this.userClient.send<NatsResponse<any>, any>('platform.subscriptions.analytics.revenue', query).pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response.data;
    } catch (error) {
      this.logger.error('Failed to get revenue analytics', error.message);
      throw error;
    }
  }

  async getTenantSubscription(tenantId: string) {
    try {
      const response = await firstValueFrom(
        this.userClient.send<NatsResponse<SubscriptionDto>, any>('platform.subscriptions.tenant.get', { tenantId }).pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to get tenant subscription for ${tenantId}`, error.message);
      throw error;
    }
  }
}