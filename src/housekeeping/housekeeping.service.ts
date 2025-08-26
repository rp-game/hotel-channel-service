import { Injectable, Logger, Inject } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { ClientProxy } from '@nestjs/microservices';
import { catchError, firstValueFrom } from 'rxjs';
import { AxiosError } from 'axios';
import { CreateAmenityDto } from './dtos/create-amenity.dto';
import { UpdateAmenityDto } from './dtos/update-amenity.dto';
import { CreateCleaningTaskDto } from './dtos/create-cleaning-task.dto';
import { UpdateCleaningTaskDto } from './dtos/update-cleaning-task.dto';
import { CreateStaffDto } from './dtos/create-staff.dto';
import { UpdateStaffDto } from './dtos/update-staff.dto';

// Types from housekeeping-service
export interface NatsResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    vi: string;
    en: string;
  };
}

// Exact types from housekeeping-service handlers - exported for controller
export interface TaskData {
  id: string;
  title?: string;
  description?: string;
  instructions?: string;
  roomId: string;
  roomType?: string;
  priority?: string;
  status?: string;
  estimatedMinutes?: number;
  actualMinutes?: number;
}

export interface MobileTaskResponse {
  id: string;
  title: string;
  description: string;
  roomNumber: string;
  roomType: string;
  priority: string;
  status: string;
  estimatedDuration: number;
  actualDuration?: number;
  assignedAt?: Date;
}

interface FindAllTasksPayload {
  tenantId: string;
  hotelId: string;
  [key: string]: unknown;
}

interface FindOneTaskPayload {
  id: string;
  tenantId: string;
  hotelId: string;
}

interface UpdateTaskPayload {
  id: string;
  tenantId: string;
  hotelId: string;
  [key: string]: unknown;
}

interface RemoveTaskPayload {
  id: string;
  tenantId: string;
  hotelId: string;
}

interface TaskStatsPayload {
  tenantId: string;
  hotelId: string;
}

// Automation types
interface CheckoutAutomationPayload {
  tenantId: string;
  hotelId: string;
  roomId: string;
  checkoutTime: string;
  config?: any;
}

interface CheckinAutomationPayload {
  tenantId: string;
  hotelId: string;
  roomId: string;
  checkinTime: string;
  config?: any;
}

interface AutoAssignPayload {
  tenantId: string;
  hotelId: string;
  taskId: string;
  strategy?: string;
}

interface TriggerAutomationPayload {
  tenantId: string;
  hotelId: string;
}

interface AutomationStatusPayload {
  tenantId: string;
  hotelId: string;
}

interface AutomationSettingsPayload {
  tenantId: string;
  hotelId: string;
}

export interface AutomationResult {
  success: boolean;
  message: string;
  data?: object;
}

export interface AutomationStatusResult {
  tenantId: string;
  hotelId: string;
  enabled: boolean;
  rules: object;
}

@Injectable()
export class HousekeepingService {
  private readonly logger = new Logger(HousekeepingService.name);
  private baseUrl: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
    @Inject('HOUSEKEEPING_SERVICE')
    private readonly housekeepingClient: ClientProxy,
    @Inject('USER_SERVICE') private readonly userClient: ClientProxy,
    @Inject('INVENTORY_SERVICE') private readonly inventoryClient: ClientProxy,
  ) {
    this.baseUrl =
      this.configService.get<string>('HOUSEKEEPING_SERVICE_URL') ||
      'http://localhost:3003';
  }

  private async handleRequest(
    method: string,
    path: string,
    params?: any,
    body?: any,
  ) {
    try {
      const requestConfig = { params, data: body };
      const { data } = await firstValueFrom(
        this.httpService
          .request({
            method,
            url: `${this.baseUrl}${path}`,
            ...requestConfig,
          })
          .pipe(
            catchError((error: AxiosError) => {
              this.logger.error(
                `Error ${method}ing ${path}: ${error.message}`,
                error.stack,
              );
              throw error;
            }),
          ),
      );
      return data;
    } catch (error) {
      this.logger.error(
        `Failed to ${method.toLowerCase()} ${path}: ${error.message}`,
      );
      throw error;
    }
  }

  // Amenity Endpoints
  createAmenity(createAmenityDto: CreateAmenityDto) {
    return this.handleRequest(
      'POST',
      '/amenities',
      undefined,
      createAmenityDto,
    );
  }

  findAllAmenities(
    tenantId: string,
    hotelId: string,
    category?: string,
    options?: { page?: number; limit?: number },
  ) {
    return this.handleRequest('GET', '/amenities', {
      tenantId,
      hotelId,
      category,
      ...options,
    });
  }

  findOneAmenity(id: string, tenantId: string, hotelId: string) {
    return this.handleRequest('GET', `/amenities/${id}`, { tenantId, hotelId });
  }

  updateAmenity(
    id: string,
    updateAmenityDto: UpdateAmenityDto,
    tenantId: string,
    hotelId: string,
  ) {
    return this.handleRequest(
      'PATCH',
      `/amenities/${id}`,
      { tenantId, hotelId },
      updateAmenityDto,
    );
  }

  removeAmenity(id: string, tenantId: string, hotelId: string) {
    return this.handleRequest('DELETE', `/amenities/${id}`, {
      tenantId,
      hotelId,
    });
  }

  // Cleaning Task Endpoints - Using NATS
  async createCleaningTask(createCleaningTaskDto: CreateCleaningTaskDto) {
    return firstValueFrom(
      this.housekeepingClient.send<
        NatsResponse<TaskData>,
        CreateCleaningTaskDto
      >('housekeeping.cleaning-tasks.create', createCleaningTaskDto),
    );
  }

  async findAllCleaningTasks(tenantId: string, hotelId: string, filters: any) {
    const tasksResult = await firstValueFrom(
      this.housekeepingClient.send<
        NatsResponse<MobileTaskResponse[]>,
        FindAllTasksPayload
      >('housekeeping.cleaning-tasks.findAll', {
        tenantId,
        hotelId,
        ...filters,
      }),
    );

    console.log('getCleaningTaskStats: ', JSON.stringify(tasksResult));

    return tasksResult;
  }

  async getCleaningTaskStats(tenantId: string, hotelId: string) {
    return firstValueFrom(
      this.housekeepingClient.send<NatsResponse<object>, TaskStatsPayload>(
        'housekeeping.cleaning-tasks.stats',
        { tenantId, hotelId },
      ),
    );
  }

  async findOneCleaningTask(id: string, tenantId: string, hotelId: string) {
    return firstValueFrom(
      this.housekeepingClient.send<NatsResponse<object>, FindOneTaskPayload>(
        'housekeeping.cleaning-tasks.findOne',
        { id, tenantId, hotelId },
      ),
    );
  }

  async updateCleaningTask(
    id: string,
    updateCleaningTaskDto: UpdateCleaningTaskDto,
    tenantId: string,
    hotelId: string,
  ) {
    return firstValueFrom(
      this.housekeepingClient.send<NatsResponse<TaskData>, UpdateTaskPayload>(
        'housekeeping.cleaning-tasks.update',
        { id, ...updateCleaningTaskDto, tenantId, hotelId },
      ),
    );
  }

  async removeCleaningTask(id: string, tenantId: string, hotelId: string) {
    return firstValueFrom(
      this.housekeepingClient.send<NatsResponse<object>, RemoveTaskPayload>(
        'housekeeping.cleaning-tasks.remove',
        { id, tenantId, hotelId },
      ),
    );
  }

  // Staff Endpoints
  createStaff(createStaffDto: CreateStaffDto) {
    return this.handleRequest('POST', '/staff', undefined, createStaffDto);
  }

  findAllStaff(
    tenantId: string,
    hotelId: string,
    options?: { page?: number; limit?: number },
  ) {
    return this.handleRequest('GET', '/staff', {
      tenantId,
      hotelId,
      ...options,
    });
  }

  // Route staff requests to user service via NATS
  async findAllStaffFromUserService(hotelId: string, userRoles?: string[]) {
    try {
      this.logger.log(
        `Finding staff for hotelId: ${hotelId}, userRoles: ${JSON.stringify(userRoles)}`,
      );

      // For task assignment, get all staff regardless of roles
      const requestPayload = { hotelId };
      this.logger.log(
        `Sending NATS request: ${JSON.stringify(requestPayload)}`,
      );

      const staffData = await firstValueFrom(
        this.userClient.send<NatsResponse<any[]>, { hotelId: string }>(
          'users.staff.findByHotel',
          requestPayload,
        ),
      );

      // Transform the data to include fullName for compatibility
      const staffArray = staffData?.data || [];
      const transformedData = staffArray.map((staff: any) => ({
        ...staff,
        fullName: staff.fullName || `${staff.firstName} ${staff.lastName}`,
      }));

      return { data: transformedData, total: transformedData.length };
    } catch (error) {
      this.logger.error(
        `Failed to fetch staff from user service via NATS: ${error.message}`,
      );
      throw error;
    }
  }

  // Create staff via user service using NATS
  async createStaffViaUserService(createStaffDto: any) {
    try {
      // Extract first and last name from the full name
      const nameParts = createStaffDto.name.split(' ');
      const lastName = nameParts.pop() || '';
      const firstName = nameParts.join(' ');

      const userData = {
        email: createStaffDto.email || `staff_${Date.now()}@hotel.com`,
        firstName: firstName,
        lastName: lastName,
        position: createStaffDto.position,
        employeeId: `EMP${Math.floor(Math.random() * 10000)}`,
        hotelId: createStaffDto.hotelId,
        tenantId: createStaffDto.tenantId,
        roles: ['HOUSEKEEPING_STAFF'],
        staffStatus: createStaffDto.status || 'ACTIVE',
        isActive: true,
        password: 'Password123!', // Default password
      };

      const result = await firstValueFrom(
        this.userClient.send<
          NatsResponse<{ staff: any; message: string }>,
          any
        >('users.staff.create', userData),
      );

      return result;
    } catch (error) {
      this.logger.error(
        `Failed to create staff via user service NATS: ${error.message}`,
      );
      throw error;
    }
  }

  findOneStaff(id: string, tenantId: string, hotelId: string) {
    return this.handleRequest('GET', `/staff/${id}`, { tenantId, hotelId });
  }

  updateStaff(
    id: string,
    updateStaffDto: UpdateStaffDto,
    tenantId: string,
    hotelId: string,
  ) {
    return this.handleRequest(
      'PATCH',
      `/staff/${id}`,
      { tenantId, hotelId },
      updateStaffDto,
    );
  }

  removeStaff(id: string, tenantId: string, hotelId: string) {
    return this.handleRequest('DELETE', `/staff/${id}`, { tenantId, hotelId });
  }

  // Automation Endpoints - NATS-based
  async handleCheckoutAutomation(
    roomId: string,
    tenantId: string,
    hotelId: string,
    checkoutTime: string,
    config?: any,
  ) {
    return firstValueFrom(
      this.housekeepingClient.send<
        NatsResponse<AutomationResult>,
        CheckoutAutomationPayload
      >('housekeeping.automation.checkout', {
        tenantId,
        hotelId,
        roomId,
        checkoutTime,
        config,
      }),
    );
  }

  async handleCheckinAutomation(
    roomId: string,
    tenantId: string,
    hotelId: string,
    checkinTime: string,
    config?: any,
  ) {
    return firstValueFrom(
      this.housekeepingClient.send<
        NatsResponse<AutomationResult>,
        CheckinAutomationPayload
      >('housekeeping.automation.checkin', {
        tenantId,
        hotelId,
        roomId,
        checkinTime,
        config,
      }),
    );
  }

  async autoAssignTask(
    taskId: string,
    tenantId: string,
    hotelId: string,
    strategy?: string,
  ) {
    return firstValueFrom(
      this.housekeepingClient.send<
        NatsResponse<AutomationResult>,
        AutoAssignPayload
      >('housekeeping.automation.assign', {
        tenantId,
        hotelId,
        taskId,
        strategy,
      }),
    );
  }

  async triggerAutoAssignment(tenantId: string, hotelId: string) {
    return firstValueFrom(
      this.housekeepingClient.send<
        NatsResponse<AutomationResult>,
        TriggerAutomationPayload
      >('housekeeping.automation.trigger.assignment', {
        tenantId,
        hotelId,
      }),
    );
  }

  async triggerAutoTaskCreation(tenantId: string, hotelId: string) {
    return firstValueFrom(
      this.housekeepingClient.send<
        NatsResponse<AutomationResult>,
        TriggerAutomationPayload
      >('housekeeping.automation.trigger.creation', {
        tenantId,
        hotelId,
      }),
    );
  }

  async getAutomationStatus(tenantId: string, hotelId: string) {
    return firstValueFrom(
      this.housekeepingClient.send<
        NatsResponse<AutomationStatusResult>,
        AutomationStatusPayload
      >('housekeeping.automation.status', {
        tenantId,
        hotelId,
      }),
    );
  }

  async getAutomationSettings(tenantId: string, hotelId: string) {
    return firstValueFrom(
      this.housekeepingClient.send<
        NatsResponse<object>,
        AutomationSettingsPayload
      >('housekeeping.automation.settings.get', {
        tenantId,
        hotelId,
      }),
    );
  }

  async updateAutomationSettings(
    tenantId: string,
    hotelId: string,
    settings: any,
  ) {
    return firstValueFrom(
      this.housekeepingClient.send('housekeeping.automation.settings.update', {
        tenantId,
        hotelId,
        settings,
      }),
    );
  }

  async toggleAutomation(tenantId: string, hotelId: string, enabled: boolean) {
    return firstValueFrom(
      this.housekeepingClient.send('housekeeping.automation.settings.toggle', {
        tenantId,
        hotelId,
        enabled,
      }),
    );
  }

  async toggleAutomationRule(
    tenantId: string,
    hotelId: string,
    ruleKey: string,
    enabled: boolean,
  ) {
    return firstValueFrom(
      this.housekeepingClient.send('housekeeping.automation.rule.toggle', {
        tenantId,
        hotelId,
        ruleKey,
        enabled,
      }),
    );
  }

  async getAutomationStatistics(
    tenantId: string,
    hotelId: string,
    startDate?: string,
    endDate?: string,
  ) {
    return firstValueFrom(
      this.housekeepingClient.send('housekeeping.automation.statistics', {
        tenantId,
        hotelId,
        startDate,
        endDate,
      }),
    );
  }

  // --- NATS-based methods for Week 6 frontend ---
  async getHousekeepingTasks(hotelId: string, date: string) {
    return firstValueFrom(
      this.housekeepingClient.send('housekeeping.tasks', { hotelId, date }),
    );
  }

  async updateTaskStatus(taskId: string, status: string, notes?: string) {
    return firstValueFrom(
      this.housekeepingClient.send('housekeeping.tasks.update', {
        taskId,
        status,
        notes,
      }),
    );
  }

  async assignTask(taskId: string, staffId: string) {
    return firstValueFrom(
      this.housekeepingClient.send('housekeeping.tasks.assign', {
        taskId,
        staffId,
      }),
    );
  }

  async uploadTaskPhotos(
    taskId: string,
    photos: any[],
    tenantId: string,
    hotelId: string,
  ) {
    return firstValueFrom(
      this.housekeepingClient.send('housekeeping.tasks.photos.upload', {
        taskId,
        photos,
        tenantId,
        hotelId,
      }),
    );
  }

  async getTaskPhotos(
    taskId: string,
    tenantId: string,
    hotelId: string,
    category?: string,
  ) {
    return firstValueFrom(
      this.housekeepingClient.send('housekeeping.tasks.photos.get', {
        taskId,
        tenantId,
        hotelId,
        category,
      }),
    );
  }

  async getPhotoById(photoId: string, tenantId: string, hotelId: string) {
    return firstValueFrom(
      this.housekeepingClient.send('housekeeping.tasks.photos.getById', {
        photoId,
        tenantId,
        hotelId,
      }),
    );
  }

  async updatePhoto(
    photoId: string,
    updateData: any,
    tenantId: string,
    hotelId: string,
  ) {
    return firstValueFrom(
      this.housekeepingClient.send('housekeeping.tasks.photos.update', {
        photoId,
        updateData,
        tenantId,
        hotelId,
      }),
    );
  }

  async reviewPhoto(
    photoId: string,
    reviewData: any,
    tenantId: string,
    hotelId: string,
  ) {
    return firstValueFrom(
      this.housekeepingClient.send('housekeeping.tasks.photos.review', {
        photoId,
        reviewData,
        tenantId,
        hotelId,
      }),
    );
  }

  async deletePhoto(photoId: string, tenantId: string, hotelId: string) {
    return firstValueFrom(
      this.housekeepingClient.send('housekeeping.tasks.photos.delete', {
        photoId,
        tenantId,
        hotelId,
      }),
    );
  }

  async getPerformanceMetrics(hotelId: string, date: string) {
    return firstValueFrom(
      this.housekeepingClient.send('housekeeping.performance', {
        hotelId,
        date,
      }),
    );
  }

  async autoScheduleTasks(hotelId: string, date: string) {
    return firstValueFrom(
      this.housekeepingClient.send('housekeeping.automation.schedule', {
        hotelId,
        date,
      }),
    );
  }

  // --- Quality Standards Methods ---
  async createQualityStandard(
    createData: any,
    tenantId: string,
    hotelId: string,
  ) {
    return this.handleRequest(
      'POST',
      '/inspection/quality-standards',
      { tenantId, hotelId },
      createData,
    );
  }

  async getAllQualityStandards(
    tenantId: string,
    hotelId: string,
    filters: any,
  ) {
    const params = { tenantId, hotelId, ...filters };
    return this.handleRequest('GET', '/inspection/quality-standards', params);
  }

  async getQualityStandardsStatistics(
    tenantId: string,
    hotelId: string,
    filters: any,
  ) {
    const params = { tenantId, hotelId, ...filters };
    return this.handleRequest(
      'GET',
      '/inspection/quality-standards/statistics',
      params,
    );
  }

  async getActiveQualityStandardByRoomType(
    roomType: string,
    tenantId: string,
    hotelId: string,
  ) {
    const params = { tenantId, hotelId };
    return this.handleRequest(
      'GET',
      `/inspection/quality-standards/room-type/${roomType}/active`,
      params,
    );
  }

  async getQualityStandardById(id: string, tenantId: string, hotelId: string) {
    const params = { tenantId, hotelId };
    return this.handleRequest(
      'GET',
      `/inspection/quality-standards/${id}`,
      params,
    );
  }

  async updateQualityStandard(
    id: string,
    updateData: any,
    tenantId: string,
    hotelId: string,
  ) {
    const params = { tenantId, hotelId };
    return this.handleRequest(
      'PATCH',
      `/inspection/quality-standards/${id}`,
      params,
      updateData,
    );
  }

  async deactivateQualityStandard(
    id: string,
    tenantId: string,
    hotelId: string,
  ) {
    const params = { tenantId, hotelId };
    return this.handleRequest(
      'PATCH',
      `/inspection/quality-standards/${id}/deactivate`,
      params,
    );
  }

  async deleteQualityStandard(id: string, tenantId: string, hotelId: string) {
    const params = { tenantId, hotelId };
    return this.handleRequest(
      'DELETE',
      `/inspection/quality-standards/${id}`,
      params,
    );
  }

  // --- Timer Methods ---
  async startTaskTimer(
    taskId: string,
    startData: any,
    tenantId: string,
    hotelId: string,
  ) {
    const params = { tenantId, hotelId };
    return this.handleRequest(
      'POST',
      `/cleaning-tasks/${taskId}/timer/start`,
      params,
      startData,
    );
  }

  async pauseTaskTimer(
    taskId: string,
    pauseData: any,
    tenantId: string,
    hotelId: string,
  ) {
    const params = { tenantId, hotelId, staffId: pauseData.staffId };
    return this.handleRequest(
      'PATCH',
      `/cleaning-tasks/${taskId}/timer/pause`,
      params,
      pauseData,
    );
  }

  async resumeTaskTimer(
    taskId: string,
    resumeData: any,
    tenantId: string,
    hotelId: string,
  ) {
    const params = { tenantId, hotelId, staffId: resumeData.staffId };
    return this.handleRequest(
      'PATCH',
      `/cleaning-tasks/${taskId}/timer/resume`,
      params,
      resumeData,
    );
  }

  async stopTaskTimer(
    taskId: string,
    stopData: any,
    tenantId: string,
    hotelId: string,
  ) {
    const params = { tenantId, hotelId, staffId: stopData.staffId };
    return this.handleRequest(
      'PATCH',
      `/cleaning-tasks/${taskId}/timer/stop`,
      params,
      stopData,
    );
  }

  async getTaskTimerStats(
    taskId: string,
    staffId: string,
    tenantId: string,
    hotelId: string,
  ) {
    const params = { tenantId, hotelId, staffId };
    return this.handleRequest(
      'GET',
      `/cleaning-tasks/${taskId}/timer/stats`,
      params,
    );
  }

  async getTaskTimers(
    taskId: string,
    tenantId: string,
    hotelId: string,
    filters: any,
  ) {
    const params = { tenantId, hotelId, ...filters };
    return this.handleRequest(
      'GET',
      `/cleaning-tasks/${taskId}/timer/history`,
      params,
    );
  }

  async reviewTimer(
    timerId: string,
    reviewData: any,
    tenantId: string,
    hotelId: string,
  ) {
    const params = { tenantId, hotelId };
    return this.handleRequest(
      'PATCH',
      `/timers/${timerId}/review`,
      params,
      reviewData,
    );
  }

  async getTimerReport(tenantId: string, hotelId: string, filters: any) {
    const params = { tenantId, hotelId, ...filters };
    return this.handleRequest('GET', '/timers/report', params);
  }

  // --- Notification Methods ---
  async createNotification(createData: any, tenantId: string, hotelId: string) {
    const params = { tenantId, hotelId };
    return this.handleRequest('POST', '/notifications', params, createData);
  }

  async sendNotificationFromTemplate(
    sendData: any,
    tenantId: string,
    hotelId: string,
  ) {
    const params = { tenantId, hotelId };
    return this.handleRequest(
      'POST',
      '/notifications/send-from-template',
      params,
      sendData,
    );
  }

  async sendBulkNotifications(
    bulkData: any,
    tenantId: string,
    hotelId: string,
  ) {
    const params = { tenantId, hotelId };
    return this.handleRequest('POST', '/notifications/bulk', params, bulkData);
  }

  async getNotifications(
    recipientId: string,
    tenantId: string,
    hotelId: string,
    filters: any,
  ) {
    const params = { tenantId, hotelId, ...filters };
    return this.handleRequest(
      'GET',
      `/notifications/recipient/${recipientId}`,
      params,
    );
  }

  async getUnreadNotificationCount(
    recipientId: string,
    tenantId: string,
    hotelId: string,
  ) {
    const params = { tenantId, hotelId };
    return this.handleRequest(
      'GET',
      `/notifications/recipient/${recipientId}/unread-count`,
      params,
    );
  }

  async getNotificationStats(
    recipientId: string,
    tenantId: string,
    hotelId: string,
    filters: any,
  ) {
    const params = { tenantId, hotelId, ...filters };
    return this.handleRequest(
      'GET',
      `/notifications/recipient/${recipientId}/stats`,
      params,
    );
  }

  async markNotificationAsRead(
    id: string,
    readData: any,
    tenantId: string,
    hotelId: string,
  ) {
    const params = { tenantId, hotelId };
    return this.handleRequest(
      'PATCH',
      `/notifications/${id}/read`,
      params,
      readData,
    );
  }

  async markAllNotificationsAsRead(
    recipientId: string,
    tenantId: string,
    hotelId: string,
    filters: any,
  ) {
    const params = { tenantId, hotelId, ...filters };
    return this.handleRequest(
      'PATCH',
      `/notifications/recipient/${recipientId}/mark-all-read`,
      params,
    );
  }

  async deleteNotification(id: string, tenantId: string, hotelId: string) {
    const params = { tenantId, hotelId };
    return this.handleRequest('DELETE', `/notifications/${id}`, params);
  }

  // --- Analytics Methods ---
  async calculateMetric(calculateData: any, tenantId: string, hotelId: string) {
    const params = { tenantId, hotelId };
    return this.handleRequest(
      'POST',
      '/analytics/metrics/calculate',
      params,
      calculateData,
    );
  }

  async queryMetrics(queryData: any, tenantId: string, hotelId: string) {
    const params = { tenantId, hotelId };
    return this.handleRequest(
      'POST',
      '/analytics/metrics/query',
      params,
      queryData,
    );
  }

  async getAnalyticsDashboardSummary(
    tenantId: string,
    hotelId: string,
    filters: any,
  ) {
    const params = { tenantId, hotelId, ...filters };
    return this.handleRequest('GET', '/analytics/dashboard/summary', params);
  }

  async getAnalyticsKPIs(tenantId: string, hotelId: string, filters: any) {
    const params = { tenantId, hotelId, ...filters };
    return this.handleRequest('GET', '/analytics/kpis', params);
  }

  async generatePerformanceReport(
    tenantId: string,
    hotelId: string,
    filters: any,
  ) {
    const params = { tenantId, hotelId, ...filters };
    return this.handleRequest('GET', '/analytics/reports/performance', params);
  }

  async getAnalyticsTrends(
    metricType: string,
    tenantId: string,
    hotelId: string,
    filters: any,
  ) {
    const params = { tenantId, hotelId, ...filters };
    return this.handleRequest('GET', `/analytics/trends/${metricType}`, params);
  }

  async getAnalyticsComparison(
    tenantId: string,
    hotelId: string,
    filters: any,
  ) {
    const params = { tenantId, hotelId, ...filters };
    return this.handleRequest('GET', '/analytics/comparison', params);
  }
}
