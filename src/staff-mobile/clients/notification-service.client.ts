import { Injectable, Inject, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom, timeout } from 'rxjs';
import { NatsResponse } from '@hotel/contracts/common';
import {
  MarkAllNotificationsReadPayload,
  UnregisterDevicePayload,
  RegisterDevicePayload,
  DeviceRegistrationResponseDto,
  GetMobileNotificationsPayload,
  GetMobileNotificationsResponseDto,
  MarkNotificationReadPayload,
  MarkNotificationReadResponseDto,
  GetUnreadCountPayload,
  GetUnreadCountResponseDto,
  MarkAllNotificationsResponseDto,
  SendStaffNotificationMultiNatsRequest,
  SendNotificationResponseDto,
  UnregisterDeviceResponseDto,
  UpdatePreferencesNatsRequest,
  UpdatePreferencesNatsResponse,
  GetPreferencesNatsRequest,
  GetPreferencesNatsResponse,
} from '@hotel/contracts/notification/nats';
import {
  UpsertProviderConfigNatsRequest,
  UpsertProviderConfigNatsResponse,
  GetProviderConfigNatsRequest,
  GetProviderConfigNatsResponse,
  DeleteProviderConfigNatsRequest,
  DeleteProviderConfigNatsResponse,
  ListNotificationProvidersNatsResponse,
  UpsertChannelAddonNatsRequest,
  UpsertChannelAddonNatsResponse,
  GetChannelAddonsNatsRequest,
  GetChannelAddonsNatsResponse,
  CheckChannelAvailabilityNatsRequest,
  CheckChannelAvailabilityNatsResponse,
  SyncTemplatesNatsRequest,
  SyncTemplatesNatsResponse,
  ListZaloTemplatesNatsRequest,
  ListZaloTemplatesNatsResponse,
  GetZaloTemplateDetailNatsRequest,
  GetZaloTemplateDetailNatsResponse,
  GetZaloTemplateSampleDataNatsRequest,
  GetZaloTemplateSampleDataNatsResponse,
} from '@hotel/contracts/notification/nats';

@Injectable()
export class NotificationServiceClient {
  private readonly logger = new Logger(NotificationServiceClient.name);

  constructor(
    @Inject('NOTIFICATION_SERVICE') private notificationClient: ClientProxy,
  ) {}

  async registerDevice(request: RegisterDevicePayload): Promise<NatsResponse<DeviceRegistrationResponseDto>> {
    try {
      this.logger.debug('Registering device via NATS', request);
      const result = await firstValueFrom(
        this.notificationClient
          .send<NatsResponse<DeviceRegistrationResponseDto>, RegisterDevicePayload>('notification.register_device', request)
          .pipe(timeout(5000))
      );
      return result;
    } catch (error) {
      this.logger.error('Failed to register device via NATS:', error);
      throw error;
    }
  }

  async unregisterDevice(request: UnregisterDevicePayload): Promise<NatsResponse<UnregisterDeviceResponseDto>> {
    try {
      this.logger.debug('Unregistering device via NATS', request);
      const result = await firstValueFrom(
        this.notificationClient
          .send<NatsResponse<UnregisterDeviceResponseDto>, UnregisterDevicePayload>('notification.unregister_device', request)
          .pipe(timeout(5000))
      );
      return result;
    } catch (error) {
      this.logger.error('Failed to unregister device via NATS:', error);
      throw error;
    }
  }

  async getMobileNotifications(request: GetMobileNotificationsPayload): Promise<NatsResponse<GetMobileNotificationsResponseDto>> {
    try {
      this.logger.debug('Getting mobile notifications via NATS', request);
      const result = await firstValueFrom(
        this.notificationClient
          .send<NatsResponse<GetMobileNotificationsResponseDto>, GetMobileNotificationsPayload>('notification.get_mobile_notifications', request)
          .pipe(timeout(10000))
      );
      return result;
    } catch (error) {
      this.logger.error('Failed to get mobile notifications via NATS:', error);
      throw error;
    }
  }

  async markNotificationsRead(request: MarkNotificationReadPayload): Promise<NatsResponse<MarkNotificationReadResponseDto>> {
    try {
      this.logger.debug('Marking notifications as read via NATS', request);
      const result = await firstValueFrom(
        this.notificationClient
          .send<NatsResponse<MarkNotificationReadResponseDto>, MarkNotificationReadPayload>('notification.mark_read', request)
          .pipe(timeout(5000))
      );
      return result;
    } catch (error) {
      this.logger.error('Failed to mark notifications as read via NATS:', error);
      throw error;
    }
  }

  async sendNotification(request: SendStaffNotificationMultiNatsRequest): Promise<NatsResponse<SendNotificationResponseDto>> {
    try {
      this.logger.debug('Sending notification via NATS', request);
      const result = await firstValueFrom(
        this.notificationClient
          .send<NatsResponse<SendNotificationResponseDto>, SendStaffNotificationMultiNatsRequest>('notification.send', request)
          .pipe(timeout(5000))
      );
      return result;
    } catch (error) {
      this.logger.error('Failed to send notification via NATS:', error);
      throw error;
    }
  }

  async getUnreadCount(request: GetUnreadCountPayload): Promise<NatsResponse<GetUnreadCountResponseDto>> {
    try {
      this.logger.debug('Getting unread count via NATS', request);
      const result = await firstValueFrom(
        this.notificationClient
          .send<NatsResponse<GetUnreadCountResponseDto>, GetUnreadCountPayload>('notification.get_unread_count', request)
          .pipe(timeout(5000))
      );
      return result;
    } catch (error) {
      this.logger.error('Failed to get unread count via NATS:', error);
      throw error;
    }
  }

  async updatePreferences(request: UpdatePreferencesNatsRequest): Promise<NatsResponse<UpdatePreferencesNatsResponse>> {
    try {
      this.logger.debug('Updating preferences via NATS', request);
      const result = await firstValueFrom(
        this.notificationClient
          .send<NatsResponse<UpdatePreferencesNatsResponse>, UpdatePreferencesNatsRequest>('notification.update_preferences', request)
          .pipe(timeout(5000))
      );
      return result;
    } catch (error) {
      this.logger.error('Failed to update preferences via NATS:', error);
      throw error;
    }
  }

  async getPreferences(request: GetPreferencesNatsRequest): Promise<NatsResponse<GetPreferencesNatsResponse>> {
    try {
      this.logger.debug('Getting preferences via NATS', request);
      const result = await firstValueFrom(
        this.notificationClient
          .send<NatsResponse<GetPreferencesNatsResponse>, GetPreferencesNatsRequest>('notification.get_preferences', request)
          .pipe(timeout(5000))
      );
      return result;
    } catch (error) {
      this.logger.error('Failed to get preferences via NATS:', error);
      throw error;
    }
  }

  async markAllNotificationsRead(request: MarkAllNotificationsReadPayload): Promise<NatsResponse<MarkAllNotificationsResponseDto>> {
    try {
      this.logger.debug('Marking all notifications as read via NATS', request);
      const result = await firstValueFrom(
        this.notificationClient
          .send<NatsResponse<MarkAllNotificationsResponseDto>, MarkAllNotificationsReadPayload>('notification.mark_all_read', request)
          .pipe(timeout(5000))
      );
      return result;
    } catch (error) {
      this.logger.error('Failed to mark all notifications as read via NATS:', error);
      throw error;
    }
  }

  // ============= PROVIDER CONFIG =============

  async upsertProviderConfig(request: UpsertProviderConfigNatsRequest): Promise<NatsResponse<UpsertProviderConfigNatsResponse>> {
    try {
      this.logger.debug('Upserting provider config via NATS', { channel: request.channel, provider: request.provider });
      const result = await firstValueFrom(
        this.notificationClient
          .send<NatsResponse<UpsertProviderConfigNatsResponse>, UpsertProviderConfigNatsRequest>('notification.provider_config.upsert', request)
          .pipe(timeout(10000))
      );
      return result;
    } catch (error) {
      this.logger.error('Failed to upsert provider config via NATS:', error);
      throw error;
    }
  }

  async getProviderConfig(request: GetProviderConfigNatsRequest): Promise<NatsResponse<GetProviderConfigNatsResponse>> {
    try {
      this.logger.debug('Getting provider config via NATS', request);
      const result = await firstValueFrom(
        this.notificationClient
          .send<NatsResponse<GetProviderConfigNatsResponse>, GetProviderConfigNatsRequest>('notification.provider_config.get', request)
          .pipe(timeout(5000))
      );
      return result;
    } catch (error) {
      this.logger.error('Failed to get provider config via NATS:', error);
      throw error;
    }
  }

  async deleteProviderConfig(request: DeleteProviderConfigNatsRequest): Promise<NatsResponse<DeleteProviderConfigNatsResponse>> {
    try {
      this.logger.debug('Deleting provider config via NATS', request);
      const result = await firstValueFrom(
        this.notificationClient
          .send<NatsResponse<DeleteProviderConfigNatsResponse>, DeleteProviderConfigNatsRequest>('notification.provider_config.delete', request)
          .pipe(timeout(5000))
      );
      return result;
    } catch (error) {
      this.logger.error('Failed to delete provider config via NATS:', error);
      throw error;
    }
  }

  async listProviders(): Promise<NatsResponse<ListNotificationProvidersNatsResponse>> {
    try {
      this.logger.debug('Listing notification providers via NATS');
      const result = await firstValueFrom(
        this.notificationClient
          .send<NatsResponse<ListNotificationProvidersNatsResponse>>('notification.provider_config.list_providers', {})
          .pipe(timeout(5000))
      );
      return result;
    } catch (error) {
      this.logger.error('Failed to list providers via NATS:', error);
      throw error;
    }
  }

  // ============= CHANNEL ADDON =============

  async upsertChannelAddon(request: UpsertChannelAddonNatsRequest): Promise<NatsResponse<UpsertChannelAddonNatsResponse>> {
    try {
      this.logger.debug('Upserting channel addon via NATS', { tenantId: request.tenantId, channel: request.channel });
      const result = await firstValueFrom(
        this.notificationClient
          .send<NatsResponse<UpsertChannelAddonNatsResponse>, UpsertChannelAddonNatsRequest>('notification.channel_addon.upsert', request)
          .pipe(timeout(5000))
      );
      return result;
    } catch (error) {
      this.logger.error('Failed to upsert channel addon via NATS:', error);
      throw error;
    }
  }

  async getChannelAddons(request: GetChannelAddonsNatsRequest): Promise<NatsResponse<GetChannelAddonsNatsResponse>> {
    try {
      this.logger.debug('Getting channel addons via NATS', request);
      const result = await firstValueFrom(
        this.notificationClient
          .send<NatsResponse<GetChannelAddonsNatsResponse>, GetChannelAddonsNatsRequest>('notification.channel_addon.get', request)
          .pipe(timeout(5000))
      );
      return result;
    } catch (error) {
      this.logger.error('Failed to get channel addons via NATS:', error);
      throw error;
    }
  }

  async checkChannelAvailability(request: CheckChannelAvailabilityNatsRequest): Promise<NatsResponse<CheckChannelAvailabilityNatsResponse>> {
    try {
      this.logger.debug('Checking channel availability via NATS', request);
      const result = await firstValueFrom(
        this.notificationClient
          .send<NatsResponse<CheckChannelAvailabilityNatsResponse>, CheckChannelAvailabilityNatsRequest>('notification.channel_addon.check', request)
          .pipe(timeout(5000))
      );
      return result;
    } catch (error) {
      this.logger.error('Failed to check channel availability via NATS:', error);
      throw error;
    }
  }

  // ============= TEMPLATE SYNC =============

  async syncTemplates(request: SyncTemplatesNatsRequest): Promise<NatsResponse<SyncTemplatesNatsResponse>> {
    try {
      this.logger.debug('Syncing templates via NATS', request);
      const result = await firstValueFrom(
        this.notificationClient
          .send<NatsResponse<SyncTemplatesNatsResponse>, SyncTemplatesNatsRequest>('notification.sync_templates', request)
          .pipe(timeout(15000))
      );
      return result;
    } catch (error) {
      this.logger.error('Failed to sync templates via NATS:', error);
      throw error;
    }
  }

  // ============= ZALO TEMPLATE MANAGEMENT =============

  async listZaloTemplates(request: ListZaloTemplatesNatsRequest): Promise<NatsResponse<ListZaloTemplatesNatsResponse>> {
    try {
      this.logger.debug('Listing Zalo templates via NATS', request);
      const result = await firstValueFrom(
        this.notificationClient
          .send<NatsResponse<ListZaloTemplatesNatsResponse>, ListZaloTemplatesNatsRequest>('notification.zalo_template.list', request)
          .pipe(timeout(15000))
      );
      return result;
    } catch (error) {
      this.logger.error('Failed to list Zalo templates via NATS:', error);
      throw error;
    }
  }

  async getZaloTemplateDetail(request: GetZaloTemplateDetailNatsRequest): Promise<NatsResponse<GetZaloTemplateDetailNatsResponse>> {
    try {
      this.logger.debug('Getting Zalo template detail via NATS', request);
      const result = await firstValueFrom(
        this.notificationClient
          .send<NatsResponse<GetZaloTemplateDetailNatsResponse>, GetZaloTemplateDetailNatsRequest>('notification.zalo_template.detail', request)
          .pipe(timeout(10000))
      );
      return result;
    } catch (error) {
      this.logger.error('Failed to get Zalo template detail via NATS:', error);
      throw error;
    }
  }

  async getZaloTemplateSampleData(request: GetZaloTemplateSampleDataNatsRequest): Promise<NatsResponse<GetZaloTemplateSampleDataNatsResponse>> {
    try {
      this.logger.debug('Getting Zalo template sample data via NATS', request);
      const result = await firstValueFrom(
        this.notificationClient
          .send<NatsResponse<GetZaloTemplateSampleDataNatsResponse>, GetZaloTemplateSampleDataNatsRequest>('notification.zalo_template.sample_data', request)
          .pipe(timeout(10000))
      );
      return result;
    } catch (error) {
      this.logger.error('Failed to get Zalo template sample data via NATS:', error);
      throw error;
    }
  }

  async getNotifications(request: { staffId: string; tenantId: string; hotelId?: string | null; page?: number; limit?: number }): Promise<NatsResponse<any>> {
    try {
      return await firstValueFrom(
        this.notificationClient.send('notification.get_notifications', request).pipe(timeout(10000))
      );
    } catch (error) {
      this.logger.error('Failed to get notifications via NATS:', error);
      throw error;
    }
  }

  async markAllRead(request: { staffId: string; tenantId: string; timestamp?: string }): Promise<NatsResponse<any>> {
    try {
      return await firstValueFrom(
        this.notificationClient.send('notification.mark_all_read', request).pipe(timeout(5000))
      );
    } catch (error) {
      this.logger.error('Failed to mark all notifications as read via NATS:', error);
      throw error;
    }
  }

}
