// Notification Transformation Utilities
// Handles mapping between NATS notification service responses and API Gateway DTOs

import { NotificationDto, GetNotificationsResponseDto } from '../dto/notification-response.dto';

export interface NatsNotificationResponse {
  id: string;
  recipientId: string;
  title: string;
  message: string;
  type: string;
  priority: string;
  isRead: boolean;
  createdAt: Date | string;
  readAt?: Date | string;
  relatedTask?: {
    id: string;
    roomNumber: string;
    taskType: string;
  };
  data?: Record<string, unknown>;
}

export interface NatsNotificationListResponse {
  notifications: NatsNotificationResponse[];
  total: number;
  page?: number;
  limit?: number;
}

export class NotificationTransformUtil {
  /**
   * Transform NATS notification to API Gateway DTO format
   */
  static transformNotification(natsNotification: NatsNotificationResponse): NotificationDto {
    return {
      id: natsNotification.id,
      recipientId: natsNotification.recipientId,
      title: natsNotification.title,
      message: natsNotification.message,
      type: natsNotification.type.toLowerCase() as any,
      priority: natsNotification.priority.toLowerCase() as any,
      isRead: natsNotification.isRead,
      createdAt: typeof natsNotification.createdAt === 'string' 
        ? natsNotification.createdAt 
        : natsNotification.createdAt.toISOString(),
      readAt: natsNotification.readAt 
        ? (typeof natsNotification.readAt === 'string' 
            ? natsNotification.readAt 
            : natsNotification.readAt.toISOString())
        : undefined,
      relatedTask: natsNotification.relatedTask,
      data: natsNotification.data
    };
  }

  /**
   * Transform NATS notification list response to match frontend expectations
   */
  static transformNotificationListResponse(
    natsResponse: NatsNotificationListResponse,
    page: number = 1,
    limit: number = 10
  ): GetNotificationsResponseDto {
    const transformedNotifications = natsResponse.notifications.map(
      notification => this.transformNotification(notification)
    );

    return {
      notifications: transformedNotifications,
      total: natsResponse.total,
      totalCount: natsResponse.total, // Added for frontend compatibility
      page: natsResponse.page || page,
      currentPage: natsResponse.page || page, // Added for frontend compatibility
      limit: natsResponse.limit || limit,
      totalPages: Math.ceil(natsResponse.total / (natsResponse.limit || limit))
    };
  }

  /**
   * Transform priority from service enum to frontend expected format
   */
  static transformPriority(servicePriority: string): 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT' {
    const priority = servicePriority.toUpperCase();
    switch (priority) {
      case 'LOW':
      case 'MEDIUM': 
      case 'HIGH':
      case 'URGENT':
        return priority as 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
      default:
        return 'MEDIUM';
    }
  }

  /**
   * Calculate unread count from notification list
   */
  static calculateUnreadCount(notifications: NatsNotificationResponse[]): number {
    return notifications.filter(notification => !notification.isRead).length;
  }

  /**
   * Transform notification response to match frontend NotificationListResponse interface
   */
  static transformToFrontendFormat(
    natsResponse: NatsNotificationListResponse,
    page: number = 1,
    limit: number = 10
  ): {
    notifications: Array<{
      id: string;
      type: string;
      title: string;
      message: string;
      priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
      isRead: boolean;
      createdAt: string;
      readAt?: string;
    }>;
    totalCount: number;
    unreadCount: number;
    currentPage: number;
  } {
    const transformedNotifications = natsResponse.notifications.map(notification => ({
      id: notification.id,
      type: notification.type,
      title: notification.title,
      message: notification.message,
      priority: this.transformPriority(notification.priority),
      isRead: notification.isRead,
      createdAt: typeof notification.createdAt === 'string' 
        ? notification.createdAt 
        : notification.createdAt.toISOString(),
      readAt: notification.readAt 
        ? (typeof notification.readAt === 'string' 
            ? notification.readAt 
            : notification.readAt.toISOString())
        : undefined,
    }));

    return {
      notifications: transformedNotifications,
      totalCount: natsResponse.total,
      unreadCount: this.calculateUnreadCount(natsResponse.notifications),
      currentPage: natsResponse.page || page
    };
  }

  /**
   * Validate notification data structure
   */
  static validateNotification(notification: any): boolean {
    return !!(
      notification?.id &&
      notification?.recipientId &&
      notification?.title &&
      notification?.message &&
      notification?.type &&
      notification?.priority &&
      typeof notification?.isRead === 'boolean'
    );
  }
}