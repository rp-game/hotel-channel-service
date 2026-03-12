import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom, map } from 'rxjs';
import { AxiosResponse } from 'axios';
import { ServiceResponse } from '../common/interfaces/service-response.interface';

// NATS Clients
import { HousekeepingServiceClient } from './clients/housekeeping-service.client';
import { BookingServiceClient } from './clients/booking-service.client';
import { UserServiceClient } from './clients/user-service.client';
import { NotificationServiceClient } from './clients/notification-service.client';

// DTOs — Auth
import { ZaloAuthDto, LinkZaloAccountDto, SelectHotelDto, MobileAuthResponseDto, StaffHotelInfo } from '@hotel/contracts/auth';
// DTOs — Notification
import { RegisterDeviceDto, DeviceRegistrationResponseDto, MarkNotificationReadDto, NotificationListResponseDto, NotificationType, NotificationPriority, GetUnreadCountResponseDto, StaffNotificationSettingsDto } from '@hotel/contracts/notification';
import { MarkAllNotificationsReadDto, MarkAllNotificationsResponseDto, UnregisterDeviceDto, UnregisterDeviceResponseDto } from '@hotel/contracts/notification';
import { UpdatePreferencesNatsResponse, GetPreferencesNatsResponse, DeleteNotificationResponseDto } from '@hotel/contracts/notification/nats';
// DTOs — Booking (checkout)
import {
  MobileCheckoutRequestDto, QRCheckoutRequestDto,
  CheckoutInfoResponseDto, MobileCheckoutResponseDto, CheckoutStatus,
  CompleteCheckoutRequestDto,
} from '@hotel/contracts/booking';
import {
  StartCheckoutData, CompleteCheckoutData,
  CheckoutHistoryData, CheckoutItemsData,
  CheckoutStatsData, SearchCheckoutsData,
  ValidateQRData, ReadyRoomsData,
  CheckoutDetailData,
} from '@hotel/contracts';
// DTOs — User (dashboard, quick actions, profile)
import {
  QuickActionExecuteDto, QuickActionResponseDto,
  FeedbackDto, FeedbackResponseDto, ChangePasswordDto, ChangePasswordResponseDto, AvatarUploadResponseDto, StaffScheduleResponseDto, PerformanceDataDto,
  StaffProfileDto, PublicUserDto, PublicUserListResponseDto, UpdateProfileDto,
  QuickStatsResponseDto, PhotoUploadContextDto, PhotoUploadResultDto, BatchPhotoUploadResultDto, ClockInOutDto,
} from '@hotel/contracts/user';
import { StaffStatus } from '@hotel/contracts/user';
// DTOs — Housekeeping
import { QuickCompleteTaskDto, QuickCompleteTaskResponseDto, CleaningTaskStatsNatsResponse, SearchTasksNatsResponse, MobileTaskResponse, SearchTasksFilters, StartTimerNatsResponse, PauseTimerNatsResponse, ResumeTimerNatsResponse, AddTaskNotesNatsResponse } from '@hotel/contracts/housekeeping';
import { NatsResponse } from '@hotel/contracts/common';

@Injectable()
export class StaffMobileService {
  private authServiceUrl: string;
  private userServiceUrl: string;
  private notificationServiceUrl: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
    private readonly housekeepingClient: HousekeepingServiceClient,
    private readonly bookingClient: BookingServiceClient,
    private readonly userClient: UserServiceClient,
    private readonly notificationClient: NotificationServiceClient,
  ) {
    this.authServiceUrl = this.configService.get<string>('AUTH_SERVICE_URL') || 'http://localhost:3001';
    this.userServiceUrl = this.configService.get<string>('USER_SERVICE_URL') || 'http://localhost:3002';
    this.notificationServiceUrl = this.configService.get<string>('NOTIFICATION_SERVICE_URL') || 'http://localhost:3010';
  }

  // ==================== AUTHENTICATION METHODS ====================


  async authenticateWithZalo(zaloAuthDto: ZaloAuthDto): Promise<ServiceResponse<MobileAuthResponseDto>> {
    try {
      const response = await firstValueFrom(
        this.httpService.post<any>(`${this.authServiceUrl}/auth/zalo`, zaloAuthDto)
          .pipe(map((response: AxiosResponse) => response.data))
      );
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: error.response?.status || 500,
        error: error.response?.data?.message || 'Zalo authentication failed',
      };
    }
  }

  async linkZaloAccount(linkZaloAccountDto: LinkZaloAccountDto): Promise<ServiceResponse> {
    try {
      const response = await firstValueFrom(
        this.httpService.post<any>(`${this.userServiceUrl}/staff/link-zalo-account`, linkZaloAccountDto)
          .pipe(map((response: AxiosResponse) => response.data))
      );
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: error.response?.status || 500,
        error: error.response?.data?.message || 'Account linking failed',
      };
    }
  }

  async getStaffHotels(staffId: string, tenantId: string): Promise<ServiceResponse<StaffHotelInfo[]>> {
    try {
      const response = await firstValueFrom(
        this.httpService.get<any>(`${this.userServiceUrl}/staff/${staffId}/hotels`, {
          params: { tenantId }
        }).pipe(map((response: AxiosResponse) => response.data))
      );
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: error.response?.status || 500,
        error: error.response?.data?.message || 'Failed to get staff hotels',
      };
    }
  }

  async selectHotel(staffId: string, selectHotelDto: SelectHotelDto): Promise<ServiceResponse> {
    try {
      const response = await firstValueFrom(
        this.httpService.post<any>(`${this.userServiceUrl}/staff/${staffId}/select-hotel`, selectHotelDto)
          .pipe(map((response: AxiosResponse) => response.data))
      );
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: error.response?.status || 500,
        error: error.response?.data?.message || 'Hotel selection failed',
      };
    }
  }

  // ==================== TASK MANAGEMENT METHODS (NATS) ====================

  async getMobileTasks(
    staffId: string, 
    tenantId: string, 
    hotelId: string, 
    page = 1, 
    limit = 20,
    filters?: any
  ): Promise<ServiceResponse<any>> {
    try {
      const taskFilters = {
        assignedToId: staffId,
        page,
        limit,
        ...filters
      };
      
      const response = await this.housekeepingClient.findTasks(tenantId, hotelId, taskFilters);
      
      // Transform response to match MobileTaskListResponse format
      const responseData = response.data || { data: [], total: 0, page, limit };
      const transformedData = {
        data: responseData.data || [],
        total: responseData.total || 0,
        page: responseData.page || page,
        limit: responseData.limit || limit,
        hasNext: (responseData.page || page) * (responseData.limit || limit) < (responseData.total || 0),
        hasPrev: (responseData.page || page) > 1,
        totalCount: responseData.total || 0,
      };
      
      return {
        statusCode: 200,
        data: transformedData,
      };
    } catch (error) {
      return {
        statusCode: 500,
        error: error.message || 'Failed to get mobile tasks',
      };
    }
  }

  async getTaskById(taskId: string, tenantId: string, hotelId: string): Promise<ServiceResponse<any>> {
    try {
      const response = await this.housekeepingClient.findTaskById(taskId, tenantId, hotelId);
      
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: 500,
        error: error.message || 'Failed to get task',
      };
    }
  }

  async getRecentTasks(staffId: string, tenantId: string, hotelId: string, limit = 5): Promise<ServiceResponse<NatsResponse<MobileTaskResponse[]>>> {
    try {
      const response = await this.housekeepingClient.getRecentTasks(tenantId, hotelId, staffId, limit);

      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: 500,
        error: error.message || 'Failed to get recent tasks',
      };
    }
  }

  async getTaskStats(staffId: string, tenantId: string, hotelId: string): Promise<ServiceResponse<CleaningTaskStatsNatsResponse>> {
    try {
      const response = await this.housekeepingClient.getTaskStats(tenantId, hotelId, staffId);
      
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: 500,
        error: error.message || 'Failed to get task stats',
      };
    }
  }

  async searchTasks(
    staffId: string,
    tenantId: string,
    hotelId: string,
    query: string,
    filters?: SearchTasksFilters
  ): Promise<ServiceResponse<SearchTasksNatsResponse>> {
    try {
      const response = await this.housekeepingClient.searchTasks(tenantId, hotelId, query, {
        assignedToId: staffId,
        ...filters
      });
      
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: 500,
        error: error.message || 'Failed to search tasks',
      };
    }
  }

  async getRoomTasks(roomNumber: string, tenantId: string, hotelId: string): Promise<ServiceResponse<NatsResponse<MobileTaskResponse[]>>> {
    try {
      const response = await this.housekeepingClient.getRoomTasks(tenantId, hotelId, roomNumber);
      
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: 500,
        error: error.message || 'Failed to get room tasks',
      };
    }
  }

  async startTask(taskId: string, staffId: string, tenantId: string, hotelId: string): Promise<ServiceResponse<StartTimerNatsResponse>> {
    try {
      const response = await this.housekeepingClient.startTimer(taskId, staffId, tenantId, hotelId);
      
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: 500,
        error: error.message || 'Failed to start task',
      };
    }
  }

  async pauseTask(taskId: string, staffId: string, tenantId: string, hotelId: string, notes?: string): Promise<ServiceResponse<PauseTimerNatsResponse>> {
    try {
      const response = await this.housekeepingClient.pauseTimer(taskId, staffId, tenantId, hotelId, notes);
      
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: 500,
        error: error.message || 'Failed to pause task',
      };
    }
  }

  async resumeTask(taskId: string, staffId: string, tenantId: string, hotelId: string): Promise<ServiceResponse<ResumeTimerNatsResponse>> {
    try {
      const response = await this.housekeepingClient.resumeTimer(taskId, staffId, tenantId, hotelId);
      
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: 500,
        error: error.message || 'Failed to resume task',
      };
    }
  }

  async addTaskNotes(
    taskId: string, 
    staffId: string, 
    tenantId: string, 
    hotelId: string, 
    notes: string, 
    photos?: string[]
  ): Promise<ServiceResponse<AddTaskNotesNatsResponse>> {
    try {
      const response = await this.housekeepingClient.addTaskNotes(taskId, staffId, tenantId, hotelId, notes, photos);
      
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: 500,
        error: error.message || 'Failed to add task notes',
      };
    }
  }

  // ==================== CHECKOUT METHODS ====================

  async getCheckoutInfo(identifier: string, tenantId: string, hotelId: string, isBookingId: boolean = false): Promise<ServiceResponse<CheckoutInfoResponseDto>> {
    try {
      if (!isBookingId) {
        return {
          statusCode: 400,
          error: 'Please provide bookingId as query parameter. Room number lookup via NATS not yet implemented.',
        };
      }

      const response = await this.bookingClient.getCheckoutItems(
        identifier,
        tenantId,
        hotelId
      );

      if (!response.data) {
        return {
          statusCode: 404,
          error: 'Checkout information not found',
        };
      }

      const { booking, rooms, services } = response.data;

      return {
        statusCode: 200,
        data: {
          id: booking.id,
          roomNumber: rooms?.[0]?.roomNumber || 'N/A',
          guestName: booking.guestName,
          guestPhone: '', // not available in booking entity
          expectedCheckoutTime: booking.checkOutDate || '',
          checkInTime: booking.checkInDate || '',
          totalAmount: booking.totalAmount.toString(),
          paidAmount: (booking.paidAmount ?? 0).toString(),
          balance: (booking.totalAmount - (booking.paidAmount ?? 0)).toString(),
          adults: rooms?.reduce((sum, r) => sum + (r.adultCount || 0), 0) || 0,
          children: rooms?.reduce((sum, r) => sum + (r.childCount || 0), 0) || 0,
          additionalServices: services,
          status: CheckoutStatus.PENDING,
          isOverdue: false,
        },
      };
    } catch (error) {
      return {
        statusCode: error.response?.status || 500,
        error: error.response?.data?.message || 'Failed to get checkout info',
      };
    }
  }

  async getCheckoutDetail(
    identifier: string, tenantId: string, hotelId: string, isBookingId: boolean = false
  ): Promise<ServiceResponse<CheckoutDetailData>> {
    try {
      if (!isBookingId) {
        return {
          statusCode: 400,
          error: 'Please provide bookingId as query parameter. Room number lookup not yet implemented.',
        };
      }

      const result = await this.bookingClient.getCheckoutDetail(identifier, tenantId, hotelId);
      if (!result.data) {
        return {
          statusCode: 404,
          error: result.message?.en || 'Checkout detail not found',
        };
      }

      return {
        statusCode: 200,
        data: result.data,
      };
    } catch (error) {
      return {
        statusCode: error.response?.status || 500,
        error: error.response?.data?.message || 'Failed to get checkout detail',
      };
    }
  }

  async performMobileCheckout(
    identifier: string,
    staffId: string,
    tenantId: string,
    hotelId: string,
    checkoutDto: MobileCheckoutRequestDto
  ): Promise<ServiceResponse<MobileCheckoutResponseDto>> {
    try {
      // Use identifier as bookingId (should be passed as query param)
      // TODO: If roomNumber is passed, implement room->booking lookup via NATS
      const response = await this.bookingClient.completeCheckout(
        identifier,
        staffId,
        tenantId,
        hotelId,
        {
          bookingId: identifier,
          notes: checkoutDto.notes || `Checkout for room ${checkoutDto.roomNumber}. Condition: ${checkoutDto.inspection?.roomCondition}`,
          damages: checkoutDto.inspection?.damages as Record<string, unknown>[] | undefined,
          services: [],
        }
      );

      return {
        statusCode: 200,
        data: {
          success: true,
          checkoutId: identifier,
          message: 'Mobile checkout completed successfully',
          bookingStatus: response.data?.status || 'CHECKED_OUT',
          roomStatus: 'CLEANED',
          completedAt: new Date().toISOString(),
        },
      };
    } catch (error) {
      return {
        statusCode: error.response?.status || 500,
        error: error.response?.data?.message || 'Mobile checkout failed',
      };
    }
  }

  async performQRCheckout(
    staffId: string,
    tenantId: string,
    hotelId: string,
    qrCheckoutDto: QRCheckoutRequestDto
  ): Promise<ServiceResponse<MobileCheckoutResponseDto>> {
    try {
      // First validate the QR code to get booking info
      const qrValidation = await this.bookingClient.validateQRCode(
        qrCheckoutDto.qrCodeData,
        tenantId,
        hotelId
      );

      if (!qrValidation.data?.isValid || !qrValidation.data?.bookingId) {
        return {
          statusCode: 400,
          error: qrValidation.data?.message || 'Invalid QR code',
        };
      }

      // Complete the checkout
      const response = await this.bookingClient.completeCheckout(
        qrValidation.data.bookingId,
        staffId,
        tenantId,
        hotelId,
        {
          bookingId: qrValidation.data.bookingId,
          notes: `QR Checkout - Room Condition: ${qrCheckoutDto.inspection?.roomCondition}`,
          damages: qrCheckoutDto.inspection?.damages as Record<string, unknown>[] | undefined,
          services: [],
        }
      );

      return {
        statusCode: 200,
        data: {
          success: true,
          checkoutId: qrValidation.data.bookingId,
          message: 'QR checkout completed successfully',
          bookingStatus: response.data?.status || 'CHECKED_OUT',
          roomStatus: 'CLEANED',
          completedAt: new Date().toISOString(),
        },
      };
    } catch (error) {
      return {
        statusCode: error.response?.status || 500,
        error: error.response?.data?.message || 'QR checkout failed',
      };
    }
  }

  // ==================== NOTIFICATION METHODS ====================

  async registerDevice(
    staffId: string, 
    tenantId: string, 
    hotelId: string, 
    registerDeviceDto: RegisterDeviceDto
  ): Promise<ServiceResponse<DeviceRegistrationResponseDto>> {
    try {
      const response = await this.notificationClient.registerDevice({
        staffId,
        tenantId,
        hotelId,
        deviceToken: registerDeviceDto.deviceToken,
        platform: registerDeviceDto.platform,
        deviceModel: registerDeviceDto.deviceModel,
        appVersion: registerDeviceDto.appVersion,
        osVersion: registerDeviceDto.osVersion,
      });

      return {
        statusCode: 200,
        data: response.data,
      };
    } catch (error) {
      return {
        statusCode: 500,
        error: error.message || 'Device registration failed',
      };
    }
  }

  async getMobileNotifications(
    staffId: string, 
    tenantId: string, 
    hotelId: string, 
    page = 1, 
    limit = 20
  ): Promise<ServiceResponse<NotificationListResponseDto>> {
    try {
      const response = await this.notificationClient.getMobileNotifications({
        staffId,
        tenantId,
        hotelId,
        page,
        limit
      });

      return {
        statusCode: 200,
        data: response.data,
      };
    } catch (error) {
      // Fallback to empty response when notification service is unavailable
      if (error.message && error.message.includes('no subscribers')) {
        return {
          statusCode: 200,
          data: {
            notifications: [],
            total: 0,
            unreadCount: 0,
            page,
            limit
          }
        };
      }
      
      return {
        statusCode: 500,
        error: error.message || 'Failed to get notifications',
      };
    }
  }

  async markNotificationsRead(
    staffId: string, 
    tenantId: string, 
    markReadDto: MarkNotificationReadDto
  ): Promise<ServiceResponse> {
    try {
      const response = await this.notificationClient.markNotificationsRead({
        staffId,
        tenantId,
        notificationIds: markReadDto.notificationIds,
      });

      return {
        statusCode: 200,
        data: response.data,
      };
    } catch (error) {
      // Fallback when notification service is unavailable
      if (error.message && error.message.includes('no subscribers')) {
        return {
          statusCode: 200,
          data: {
            success: true,
            message: 'Notifications marked as read (service unavailable)'
          }
        };
      }
      
      return {
        statusCode: 500,
        error: error.message || 'Failed to mark notifications as read',
      };
    }
  }


  // ==================== DASHBOARD METHODS (NATS) ====================

  async getMobileDashboard(
    staffId: string, 
    tenantId: string, 
    hotelId: string
  ): Promise<ServiceResponse<any>> {
    try {
      // Fetch all required data in parallel using NATS (with fallbacks for missing handlers)
      const [staffInfo, taskStats, occupancy, currentShift] = await Promise.all([
        this.userClient.getStaffProfile(staffId, tenantId, hotelId),
        this.housekeepingClient.getTaskStats(tenantId, hotelId, staffId),
        this.bookingClient.getHotelOccupancy(tenantId, hotelId),
        this.housekeepingClient.getCurrentShift(staffId, tenantId, hotelId),
      ]);

      // Mock performance data until handler is implemented
      const taskStatsData = taskStats?.data || { total: 0, completed: 0, pending: 0, inProgress: 0 };
      const performance = {
        tasksCompletedToday: taskStatsData.completed || 0,
        averageTaskTime: 30, // minutes
        qualityScore: 4.5,
        productivity: 85,
      };

      const dashboardData = {
        staffInfo,
        taskStats,
        occupancy,
        performance,
        currentShift
      };

      return {
        statusCode: 200,
        data: dashboardData,
      };
    } catch (error) {
      return {
        statusCode: 500,
        error: error.message || 'Failed to get mobile dashboard',
      };
    }
  }

  async getQuickStats(staffId: string, tenantId: string, hotelId: string): Promise<ServiceResponse<QuickStatsResponseDto>> {
    try {
      const [taskStats, shiftInfo] = await Promise.all([
        this.housekeepingClient.getTaskStats(tenantId, hotelId, staffId),
        this.housekeepingClient.getCurrentShift(staffId, tenantId, hotelId),
      ]);

      const taskStatsData = taskStats?.data || { total: 0, completed: 0, pending: 0, inProgress: 0 };
      const shiftData = shiftInfo?.data || { status: 'not_started', hoursWorked: 0 };
      const quickStats = {
        tasksToday: taskStatsData.total || 0,
        tasksCompleted: taskStatsData.completed || 0,
        tasksPending: taskStatsData.pending || 0,
        currentShift: shiftData.status || 'not_started',
        hoursWorked: shiftData.hoursWorked || 0,
      };

      return {
        statusCode: 200,
        data: quickStats,
      };
    } catch (error) {
      return {
        statusCode: 500,
        error: error.message || 'Failed to get quick stats',
      };
    }
  }

  async getCurrentShift(staffId: string, tenantId: string, hotelId: string): Promise<ServiceResponse> {
    try {
      const response = await this.housekeepingClient.getCurrentShift(staffId, tenantId, hotelId);
      
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: 500,
        error: error.message || 'Failed to get current shift',
      };
    }
  }

  async clockIn(staffId: string, tenantId: string, hotelId: string, clockData?: ClockInOutDto): Promise<ServiceResponse> {
    try {
      const response = await this.housekeepingClient.clockIn(staffId, tenantId, hotelId);
      
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: 500,
        error: error.message || 'Failed to clock in',
      };
    }
  }

  async clockOut(staffId: string, tenantId: string, hotelId: string, clockData?: ClockInOutDto): Promise<ServiceResponse> {
    try {
      const response = await this.housekeepingClient.clockOut(staffId, tenantId, hotelId);
      
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: 500,
        error: error.message || 'Failed to clock out',
      };
    }
  }

  async executeQuickAction(
    staffId: string, 
    tenantId: string, 
    hotelId: string, 
    actionDto: QuickActionExecuteDto
  ): Promise<ServiceResponse<QuickActionResponseDto>> {
    try {
      const response = await firstValueFrom(
        this.httpService.post<any>(`${this.userServiceUrl}/staff/quick-actions/${actionDto.actionId}`, {
          ...actionDto.parameters,
          staffId,
          tenantId,
          hotelId
        }).pipe(map((response: AxiosResponse) => response.data))
      );
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: error.response?.status || 500,
        error: error.response?.data?.message || 'Quick action execution failed',
      };
    }
  }

  // ==================== UTILITY METHODS ====================

  async quickUploadPhoto(
    staffId: string,
    tenantId: string,
    hotelId: string,
    file: Express.Multer.File,
    context?: PhotoUploadContextDto
  ): Promise<ServiceResponse<PhotoUploadResultDto>> {
    try {
      // This would integrate with existing file upload service
      const formData = new FormData();
      formData.append('file', new Blob([file.buffer]), file.originalname);
      formData.append('staffId', staffId);
      formData.append('tenantId', tenantId);
      formData.append('hotelId', hotelId);
      
      if (context) {
        Object.keys(context).forEach(key => {
          if (context[key]) {
            formData.append(key, context[key]);
          }
        });
      }

      // Implementation would depend on your existing file upload service
      const response = await firstValueFrom(
        this.httpService.post<any>(`${this.userServiceUrl}/staff/photos/quick-upload`, formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }).pipe(map((response: AxiosResponse) => response.data))
      );
      
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: error.response?.status || 500,
        error: error.response?.data?.message || 'Photo upload failed',
      };
    }
  }

  async batchUploadPhotos(
    staffId: string,
    tenantId: string,
    hotelId: string,
    files: Express.Multer.File[],
    context?: PhotoUploadContextDto
  ): Promise<ServiceResponse<BatchPhotoUploadResultDto>> {
    try {
      const formData = new FormData();
      
      files.forEach((file, index) => {
        formData.append(`files[${index}]`, new Blob([file.buffer]), file.originalname);
      });
      
      formData.append('staffId', staffId);
      formData.append('tenantId', tenantId);
      formData.append('hotelId', hotelId);
      
      if (context) {
        Object.keys(context).forEach(key => {
          if (context[key]) {
            formData.append(key, context[key]);
          }
        });
      }

      const response = await firstValueFrom(
        this.httpService.post<any>(`${this.userServiceUrl}/staff/photos/batch-upload`, formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }).pipe(map((response: AxiosResponse) => response.data))
      );
      
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: error.response?.status || 500,
        error: error.response?.data?.message || 'Batch photo upload failed',
      };
    }
  }

  // ==================== USER METHODS ====================

  async getUserPublicInfo(userId: string, tenantId: string, hotelId: string): Promise<ServiceResponse<PublicUserDto>> {
    try {
      const response = await this.userClient.getStaffById(userId, tenantId, hotelId);
      if (!response.success || !response.data) {
        return { statusCode: 404, error: response.message?.en || 'User not found' };
      }
      const user = response.data;
      const publicUser: PublicUserDto = {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role || '',
        status: user.status || '',
        avatar: user.avatar,
        position: undefined,
      };
      return { statusCode: 200, data: publicUser };
    } catch (error) {
      return { statusCode: 500, error: error.message || 'Failed to get user public info' };
    }
  }

  async getUsersPublicList(tenantId: string, hotelId: string, page: number, limit: number, search?: string): Promise<ServiceResponse<PublicUserListResponseDto>> {
    try {
      const response = await this.userClient.getStaffList(tenantId, hotelId, page, limit, search);
      if (!response.success || !response.data) {
        return { statusCode: 500, error: response.message?.en || 'Failed to get users list' };
      }
      const { data: users, total } = response.data;
      const publicUsers: PublicUserDto[] = users.map(u => ({
        id: u.id,
        firstName: u.firstName,
        lastName: u.lastName,
        email: u.email,
        role: u.roles?.[0] || '',
        status: u.staffStatus || '',
        avatar: undefined,
        position: undefined,
      }));
      const result: PublicUserListResponseDto = {
        data: publicUsers,
        total,
        page,
        limit,
        hasNext: page * limit < total,
        hasPrev: page > 1,
      };
      return { statusCode: 200, data: result };
    } catch (error) {
      return { statusCode: 500, error: error.message || 'Failed to get users list' };
    }
  }

  async getCurrentUserProfile(staffId: string, tenantId: string, hotelId: string): Promise<ServiceResponse<StaffProfileDto>> {
    try {
      const response = await this.userClient.getStaffById(staffId, tenantId, hotelId);
      if (!response.success || !response.data) {
        return { statusCode: 404, error: response.message?.en || 'Profile not found' };
      }
      const user = response.data;
      const profile: StaffProfileDto = {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: undefined,
        role: user.role || '',
        status: (user.status as StaffStatus) || StaffStatus.ACTIVE,
        avatar: user.avatar,
        tenantId: user.tenantId,
        hotelId: user.hotelId || '',
        permissions: undefined,
        department: undefined,
        position: undefined,
        hireDate: undefined,
        emergencyContact: undefined,
        preferences: undefined,
        metadata: undefined,
        createdAt: '',
        updatedAt: '',
      };
      return { statusCode: 200, data: profile };
    } catch (error) {
      return { statusCode: 500, error: error.message || 'Failed to get user profile' };
    }
  }

  async updateCurrentUserProfile(staffId: string, tenantId: string, hotelId: string, updateProfileDto: UpdateProfileDto): Promise<ServiceResponse<StaffProfileDto>> {
    try {
      const response = await this.userClient.updateStaffProfile(staffId, tenantId, hotelId, updateProfileDto);
      if (!response.success || !response.data) {
        return { statusCode: 400, error: response.message?.en || 'Failed to update profile' };
      }
      const user = response.data;
      const profile: StaffProfileDto = {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: undefined,
        role: user.role || '',
        status: (user.status as StaffStatus) || StaffStatus.ACTIVE,
        avatar: user.avatar,
        tenantId: user.tenantId,
        hotelId: user.hotelId || '',
        permissions: undefined,
        department: undefined,
        position: undefined,
        hireDate: undefined,
        emergencyContact: undefined,
        preferences: undefined,
        metadata: undefined,
        createdAt: '',
        updatedAt: '',
      };
      return { statusCode: 200, data: profile };
    } catch (error) {
      return { statusCode: 500, error: error.message || 'Failed to update user profile' };
    }
  }

  // ==================== MISSING TASK/CHECKOUT METHODS ====================

  async updateMobileTask(taskId: string, staffId: string, tenantId: string, hotelId: string, updateDto: any): Promise<ServiceResponse<any>> {
    try {
      // Update task via housekeeping service
      const response = await this.housekeepingClient.updateTask(taskId, staffId, tenantId, hotelId, updateDto);
      
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: 500,
        error: error.message || 'Failed to update task',
      };
    }
  }

  async getTodayCheckoutStats(tenantId: string, hotelId: string): Promise<ServiceResponse<CheckoutStatsData>> {
    const result = await this.bookingClient.getTodayCheckoutStats(tenantId, hotelId);
    return {
      statusCode: 200,
      data: result.data,
    };
  }

  async getCheckoutHistory(staffId: string = '', tenantId: string, hotelId: string, page: number, limit: number): Promise<ServiceResponse<CheckoutHistoryData>> {
    const result = await this.bookingClient.getCheckoutHistory(tenantId, hotelId, staffId || 'system', { page, limit });
    return {
      statusCode: 200,
      data: result.data,
    };
  }

  async searchCheckouts(tenantId: string, hotelId: string, query: string): Promise<ServiceResponse<SearchCheckoutsData>> {
    const result = await this.bookingClient.searchCheckouts(tenantId, hotelId, query, {});
    return {
      statusCode: 200,
      data: result.data,
    };
  }

  async validateQRCode(tenantId: string, hotelId: string, qrCode: string): Promise<ServiceResponse<ValidateQRData>> {
    const result = await this.bookingClient.validateQRCode(qrCode, tenantId, hotelId);
    return {
      statusCode: 200,
      data: result.data,
    };
  }

  async getRoomsReadyForCheckout(tenantId: string, hotelId: string): Promise<ServiceResponse<ReadyRoomsData>> {
    const result = await this.bookingClient.getRoomsReadyForCheckout(tenantId, hotelId);
    return {
      statusCode: 200,
      data: result.data,
    };
  }

  async getCheckoutItems(bookingId: string, tenantId: string, hotelId: string): Promise<ServiceResponse<CheckoutItemsData>> {
    const result = await this.bookingClient.getCheckoutItems(bookingId, tenantId, hotelId);
    return {
      statusCode: 200,
      data: result.data,
    };
  }

  async startCheckout(bookingId: string, staffId: string, tenantId: string, hotelId: string): Promise<ServiceResponse<StartCheckoutData>> {
    const result = await this.bookingClient.startCheckout(bookingId, staffId, tenantId, hotelId);
    return {
      statusCode: 200,
      data: result.data,
    };
  }

  async completeCheckout(bookingId: string, staffId: string, tenantId: string, hotelId: string, checkoutData: CompleteCheckoutRequestDto): Promise<ServiceResponse<CompleteCheckoutData>> {
    const result = await this.bookingClient.completeCheckout(bookingId, staffId, tenantId, hotelId, checkoutData);
    return {
      statusCode: 200,
      data: result.data,
    };
  }

  // ==================== MISSING NOTIFICATION METHODS ====================

  async getUnreadNotificationCount(staffId: string, tenantId: string, hotelId: string): Promise<ServiceResponse<GetUnreadCountResponseDto>> {
    try {
      const response = await this.notificationClient.getUnreadCount({ staffId, tenantId, hotelId });

      return {
        statusCode: 200,
        data: response.data,
      };
    } catch (error) {
      // If notification service is not available, return default count of 0
      if (error.message && error.message.includes('no subscribers')) {
        return {
          statusCode: 200,
          data: { count: 0 },
        };
      }
      
      return {
        statusCode: 200, // Return 200 instead of 500 to prevent error propagation
        data: { count: 0 }, // Provide fallback data
      };
    }
  }

  async deleteNotification(notificationId: string, staffId: string, tenantId: string): Promise<ServiceResponse<DeleteNotificationResponseDto>> {
    // TODO: Implement notification deletion via NATS when handler is available
    return {
      statusCode: 200,
      data: { id: notificationId, status: 'deleted' },
    };
  }

  async updateNotificationSettings(staffId: string, tenantId: string, settings: StaffNotificationSettingsDto): Promise<ServiceResponse<UpdatePreferencesNatsResponse>> {
    try {
      const response = await this.notificationClient.updatePreferences({
        staffId,
        tenantId,
        preferences: {
          pushEnabled: settings.pushEnabled,
          smsEnabled: settings.smsEnabled,
          emailEnabled: settings.emailEnabled,
          quietHours: settings.quietHoursStart && settings.quietHoursEnd
            ? { start: settings.quietHoursStart, end: settings.quietHoursEnd }
            : undefined,
          notificationTypes: {
            taskAssignments: settings.taskAssignments,
            urgentRequests: settings.urgentRequests,
            scheduleChanges: settings.scheduleChanges,
            systemAlerts: settings.systemAlerts,
            teamMessages: settings.teamMessages,
            checkoutReminders: settings.checkoutReminders,
            maintenanceAlerts: settings.maintenanceAlerts,
            soundEnabled: settings.soundEnabled,
            vibrationEnabled: settings.vibrationEnabled,
          },
        },
      });
      return { statusCode: 200, data: response.data };
    } catch (error) {
      return { statusCode: 500, error: error.message || 'Failed to update notification settings' };
    }
  }

  async getNotificationSettings(staffId: string, tenantId: string): Promise<ServiceResponse<StaffNotificationSettingsDto>> {
    try {
      const response = await this.notificationClient.getPreferences({ staffId, tenantId });
      const prefs = response.data?.preferences || {};
      const types = prefs.notificationTypes || {};
      return {
        statusCode: 200,
        data: {
          pushEnabled: prefs.pushEnabled ?? true,
          emailEnabled: prefs.emailEnabled ?? true,
          smsEnabled: prefs.smsEnabled ?? false,
          taskAssignments: types.taskAssignments ?? true,
          urgentRequests: types.urgentRequests ?? true,
          scheduleChanges: types.scheduleChanges ?? true,
          systemAlerts: types.systemAlerts ?? true,
          teamMessages: types.teamMessages ?? true,
          checkoutReminders: types.checkoutReminders ?? true,
          maintenanceAlerts: types.maintenanceAlerts ?? true,
          soundEnabled: types.soundEnabled ?? true,
          vibrationEnabled: types.vibrationEnabled ?? true,
          quietHoursStart: prefs.quietHours?.start,
          quietHoursEnd: prefs.quietHours?.end,
        },
      };
    } catch (error) {
      return {
        statusCode: 200,
        data: {
          pushEnabled: true, emailEnabled: true, smsEnabled: false,
          taskAssignments: true, urgentRequests: true, scheduleChanges: true,
          systemAlerts: true, teamMessages: true, checkoutReminders: true,
          maintenanceAlerts: true, soundEnabled: true, vibrationEnabled: true,
        },
      };
    }
  }

  // ==================== NEW ENDPOINTS IMPLEMENTATION ====================

  async changePassword(
    staffId: string, 
    tenantId: string, 
    changePasswordDto: ChangePasswordDto
  ): Promise<ServiceResponse<ChangePasswordResponseDto>> {
    try {
      // Send NATS message to user service to change password
      const result = await this.userClient.changePassword({
        staffId,
        tenantId,
        currentPassword: changePasswordDto.currentPassword,
        newPassword: changePasswordDto.newPassword,
      });

      return {
        statusCode: 200,
        data: {
          success: true,
          message: 'Password changed successfully',
        },
      };
    } catch (error) {
      throw new BadRequestException('Failed to change password: ' + error.message);
    }
  }

  async uploadAvatar(
    staffId: string, 
    tenantId: string, 
    file: any
  ): Promise<ServiceResponse<AvatarUploadResponseDto>> {
    try {
      // Send NATS message to user service to upload avatar
      const result = await this.userClient.uploadAvatar({
        staffId,
        tenantId,
        file: {
          buffer: file.buffer,
          originalname: file.originalname,
          mimetype: file.mimetype,
          size: file.size,
        },
      });

      return {
        statusCode: 201,
        data: {
          success: true,
          avatarUrl: result.data?.avatarUrl || '',
          message: 'Avatar uploaded successfully',
        },
      };
    } catch (error) {
      throw new BadRequestException('Failed to upload avatar: ' + error.message);
    }
  }

  async getStaffSchedule(
    staffId: string, 
    tenantId: string, 
    hotelId: string,
    startDate: string,
    endDate: string
  ): Promise<ServiceResponse<StaffScheduleResponseDto>> {
    try {
      // Send NATS message to user service to get schedule
      const result = await this.userClient.getStaffSchedule({
        staffId,
        tenantId,
        hotelId,
        startDate,
        endDate,
      });

      return {
        statusCode: 200,
        data: {
          schedules: result.data?.schedules || [],
          total: result.data?.total || 0,
        },
      };
    } catch (error) {
      throw new NotFoundException('Failed to get staff schedule: ' + error.message);
    }
  }

  async getStaffPerformance(
    staffId: string, 
    tenantId: string, 
    hotelId: string
  ): Promise<ServiceResponse<PerformanceDataDto>> {
    try {
      // Send NATS message to user service to get performance data
      // StaffPerformanceDto (NATS) has { metrics, trends } shape — map to PerformanceDataDto for mobile
      const result = await this.userClient.getStaffPerformance(staffId, tenantId, hotelId, 'current_month');
      const perfData = result.data;

      // Build PerformanceDataDto from StaffPerformanceDto metrics (handler still returns mock data)
      const metrics = perfData?.metrics;
      const defaultPeriod = {
        period: 'current_month',
        tasksCompleted: metrics?.tasksCompletedToday || 0,
        tasksAssigned: 0,
        averageCompletionTime: metrics?.averageTaskTime || 0,
        customerRating: metrics?.customerRating || 0,
        punctualityScore: metrics?.onTimeCompletionRate || 0,
        teamworkScore: metrics?.qualityScore || 0,
        overallScore: metrics?.productivity || 0,
      };

      return {
        statusCode: 200,
        data: {
          currentMonth: { ...defaultPeriod, period: 'current_month' },
          lastMonth: { ...defaultPeriod, period: 'last_month' },
          last3Months: { ...defaultPeriod, period: 'last_3_months' },
          achievements: [],
          rank: {
            position: 0,
            totalStaff: 0,
            department: '',
          },
        } as PerformanceDataDto,
      };
    } catch (error) {
      throw new NotFoundException('Failed to get staff performance: ' + error.message);
    }
  }

  async submitFeedback(
    staffId: string, 
    tenantId: string, 
    feedbackDto: FeedbackDto
  ): Promise<ServiceResponse<FeedbackResponseDto>> {
    try {
      // Send NATS message to user service to submit feedback
      const result = await this.userClient.submitFeedback({
        staffId,
        tenantId,
        ...feedbackDto,
      });

      return {
        statusCode: 201,
        data: {
          success: true,
          feedbackId: result.data?.feedbackId || '',
          message: 'Feedback submitted successfully',
        },
      };
    } catch (error) {
      throw new BadRequestException('Failed to submit feedback: ' + error.message);
    }
  }

  async markAllNotificationsRead(
    staffId: string, 
    tenantId: string, 
    markAllReadDto?: MarkAllNotificationsReadDto
  ): Promise<ServiceResponse<MarkAllNotificationsResponseDto>> {
    try {
      // Send NATS message to notification service
      const result = await this.notificationClient.markAllNotificationsRead({
        staffId,
        tenantId,
        timestamp: markAllReadDto?.timestamp,
      });

      return {
        statusCode: 200,
        data: result.data,
      };
    } catch (error) {
      throw new BadRequestException('Failed to mark notifications as read: ' + error.message);
    }
  }

  async unregisterDevice(
    staffId: string, 
    tenantId: string, 
    unregisterDto: UnregisterDeviceDto
  ): Promise<ServiceResponse<UnregisterDeviceResponseDto>> {
    try {
      // Send NATS message to notification service
      await this.notificationClient.unregisterDevice({ staffId, tenantId, deviceToken: unregisterDto.deviceToken });

      return {
        statusCode: 200,
        data: {
          success: true,
          message: 'Device unregistered successfully',
        },
      };
    } catch (error) {
      throw new BadRequestException('Failed to unregister device: ' + error.message);
    }
  }

  async quickCompleteTask(
    taskId: string,
    staffId: string, 
    tenantId: string, 
    hotelId: string,
    quickCompleteDto: QuickCompleteTaskDto
  ): Promise<ServiceResponse<QuickCompleteTaskResponseDto>> {
    try {
      // Send NATS message to housekeeping service
      const result = await this.housekeepingClient.quickCompleteTask({
        taskId,
        staffId,
        tenantId,
        hotelId,
        ...quickCompleteDto,
      });

      return {
        statusCode: 200,
        data: {
          success: true,
          taskId: result.data?.taskId || '',
          completedAt: result.data?.completedAt || new Date().toISOString(),
          message: 'Task completed successfully',
        },
      };
    } catch (error) {
      throw new BadRequestException('Failed to complete task: ' + error.message);
    }
  }

}