import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class PlatformSubscriptionsService {
  private readonly logger = new Logger(PlatformSubscriptionsService.name);
  private readonly userServiceUrl: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.userServiceUrl = this.configService.get<string>('USER_SERVICE_URL') || 'http://user-service:3001';
  }

  async getSubscriptions(query: any) {
    try {
      const response = await firstValueFrom(
        this.httpService.get(`${this.userServiceUrl}/platform/subscriptions`, { params: query })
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
        this.httpService.get(`${this.userServiceUrl}/platform/subscriptions/${id}`)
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
        this.httpService.post(`${this.userServiceUrl}/platform/subscriptions`, createSubscriptionDto)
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
        this.httpService.put(`${this.userServiceUrl}/platform/subscriptions/${id}`, updateSubscriptionDto)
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
        this.httpService.delete(`${this.userServiceUrl}/platform/subscriptions/${id}`)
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
        this.httpService.post(`${this.userServiceUrl}/platform/subscriptions/${id}/change-plan`, changePlanDto)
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
        this.httpService.get(`${this.userServiceUrl}/platform/subscriptions/plan-templates`, { params })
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
        this.httpService.get(`${this.userServiceUrl}/platform/subscriptions/plan-templates/${id}`)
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
        this.httpService.post(`${this.userServiceUrl}/platform/subscriptions/plan-templates`, createPlanTemplateDto)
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
        this.httpService.put(`${this.userServiceUrl}/platform/subscriptions/plan-templates/${id}`, updatePlanTemplateDto)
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
        this.httpService.delete(`${this.userServiceUrl}/platform/subscriptions/plan-templates/${id}`)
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
        this.httpService.get(`${this.userServiceUrl}/platform/subscriptions/analytics/overview`)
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
        this.httpService.get(`${this.userServiceUrl}/platform/subscriptions/analytics/revenue`, { params: query })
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
        this.httpService.get(`${this.userServiceUrl}/platform/subscriptions/tenant/${tenantId}`)
      );
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to get tenant subscription for ${tenantId}`, error.message);
      throw error;
    }
  }
}