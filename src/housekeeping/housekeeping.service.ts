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
import { NotificationTransformUtil } from './utils/notification-transform.util';
import { CleaningTask, CleaningTaskType, CleaningTaskStatus, CleaningTaskPriority } from '../shared-types/housekeeping';
import {
  GetAutomationEventsNatsRequest,
  GetAutomationEventsNatsResponse,
  CleaningTaskStatsData,
  CleaningTaskStatsNatsResponse,
  CalculateMetricNatsRequest,
  CalculateMetricNatsResponse,
  QueryMetricsNatsRequest,
  QueryMetricsNatsResponse,
  CreateNotificationNatsRequest,
  CreateNotificationNatsResponse,
  SendNotificationFromTemplateNatsRequest,
  SendNotificationFromTemplateNatsResponse,
  SendBulkNotificationsNatsRequest,
  SendBulkNotificationsNatsResponse,
  MarkAsReadNatsRequest,
  MarkAsReadNatsResponse,
  NotificationsListData,
  CreateQualityStandardNatsRequest,
  CreateQualityStandardNatsResponse,
  FindAllQualityStandardsNatsRequest,
  FindAllQualityStandardsNatsResponse,
  FindByRoomTypeNatsRequest,
  FindByRoomTypeNatsResponse,
  FindOneQualityStandardNatsRequest,
  FindOneQualityStandardNatsResponse,
  UpdateQualityStandardNatsRequest,
  UpdateQualityStandardNatsResponse,
  DeactivateQualityStandardNatsRequest,
  DeactivateQualityStandardNatsResponse,
  DeleteQualityStandardNatsRequest,
  DeleteQualityStandardNatsResponse,
  QualityStandardsStatisticsNatsRequest,
  QualityStandardsStatisticsNatsResponse,
  GetDashboardSummaryNatsRequest,
  GetDashboardSummaryNatsResponse,
  GetKPIsNatsRequest,
  GetKPIsNatsResponse,
  GeneratePerformanceReportNatsRequest,
  GeneratePerformanceReportNatsResponse,
  GetTrendsNatsRequest,
  GetTrendsNatsResponse,
  GetComparisonNatsRequest,
  GetComparisonNatsResponse,
  CreateAmenityNatsRequest,
  CreateAmenityNatsResponse,
  FindAllAmenitiesNatsRequest,
  FindAllAmenitiesNatsResponse,
  FindOneAmenityNatsRequest,
  FindOneAmenityNatsResponse,
  UpdateAmenityNatsRequest,
  UpdateAmenityNatsResponse,
  RemoveAmenityNatsRequest,
  RemoveAmenityNatsResponse,
  AmenitiesListData,
  FindByRecipientNatsRequest,
  FindByRecipientNatsResponse,
  GetUnreadCountNatsRequest,
  GetUnreadCountNatsResponse,
  GetNotificationStatsNatsRequest,
  GetNotificationStatsNatsResponse,
  MarkAllAsReadNatsRequest,
  MarkAllAsReadNatsResponse,
  DeleteNotificationNatsRequest,
  DeleteNotificationNatsResponse,
  UploadTaskPhotosNatsRequest,
  UploadTaskPhotosNatsResponse,
  GetTaskPhotosNatsRequest,
  GetTaskPhotosNatsResponse,
  GetPhotoByIdNatsRequest,
  GetPhotoByIdNatsResponse,
  UpdatePhotoNatsRequest,
  UpdatePhotoNatsResponse,
  ReviewPhotoNatsRequest,
  ReviewPhotoNatsResponse,
  DeletePhotoNatsRequest,
  DeletePhotoNatsResponse,
  GetPhotoStatisticsNatsRequest,
  GetPhotoStatisticsNatsResponse,
  StartTimerNatsRequest,
  StartTimerNatsResponse,
  PauseTimerNatsRequest,
  PauseTimerNatsResponse,
  ResumeTimerNatsRequest,
  ResumeTimerNatsResponse,
  StopTimerNatsRequest,
  StopTimerNatsResponse,
  GetTimerStatsNatsRequest,
  GetTimerStatsNatsResponse,
  GetTaskTimersNatsRequest,
  GetTaskTimersNatsResponse,
  ReviewTimerNatsRequest,
  ReviewTimerNatsResponse,
  GetTimerReportNatsRequest,
  GetTimerReportNatsResponse,
} from '@hotel/contracts/housekeeping/nats';
import { StaffDto } from '@hotel/contracts/user/nats';

// DTOs are imported from @hotel/contracts/housekeeping/nats for NATS communication
// Local REST-specific DTOs can be added here if needed for input validation

// Local DTOs for API Gateway that don't have contract equivalents
export interface SendNotificationFromTemplateDto {
  templateId: string;
  recipientId: string;
  templateData?: Record<string, any>;
  priority?: string;
  channels?: string[];
}

export interface SendBulkNotificationsServiceDto {
  notifications: Array<{
    recipientId: string;
    recipientRole?: string;
    type: string;
    priority?: string;
    title: string;
    message: string;
    data?: Record<string, any>;
    channels: string[];
    scheduledFor?: string;
    expiresAt?: string;
    referenceId?: string;
    referenceType?: string;
  }>;
  immediate?: boolean;
  campaignId?: string;
}

export interface MarkAsReadDto {
  isRead: boolean;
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

export interface CreateNotificationDto {
  recipientId: string;
  recipientRole?: string;
  title: string;
  message: string;
  type: string;
  priority?: string;
  data?: Record<string, unknown>;
  channels: string[];
  scheduledFor?: string;
  expiresAt?: string;
  referenceId?: string;
  referenceType?: string;
}

export interface StartTimerDto {
  staffId: string;
  startTime?: string;
  notes?: string;
}

export interface PauseTimerDto {
  pauseTime?: string;
  notes?: string;
  staffId?: string;
  reason?: string;
}

export interface ResumeTimerDto {
  resumeTime?: string;
  notes?: string;
  staffId?: string;
}

export interface StopTimerDto {
  stopTime?: string;
  notes?: string;
  qualityRating?: number;
  staffId?: string;
}

export interface CreateQualityStandardDto {
  name: string;
  description?: string;
  roomType: string;
  passingScore: number;
  createdBy: string;
  items: Array<{
    name: string;
    description?: string;
    category: string;
    points: number;
    isCritical?: boolean;
    sortOrder: number;
    isActive?: boolean;
    instructions?: Record<string, any>;
    inspectorNotes?: string;
  }>;
  configuration?: Record<string, any>;
  effectiveDate?: string;
  expiryDate?: string;
}

export interface UpdateQualityStandardDto {
  name?: string;
  description?: string;
  roomType?: string;
  passingScore?: number;
  configuration?: Record<string, any>;
  effectiveDate?: string;
  expiryDate?: string;
  updatedBy?: string;
  items?: Array<{
    name: string;
    description?: string;
    category: string;
    points: number;
    isCritical?: boolean;
    sortOrder: number;
    isActive?: boolean;
    instructions?: Record<string, any>;
    inspectorNotes?: string;
  }>;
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
// Matches CleaningTask interface from shared-types
export interface TaskData {
  id: string;
  roomId: string;
  roomNumber?: string;
  taskType: CleaningTaskType;
  status: CleaningTaskStatus;
  priority: CleaningTaskPriority;
  description: string;
  notes?: string;
  estimatedDuration: number;
  scheduledFor: string;
  assignedToId?: string;
  assignedStaff?: {
    id: string;
    fullName: string;
    avatar?: string;
  };
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  actualDuration?: number;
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
  async createAmenity(createAmenityDto: CreateAmenityDto): Promise<CreateAmenityNatsResponse> {
    this.logger.log(`Creating amenity for tenant ${createAmenityDto.tenantId}`);
    const payload: CreateAmenityNatsRequest = {
      name: createAmenityDto.name,
      description: createAmenityDto.description,
      category: createAmenityDto.category,
      tenantId: createAmenityDto.tenantId,
      hotelId: createAmenityDto.hotelId,
    };
    return await firstValueFrom(
      this.housekeepingClient.send<CreateAmenityNatsResponse, CreateAmenityNatsRequest>(
        'housekeeping.amenities.create',
        payload,
      ),
    );
  }

  async findAllAmenities(
    tenantId: string,
    hotelId: string,
    category?: string,
    options?: { page?: number; limit?: number },
  ): Promise<FindAllAmenitiesNatsResponse> {
    this.logger.log(`Finding amenities for tenant ${tenantId}, hotel ${hotelId}`);
    const payload: FindAllAmenitiesNatsRequest = {
      tenantId,
      hotelId,
      category,
      page: options?.page,
      limit: options?.limit,
    };
    return await firstValueFrom(
      this.housekeepingClient.send<FindAllAmenitiesNatsResponse, FindAllAmenitiesNatsRequest>(
        'housekeeping.amenities.findAll',
        payload,
      ),
    );
  }

  async findOneAmenity(id: string, tenantId: string, hotelId: string): Promise<FindOneAmenityNatsResponse> {
    this.logger.log(`Finding amenity ${id} for tenant ${tenantId}`);
    const payload: FindOneAmenityNatsRequest = {
      id,
      tenantId,
      hotelId,
    };
    return await firstValueFrom(
      this.housekeepingClient.send<FindOneAmenityNatsResponse, FindOneAmenityNatsRequest>(
        'housekeeping.amenities.findOne',
        payload,
      ),
    );
  }

  async updateAmenity(id: string, updateAmenityDto: UpdateAmenityDto, tenantId: string, hotelId: string): Promise<UpdateAmenityNatsResponse> {
    this.logger.log(`Updating amenity ${id} for tenant ${tenantId}`);
    const payload: UpdateAmenityNatsRequest = {
      id,
      updateAmenityDto: {
        name: updateAmenityDto.name,
        description: updateAmenityDto.description,
        category: updateAmenityDto.category,
      },
      tenantId,
      hotelId,
    };
    return await firstValueFrom(
      this.housekeepingClient.send<UpdateAmenityNatsResponse, UpdateAmenityNatsRequest>(
        'housekeeping.amenities.update',
        payload,
      ),
    );
  }

  async removeAmenity(id: string, tenantId: string, hotelId: string): Promise<RemoveAmenityNatsResponse> {
    this.logger.log(`Removing amenity ${id} for tenant ${tenantId}`);
    const payload: RemoveAmenityNatsRequest = {
      id,
      tenantId,
      hotelId,
    };
    return await firstValueFrom(
      this.housekeepingClient.send<RemoveAmenityNatsResponse, RemoveAmenityNatsRequest>(
        'housekeeping.amenities.remove',
        payload,
      ),
    );
  }

  // Cleaning Task Endpoints - Using NATS
  async createCleaningTask(createCleaningTaskDto: CreateCleaningTaskDto): Promise<NatsResponse<TaskData>> {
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

  async getCleaningTaskStats(tenantId: string, hotelId: string): Promise<CleaningTaskStatsNatsResponse> {
    this.logger.log(`Getting cleaning task stats for tenant ${tenantId}, hotel ${hotelId}`);
    return await firstValueFrom(
      this.housekeepingClient.send<CleaningTaskStatsNatsResponse, TaskStatsPayload>('housekeeping.cleaning-tasks.stats', {
        tenantId,
        hotelId,
      }),
    );
  }

  async findOneCleaningTask(id: string, tenantId: string, hotelId: string): Promise<NatsResponse<TaskData>> {
    this.logger.log(`Finding cleaning task ${id} for tenant ${tenantId}`);
    return await firstValueFrom(
      this.housekeepingClient.send<NatsResponse<TaskData>, FindOneTaskPayload>('housekeeping.cleaning-tasks.findOne', {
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
  ): Promise<NatsResponse<TaskData>> {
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
  async createStaffViaUserService(createStaffDto: CreateHousekeepingStaffDto): Promise<NatsResponse<StaffDto>> {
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

    return await firstValueFrom(
      this.userClient.send<NatsResponse<StaffDto>, typeof userData>('users.staff.create', userData),
    );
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

  async removeStaff(
    id: string,
    tenantId: string,
    hotelId: string,
  ): Promise<NatsResponse<{ success: boolean; message: string }>> {
    this.logger.log(`Removing staff member ${id} for tenant ${tenantId}, hotel ${hotelId}`);
    return await firstValueFrom(
      this.userClient.send<
        NatsResponse<{ success: boolean; message: string }>,
        { id: string; tenantId: string; hotelId: string }
      >('users.staff.remove', { id, tenantId, hotelId }),
    );
  }

  // Automation Endpoints - NATS-based
  async handleCheckoutAutomation(
    roomId: string,
    tenantId: string,
    hotelId: string,
    checkoutTime: string,
    config?: Record<string, unknown>,
  ): Promise<NatsResponse<AutomationResult>> {
    this.logger.log(`Handling checkout automation for room ${roomId}`);
    return await firstValueFrom(
      this.housekeepingClient.send<NatsResponse<AutomationResult>, CheckoutAutomationPayload>(
        'housekeeping.automation.checkout',
        { tenantId, hotelId, roomId, checkoutTime, config },
      ),
    );
  }

  async handleCheckinAutomation(
    roomId: string,
    tenantId: string,
    hotelId: string,
    checkinTime: string,
    config?: Record<string, unknown>,
  ): Promise<NatsResponse<AutomationResult>> {
    this.logger.log(`Handling checkin automation for room ${roomId}`);
    return await firstValueFrom(
      this.housekeepingClient.send<NatsResponse<AutomationResult>, CheckinAutomationPayload>(
        'housekeeping.automation.checkin',
        { tenantId, hotelId, roomId, checkinTime, config },
      ),
    );
  }

  async autoAssignTask(
    taskId: string,
    tenantId: string,
    hotelId: string,
    strategy?: string,
  ): Promise<NatsResponse<AutomationResult>> {
    this.logger.log(`Auto assigning task ${taskId}`);
    return await firstValueFrom(
      this.housekeepingClient.send<NatsResponse<AutomationResult>, AutoAssignPayload>(
        'housekeeping.automation.assign',
        { tenantId, hotelId, taskId, strategy },
      ),
    );
  }

  async triggerAutoAssignment(tenantId: string, hotelId: string): Promise<NatsResponse<AutomationResult>> {
    this.logger.log(`Triggering auto assignment for tenant ${tenantId}, hotel ${hotelId}`);
    return await firstValueFrom(
      this.housekeepingClient.send<NatsResponse<AutomationResult>, TriggerAutomationPayload>(
        'housekeeping.automation.trigger.assignment',
        { tenantId, hotelId },
      ),
    );
  }

  async triggerAutoTaskCreation(tenantId: string, hotelId: string): Promise<NatsResponse<AutomationResult>> {
    this.logger.log(`Triggering auto task creation for tenant ${tenantId}, hotel ${hotelId}`);
    return await firstValueFrom(
      this.housekeepingClient.send<NatsResponse<AutomationResult>, TriggerAutomationPayload>(
        'housekeeping.automation.trigger.creation',
        { tenantId, hotelId },
      ),
    );
  }

  async getAutomationStatus(tenantId: string, hotelId: string): Promise<NatsResponse<AutomationStatusResult>> {
    return await firstValueFrom(
      this.housekeepingClient.send<NatsResponse<AutomationStatusResult>, AutomationStatusPayload>(
        'housekeeping.automation.status',
        {
          tenantId,
          hotelId,
        },
      ),
    );
  }

  async getAutomationSettings(tenantId: string, hotelId: string): Promise<NatsResponse<object>> {
    return await firstValueFrom(
      this.housekeepingClient.send<NatsResponse<object>, AutomationSettingsPayload>(
        'housekeeping.automation.settings.get',
        {
          tenantId,
          hotelId,
        },
      ),
    );
  }

  async updateAutomationSettings(
    tenantId: string,
    hotelId: string,
    settings: AutomationSettings,
  ): Promise<NatsResponse<{ success: boolean; message: string }>> {
    return await firstValueFrom(
      this.housekeepingClient.send<
        NatsResponse<{ success: boolean; message: string }>,
        { tenantId: string; hotelId: string; settings: AutomationSettings }
      >('housekeeping.automation.settings.update', {
        tenantId,
        hotelId,
        settings,
      }),
    );
  }

  async toggleAutomation(
    tenantId: string,
    hotelId: string,
    enabled: boolean,
  ): Promise<NatsResponse<{ success: boolean; enabled: boolean }>> {
    return await firstValueFrom(
      this.housekeepingClient.send<
        NatsResponse<{ success: boolean; enabled: boolean }>,
        { tenantId: string; hotelId: string; enabled: boolean }
      >('housekeeping.automation.settings.toggle', {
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
  ): Promise<NatsResponse<{ success: boolean; ruleKey: string; enabled: boolean }>> {
    return await firstValueFrom(
      this.housekeepingClient.send<
        NatsResponse<{ success: boolean; ruleKey: string; enabled: boolean }>,
        { tenantId: string; hotelId: string; ruleKey: string; enabled: boolean }
      >('housekeeping.automation.rule.toggle', {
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
  ): Promise<
    NatsResponse<{
      totalAutomations: number;
      successRate: number;
      averageProcessingTime: number;
      tasksByType: Record<string, number>;
      errorCount: number;
    }>
  > {
    return await firstValueFrom(
      this.housekeepingClient.send<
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
      }),
    );
  }

  // Automation Events
  getAutomationEvents(params: GetAutomationEventsNatsRequest): Observable<NatsResponse<GetAutomationEventsNatsResponse>> {
    return this.housekeepingClient.send<NatsResponse<GetAutomationEventsNatsResponse>, GetAutomationEventsNatsRequest>(
      'housekeeping.automation.events.findAll',
      params,
    );
  }

  // --- NATS-based methods for Week 6 frontend ---
  async getHousekeepingTasks(hotelId: string, date: string): Promise<NatsResponse<TaskSummaryResponse>> {
    this.logger.log(`Getting housekeeping tasks for hotel ${hotelId} on ${date}`);
    return await firstValueFrom(
      this.housekeepingClient.send<NatsResponse<TaskSummaryResponse>, { hotelId: string; date: string }>(
        'housekeeping.tasks',
        {
          hotelId,
          date,
        },
      ),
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

  async assignTask(taskId: string, staffId: string): Promise<NatsResponse<TaskData>> {
    this.logger.log(`Assigning task ${taskId} to staff ${staffId}`);
    return await firstValueFrom(
      this.housekeepingClient.send<NatsResponse<TaskData>, { taskId: string; staffId: string }>(
        'housekeeping.tasks.assign',
        { taskId, staffId },
      ),
    );
  }

  async uploadTaskPhotos(
    taskId: string,
    photos: TaskPhotoDto[],
    tenantId: string,
    hotelId: string,
  ): Promise<UploadTaskPhotosNatsResponse> {
    this.logger.log(`Uploading photos for task ${taskId}`);
    const payload: UploadTaskPhotosNatsRequest = {
      taskId,
      photos,
      tenantId,
      hotelId,
    };
    return await firstValueFrom(
      this.housekeepingClient.send<UploadTaskPhotosNatsResponse, UploadTaskPhotosNatsRequest>(
        'housekeeping.tasks.photos.upload',
        payload,
      ),
    );
  }

  async getTaskPhotos(
    taskId: string,
    tenantId: string,
    hotelId: string,
    category?: string,
  ): Promise<GetTaskPhotosNatsResponse> {
    this.logger.log(`Getting photos for task ${taskId}`);
    const payload: GetTaskPhotosNatsRequest = {
      taskId,
      tenantId,
      hotelId,
      category,
    };
    return await firstValueFrom(
      this.housekeepingClient.send<GetTaskPhotosNatsResponse, GetTaskPhotosNatsRequest>(
        'housekeeping.tasks.photos.get',
        payload,
      ),
    );
  }

  async getPhotoById(photoId: string, tenantId: string, hotelId: string): Promise<GetPhotoByIdNatsResponse> {
    this.logger.log(`Getting photo ${photoId}`);
    const payload: GetPhotoByIdNatsRequest = {
      photoId,
      tenantId,
      hotelId,
    };
    return await firstValueFrom(
      this.housekeepingClient.send<GetPhotoByIdNatsResponse, GetPhotoByIdNatsRequest>(
        'housekeeping.tasks.photos.getById',
        payload,
      ),
    );
  }

  async updatePhoto(
    photoId: string,
    updateData: UpdatePhotoDto,
    tenantId: string,
    hotelId: string,
  ): Promise<UpdatePhotoNatsResponse> {
    this.logger.log(`Updating photo ${photoId}`);
    const payload: UpdatePhotoNatsRequest = {
      photoId,
      updateData: {
        description: updateData.description,
        category: updateData.category,
      },
      tenantId,
      hotelId,
    };
    return await firstValueFrom(
      this.housekeepingClient.send<UpdatePhotoNatsResponse, UpdatePhotoNatsRequest>(
        'housekeeping.tasks.photos.update',
        payload,
      ),
    );
  }

  async reviewPhoto(
    photoId: string,
    reviewData: ReviewPhotoDto,
    tenantId: string,
    hotelId: string,
  ): Promise<ReviewPhotoNatsResponse> {
    this.logger.log(`Reviewing photo ${photoId}`);
    const payload: ReviewPhotoNatsRequest = {
      photoId,
      reviewData: {
        approved: reviewData.approved,
        reviewNotes: reviewData.reviewNotes,
        reviewedBy: reviewData.reviewedBy,
      },
      tenantId,
      hotelId,
    };
    return await firstValueFrom(
      this.housekeepingClient.send<ReviewPhotoNatsResponse, ReviewPhotoNatsRequest>(
        'housekeeping.tasks.photos.review',
        payload,
      ),
    );
  }

  async deletePhoto(
    photoId: string,
    tenantId: string,
    hotelId: string,
  ): Promise<DeletePhotoNatsResponse> {
    this.logger.log(`Deleting photo ${photoId}`);
    const payload: DeletePhotoNatsRequest = {
      photoId,
      tenantId,
      hotelId,
    };
    return await firstValueFrom(
      this.housekeepingClient.send<DeletePhotoNatsResponse, DeletePhotoNatsRequest>(
        'housekeeping.tasks.photos.delete',
        payload,
      ),
    );
  }

  async getPerformanceMetrics(hotelId: string, date: string): Promise<NatsResponse<PerformanceMetrics>> {
    this.logger.log(`Getting performance metrics for hotel ${hotelId} on ${date}`);
    return await firstValueFrom(
      this.housekeepingClient.send<NatsResponse<PerformanceMetrics>, { hotelId: string; date: string }>(
        'housekeeping.performance',
        { hotelId, date },
      ),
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
  async createQualityStandard(
    createData: CreateQualityStandardDto,
    tenantId: string,
    hotelId: string,
  ): Promise<CreateQualityStandardNatsResponse> {
    this.logger.log(`Creating quality standard for tenant ${tenantId}, hotel ${hotelId}`);
    const payload: CreateQualityStandardNatsRequest = {
      createData: {
        name: createData.name,
        description: createData.description,
        roomType: createData.roomType,
        passingScore: createData.passingScore,
        createdBy: createData.createdBy,
        items: createData.items,
        configuration: createData.configuration,
        effectiveDate: createData.effectiveDate,
        expiryDate: createData.expiryDate,
      },
      tenantId,
      hotelId,
    };
    return await firstValueFrom(
      this.housekeepingClient.send<CreateQualityStandardNatsResponse, CreateQualityStandardNatsRequest>(
        'housekeeping.quality-standards.create',
        payload,
      ),
    );
  }

  async getAllQualityStandards(
    tenantId: string,
    hotelId: string,
    filters: { roomType?: string; isActive?: boolean; page?: number; limit?: number },
  ): Promise<FindAllQualityStandardsNatsResponse> {
    this.logger.log(`Getting quality standards for tenant ${tenantId}, hotel ${hotelId}`);
    const payload: FindAllQualityStandardsNatsRequest = {
      tenantId,
      hotelId,
      filters: {
        roomType: filters.roomType,
        isActive: filters.isActive,
        page: filters.page,
        limit: filters.limit,
      },
    };
    return await firstValueFrom(
      this.housekeepingClient.send<FindAllQualityStandardsNatsResponse, FindAllQualityStandardsNatsRequest>(
        'housekeeping.quality-standards.find-all',
        payload,
      ),
    );
  }

  async getQualityStandardsStatistics(
    tenantId: string,
    hotelId: string,
    filters: { dateRange?: { startDate: string; endDate: string }; roomType?: string },
  ): Promise<QualityStandardsStatisticsNatsResponse> {
    this.logger.log(`Getting quality standards statistics for tenant ${tenantId}, hotel ${hotelId}`);
    const payload: QualityStandardsStatisticsNatsRequest = {
      tenantId,
      hotelId,
      filters: {
        dateRange: filters.dateRange,
        roomType: filters.roomType,
      },
    };
    return await firstValueFrom(
      this.housekeepingClient.send<QualityStandardsStatisticsNatsResponse, QualityStandardsStatisticsNatsRequest>(
        'housekeeping.quality-standards.statistics',
        payload,
      ),
    );
  }

  async getActiveQualityStandardByRoomType(
    roomType: string,
    tenantId: string,
    hotelId: string,
  ): Promise<FindByRoomTypeNatsResponse> {
    this.logger.log(`Getting active quality standard for room type ${roomType}`);
    const payload: FindByRoomTypeNatsRequest = {
      roomType,
      tenantId,
      hotelId,
    };
    return await firstValueFrom(
      this.housekeepingClient.send<FindByRoomTypeNatsResponse, FindByRoomTypeNatsRequest>(
        'housekeeping.quality-standards.find-by-room-type',
        payload,
      ),
    );
  }

  async getQualityStandardById(
    id: string,
    tenantId: string,
    hotelId: string,
  ): Promise<FindOneQualityStandardNatsResponse> {
    this.logger.log(`Getting quality standard ${id}`);
    const payload: FindOneQualityStandardNatsRequest = {
      id,
      tenantId,
      hotelId,
    };
    return await firstValueFrom(
      this.housekeepingClient.send<FindOneQualityStandardNatsResponse, FindOneQualityStandardNatsRequest>(
        'housekeeping.quality-standards.find-one',
        payload,
      ),
    );
  }

  async updateQualityStandard(
    id: string,
    updateData: UpdateQualityStandardDto,
    tenantId: string,
    hotelId: string,
  ): Promise<UpdateQualityStandardNatsResponse> {
    this.logger.log(`Updating quality standard ${id}`);
    const payload: UpdateQualityStandardNatsRequest = {
      id,
      updateData: {
        name: updateData.name,
        description: updateData.description,
        roomType: updateData.roomType,
        passingScore: updateData.passingScore,
        configuration: updateData.configuration,
        effectiveDate: updateData.effectiveDate,
        expiryDate: updateData.expiryDate,
        updatedBy: updateData.updatedBy,
        items: updateData.items,
      },
      tenantId,
      hotelId,
    };
    return await firstValueFrom(
      this.housekeepingClient.send<UpdateQualityStandardNatsResponse, UpdateQualityStandardNatsRequest>(
        'housekeeping.quality-standards.update',
        payload,
      ),
    );
  }

  async deactivateQualityStandard(
    id: string,
    tenantId: string,
    hotelId: string,
  ): Promise<DeactivateQualityStandardNatsResponse> {
    this.logger.log(`Deactivating quality standard ${id}`);
    const payload: DeactivateQualityStandardNatsRequest = {
      id,
      tenantId,
      hotelId,
    };
    return await firstValueFrom(
      this.housekeepingClient.send<DeactivateQualityStandardNatsResponse, DeactivateQualityStandardNatsRequest>(
        'housekeeping.quality-standards.deactivate',
        payload,
      ),
    );
  }

  async deleteQualityStandard(
    id: string,
    tenantId: string,
    hotelId: string,
  ): Promise<DeleteQualityStandardNatsResponse> {
    this.logger.log(`Deleting quality standard ${id}`);
    const payload: DeleteQualityStandardNatsRequest = {
      id,
      tenantId,
      hotelId,
    };
    return await firstValueFrom(
      this.housekeepingClient.send<DeleteQualityStandardNatsResponse, DeleteQualityStandardNatsRequest>(
        'housekeeping.quality-standards.delete',
        payload,
      ),
    );
  }

  // --- Timer Methods - NATS ---
  async startTaskTimer(
    taskId: string,
    startData: StartTimerDto,
    tenantId: string,
    hotelId: string,
  ): Promise<StartTimerNatsResponse> {
    this.logger.log(`Starting timer for task ${taskId}`);

    const payload: StartTimerNatsRequest = {
      taskId,
      staffId: startData.staffId,
      tenantId,
      hotelId,
    };

    return await firstValueFrom(
      this.housekeepingClient.send<StartTimerNatsResponse, StartTimerNatsRequest>(
        'housekeeping.timers.start',
        payload,
      ),
    );
  }

  async pauseTaskTimer(
    taskId: string,
    pauseData: PauseTimerDto,
    tenantId: string,
    hotelId: string,
  ): Promise<PauseTimerNatsResponse> {
    this.logger.log(`Pausing timer for task ${taskId}`);

    const payload: PauseTimerNatsRequest = {
      taskId,
      staffId: pauseData.staffId || '',
      tenantId,
      hotelId,
      notes: pauseData.notes || pauseData.reason,
    };

    return await firstValueFrom(
      this.housekeepingClient.send<PauseTimerNatsResponse, PauseTimerNatsRequest>(
        'housekeeping.timers.pause',
        payload,
      ),
    );
  }

  async resumeTaskTimer(
    taskId: string,
    resumeData: ResumeTimerDto,
    tenantId: string,
    hotelId: string,
  ): Promise<ResumeTimerNatsResponse> {
    this.logger.log(`Resuming timer for task ${taskId}`);

    const payload: ResumeTimerNatsRequest = {
      taskId,
      staffId: resumeData.staffId || '',
      tenantId,
      hotelId,
    };

    return await firstValueFrom(
      this.housekeepingClient.send<ResumeTimerNatsResponse, ResumeTimerNatsRequest>(
        'housekeeping.timers.resume',
        payload,
      ),
    );
  }

  // Timer methods - NATS enabled
  async stopTaskTimer(
    taskId: string,
    stopData: StopTimerDto,
    tenantId: string,
    hotelId: string,
  ): Promise<StopTimerNatsResponse> {
    this.logger.log(`Stopping timer for task ${taskId}`);

    const payload: StopTimerNatsRequest = {
      taskId,
      staffId: stopData.staffId || '',
      tenantId,
      hotelId,
      stopData: {
        stopTime: stopData.stopTime,
        notes: stopData.notes,
        qualityRating: stopData.qualityRating,
      },
    };

    return await firstValueFrom(
      this.housekeepingClient.send<StopTimerNatsResponse, StopTimerNatsRequest>(
        'housekeeping.timers.stop',
        payload,
      ),
    );
  }

  async getTaskTimerStats(
    taskId: string,
    staffId: string,
    tenantId: string,
    hotelId: string,
  ): Promise<GetTimerStatsNatsResponse> {
    this.logger.log(`Getting timer stats for task ${taskId}`);
    const payload: GetTimerStatsNatsRequest = {
      taskId,
      staffId,
      tenantId,
      hotelId,
    };
    return await firstValueFrom(
      this.housekeepingClient.send<GetTimerStatsNatsResponse, GetTimerStatsNatsRequest>(
        'housekeeping.timers.stats',
        payload,
      ),
    );
  }

  async getTaskTimers(
    taskId: string,
    tenantId: string,
    hotelId: string,
    filters: TimerFilters,
  ): Promise<GetTaskTimersNatsResponse> {
    this.logger.log(`Getting timer history for task ${taskId}`);
    const payload: GetTaskTimersNatsRequest = {
      taskId,
      tenantId,
      hotelId,
      ...filters,
    };
    return await firstValueFrom(
      this.housekeepingClient.send<GetTaskTimersNatsResponse, GetTaskTimersNatsRequest>(
        'housekeeping.timers.history',
        payload,
      ),
    );
  }

  async reviewTimer(
    timerId: string,
    reviewData: ReviewTimerDto,
    tenantId: string,
    hotelId: string,
  ): Promise<ReviewTimerNatsResponse> {
    this.logger.log(`Reviewing timer ${timerId}`);
    const payload: ReviewTimerNatsRequest = {
      timerId,
      reviewData: {
        reviewedBy: reviewData.reviewedBy,
        approved: reviewData.approved,
        reviewNotes: reviewData.reviewNotes,
        adjustedMinutes: reviewData.adjustedMinutes,
      },
      tenantId,
      hotelId,
    };
    return await firstValueFrom(
      this.housekeepingClient.send<ReviewTimerNatsResponse, ReviewTimerNatsRequest>(
        'housekeeping.timers.review',
        payload,
      ),
    );
  }

  async getTimerReport(
    tenantId: string,
    hotelId: string,
    filters: TimerFilters,
  ): Promise<GetTimerReportNatsResponse> {
    this.logger.log(`Getting timer report for hotel ${hotelId}`);
    const payload: GetTimerReportNatsRequest = {
      tenantId,
      hotelId,
      ...filters,
    };
    return await firstValueFrom(
      this.housekeepingClient.send<GetTimerReportNatsResponse, GetTimerReportNatsRequest>(
        'housekeeping.timers.report',
        payload,
      ),
    );
  }

  // --- Notification Methods - NATS enabled ---
  async createNotification(
    createData: CreateNotificationDto,
    tenantId: string,
    hotelId: string,
  ): Promise<CreateNotificationNatsResponse> {
    this.logger.log(`Creating notification for hotel ${hotelId}`);
    const payload: CreateNotificationNatsRequest = {
      createData: {
        recipientId: createData.recipientId,
        title: createData.title,
        message: createData.message,
        type: createData.type,
        priority: createData.priority,
        data: createData.data,
        channels: createData.channels,
      },
      tenantId,
      hotelId,
    };
    return await firstValueFrom(
      this.housekeepingClient.send<CreateNotificationNatsResponse, CreateNotificationNatsRequest>(
        'housekeeping.notifications.create',
        payload,
      ),
    );
  }

  async sendNotificationFromTemplate(
    sendData: SendNotificationFromTemplateDto,
    tenantId: string,
    hotelId: string,
  ): Promise<SendNotificationFromTemplateNatsResponse> {
    this.logger.log(`Sending notification from template for hotel ${hotelId}`);
    const payload: SendNotificationFromTemplateNatsRequest = {
      sendData: {
        templateId: sendData.templateId,
        recipientIds: [sendData.recipientId], // Convert single to array
        templateData: sendData.templateData,
        priority: sendData.priority,
      },
      tenantId,
      hotelId,
    };
    return await firstValueFrom(
      this.housekeepingClient.send<SendNotificationFromTemplateNatsResponse, SendNotificationFromTemplateNatsRequest>(
        'housekeeping.notifications.send-from-template',
        payload,
      ),
    );
  }

  async sendBulkNotifications(
    bulkData: SendBulkNotificationsServiceDto,
    tenantId: string,
    hotelId: string,
  ): Promise<SendBulkNotificationsNatsResponse> {
    this.logger.log(`Sending bulk notifications for hotel ${hotelId}`);
    const payload: SendBulkNotificationsNatsRequest = {
      bulkData: {
        notifications: bulkData.notifications,
      },
      tenantId,
      hotelId,
    };
    return await firstValueFrom(
      this.housekeepingClient.send<SendBulkNotificationsNatsResponse, SendBulkNotificationsNatsRequest>(
        'housekeeping.notifications.send-bulk',
        payload,
      ),
    );
  }

  async getNotifications(
    recipientId: string,
    tenantId: string,
    hotelId: string,
    filters: { isRead?: boolean; type?: string; priority?: string; page?: number; limit?: number },
  ): Promise<FindByRecipientNatsResponse> {
    this.logger.log(`Getting notifications for recipient ${recipientId}`);
    const payload: FindByRecipientNatsRequest = {
      recipientId,
      tenantId,
      hotelId,
      filters: {
        isRead: filters.isRead,
        type: filters.type,
        page: filters.page,
        limit: filters.limit,
      },
    };

    const natsResponse = await firstValueFrom(
      this.housekeepingClient.send<FindByRecipientNatsResponse, FindByRecipientNatsRequest>(
        'housekeeping.notifications.find-by-recipient',
        payload,
      ),
    );

    // Transform NATS response to API Gateway format if needed
    if (natsResponse?.success && natsResponse.data) {
      const transformedResponse = NotificationTransformUtil.transformNotificationListResponse(
        natsResponse.data,
        filters.page || 1,
        filters.limit || 10,
      );

      return {
        success: true,
        data: transformedResponse,
      } as any;
    }

    return natsResponse;
  }

  async getUnreadNotificationCount(recipientId: string, tenantId: string, hotelId: string): Promise<GetUnreadCountNatsResponse> {
    this.logger.log(`Getting unread notification count for recipient ${recipientId}`);
    const payload: GetUnreadCountNatsRequest = {
      recipientId,
      tenantId,
      hotelId,
    };
    return await firstValueFrom(
      this.housekeepingClient.send<GetUnreadCountNatsResponse, GetUnreadCountNatsRequest>(
        'housekeeping.notifications.unread-count',
        payload,
      ),
    );
  }

  async getNotificationStats(
    recipientId: string,
    tenantId: string,
    hotelId: string,
    filters: { dateRange?: { startDate: string; endDate: string } },
  ): Promise<GetNotificationStatsNatsResponse> {
    this.logger.log(`Getting notification stats for recipient ${recipientId}`);
    const payload: GetNotificationStatsNatsRequest = {
      recipientId,
      tenantId,
      hotelId,
      filters,
    };
    return await firstValueFrom(
      this.housekeepingClient.send<GetNotificationStatsNatsResponse, GetNotificationStatsNatsRequest>(
        'housekeeping.notifications.stats',
        payload,
      ),
    );
  }

  async markNotificationAsRead(
    id: string,
    readData: MarkAsReadDto,
    tenantId: string,
    hotelId: string,
  ): Promise<MarkAsReadNatsResponse> {
    this.logger.log(`Marking notification ${id} as read`);
    const payload: MarkAsReadNatsRequest = {
      id,
      readData: {
        isRead: true,
      },
      tenantId,
      hotelId,
    };
    return await firstValueFrom(
      this.housekeepingClient.send<MarkAsReadNatsResponse, MarkAsReadNatsRequest>(
        'housekeeping.notifications.mark-read',
        payload,
      ),
    );
  }

  async markAllNotificationsAsRead(
    recipientId: string,
    tenantId: string,
    hotelId: string,
    filters: { type?: string; priority?: string; olderThan?: Date },
  ): Promise<MarkAllAsReadNatsResponse> {
    this.logger.log(`Marking all notifications as read for recipient ${recipientId}`);
    const payload: MarkAllAsReadNatsRequest = {
      recipientId,
      tenantId,
      hotelId,
      filters,
    };
    return await firstValueFrom(
      this.housekeepingClient.send<MarkAllAsReadNatsResponse, MarkAllAsReadNatsRequest>(
        'housekeeping.notifications.mark-all-read',
        payload,
      ),
    );
  }

  async deleteNotification(
    id: string,
    tenantId: string,
    hotelId: string,
  ): Promise<DeleteNotificationNatsResponse> {
    this.logger.log(`Deleting notification ${id}`);
    const payload: DeleteNotificationNatsRequest = {
      id,
      tenantId,
      hotelId,
    };
    return await firstValueFrom(
      this.housekeepingClient.send<DeleteNotificationNatsResponse, DeleteNotificationNatsRequest>(
        'housekeeping.notifications.delete',
        payload,
      ),
    );
  }

  // --- Analytics Methods - NATS enabled ---
  async calculateMetric(
    payload: CalculateMetricNatsRequest,
  ): Promise<CalculateMetricNatsResponse> {
    this.logger.log(`Calculating metric for hotel ${payload.hotelId}`);
    return await firstValueFrom(
      this.housekeepingClient.send<CalculateMetricNatsResponse, CalculateMetricNatsRequest>(
        'housekeeping.analytics.calculate-metric',
        payload,
      ),
    );
  }

  async queryMetrics(
    payload: QueryMetricsNatsRequest,
  ): Promise<QueryMetricsNatsResponse> {
    this.logger.log(`Querying metrics for hotel ${payload.hotelId}`);
    return await firstValueFrom(
      this.housekeepingClient.send<QueryMetricsNatsResponse, QueryMetricsNatsRequest>(
        'housekeeping.analytics.query-metrics',
        payload,
      ),
    );
  }

  async getAnalyticsDashboardSummary(
    tenantId: string,
    hotelId: string,
    filters: DashboardSummaryFilters,
  ): Promise<GetDashboardSummaryNatsResponse> {
    this.logger.log(`Getting analytics dashboard summary for hotel ${hotelId}`);
    const payload: GetDashboardSummaryNatsRequest = {
      tenantId,
      hotelId,
      ...filters,
    };
    return await firstValueFrom(
      this.housekeepingClient.send<GetDashboardSummaryNatsResponse, GetDashboardSummaryNatsRequest>(
        'housekeeping.analytics.dashboard-summary',
        payload,
      ),
    );
  }

  async getAnalyticsKPIs(
    tenantId: string,
    hotelId: string,
    filters: AnalyticsFilters,
  ): Promise<GetKPIsNatsResponse> {
    this.logger.log(`Getting analytics KPIs for hotel ${hotelId}`);
    const payload: GetKPIsNatsRequest = {
      tenantId,
      hotelId,
      ...filters,
    };
    return await firstValueFrom(
      this.housekeepingClient.send<GetKPIsNatsResponse, GetKPIsNatsRequest>(
        'housekeeping.analytics.kpis',
        payload,
      ),
    );
  }

  async generatePerformanceReport(
    tenantId: string,
    hotelId: string,
    filters: AnalyticsFilters,
  ): Promise<GeneratePerformanceReportNatsResponse> {
    this.logger.log(`Generating performance report for hotel ${hotelId}`);
    const payload: GeneratePerformanceReportNatsRequest = {
      tenantId,
      hotelId,
      ...filters,
    };
    return await firstValueFrom(
      this.housekeepingClient.send<GeneratePerformanceReportNatsResponse, GeneratePerformanceReportNatsRequest>(
        'housekeeping.analytics.performance-report',
        payload,
      ),
    );
  }

  async getAnalyticsTrends(
    metricType: string,
    tenantId: string,
    hotelId: string,
    filters: AnalyticsFilters,
  ): Promise<GetTrendsNatsResponse> {
    this.logger.log(`Getting analytics trends for metric ${metricType}`);
    const payload: GetTrendsNatsRequest = {
      metricType,
      tenantId,
      hotelId,
      ...filters,
    };
    return await firstValueFrom(
      this.housekeepingClient.send<GetTrendsNatsResponse, GetTrendsNatsRequest>(
        'housekeeping.analytics.trends',
        payload,
      ),
    );
  }

  async getAnalyticsComparison(
    tenantId: string,
    hotelId: string,
    filters: AnalyticsFilters,
  ): Promise<GetComparisonNatsResponse> {
    this.logger.log(`Getting analytics comparison for hotel ${hotelId}`);
    const payload: GetComparisonNatsRequest = {
      tenantId,
      hotelId,
      ...filters,
    };
    return await firstValueFrom(
      this.housekeepingClient.send<GetComparisonNatsResponse, GetComparisonNatsRequest>(
        'housekeeping.analytics.comparison',
        payload,
      ),
    );
  }
}
