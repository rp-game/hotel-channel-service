import { Injectable, Logger, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom, timeout, catchError, throwError } from 'rxjs';
import {
  CreateSubscriptionPayload,
  UpdateSubscriptionPayload,
  ChangePlanPayload,
  CancelSubscriptionPayload,
  ListSubscriptionsPayload,
  SubscriptionResponseDto,
  SubscriptionListResponseDto,
  PlanTemplateResponseDto,
  SubscriptionAnalyticsDto,
  RevenueAnalyticsDto,
} from '@hotel/contracts/user/nats';

// NATS Response type
interface NatsResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    vi: string;
    en: string;
  };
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

  async getSubscriptions(query: ListSubscriptionsPayload): Promise<SubscriptionListResponseDto | SubscriptionResponseDto[]> {
    try {
      const response = await firstValueFrom(
        this.userClient
          .send<NatsResponse<SubscriptionListResponseDto | SubscriptionResponseDto[]>, ListSubscriptionsPayload>(
            'billing.subscription.list',
            query
          )
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response.data;
    } catch (error) {
      this.logger.error('Failed to get subscriptions', error.message);
      throw error;
    }
  }

  async getSubscriptionById(id: string): Promise<SubscriptionResponseDto> {
    try {
      const response = await firstValueFrom(
        this.userClient
          .send<NatsResponse<SubscriptionResponseDto>, { id: string }>(
            'billing.subscription.get',
            { id }
          )
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to get subscription ${id}`, error.message);
      throw error;
    }
  }

  async createSubscription(createSubscriptionDto: CreateSubscriptionPayload): Promise<SubscriptionResponseDto> {
    try {
      const response = await firstValueFrom(
        this.userClient
          .send<NatsResponse<SubscriptionResponseDto>, CreateSubscriptionPayload>(
            'billing.subscription.create',
            createSubscriptionDto
          )
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response.data;
    } catch (error) {
      this.logger.error('Failed to create subscription', error.message);
      throw error;
    }
  }

  async updateSubscription(id: string, updateSubscriptionDto: Omit<UpdateSubscriptionPayload, 'subscriptionId'>): Promise<SubscriptionResponseDto> {
    try {
      const payload: UpdateSubscriptionPayload = { subscriptionId: id, ...updateSubscriptionDto };
      const response = await firstValueFrom(
        this.userClient
          .send<NatsResponse<SubscriptionResponseDto>, UpdateSubscriptionPayload>(
            'billing.subscription.update',
            payload
          )
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to update subscription ${id}`, error.message);
      throw error;
    }
  }

  async cancelSubscription(id: string): Promise<SubscriptionResponseDto> {
    try {
      const payload: CancelSubscriptionPayload = { subscriptionId: id };
      const response = await firstValueFrom(
        this.userClient
          .send<NatsResponse<SubscriptionResponseDto>, CancelSubscriptionPayload>(
            'billing.subscription.cancel',
            payload
          )
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to cancel subscription ${id}`, error.message);
      throw error;
    }
  }

  async changeSubscriptionPlan(id: string, changePlanDto: Omit<ChangePlanPayload, 'subscriptionId'>): Promise<SubscriptionResponseDto> {
    try {
      const payload: ChangePlanPayload = { subscriptionId: id, ...changePlanDto };
      const response = await firstValueFrom(
        this.userClient
          .send<NatsResponse<SubscriptionResponseDto>, ChangePlanPayload>(
            'platform.subscriptions.change-plan',
            payload
          )
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to change plan for subscription ${id}`, error.message);
      throw error;
    }
  }

  async getPlanTemplates(status?: string): Promise<PlanTemplateResponseDto[]> {
    try {
      const params = status ? { status } : {};
      const response = await firstValueFrom(
        this.userClient
          .send<NatsResponse<PlanTemplateResponseDto[]>, object>(
            'platform.plan-templates.list',
            params
          )
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response.data;
    } catch (error) {
      this.logger.error('Failed to get plan templates', error.message);
      throw error;
    }
  }

  async getPlanTemplateById(id: string): Promise<PlanTemplateResponseDto> {
    try {
      const response = await firstValueFrom(
        this.userClient
          .send<NatsResponse<PlanTemplateResponseDto>, { id: string }>(
            'platform.plan-templates.findOne',
            { id }
          )
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to get plan template ${id}`, error.message);
      throw error;
    }
  }

  async createPlanTemplate(createPlanTemplateDto: object): Promise<PlanTemplateResponseDto> {
    try {
      const response = await firstValueFrom(
        this.userClient
          .send<NatsResponse<PlanTemplateResponseDto>, object>(
            'platform.plan-templates.create',
            createPlanTemplateDto
          )
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response.data;
    } catch (error) {
      this.logger.error('Failed to create plan template', error.message);
      throw error;
    }
  }

  async updatePlanTemplate(id: string, updatePlanTemplateDto: object): Promise<PlanTemplateResponseDto> {
    try {
      const response = await firstValueFrom(
        this.userClient
          .send<NatsResponse<PlanTemplateResponseDto>, object>(
            'platform.plan-templates.update',
            { id, ...updatePlanTemplateDto }
          )
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to update plan template ${id}`, error.message);
      throw error;
    }
  }

  async archivePlanTemplate(id: string): Promise<void> {
    try {
      const response = await firstValueFrom(
        this.userClient
          .send<NatsResponse<void>, { id: string }>(
            'platform.plan-templates.archive',
            { id }
          )
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to archive plan template ${id}`, error.message);
      throw error;
    }
  }

  async getSubscriptionAnalytics(): Promise<SubscriptionAnalyticsDto> {
    try {
      const response = await firstValueFrom(
        this.userClient
          .send<NatsResponse<SubscriptionAnalyticsDto>, object>(
            'platform.subscriptions.analytics.overview',
            {}
          )
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response.data;
    } catch (error) {
      this.logger.error('Failed to get subscription analytics', error.message);
      throw error;
    }
  }

  async getRevenueAnalytics(query: { startDate?: string; endDate?: string; groupBy?: string }): Promise<RevenueAnalyticsDto> {
    try {
      const response = await firstValueFrom(
        this.userClient
          .send<NatsResponse<RevenueAnalyticsDto>, object>(
            'platform.subscriptions.analytics.revenue',
            query
          )
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response.data;
    } catch (error) {
      this.logger.error('Failed to get revenue analytics', error.message);
      throw error;
    }
  }

  async getTenantSubscription(tenantId: string): Promise<SubscriptionResponseDto> {
    try {
      const response = await firstValueFrom(
        this.userClient
          .send<NatsResponse<SubscriptionResponseDto>, { tenantId: string }>(
            'platform.subscriptions.tenant.get',
            { tenantId }
          )
          .pipe(timeout(10000), catchError(this.handleNatsError.bind(this)))
      );
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to get tenant subscription for ${tenantId}`, error.message);
      throw error;
    }
  }
}
