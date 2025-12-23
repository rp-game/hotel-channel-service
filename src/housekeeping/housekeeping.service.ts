import { Injectable, Logger, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { Observable, firstValueFrom, timeout, catchError, throwError } from 'rxjs';
import { natsMessageError, natsMessageSuccess, NatsResponse } from '../common/utils/nats-response.util';
import { CreateAmenityDto } from './dtos/create-amenity.dto';
import { UpdateAmenityDto } from './dtos/update-amenity.dto';
import { CreateCleaningTaskDto } from './dtos/create-cleaning-task.dto';
import { UpdateCleaningTaskDto } from './dtos/update-cleaning-task.dto';
import { CreateHousekeepingStaffDto } from './dtos/create-staff.dto';
import { UpdateTaskStatusDto } from './dtos/update-task-status.dto';
import { HousekeepingDataTransform } from './utils/data-transform.util';
import { NotificationTransformUtil, NatsNotificationListResponse } from './utils/notification-transform.util';
import { CleaningTask } from '../shared-types/housekeeping';
import { GetAutomationEventsNatsRequest, GetAutomationEventsNatsResponse } from '@hotel/contracts/housekeeping/nats';

// Quality Standards DTOs
export interface CreateQualityStandardDto {
  name: string;
  description?: string;
  roomType: string;
  version: number;
  isActive: boolean;
  items: QualityStandardItemDto[];
  createdBy: string;
  tenantId: string;
  hotelId: string;
}

export interface QualityStandardItemDto {
  name: string;
  description?: string;
  category: string;
  isRequired: boolean;
  points: number;
  order: number;
}

export interface UpdateQualityStandardDto {
  name?: string;
  description?: string;
  roomType?: string;
  isActive?: boolean;
  items?: QualityStandardItemDto[];
  updatedBy: string;
}

// Notification DTOs
export interface CreateNotificationDto {
  recipientId: string;
  title: string;
  message: string;
  type: string; // Allow any string for database enum values
  priority: string; // Allow any string for database enum values
  data?: Record<string, unknown>;
  scheduledFor?: Date;
  tenantId: string;
  hotelId: string;
}

export interface SendNotificationFromTemplateDto {
  templateId?: string;
  recipientId: string;
  variables: Record<string, unknown>;
  tenantId: string;
  hotelId: string;
}

export interface SendBulkNotificationsDto {
  recipientIds: string[];
  title: string;
  message: string;
  type: 'INFO' | 'WARNING' | 'ERROR' | 'SUCCESS';
  priority: string; // Allow any string for database enum values
  tenantId: string;
  hotelId: string;
}

export interface MarkAsReadDto {
  isRead: boolean;
  readAt?: Date;
}

// Analytics DTOs
export interface CalculateMetricDto {
  metricType: 'TASK_COMPLETION_RATE' | 'QUALITY_SCORE' | 'EFFICIENCY' | 'STAFF_PERFORMANCE';
  dateRange: {
    startDate: string;
    endDate: string;
  };
  filters?: Record<string, unknown>;
  tenantId: string;
  hotelId: string;
}

export interface MetricsQueryDto {
  metricTypes: string[];
  dateRange: {
    startDate: string;
    endDate: string;
  };
  groupBy?: string;
  filters?: Record<string, unknown>;
  tenantId: string;
  hotelId: string;
}

export interface DashboardSummaryFilters {
  dateRange?: {
    startDate: string;
    endDate: string;
  };
  departments?: string[];
  staffIds?: string[];
}

export interface AnalyticsFilters {
  dateRange?: {
    startDate: string;
    endDate: string;
  };
  metricType?: string;
  groupBy?: string;
  limit?: number;
}

// Timer DTOs
export interface StartTimerDto {
  staffId: string;
  startTime?: string;
  notes?: string;
}

export interface PauseTimerDto {
  pauseTime?: string;
  notes?: string;
  staffId: string;
  reason?: string;
}

export interface ResumeTimerDto {
  resumeTime?: string;
  notes?: string;
  staffId: string;
}

export interface StopTimerDto {
  stopTime?: string;
  notes?: string;
  qualityRating?: number;
  staffId: string;
}

export interface ReviewTimerDto {
  reviewedBy: string;
  approved: boolean;
  reviewNotes?: string;
  adjustedMinutes?: number;
}

export interface TimerFilters {
  staffId?: string;
  status?: string;
  startDate?: string;
  endDate?: string;
}

// Photo DTOs and interfaces
export interface TaskPhotoDto {
  url: string;
  description?: string;
  category?: 'BEFORE' | 'DURING' | 'AFTER' | 'ISSUE' | 'COMPLETED';
}

export interface UpdatePhotoDto {
  description?: string;
  category?: 'BEFORE' | 'DURING' | 'AFTER' | 'ISSUE' | 'COMPLETED';
}

export interface ReviewPhotoDto {
  approved: boolean;
  reviewNotes?: string;
  reviewedBy: string;
}

export interface PhotoResponse {
  id: string;
  taskId: string;
  url: string;
  description?: string;
  category: string;
  uploadedBy: string;
  uploadedAt: Date;
  reviewStatus?: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewedBy?: string;
  reviewNotes?: string;
}

// Amenity DTOs
export interface AmenityResponse {
  id: string;
  tenantId: string;
  hotelId: string;
  name: string;
  description?: string;
  category?: string;
  isAvailable?: boolean;
  cost?: number;
  estimatedTime?: number;
  createdAt: Date | string;
  updatedAt: Date | string;
}

// Performance and Task DTOs
export interface PerformanceMetrics {
  totalTasks: number;
  completedTasks: number;
  averageCompletionTime: number;
  efficiencyScore: number;
  qualityScore: number;
  onTimeCompletion: number;
}

export interface TaskSummaryResponse {
  date: string;
  total: number;
  pending: number;
  inProgress: number;
  completed: number;
  overdue: number;
  byPriority: Record<string, number>;
  byStatus: Record<string, number>;
}

export interface AutomationSettings {
  enabled: boolean;
  rules: {
    autoAssignment: boolean;
    autoTaskCreation: boolean;
    qualityChecks: boolean;
    notifications: boolean;
  };
  thresholds: {
    taskTimeout: number;
    qualityMinScore: number;
    maxTasksPerStaff: number;
  };
}

// Types from user-service
export interface StaffDto {
  id: string;
  email: string;
  fullName: string;
  phoneNumber?: string;
  roles: string[];
  departmentId?: string;
  position?: string;
  staffStatus?: string;
  tenantId: string;
  hotelId?: string;
  createdAt: Date;
  updatedAt: Date;
}

// Using common NatsResponse interface from utils

// Response Types
export interface QualityStandardResponse {
  id: string;
  name: string;
  description?: string;
  roomType: string;
  version: number;
  isActive: boolean;
  items: QualityStandardItemResponse[];
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
  updatedBy?: string;
  tenantId: string;
  hotelId: string;
}

export interface QualityStandardItemResponse {
  id: string;
  name: string;
  description?: string;
  category: string;
  isRequired: boolean;
  points: number;
  order: number;
}

export interface NotificationResponse {
  id: string;
  recipientId: string;
  title: string;
  message: string;
  type: string;
  priority: string;
  isRead: boolean;
  readAt?: Date;
  createdAt: Date;
  tenantId: string;
  hotelId: string;
}

export interface AnalyticsMetric {
  id: string;
  metricType: string;
  value: number;
  unit: string;
  calculatedAt: Date;
  dateRange: {
    startDate: string;
    endDate: string;
  };
}

export interface TimerResponse {
  id: string;
  taskId: string;
  staffId: string;
  startTime: Date;
  endTime?: Date;
  pausedTime?: number;
  status: string;
  notes?: string;
  reviewStatus?: string;
  totalMinutes?: number;
}

// Exact types from housekeeping-service handlers - exported for controller
export interface TaskData {
  id: string;
  tenantId: string;
  hotelId: string;
  roomId: string;
  roomNumber?: string;
  type: string;
  status: string;
  priority: string;
  description?: string;
  instructions?: string;
  assignedTo?: string;
  assignedToName?: string;
  estimatedDuration?: number;
  actualDuration?: number;
  scheduledStartTime?: string;
  actualStartTime?: string;
  actualEndTime?: string;
  deadline?: string;
  completedAt?: string;
  notes?: string;
  createdBy?: string;
  createdAt: Date | string;
  updatedAt: Date | string;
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
  config?: Record<string, unknown>;
}

interface CheckinAutomationPayload {
  tenantId: string;
  hotelId: string;
  roomId: string;
  checkinTime: string;
  config?: Record<string, unknown>;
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

  constructor(
    @Inject('HOUSEKEEPING_SERVICE')
    private readonly housekeepingClient: ClientProxy,
    @Inject('USER_SERVICE') private readonly userClient: ClientProxy,
    @Inject('INVENTORY_SERVICE') private readonly inventoryClient: ClientProxy,
  ) {}

  private handleNatsError(error: any) {
    this.logger.error(`NATS request failed: ${error.message}`, error.stack);
    return throwError(() => error);
  }

  // All HTTP methods have been converted to NATS patterns!

  // Amenity Endpoints - NATS
  async createAmenity(createAmenityDto: CreateAmenityDto) {
    this.logger.log(`Creating amenity for tenant ${createAmenityDto.tenantId}`);
    return await firstValueFrom(
      this.housekeepingClient.send<NatsResponse<AmenityResponse>, CreateAmenityDto>(
        'housekeeping.amenities.create',
        createAmenityDto,
      ),
    );
  }

  async findAllAmenities(
    tenantId: string,
    hotelId: string,
    category?: string,
    options?: { page?: number; limit?: number },
  ) {
    this.logger.log(`Finding amenities for tenant ${tenantId}, hotel ${hotelId}`);
    return await firstValueFrom(
      this.housekeepingClient.send<
        NatsResponse<{ data: AmenityResponse[]; total: number; page: number; limit: number }>,
        { tenantId: string; hotelId: string; category?: string; page?: number; limit?: number }
      >('housekeeping.amenities.findAll', { tenantId, hotelId, category, ...options }),
    );
  }

  async findOneAmenity(id: string, tenantId: string, hotelId: string) {
    this.logger.log(`Finding amenity ${id} for tenant ${tenantId}`);
    return await firstValueFrom(
      this.housekeepingClient.send<NatsResponse<AmenityResponse>, { id: string; tenantId: string; hotelId: string }>(
        'housekeeping.amenities.findOne',
        { id, tenantId, hotelId },
      ),
    );
  }

  async updateAmenity(id: string, updateAmenityDto: UpdateAmenityDto, tenantId: string, hotelId: string) {
    this.logger.log(`Updating amenity ${id} for tenant ${tenantId}`);
    return await firstValueFrom(
      this.housekeepingClient.send<
        NatsResponse<AmenityResponse>,
        { id: string; updateAmenityDto: UpdateAmenityDto; tenantId: string; hotelId: string }
      >('housekeeping.amenities.update', { id, updateAmenityDto, tenantId, hotelId }),
    );
  }

  async removeAmenity(id: string, tenantId: string, hotelId: string) {
    this.logger.log(`Removing amenity ${id} for tenant ${tenantId}`);
    return await firstValueFrom(
      this.housekeepingClient.send<
        NatsResponse<{ success: boolean; message: string }>,
        { id: string; tenantId: string; hotelId: string }
      >('housekeeping.amenities.remove', { id, tenantId, hotelId }),
    );
  }

  // Cleaning Task Endpoints - Using NATS
  async createCleaningTask(createCleaningTaskDto: CreateCleaningTaskDto) {
    this.logger.log(`Creating cleaning task for tenant ${createCleaningTaskDto.tenantId}`);
    return await firstValueFrom(
      this.housekeepingClient.send<NatsResponse<TaskData>, CreateCleaningTaskDto>(
        'housekeeping.cleaning-tasks.create',
        createCleaningTaskDto,
      ),
    );
  }

  async findAllCleaningTasks(
    tenantId: string,
    hotelId: string,
    filters: {
      page?: number;
      limit?: number;
      status?: string;
      roomId?: string;
      assignedToId?: string;
      type?: string;
      priority?: string;
      startDate?: string;
      endDate?: string;
    },
  ) {
    this.logger.log(`Finding cleaning tasks for tenant ${tenantId}, hotel ${hotelId}`);
    const natsResponse = await firstValueFrom(
      this.housekeepingClient.send<
        NatsResponse<{ data: CleaningTask[]; total: number; page: number; limit: number }>,
        FindAllTasksPayload
      >('housekeeping.cleaning-tasks.findAll', { tenantId, hotelId, ...filters }),
    );

    // Transform NATS response from shared CleaningTask to API Gateway DTO format
    const tasksData = natsResponse?.data;
    if (tasksData && typeof tasksData === 'object' && 'data' in tasksData) {
      // Standard pagination response with CleaningTask[] data
      const sharedTasks = tasksData.data || [];
      const transformedTasks = HousekeepingDataTransform.transformCleaningTaskList(sharedTasks);

      return {
        data: transformedTasks,
        total: tasksData.total || 0,
        page: tasksData.page || 1,
        limit: tasksData.limit || 50,
      };
    } else {
      // Fallback case
      return {
        data: [],
        total: 0,
        page: 1,
        limit: 50,
      };
    }
  }

  async getCleaningTaskStats(tenantId: string, hotelId: string) {
    this.logger.log(`Getting cleaning task stats for tenant ${tenantId}, hotel ${hotelId}`);
    return await firstValueFrom(
      this.housekeepingClient.send<NatsResponse<object>, TaskStatsPayload>('housekeeping.cleaning-tasks.stats', {
        tenantId,
        hotelId,
      }),
    );
  }

  async findOneCleaningTask(id: string, tenantId: string, hotelId: string) {
    this.logger.log(`Finding cleaning task ${id} for tenant ${tenantId}`);
    return await firstValueFrom(
      this.housekeepingClient.send<NatsResponse<object>, FindOneTaskPayload>('housekeeping.cleaning-tasks.findOne', {
        id,
        tenantId,
        hotelId,
      }),
    );
  }

  async updateCleaningTask(
    id: string,
    updateCleaningTaskDto: UpdateCleaningTaskDto,
    tenantId: string,
    hotelId: string,
  ) {
    this.logger.log(`Updating cleaning task ${id} for tenant ${tenantId}`);
    return await firstValueFrom(
      this.housekeepingClient.send<NatsResponse<TaskData>, UpdateTaskPayload>('housekeeping.cleaning-tasks.update', {
        id,
        ...updateCleaningTaskDto,
        tenantId,
        hotelId,
      }),
    );
  }

  async removeCleaningTask(id: string, tenantId: string, hotelId: string) {
    this.logger.log(`Removing cleaning task ${id} for tenant ${tenantId}`);
    return await firstValueFrom(
      this.housekeepingClient
        .send<NatsResponse<object>, RemoveTaskPayload>('housekeeping.cleaning-tasks.remove', {
          id,
          tenantId,
          hotelId,
        })
        .pipe(timeout(10000), catchError(this.handleNatsError.bind(this))),
    );
  }

  // Staff Endpoints - Removed unused HTTP-based methods
  // Controller uses NATS-based methods below instead

  // Helper method to map staff status to working status
  private mapStaffStatusToWorkingStatus(staffStatus?: string): 'AVAILABLE' | 'BUSY' | 'ON_BREAK' | 'OFF_DUTY' {
    switch (staffStatus?.toLowerCase()) {
      case 'active':
        return 'AVAILABLE';
      case 'inactive':
        return 'OFF_DUTY';
      case 'on_leave':
        return 'OFF_DUTY';
      default:
        return 'AVAILABLE';
    }
  }

  // Route staff requests to user service via NATS
  async findAllStaffFromUserService(hotelId: string, userRoles?: string[]) {
    try {
      this.logger.log(`Finding staff for hotelId: ${hotelId}, userRoles: ${JSON.stringify(userRoles)}`);

      // For task assignment, get all staff regardless of roles
      const requestPayload = { hotelId };
      this.logger.log(`Sending NATS request: ${JSON.stringify(requestPayload)}`);

      const staffData = await firstValueFrom(
        this.userClient.send<NatsResponse<StaffDto[]>, { hotelId: string }>('users.staff.findByHotel', requestPayload),
      );

      // Transform the data to match frontend Staff interface
      const staffArray = staffData?.data || [];
      const transformedData = staffArray.map((staff) => ({
        id: staff.id,
        fullName: staff.fullName || 'Unknown Staff',
        email: staff.email,
        phone: staff.phoneNumber || '', // Map phoneNumber to phone
        position: staff.position || 'staff',
        status: this.mapStaffStatusToWorkingStatus(staff.staffStatus), // Map staffStatus to working status
        shiftStart: '08:00', // Default shift times
        shiftEnd: '17:00',
        skills: [], // Default empty skills
        rating: 4.5, // Default rating
        totalTasksCompleted: 0, // Default - could be fetched from housekeeping service
        currentTasksCount: 0, // Default - could be fetched from housekeeping service
        roles: staff.roles,
        tenantId: staff.tenantId,
        hotelId: staff.hotelId,
        createdAt: staff.createdAt,
        updatedAt: staff.updatedAt,
      }));

      return {
        data: transformedData,
        total: transformedData.length,
        page: 1,
        limit: transformedData.length,
      };
    } catch (error) {
      this.logger.error(`Failed to fetch staff from user service via NATS: ${(error as Error).message}`);
      throw error;
    }
  }

  // Create staff via user service using NATS
  createStaffViaUserService(createStaffDto: CreateHousekeepingStaffDto): Observable<NatsResponse<StaffDto>> {
    this.logger.log(`Creating staff via user service for tenant ${createStaffDto.tenantId}`);

    const userData = {
      tenantId: createStaffDto.tenantId,
      hotelId: createStaffDto.hotelId,
      email: createStaffDto.email,
      fullName: createStaffDto.name,
      phoneNumber: createStaffDto.phone,
      roles: ['HOUSEKEEPING_STAFF'],
      position: createStaffDto.position,
      staffStatus: createStaffDto.status || 'ACTIVE',
    };

    return this.userClient.send<NatsResponse<StaffDto>, typeof userData>('users.staff.create', userData);
  }

  // Staff methods - delegate to User Service via NATS
  async findOneStaff(id: string, tenantId: string, hotelId: string) {
    this.logger.log(`Finding staff member ${id} for tenant ${tenantId}, hotel ${hotelId}`);
    return await firstValueFrom(
      this.userClient.send<NatsResponse<StaffDto>, { id: string; tenantId: string; hotelId: string }>(
        'users.staff.findOne',
        { id, tenantId, hotelId },
      ),
    );
  }

  async updateStaff(id: string, updateStaffDto: any, tenantId: string, hotelId: string) {
    this.logger.log(`Updating staff member ${id} for tenant ${tenantId}, hotel ${hotelId}`);
    return await firstValueFrom(
      this.userClient.send<NatsResponse<StaffDto>, { id: string; updateData: any; tenantId: string; hotelId: string }>(
        'users.staff.update',
        { id, updateData: updateStaffDto, tenantId, hotelId },
      ),
    );
  }

  removeStaff(
    id: string,
    tenantId: string,
    hotelId: string,
  ): Observable<NatsResponse<{ success: boolean; message: string }>> {
    this.logger.log(`Removing staff member ${id} for tenant ${tenantId}, hotel ${hotelId}`);
    return this.userClient.send<
      NatsResponse<{ success: boolean; message: string }>,
      { id: string; tenantId: string; hotelId: string }
    >('users.staff.remove', { id, tenantId, hotelId });
  }

  // Automation Endpoints - NATS-based
  handleCheckoutAutomation(
    roomId: string,
    tenantId: string,
    hotelId: string,
    checkoutTime: string,
    config?: Record<string, unknown>,
  ): Observable<NatsResponse<AutomationResult>> {
    this.logger.log(`Handling checkout automation for room ${roomId}`);
    return this.housekeepingClient.send<NatsResponse<AutomationResult>, CheckoutAutomationPayload>(
      'housekeeping.automation.checkout',
      { tenantId, hotelId, roomId, checkoutTime, config },
    );
  }

  handleCheckinAutomation(
    roomId: string,
    tenantId: string,
    hotelId: string,
    checkinTime: string,
    config?: Record<string, unknown>,
  ): Observable<NatsResponse<AutomationResult>> {
    this.logger.log(`Handling checkin automation for room ${roomId}`);
    return this.housekeepingClient.send<NatsResponse<AutomationResult>, CheckinAutomationPayload>(
      'housekeeping.automation.checkin',
      { tenantId, hotelId, roomId, checkinTime, config },
    );
  }

  autoAssignTask(
    taskId: string,
    tenantId: string,
    hotelId: string,
    strategy?: string,
  ): Observable<NatsResponse<AutomationResult>> {
    this.logger.log(`Auto assigning task ${taskId}`);
    return this.housekeepingClient.send<NatsResponse<AutomationResult>, AutoAssignPayload>(
      'housekeeping.automation.assign',
      { tenantId, hotelId, taskId, strategy },
    );
  }

  triggerAutoAssignment(tenantId: string, hotelId: string): Observable<NatsResponse<AutomationResult>> {
    this.logger.log(`Triggering auto assignment for tenant ${tenantId}, hotel ${hotelId}`);
    return this.housekeepingClient.send<NatsResponse<AutomationResult>, TriggerAutomationPayload>(
      'housekeeping.automation.trigger.assignment',
      { tenantId, hotelId },
    );
  }

  triggerAutoTaskCreation(tenantId: string, hotelId: string): Observable<NatsResponse<AutomationResult>> {
    this.logger.log(`Triggering auto task creation for tenant ${tenantId}, hotel ${hotelId}`);
    return this.housekeepingClient.send<NatsResponse<AutomationResult>, TriggerAutomationPayload>(
      'housekeeping.automation.trigger.creation',
      { tenantId, hotelId },
    );
  }

  getAutomationStatus(tenantId: string, hotelId: string): Observable<NatsResponse<AutomationStatusResult>> {
    return this.housekeepingClient.send<NatsResponse<AutomationStatusResult>, AutomationStatusPayload>(
      'housekeeping.automation.status',
      {
        tenantId,
        hotelId,
      },
    );
  }

  getAutomationSettings(tenantId: string, hotelId: string): Observable<NatsResponse<object>> {
    return this.housekeepingClient.send<NatsResponse<object>, AutomationSettingsPayload>(
      'housekeeping.automation.settings.get',
      {
        tenantId,
        hotelId,
      },
    );
  }

  updateAutomationSettings(
    tenantId: string,
    hotelId: string,
    settings: AutomationSettings,
  ): Observable<NatsResponse<{ success: boolean; message: string }>> {
    return this.housekeepingClient.send<
      NatsResponse<{ success: boolean; message: string }>,
      { tenantId: string; hotelId: string; settings: AutomationSettings }
    >('housekeeping.automation.settings.update', {
      tenantId,
      hotelId,
      settings,
    });
  }

  toggleAutomation(
    tenantId: string,
    hotelId: string,
    enabled: boolean,
  ): Observable<NatsResponse<{ success: boolean; enabled: boolean }>> {
    return this.housekeepingClient.send<
      NatsResponse<{ success: boolean; enabled: boolean }>,
      { tenantId: string; hotelId: string; enabled: boolean }
    >('housekeeping.automation.settings.toggle', {
      tenantId,
      hotelId,
      enabled,
    });
  }

  toggleAutomationRule(
    tenantId: string,
    hotelId: string,
    ruleKey: string,
    enabled: boolean,
  ): Observable<NatsResponse<{ success: boolean; ruleKey: string; enabled: boolean }>> {
    return this.housekeepingClient.send<
      NatsResponse<{ success: boolean; ruleKey: string; enabled: boolean }>,
      { tenantId: string; hotelId: string; ruleKey: string; enabled: boolean }
    >('housekeeping.automation.rule.toggle', {
      tenantId,
      hotelId,
      ruleKey,
      enabled,
    });
  }

  getAutomationStatistics(
    tenantId: string,
    hotelId: string,
    startDate?: string,
    endDate?: string,
  ): Observable<
    NatsResponse<{
      totalAutomations: number;
      successRate: number;
      averageProcessingTime: number;
      tasksByType: Record<string, number>;
      errorCount: number;
    }>
  > {
    return this.housekeepingClient.send<
      NatsResponse<{
        totalAutomations: number;
        successRate: number;
        averageProcessingTime: number;
        tasksByType: Record<string, number>;
        errorCount: number;
      }>,
      { tenantId: string; hotelId: string; startDate?: string; endDate?: string }
    >('housekeeping.automation.statistics', {
      tenantId,
      hotelId,
      startDate,
      endDate,
    });
  }

  // Automation Events
  getAutomationEvents(params: GetAutomationEventsNatsRequest): Observable<NatsResponse<GetAutomationEventsNatsResponse>> {
    return this.housekeepingClient.send<NatsResponse<GetAutomationEventsNatsResponse>, GetAutomationEventsNatsRequest>(
      'housekeeping.automation.events.findAll',
      params,
    );
  }

  // --- NATS-based methods for Week 6 frontend ---
  getHousekeepingTasks(hotelId: string, date: string): Observable<NatsResponse<TaskSummaryResponse>> {
    this.logger.log(`Getting housekeeping tasks for hotel ${hotelId} on ${date}`);
    return this.housekeepingClient.send<NatsResponse<TaskSummaryResponse>, { hotelId: string; date: string }>(
      'housekeeping.tasks',
      {
        hotelId,
        date,
      },
    );
  }

  async updateTaskStatus(taskId: string, updateData: UpdateTaskStatusDto, tenantId: string, hotelId: string) {
    this.logger.log(`Updating task ${taskId} status to ${updateData.status}`);

    const natsPayload = {
      id: taskId,
      tenantId,
      hotelId,
      updates: {
        status: updateData.status,
        notes: updateData.notes,
        completedAt: updateData.completedAt,
        // qualityScore is included if provided
        ...(updateData.qualityScore !== undefined && { qualityScore: updateData.qualityScore }),
      },
    };

    const natsResponse = await firstValueFrom(
      this.housekeepingClient.send<NatsResponse<CleaningTask>>('housekeeping.cleaning-tasks.update', natsPayload),
    );

    // Transform the response if needed
    if (natsResponse?.success && natsResponse.data) {
      const transformedTask = HousekeepingDataTransform.transformCleaningTask(natsResponse.data);
      return {
        success: true,
        data: transformedTask,
      };
    }

    return natsResponse;
  }

  assignTask(taskId: string, staffId: string): Observable<NatsResponse<TaskData>> {
    this.logger.log(`Assigning task ${taskId} to staff ${staffId}`);
    return this.housekeepingClient.send<NatsResponse<TaskData>, { taskId: string; staffId: string }>(
      'housekeeping.tasks.assign',
      { taskId, staffId },
    );
  }

  uploadTaskPhotos(
    taskId: string,
    photos: TaskPhotoDto[],
    tenantId: string,
    hotelId: string,
  ): Observable<NatsResponse<PhotoResponse[]>> {
    this.logger.log(`Uploading photos for task ${taskId}`);
    return this.housekeepingClient.send<
      NatsResponse<PhotoResponse[]>,
      { taskId: string; photos: TaskPhotoDto[]; tenantId: string; hotelId: string }
    >('housekeeping.tasks.photos.upload', { taskId, photos, tenantId, hotelId });
  }

  getTaskPhotos(
    taskId: string,
    tenantId: string,
    hotelId: string,
    category?: string,
  ): Observable<NatsResponse<PhotoResponse[]>> {
    this.logger.log(`Getting photos for task ${taskId}`);
    return this.housekeepingClient.send<
      NatsResponse<PhotoResponse[]>,
      { taskId: string; tenantId: string; hotelId: string; category?: string }
    >('housekeeping.tasks.photos.get', { taskId, tenantId, hotelId, category });
  }

  getPhotoById(photoId: string, tenantId: string, hotelId: string): Observable<NatsResponse<PhotoResponse>> {
    this.logger.log(`Getting photo ${photoId}`);
    return this.housekeepingClient.send<
      NatsResponse<PhotoResponse>,
      { photoId: string; tenantId: string; hotelId: string }
    >('housekeeping.tasks.photos.getById', { photoId, tenantId, hotelId });
  }

  updatePhoto(
    photoId: string,
    updateData: UpdatePhotoDto,
    tenantId: string,
    hotelId: string,
  ): Observable<NatsResponse<PhotoResponse>> {
    this.logger.log(`Updating photo ${photoId}`);
    return this.housekeepingClient.send<
      NatsResponse<PhotoResponse>,
      { photoId: string; updateData: UpdatePhotoDto; tenantId: string; hotelId: string }
    >('housekeeping.tasks.photos.update', { photoId, updateData, tenantId, hotelId });
  }

  reviewPhoto(
    photoId: string,
    reviewData: ReviewPhotoDto,
    tenantId: string,
    hotelId: string,
  ): Observable<NatsResponse<PhotoResponse>> {
    this.logger.log(`Reviewing photo ${photoId}`);
    return this.housekeepingClient.send<
      NatsResponse<PhotoResponse>,
      { photoId: string; reviewData: ReviewPhotoDto; tenantId: string; hotelId: string }
    >('housekeeping.tasks.photos.review', { photoId, reviewData, tenantId, hotelId });
  }

  deletePhoto(
    photoId: string,
    tenantId: string,
    hotelId: string,
  ): Observable<NatsResponse<{ success: boolean; message: string }>> {
    this.logger.log(`Deleting photo ${photoId}`);
    return this.housekeepingClient.send<
      NatsResponse<{ success: boolean; message: string }>,
      { photoId: string; tenantId: string; hotelId: string }
    >('housekeeping.tasks.photos.delete', { photoId, tenantId, hotelId });
  }

  getPerformanceMetrics(hotelId: string, date: string): Observable<NatsResponse<PerformanceMetrics>> {
    this.logger.log(`Getting performance metrics for hotel ${hotelId} on ${date}`);
    return this.housekeepingClient.send<NatsResponse<PerformanceMetrics>, { hotelId: string; date: string }>(
      'housekeeping.performance',
      { hotelId, date },
    );
  }

  autoScheduleTasks(
    hotelId: string,
    date: string,
  ): Observable<NatsResponse<{ scheduledTasks: number; optimizedRoutes: number; estimatedTime: number }>> {
    this.logger.log(`Auto scheduling tasks for hotel ${hotelId} on ${date}`);
    return this.housekeepingClient.send<
      NatsResponse<{ scheduledTasks: number; optimizedRoutes: number; estimatedTime: number }>,
      { hotelId: string; date: string }
    >('housekeeping.automation.schedule', { hotelId, date });
  }

  // --- Quality Standards Methods - NATS enabled ---
  createQualityStandard(
    createData: CreateQualityStandardDto,
    tenantId: string,
    hotelId: string,
  ): Observable<NatsResponse<QualityStandardResponse>> {
    this.logger.log(`Creating quality standard for tenant ${tenantId}, hotel ${hotelId}`);
    return this.housekeepingClient.send<
      NatsResponse<QualityStandardResponse>,
      { createData: CreateQualityStandardDto; tenantId: string; hotelId: string }
    >('housekeeping.quality-standards.create', { createData, tenantId, hotelId });
  }

  getAllQualityStandards(
    tenantId: string,
    hotelId: string,
    filters: { roomType?: string; isActive?: boolean; page?: number; limit?: number },
  ): Observable<NatsResponse<{ data: QualityStandardResponse[]; total: number; page: number; limit: number }>> {
    this.logger.log(`Getting quality standards for tenant ${tenantId}, hotel ${hotelId}`);
    return this.housekeepingClient.send<
      NatsResponse<{ data: QualityStandardResponse[]; total: number; page: number; limit: number }>,
      {
        tenantId: string;
        hotelId: string;
        filters: { roomType?: string; isActive?: boolean; page?: number; limit?: number };
      }
    >('housekeeping.quality-standards.find-all', { tenantId, hotelId, filters });
  }

  getQualityStandardsStatistics(
    tenantId: string,
    hotelId: string,
    filters: { dateRange?: { startDate: string; endDate: string }; roomType?: string },
  ): Observable<NatsResponse<{ totalStandards: number; activeStandards: number; averageScore: number }>> {
    this.logger.log(`Getting quality standards statistics for tenant ${tenantId}, hotel ${hotelId}`);
    return this.housekeepingClient.send<
      NatsResponse<{ totalStandards: number; activeStandards: number; averageScore: number }>,
      {
        tenantId: string;
        hotelId: string;
        filters: { dateRange?: { startDate: string; endDate: string }; roomType?: string };
      }
    >('housekeeping.quality-standards.statistics', { tenantId, hotelId, filters });
  }

  getActiveQualityStandardByRoomType(
    roomType: string,
    tenantId: string,
    hotelId: string,
  ): Observable<NatsResponse<QualityStandardResponse>> {
    this.logger.log(`Getting active quality standard for room type ${roomType}`);
    return this.housekeepingClient.send<
      NatsResponse<QualityStandardResponse>,
      { roomType: string; tenantId: string; hotelId: string }
    >('housekeeping.quality-standards.find-by-room-type', { roomType, tenantId, hotelId });
  }

  getQualityStandardById(
    id: string,
    tenantId: string,
    hotelId: string,
  ): Observable<NatsResponse<QualityStandardResponse>> {
    this.logger.log(`Getting quality standard ${id}`);
    return this.housekeepingClient.send<
      NatsResponse<QualityStandardResponse>,
      { id: string; tenantId: string; hotelId: string }
    >('housekeeping.quality-standards.find-one', { id, tenantId, hotelId });
  }

  updateQualityStandard(
    id: string,
    updateData: UpdateQualityStandardDto,
    tenantId: string,
    hotelId: string,
  ): Observable<NatsResponse<QualityStandardResponse>> {
    this.logger.log(`Updating quality standard ${id}`);
    return this.housekeepingClient.send<
      NatsResponse<QualityStandardResponse>,
      { id: string; updateData: UpdateQualityStandardDto; tenantId: string; hotelId: string }
    >('housekeeping.quality-standards.update', { id, updateData, tenantId, hotelId });
  }

  deactivateQualityStandard(
    id: string,
    tenantId: string,
    hotelId: string,
  ): Observable<NatsResponse<{ success: boolean; message: string }>> {
    this.logger.log(`Deactivating quality standard ${id}`);
    return this.housekeepingClient.send<
      NatsResponse<{ success: boolean; message: string }>,
      { id: string; tenantId: string; hotelId: string }
    >('housekeeping.quality-standards.deactivate', { id, tenantId, hotelId });
  }

  deleteQualityStandard(
    id: string,
    tenantId: string,
    hotelId: string,
  ): Observable<NatsResponse<{ success: boolean; message: string }>> {
    this.logger.log(`Deleting quality standard ${id}`);
    return this.housekeepingClient.send<
      NatsResponse<{ success: boolean; message: string }>,
      { id: string; tenantId: string; hotelId: string }
    >('housekeeping.quality-standards.delete', { id, tenantId, hotelId });
  }

  // --- Timer Methods - NATS ---
  startTaskTimer(
    taskId: string,
    startData: StartTimerDto,
    tenantId: string,
    hotelId: string,
  ): Observable<NatsResponse<TimerResponse>> {
    this.logger.log(`Starting timer for task ${taskId}`);

    // Map to the structure expected by NATS handler
    const timerPayload = {
      taskId,
      staffId: startData.staffId,
      tenantId,
      hotelId,
      notes: startData.notes, // Pass notes if needed by future implementations
    };

    return this.housekeepingClient.send<NatsResponse<TimerResponse>, typeof timerPayload>(
      'housekeeping.timers.start',
      timerPayload,
    );
  }

  pauseTaskTimer(
    taskId: string,
    pauseData: PauseTimerDto,
    tenantId: string,
    hotelId: string,
  ): Observable<NatsResponse<TimerResponse>> {
    this.logger.log(`Pausing timer for task ${taskId}`);

    // Map to the structure expected by NATS handler
    const pausePayload = {
      taskId,
      staffId: pauseData.staffId,
      tenantId,
      hotelId,
      notes: pauseData.notes || pauseData.reason, // Map both notes and reason
    };

    return this.housekeepingClient.send<NatsResponse<TimerResponse>, typeof pausePayload>(
      'housekeeping.timers.pause',
      pausePayload,
    );
  }

  resumeTaskTimer(
    taskId: string,
    resumeData: ResumeTimerDto,
    tenantId: string,
    hotelId: string,
  ): Observable<NatsResponse<TimerResponse>> {
    this.logger.log(`Resuming timer for task ${taskId}`);

    // Map to the structure expected by NATS handler
    const resumePayload = {
      taskId,
      staffId: resumeData.staffId,
      tenantId,
      hotelId,
      notes: resumeData.notes,
    };

    return this.housekeepingClient.send<NatsResponse<TimerResponse>, typeof resumePayload>(
      'housekeeping.timers.resume',
      resumePayload,
    );
  }

  // Timer methods - NATS enabled
  stopTaskTimer(
    taskId: string,
    stopData: StopTimerDto,
    tenantId: string,
    hotelId: string,
  ): Observable<NatsResponse<TimerResponse>> {
    this.logger.log(`Stopping timer for task ${taskId}`);

    // Map to the structure expected by NATS handler
    const stopPayload = {
      taskId,
      staffId: stopData.staffId,
      tenantId,
      hotelId,
      stopData,
    };

    return this.housekeepingClient.send<NatsResponse<TimerResponse>, typeof stopPayload>(
      'housekeeping.timers.stop',
      stopPayload,
    );
  }

  getTaskTimerStats(
    taskId: string,
    staffId: string,
    tenantId: string,
    hotelId: string,
  ): Observable<
    NatsResponse<{ elapsedSeconds: number; pausedSeconds: number; activeSeconds: number; efficiency: number }>
  > {
    this.logger.log(`Getting timer stats for task ${taskId}`);
    return this.housekeepingClient.send<
      NatsResponse<{ elapsedSeconds: number; pausedSeconds: number; activeSeconds: number; efficiency: number }>,
      { taskId: string; staffId: string; tenantId: string; hotelId: string }
    >('housekeeping.timers.stats', { taskId, staffId, tenantId, hotelId });
  }

  getTaskTimers(
    taskId: string,
    tenantId: string,
    hotelId: string,
    filters: TimerFilters,
  ): Observable<NatsResponse<TimerResponse[]>> {
    this.logger.log(`Getting timer history for task ${taskId}`);
    return this.housekeepingClient.send<
      NatsResponse<TimerResponse[]>,
      { taskId: string; tenantId: string; hotelId: string; filters: TimerFilters }
    >('housekeeping.timers.history', { taskId, tenantId, hotelId, filters });
  }

  reviewTimer(
    timerId: string,
    reviewData: ReviewTimerDto,
    tenantId: string,
    hotelId: string,
  ): Observable<NatsResponse<TimerResponse>> {
    this.logger.log(`Reviewing timer ${timerId}`);
    return this.housekeepingClient.send<
      NatsResponse<TimerResponse>,
      { timerId: string; reviewData: ReviewTimerDto; tenantId: string; hotelId: string }
    >('housekeeping.timers.review', { timerId, reviewData, tenantId, hotelId });
  }

  getTimerReport(
    tenantId: string,
    hotelId: string,
    filters: TimerFilters,
  ): Observable<
    NatsResponse<{
      totalTasks: number;
      averageTime: number;
      efficiencyRating: number;
      byStaff: Array<{ staffId: string; staffName: string; totalHours: number; efficiency: number }>;
    }>
  > {
    this.logger.log(`Getting timer report for hotel ${hotelId}`);
    return this.housekeepingClient.send<
      NatsResponse<{
        totalTasks: number;
        averageTime: number;
        efficiencyRating: number;
        byStaff: Array<{ staffId: string; staffName: string; totalHours: number; efficiency: number }>;
      }>,
      { tenantId: string; hotelId: string; filters: TimerFilters }
    >('housekeeping.timers.report', { tenantId, hotelId, filters });
  }

  // --- Notification Methods - NATS enabled ---
  createNotification(
    createData: CreateNotificationDto,
    tenantId: string,
    hotelId: string,
  ): Observable<NatsResponse<NotificationResponse>> {
    this.logger.log(`Creating notification for hotel ${hotelId}`);
    return this.housekeepingClient.send<
      NatsResponse<NotificationResponse>,
      { createData: CreateNotificationDto; tenantId: string; hotelId: string }
    >('housekeeping.notifications.create', { createData, tenantId, hotelId });
  }

  sendNotificationFromTemplate(
    sendData: SendNotificationFromTemplateDto,
    tenantId: string,
    hotelId: string,
  ): Observable<NatsResponse<{ success: boolean; notificationId: string }>> {
    this.logger.log(`Sending notification from template for hotel ${hotelId}`);
    return this.housekeepingClient.send<
      NatsResponse<{ success: boolean; notificationId: string }>,
      { sendData: SendNotificationFromTemplateDto; tenantId: string; hotelId: string }
    >('housekeeping.notifications.send-from-template', { sendData, tenantId, hotelId });
  }

  sendBulkNotifications(
    bulkData: SendBulkNotificationsDto,
    tenantId: string,
    hotelId: string,
  ): Observable<NatsResponse<{ success: boolean; sentCount: number; failedCount: number }>> {
    this.logger.log(`Sending bulk notifications for hotel ${hotelId}`);
    return this.housekeepingClient.send<
      NatsResponse<{ success: boolean; sentCount: number; failedCount: number }>,
      { bulkData: SendBulkNotificationsDto; tenantId: string; hotelId: string }
    >('housekeeping.notifications.send-bulk', { bulkData, tenantId, hotelId });
  }

  async getNotifications(
    recipientId: string,
    tenantId: string,
    hotelId: string,
    filters: { isRead?: boolean; type?: string; priority?: string; page?: number; limit?: number },
  ) {
    this.logger.log(`Getting notifications for recipient ${recipientId}`);

    const natsResponse = await firstValueFrom(
      this.housekeepingClient.send<
        NatsResponse<NatsNotificationListResponse>,
        {
          recipientId: string;
          tenantId: string;
          hotelId: string;
          filters: { isRead?: boolean; type?: string; priority?: string; page?: number; limit?: number };
        }
      >('housekeeping.notifications.find-by-recipient', { recipientId, tenantId, hotelId, filters }),
    );

    // Transform NATS response to API Gateway format
    if (natsResponse?.success && natsResponse.data) {
      const transformedResponse = NotificationTransformUtil.transformNotificationListResponse(
        natsResponse.data,
        filters.page || 1,
        filters.limit || 10,
      );

      return {
        success: true,
        data: transformedResponse,
      };
    }

    return natsResponse;
  }

  getUnreadNotificationCount(recipientId: string, tenantId: string, hotelId: string): Observable<NatsResponse<number>> {
    this.logger.log(`Getting unread notification count for recipient ${recipientId}`);
    return this.housekeepingClient.send<
      NatsResponse<number>,
      { recipientId: string; tenantId: string; hotelId: string }
    >('housekeeping.notifications.unread-count', { recipientId, tenantId, hotelId });
  }

  getNotificationStats(
    recipientId: string,
    tenantId: string,
    hotelId: string,
    filters: { dateRange?: { startDate: string; endDate: string } },
  ): Observable<
    NatsResponse<{
      totalSent: number;
      totalRead: number;
      totalUnread: number;
      byType: Record<string, number>;
      byPriority: Record<string, number>;
    }>
  > {
    this.logger.log(`Getting notification stats for recipient ${recipientId}`);
    return this.housekeepingClient.send<
      NatsResponse<{
        totalSent: number;
        totalRead: number;
        totalUnread: number;
        byType: Record<string, number>;
        byPriority: Record<string, number>;
      }>,
      {
        recipientId: string;
        tenantId: string;
        hotelId: string;
        filters: { dateRange?: { startDate: string; endDate: string } };
      }
    >('housekeeping.notifications.stats', { recipientId, tenantId, hotelId, filters });
  }

  markNotificationAsRead(
    id: string,
    readData: MarkAsReadDto,
    tenantId: string,
    hotelId: string,
  ): Observable<NatsResponse<{ success: boolean; updatedAt: Date }>> {
    this.logger.log(`Marking notification ${id} as read`);
    return this.housekeepingClient.send<
      NatsResponse<{ success: boolean; updatedAt: Date }>,
      { id: string; readData: MarkAsReadDto; tenantId: string; hotelId: string }
    >('housekeeping.notifications.mark-read', { id, readData, tenantId, hotelId });
  }

  markAllNotificationsAsRead(
    recipientId: string,
    tenantId: string,
    hotelId: string,
    filters: { type?: string; priority?: string; olderThan?: Date },
  ): Observable<NatsResponse<{ success: boolean; updatedCount: number }>> {
    this.logger.log(`Marking all notifications as read for recipient ${recipientId}`);
    return this.housekeepingClient.send<
      NatsResponse<{ success: boolean; updatedCount: number }>,
      {
        recipientId: string;
        tenantId: string;
        hotelId: string;
        filters: { type?: string; priority?: string; olderThan?: Date };
      }
    >('housekeeping.notifications.mark-all-read', { recipientId, tenantId, hotelId, filters });
  }

  deleteNotification(
    id: string,
    tenantId: string,
    hotelId: string,
  ): Observable<NatsResponse<{ success: boolean; message: string }>> {
    this.logger.log(`Deleting notification ${id}`);
    return this.housekeepingClient.send<
      NatsResponse<{ success: boolean; message: string }>,
      { id: string; tenantId: string; hotelId: string }
    >('housekeeping.notifications.delete', { id, tenantId, hotelId });
  }

  // --- Analytics Methods - NATS enabled ---
  calculateMetric(
    calculateData: CalculateMetricDto,
    tenantId: string,
    hotelId: string,
  ): Observable<NatsResponse<AnalyticsMetric>> {
    this.logger.log(`Calculating metric for hotel ${hotelId}`);
    return this.housekeepingClient.send<
      NatsResponse<AnalyticsMetric>,
      { calculateData: CalculateMetricDto; tenantId: string; hotelId: string }
    >('housekeeping.analytics.calculate-metric', { calculateData, tenantId, hotelId });
  }

  queryMetrics(
    queryData: MetricsQueryDto,
    tenantId: string,
    hotelId: string,
  ): Observable<NatsResponse<AnalyticsMetric[]>> {
    this.logger.log(`Querying metrics for hotel ${hotelId}`);
    return this.housekeepingClient.send<
      NatsResponse<AnalyticsMetric[]>,
      { queryData: MetricsQueryDto; tenantId: string; hotelId: string }
    >('housekeeping.analytics.query-metrics', { queryData, tenantId, hotelId });
  }

  getAnalyticsDashboardSummary(
    tenantId: string,
    hotelId: string,
    filters: DashboardSummaryFilters,
  ): Observable<
    NatsResponse<{
      totalTasks: number;
      completedTasks: number;
      averageCompletionTime: number;
      qualityScore: number;
      topPerformers: Array<{ staffId: string; score: number; name: string }>;
    }>
  > {
    this.logger.log(`Getting analytics dashboard summary for hotel ${hotelId}`);
    return this.housekeepingClient.send<
      NatsResponse<{
        totalTasks: number;
        completedTasks: number;
        averageCompletionTime: number;
        qualityScore: number;
        topPerformers: Array<{ staffId: string; score: number; name: string }>;
      }>,
      { tenantId: string; hotelId: string; filters: DashboardSummaryFilters }
    >('housekeeping.analytics.dashboard-summary', { tenantId, hotelId, filters });
  }

  getAnalyticsKPIs(
    tenantId: string,
    hotelId: string,
    filters: AnalyticsFilters,
  ): Observable<
    NatsResponse<{
      efficiency: number;
      quality: number;
      productivity: number;
      customerSatisfaction: number;
      costPerRoom: number;
    }>
  > {
    this.logger.log(`Getting analytics KPIs for hotel ${hotelId}`);
    return this.housekeepingClient.send<
      NatsResponse<{
        efficiency: number;
        quality: number;
        productivity: number;
        customerSatisfaction: number;
        costPerRoom: number;
      }>,
      { tenantId: string; hotelId: string; filters: AnalyticsFilters }
    >('housekeeping.analytics.kpis', { tenantId, hotelId, filters });
  }

  generatePerformanceReport(
    tenantId: string,
    hotelId: string,
    filters: AnalyticsFilters,
  ): Observable<
    NatsResponse<{
      reportId: string;
      generatedAt: Date;
      summary: { totalTasks: number; completionRate: number; averageTime: number };
      details: Array<{ date: string; metrics: Record<string, number> }>;
    }>
  > {
    this.logger.log(`Generating performance report for hotel ${hotelId}`);
    return this.housekeepingClient.send<
      NatsResponse<{
        reportId: string;
        generatedAt: Date;
        summary: { totalTasks: number; completionRate: number; averageTime: number };
        details: Array<{ date: string; metrics: Record<string, number> }>;
      }>,
      { tenantId: string; hotelId: string; filters: AnalyticsFilters }
    >('housekeeping.analytics.performance-report', { tenantId, hotelId, filters });
  }

  getAnalyticsTrends(
    metricType: string,
    tenantId: string,
    hotelId: string,
    filters: AnalyticsFilters,
  ): Observable<NatsResponse<Array<{ date: string; value: number; change: number; trend: 'up' | 'down' | 'stable' }>>> {
    this.logger.log(`Getting analytics trends for metric ${metricType}`);
    return this.housekeepingClient.send<
      NatsResponse<Array<{ date: string; value: number; change: number; trend: 'up' | 'down' | 'stable' }>>,
      { metricType: string; tenantId: string; hotelId: string; filters: AnalyticsFilters }
    >('housekeeping.analytics.trends', { metricType, tenantId, hotelId, filters });
  }

  getAnalyticsComparison(
    tenantId: string,
    hotelId: string,
    filters: AnalyticsFilters,
  ): Observable<
    NatsResponse<{
      currentPeriod: Record<string, number>;
      previousPeriod: Record<string, number>;
      changes: Record<string, { value: number; percentage: number; trend: 'up' | 'down' | 'stable' }>;
    }>
  > {
    this.logger.log(`Getting analytics comparison for hotel ${hotelId}`);
    return this.housekeepingClient.send<
      NatsResponse<{
        currentPeriod: Record<string, number>;
        previousPeriod: Record<string, number>;
        changes: Record<string, { value: number; percentage: number; trend: 'up' | 'down' | 'stable' }>;
      }>,
      { tenantId: string; hotelId: string; filters: AnalyticsFilters }
    >('housekeeping.analytics.comparison', { tenantId, hotelId, filters });
  }
}
