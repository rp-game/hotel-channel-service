import { Injectable, Inject, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom, timeout } from 'rxjs';

export interface RegisterDeviceRequest {
  staffId: string;
  tenantId: string;
  hotelId: string;
  deviceToken: string;
  platform: 'ios' | 'android';
  deviceModel?: string;
  appVersion?: string;
  osVersion?: string;
}

export interface SendNotificationRequest {
  tenantId: string;
  hotelId: string;
  staffId: string | string[];
  type: string;
  title: string;
  body: string;
  priority: string;
  data?: any;
  icon?: string;
  imageUrl?: string;
  scheduledFor?: Date;
}

export interface NotificationListRequest {
  staffId: string;
  tenantId: string;
  hotelId: string;
  page: number;
  limit: number;
}

@Injectable()
export class NotificationServiceClient {
  private readonly logger = new Logger(NotificationServiceClient.name);

  constructor(
    @Inject('NOTIFICATION_SERVICE') private notificationClient: ClientProxy,
  ) {}

  async registerDevice(request: RegisterDeviceRequest): Promise<any> {
    try {
      this.logger.debug('Registering device via NATS', request);
      const result = await firstValueFrom(
        this.notificationClient
          .send('notification.register_device', request)
          .pipe(timeout(5000))
      );
      return result;
    } catch (error) {
      this.logger.error('Failed to register device via NATS:', error);
      throw error;
    }
  }

  async unregisterDevice(staffId: string, tenantId: string, deviceToken: string): Promise<any> {
    try {
      this.logger.debug('Unregistering device via NATS', { staffId, tenantId, deviceToken });
      const result = await firstValueFrom(
        this.notificationClient
          .send('notification.unregister_device', { staffId, tenantId, deviceToken })
          .pipe(timeout(5000))
      );
      return result;
    } catch (error) {
      this.logger.error('Failed to unregister device via NATS:', error);
      throw error;
    }
  }

  async getMobileNotifications(request: NotificationListRequest): Promise<any> {
    try {
      this.logger.debug('Getting mobile notifications via NATS', request);
      const result = await firstValueFrom(
        this.notificationClient
          .send('notification.get_mobile_notifications', request)
          .pipe(timeout(10000))
      );
      return result;
    } catch (error) {
      this.logger.error('Failed to get mobile notifications via NATS:', error);
      throw error;
    }
  }

  async markNotificationsRead(staffId: string, tenantId: string, notificationIds: string[]): Promise<any> {
    try {
      this.logger.debug('Marking notifications as read via NATS', { staffId, tenantId, notificationIds });
      const result = await firstValueFrom(
        this.notificationClient
          .send('notification.mark_read', { staffId, tenantId, notificationIds })
          .pipe(timeout(5000))
      );
      return result;
    } catch (error) {
      this.logger.error('Failed to mark notifications as read via NATS:', error);
      throw error;
    }
  }

  async sendNotification(request: SendNotificationRequest): Promise<any> {
    try {
      this.logger.debug('Sending notification via NATS', request);
      const result = await firstValueFrom(
        this.notificationClient
          .send('notification.send', request)
          .pipe(timeout(5000))
      );
      return result;
    } catch (error) {
      this.logger.error('Failed to send notification via NATS:', error);
      throw error;
    }
  }

  async getUnreadCount(staffId: string, tenantId: string, hotelId: string): Promise<any> {
    try {
      this.logger.debug('Getting unread count via NATS', { staffId, tenantId, hotelId });
      const result = await firstValueFrom(
        this.notificationClient
          .send('notification.get_unread_count', { staffId, tenantId, hotelId })
          .pipe(timeout(5000))
      );
      return result;
    } catch (error) {
      this.logger.error('Failed to get unread count via NATS:', error);
      throw error;
    }
  }

  async markAllNotificationsRead(request: {
    staffId: string;
    tenantId: string;
    timestamp?: string;
  }): Promise<any> {
    try {
      this.logger.debug('Marking all notifications as read via NATS', request);
      const result = await firstValueFrom(
        this.notificationClient
          .send('notification.mark_all_read', request)
          .pipe(timeout(5000))
      );
      return result;
    } catch (error) {
      this.logger.error('Failed to mark all notifications as read via NATS:', error);
      throw error;
    }
  }
}