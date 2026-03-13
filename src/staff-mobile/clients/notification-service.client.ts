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
}
