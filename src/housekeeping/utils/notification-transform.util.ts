// Notification Transformation Utilities
// Handles mapping between NATS notification service responses and API Gateway DTOs

import { NotificationDto, GetNotificationsResponseDto } from '../dto/notification-response.dto';
import { NotificationsListData, Notification } from '@hotel/contracts/housekeeping/nats';

export class NotificationTransformUtil {
  /**
   * Transform NATS Notification to API Gateway DTO format
   * Notification from contracts already has all required fields
   */
  static transformNotification(notification: Notification): NotificationDto {
    return {
      id: notification.id,
      recipientId: notification.recipientId,
      title: notification.title,
      message: notification.message,
      type: notification.type.toLowerCase() as 'info' | 'warning' | 'error' | 'success',
      priority: notification.priority.toLowerCase() as 'low' | 'medium' | 'high' | 'urgent',
      isRead: notification.isRead,
      createdAt: typeof notification.createdAt === 'string'
        ? notification.createdAt
        : notification.createdAt.toISOString(),
      readAt: notification.readAt
        ? (typeof notification.readAt === 'string'
            ? notification.readAt
            : notification.readAt.toISOString())
        : undefined,
      data: notification.data
    };
  }

  /**
   * Transform NATS notification list response to match frontend expectations
   */
  static transformNotificationListResponse(
    natsResponse: NotificationsListData,
    page: number = 1,
    limit: number = 10
  ): GetNotificationsResponseDto {
    const transformedNotifications = natsResponse.data.map(
      (notification) => this.transformNotification(notification)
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
  static calculateUnreadCount(notifications: Notification[]): number {
    return notifications.filter(notification => !notification.isRead).length;
  }

  /**
   * Transform notification response to match frontend NotificationListResponse interface
   */
  static transformToFrontendFormat(
    natsResponse: NotificationsListData,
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
    const transformedNotifications = natsResponse.data.map(notification => ({
      id: notification.id,
      type: notification.type,
      title: notification.title,
      message: notification.message,
      priority: this.transformPriority(notification.priority),
      isRead: notification.isRead,
      createdAt: typeof notification.createdAt === 'string'
        ? notification.createdAt
        : (notification.createdAt instanceof Date ? notification.createdAt.toISOString() : String(notification.createdAt)),
      readAt: notification.readAt
        ? (typeof notification.readAt === 'string'
            ? notification.readAt
            : (notification.readAt instanceof Date ? notification.readAt.toISOString() : String(notification.readAt)))
        : undefined,
    }));

    return {
      notifications: transformedNotifications,
      totalCount: natsResponse.total,
      unreadCount: this.calculateUnreadCount(natsResponse.data),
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