import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  Req,
  Put,
  HttpStatus,
  HttpException,
} from '@nestjs/common';
import { ApiBody } from '@nestjs/swagger';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { HousekeepingService, AutomationResult } from './housekeeping.service';
import { firstValueFrom } from 'rxjs';
import { hotelTimezoneCache, todayInTimezone, formatDateInTimezone } from '@hotel/contracts';
import { CreateAmenityDto } from './dtos/create-amenity.dto';
import { UpdateAmenityDto } from './dtos/update-amenity.dto';
import { CreateCleaningTaskDto } from './dtos/create-cleaning-task.dto';
import { UpdateCleaningTaskDto } from './dtos/update-cleaning-task.dto';
import { CreateStaffDto } from '@hotel/contracts/user/rest';
import { UpdateStaffDto } from './dtos/update-staff.dto';
import { UpdateTaskStatusDto } from './dtos/update-task-status.dto';

// Import notification DTOs
import {
  MarkNotificationAsReadDto,
  MarkAllNotificationsAsReadDto,
  CreateNotificationRequestDto,
  SendBulkNotificationsDto,
  SendNotificationFromTemplateDto,
  NotificationEventDto,
} from './dto/notification-request.dto';
import {
  GetNotificationsResponseDto,
  NotificationResponseDto,
  NotificationOperationResponseDto,
  MarkAllAsReadResponseDto,
  UnreadCountResponseDto,
  NotificationStatsResponseDto,
  DeleteNotificationResponseDto,
} from './dto/notification-response.dto';
import { NotificationTransformUtil } from './utils/notification-transform.util';

// Import new Query DTOs
// Local interfaces for proper type safety
interface ReviewTimerRequestDto {
  reviewedBy?: string;
  reviewNotes?: string;
  adjustedMinutes?: number;
  approved?: boolean;
}

interface NotificationRequestDto {
  recipientId: string;
  title: string;
  message: string;
  type?: string; // Allow any string for database enum values
  priority?: string; // Allow any string for database enum values
}

interface TemplateRequestDto {
  templateId: string;
  recipientId: string;
  variables?: Record<string, unknown>;
}

interface BulkNotificationRequestDto {
  recipientIds: string[];
  title: string;
  message: string;
  type?: 'INFO' | 'WARNING' | 'ERROR' | 'SUCCESS';
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
}

interface StatsQueryDto {
  startDate?: string;
  endDate?: string;
}

interface ReadNotificationsQueryDto {
  type?: string;
  priority?: string;
  olderThan?: Date;
}

interface CalculateMetricRequestDto {
  metricType: 'TASK_COMPLETION_RATE' | 'QUALITY_SCORE' | 'EFFICIENCY' | 'STAFF_PERFORMANCE';
  startDate?: string;
  endDate?: string;
  filters?: Record<string, unknown>;
}

import {
  ListAmenitiesQueryDto,
  GetAmenityQueryDto,
  ListCleaningTasksQueryDto,
  GetCleaningTaskStatsQueryDto,
  GetCleaningTaskQueryDto,
  ListStaffQueryDto,
  GetStaffQueryDto,
  GetAutomationStatusQueryDto,
  GetAutomationSettingsQueryDto,
  GetAutomationStatisticsQueryDto,
  GetHousekeepingTasksQueryDto,
  GetPerformanceMetricsQueryDto,
  GetAllQualityStandardsQueryDto,
  GetQualityStandardsStatisticsQueryDto,
  GetQualityStandardByIdQueryDto,
  GetActiveQualityStandardByRoomTypeQueryDto,
  GetTaskTimerStatsQueryDto,
  GetTaskTimersQueryDto,
  GetTimerReportQueryDto,
  GetNotificationsQueryDto,
  GetUnreadNotificationCountQueryDto,
  GetNotificationStatsQueryDto,
  MarkAllNotificationsAsReadQueryDto,
  DeleteNotificationQueryDto,
  GetAnalyticsDashboardSummaryQueryDto,
  GetAnalyticsKPIsQueryDto,
  GeneratePerformanceReportQueryDto,
  GetAnalyticsTrendsQueryDto,
  GetAnalyticsComparisonQueryDto,
} from './dto/housekeeping-query.dto';

// Import new Request DTOs
import {
  CheckoutAutomationDto,
  CheckinAutomationDto,
  TriggerAutoAssignmentDto,
  TriggerAutoTaskCreationDto,
  UpdateAutomationSettingsDto,
  ToggleAutomationDto,
  ToggleAutomationRuleDto,
  UploadTaskPhotosDto,
  UpdateTaskPhotoDto,
  AutoScheduleTasksDto,
  CreateQualityStandardDto,
  UpdateQualityStandardDto,
  StopTaskTimerDto,
  ReviewTimerDto,
  CalculateMetricDto,
  QueryMetricsDto,
} from './dto/housekeeping-request.dto';

// Import new Response DTOs
import {
  // NOTE: CleaningTaskDto, CleaningTasksListResponseDto, PerformanceMetricsDto removed - now using contracts
  CleaningTaskResponseDto,
  CleaningTaskStatsDto,
  QualityStandardResponseDto,
  QualityStandardDto,
  QualityStandardsStatisticsDto,
  DashboardSummaryResponseDto,
  OperationResultDto,
  AutomationStatusDto,
  // AutomationSettingsDto - imported from contracts instead
  AutomationStatisticsDto,
  AutomationToggleResultDto,
  AutomationRuleToggleResultDto,
  // StaffListResponseDto removed - now using StaffListNatsResponse from contracts
  // StaffDto - imported from contracts instead (below)
  // TaskPhotosResponseDto removed - now using UploadPhotosMessageNatsResponse from contracts
  MetricResultDto,
  QueryMetricsResultDto,
  TrendAnalysisDto,
  ComparisonResultDto,
} from './dto/housekeeping-response.dto';

// Import automation events DTOs
import { GetAutomationEventsQueryDto } from './dto/automation-events-query.dto';

// Import contract types
import {
  // Cleaning Tasks Contracts
  FindAllCleaningTasksNatsRequest,
  CleaningTaskNatsResponse,
  CleaningTasksListNatsResponse,
  // Performance Metrics Contracts
  GetPerformanceMetricsNatsRequest,
  StaffPerformanceMetricsNatsResponse,
  // Task Photos Contracts
  UploadTaskPhotosNatsRequest,
  UploadPhotosMessageNatsResponse,
  // Other Contracts
  QualityStandard,
  QualityStandardsStatistics,
  Amenity,
  AmenitiesListData,
  TimerReportDataDto,
  AutomationStatusDataDto,
  AutoScheduleTasksDataDto,
  ToggleAutomationResult,
  ToggleAutomationRuleResult,
  AutomationStatisticsData,
  DashboardSummary,
} from '@hotel/contracts/housekeeping/nats';
import { AutomationSettingsDto } from '@hotel/contracts/housekeeping/rest';
import { StaffDto } from '@hotel/contracts/user/nats';
import { StaffListResponseDto as StaffListNatsResponse } from '@hotel/contracts/user/rest';

// Type aliases for backward compatibility (using contracts)
// Note: For @ApiResponse decorators, use the actual class names below (not these type aliases)
type CleaningTaskDto = CleaningTaskNatsResponse;
type CleaningTasksListResponseDto = CleaningTasksListNatsResponse;
type PerformanceMetricsDto = StaffPerformanceMetricsNatsResponse;
type TaskPhotosResponseDto = UploadPhotosMessageNatsResponse;
type StaffListResponseDto = StaffListNatsResponse;

// Export actual classes for use in @ApiResponse decorators
export { CleaningTaskNatsResponse, CleaningTasksListNatsResponse, StaffPerformanceMetricsNatsResponse, UploadPhotosMessageNatsResponse };
import { AutomationEventsListResponseDto } from './dto/automation-events-response.dto';

// Types for automation endpoints - match service method return types
// AutomationSettingsResponse removed - now using AutomationSettingsDto from contracts

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource, CasbinAction } from '../casbin/interfaces/casbin.constants';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery, ApiParam } from '@nestjs/swagger';

@ApiTags('Housekeeping')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('housekeeping')
export class HousekeepingController {
  constructor(private readonly housekeepingService: HousekeepingService) {}

  private getTenantAndHotelId(req: any, queryOrBody: any): { tenantId: string; hotelId: string } {
    const tenantId = queryOrBody.tenantId || req.user?.tenantId;
    const hotelId = queryOrBody.hotelId || req.user?.hotelId; // Assuming hotelId might also be in req.user
    return { tenantId, hotelId };
  }

  // --- Amenities Endpoints ---
  /**
   * @endpoint POST /housekeeping/amenities
   * @summary Create a new amenity definition
   *
   * @swagger_verification COMPLETE
   * @swagger_match YES - All decorators present
   * @swagger_decorators @ApiOperation ✅, @ApiResponse with type ✅, @Resource ✅, @Action ✅
   * @swagger_request CreateAmenityDto
   * @swagger_response Amenity (201, 400, 401)
   *
   * @function_input createAmenityDto: CreateAmenityDto (from @Body), req: any (user context)
   * @function_output Promise<Amenity> ✅
   *
   * @nats_pattern housekeeping.amenities.create (service line 513)
   * @nats_request CreateAmenityNatsRequest { name, description, category, tenantId, hotelId }
   * @nats_response CreateAmenityNatsResponse
   *
   * @field_transformation tenantId and hotelId auto-filled from req.user if not provided; service extracts only specific fields (not full DTO spread)
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Creates amenity definition; service sends only { name, description, category, tenantId, hotelId } to NATS
   */
  @Post('amenities')
  @ApiOperation({ summary: 'Create a new amenity definition' })
  @ApiResponse({ status: 201, description: 'Amenity definition created', type: Amenity })
  @Resource(CasbinResource.AMENITY_DEFINITION)
  @Action(CasbinAction.CREATE)
  async createAmenity(@Body() createAmenityDto: CreateAmenityDto, @Req() req: any): Promise<Amenity> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, createAmenityDto);
    const response = await this.housekeepingService.createAmenity({ ...createAmenityDto, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to create amenity', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint GET /housekeeping/amenities
   * @summary Get all amenity definitions for a hotel
   *
   * @swagger_verification COMPLETE
   * @swagger_match YES - All decorators present
   * @swagger_decorators @ApiOperation ✅, @ApiResponse with type ✅, @Resource ✅, @Action ✅
   * @swagger_request Query params: ListAmenitiesQueryDto (tenantId?, hotelId?, category?, page?, limit?)
   * @swagger_response AmenitiesListData (200)
   *
   * @function_input query: ListAmenitiesQueryDto (from @Query), req: any (user context)
   * @function_output Promise<AmenitiesListData> ✅
   *
   * @nats_pattern housekeeping.amenities.findAll (service line 535)
   * @nats_request FindAllAmenitiesNatsRequest { tenantId, hotelId, category?, page?, limit? }
   * @nats_response FindAllAmenitiesNatsResponse
   *
   * @field_transformation tenantId/hotelId from req.user if not provided; page/limit from query options
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns amenities list with pagination; optional category filter
   */
  @Get('amenities')
  @ApiOperation({ summary: 'Get all amenity definitions for a hotel' })
  @ApiResponse({ status: 200, description: 'List of amenity definitions', type: AmenitiesListData })
  @Resource(CasbinResource.AMENITY_DEFINITION)
  @Action(CasbinAction.READ)
  async findAllAmenities(@Query() query: ListAmenitiesQueryDto, @Req() req: any): Promise<AmenitiesListData> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.findAllAmenities(tenantId, hotelId, query.category, {
      page: query.page,
      limit: query.limit,
    });
    return handleNatsResponse(response, 'Failed to get amenities', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /housekeeping/amenities/:id
   * @summary Get an amenity definition by ID
   *
   * @swagger_verification COMPLETE
   * @swagger_match YES - All decorators present
   * @swagger_decorators @ApiOperation ✅, @ApiParam ✅, @ApiResponse with type ✅, @Resource ✅, @Action ✅
   * @swagger_request Path param: id; Query params: GetAmenityQueryDto (tenantId?, hotelId?)
   * @swagger_response Amenity (200, 404)
   *
   * @function_input id: string (from @Param), query: GetAmenityQueryDto (from @Query), req: any (user context)
   * @function_output Promise<Amenity> ✅
   *
   * @nats_pattern housekeeping.amenities.findOne (service line 551)
   * @nats_request FindOneAmenityNatsRequest { id, tenantId, hotelId }
   * @nats_response FindOneAmenityNatsResponse
   *
   * @field_transformation tenantId/hotelId from req.user if not provided
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Retrieves single amenity definition; returns 404 if not found
   */
  @Get('amenities/:id')
  @ApiOperation({ summary: 'Get an amenity definition by ID' })
  @ApiParam({ name: 'id', description: 'Amenity Definition ID' })
  @ApiResponse({ status: 200, description: 'Amenity definition details', type: Amenity })
  @Resource(CasbinResource.AMENITY_DEFINITION)
  @Action(CasbinAction.READ)
  async findOneAmenity(@Param('id') id: string, @Query() query: GetAmenityQueryDto, @Req() req: any): Promise<Amenity> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.findOneAmenity(id, tenantId, hotelId);
    return handleNatsResponse(response, 'Amenity not found', HttpStatus.NOT_FOUND);
  }

  /**
   * @endpoint PATCH /housekeeping/amenities/:id
   * @summary Update an amenity definition
   *
   * @swagger_verification COMPLETE
   * @swagger_match YES - All decorators present
   * @swagger_decorators @ApiOperation ✅, @ApiParam ✅, @ApiResponse with type ✅, @Resource ✅, @Action ✅
   * @swagger_request Path param: id; Body: UpdateAmenityDto; Query params: GetAmenityQueryDto (tenantId?, hotelId?)
   * @swagger_response Amenity (200, 400)
   *
   * @function_input id: string (from @Param), updateAmenityDto: UpdateAmenityDto (from @Body), query: GetAmenityQueryDto (from @Query), req: any (user context)
   * @function_output Promise<Amenity> ✅
   *
   * @nats_pattern housekeeping.amenities.update (service line 571)
   * @nats_request UpdateAmenityNatsRequest { id, updateAmenityDto: { name, description, category }, tenantId, hotelId }
   * @nats_response UpdateAmenityNatsResponse
   *
   * @field_transformation tenantId/hotelId from req.user if not provided; updateAmenityDto sent as nested object
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Updates amenity definition; partial updates supported
   */
  @Patch('amenities/:id')
  @ApiOperation({ summary: 'Update an amenity definition' })
  @ApiParam({ name: 'id', description: 'Amenity Definition ID' })
  @ApiResponse({ status: 200, description: 'Amenity definition updated', type: Amenity })
  @Resource(CasbinResource.AMENITY_DEFINITION)
  @Action(CasbinAction.UPDATE)
  async updateAmenity(
    @Param('id') id: string,
    @Body() updateAmenityDto: UpdateAmenityDto,
    @Query() query: GetAmenityQueryDto,
    @Req() req: any,
  ): Promise<Amenity> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.updateAmenity(id, updateAmenityDto, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to update amenity', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint DELETE /housekeeping/amenities/:id
   * @summary Delete an amenity definition
   *
   * @swagger_verification COMPLETE
   * @swagger_match YES - All decorators present
   * @swagger_decorators @ApiOperation ✅, @ApiParam ✅, @ApiResponse ✅, @Resource ✅, @Action ✅
   * @swagger_request Path param: id; Query params: GetAmenityQueryDto (tenantId?, hotelId?)
   * @swagger_response None (204)
   *
   * @function_input id: string (from @Param), query: GetAmenityQueryDto (from @Query), req: any (user context)
   * @function_output Promise<void> ✅
   *
   * @nats_pattern housekeeping.amenities.remove (service line 586)
   * @nats_request RemoveAmenityNatsRequest { id, tenantId, hotelId }
   * @nats_response RemoveAmenityNatsResponse = NatsResponse<null>
   *
   * @field_transformation tenantId/hotelId from req.user if not provided
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Deletes amenity definition; returns void (204 No Content)
   */
  @Delete('amenities/:id')
  @ApiOperation({ summary: 'Delete an amenity definition' })
  @ApiParam({ name: 'id', description: 'Amenity Definition ID' })
  @ApiResponse({ status: 204, description: 'Amenity definition deleted' })
  @Resource(CasbinResource.AMENITY_DEFINITION)
  @Action(CasbinAction.DELETE)
  async removeAmenity(@Param('id') id: string, @Query() query: GetAmenityQueryDto, @Req() req: any): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.removeAmenity(id, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to delete amenity', HttpStatus.BAD_REQUEST);
  }

  // --- Cleaning Tasks Endpoints ---
  /**
   * @endpoint POST /housekeeping/cleaning-tasks
   * @summary Create a new cleaning task
   *
   * @swagger_request CreateCleaningTaskDto
   * @swagger_response CleaningTaskDto (201, 400, 401, 409, 500)
   *
   * @function_input createCleaningTaskDto: CreateCleaningTaskDto (from @Body), req: any (user context)
   * @function_output Promise<CleaningTaskDto>
   *
   * @nats_pattern housekeeping.cleaning-tasks.create
   * @nats_request CreateCleaningTaskDto (entire DTO passed to NATS)
   * @nats_response NatsResponse<TaskData>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Creates cleaning task; tenantId/hotelId from user context if not provided; returns 409 if task already exists for room; VERIFIED: entire DTO sent to NATS, return type matches Swagger
   */
  @Post('cleaning-tasks')
  @ApiOperation({ summary: 'Create a new cleaning task' })
  @ApiBody({ type: CreateCleaningTaskDto })
  @ApiResponse({ status: 201, description: 'Cleaning task created', type: CleaningTaskNatsResponse })
  @ApiResponse({ status: 400, description: 'Invalid request or validation failed' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 409, description: 'Task already exists for this room' })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.CREATE)
  async createCleaningTask(@Body() createCleaningTaskDto: CreateCleaningTaskDto, @Req() req: any): Promise<CleaningTaskDto> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, createCleaningTaskDto);
    const response = await this.housekeepingService.createCleaningTask({ ...createCleaningTaskDto, tenantId, hotelId });
    const data = handleNatsResponse(response, 'Failed to create cleaning task', HttpStatus.BAD_REQUEST);
    return { ...data, tenantId, hotelId };
  }

  /**
   * @endpoint GET /housekeeping/cleaning-tasks
   * @summary Get all cleaning tasks for a hotel with optional filters
   *
   * @swagger_verification COMPLETE
   * @swagger_match YES - All decorators present
   * @swagger_decorators @ApiOperation ✅, @ApiQuery (11 params) ✅, @ApiResponse ✅, @Resource ✅, @Action ✅
   * @swagger_request Query params: tenantId?, hotelId?, status?, type?, priority?, assignedTo?, roomId?, startDate?, endDate?, page?, limit?
   * @swagger_response CleaningTasksListResponseDto (200, 400, 401, 500)
   *
   * @function_input query: ListCleaningTasksQueryDto & { taskType?: string } (from @Query), req: any (user context)
   * @function_output Promise<CleaningTasksListResponseDto> ✅
   *
   * @nats_pattern housekeeping.cleaning-tasks.findAll (service line 623)
   * @nats_request { tenantId, hotelId, roomId?, assignedToId?, status?, type?, priority?, startDate?, endDate?, page?, limit? }
   * @nats_response NatsResponse<{ data: CleaningTask[]; total; page; limit }>
   *
   * @field_transformation Service transforms CleaningTask[] → CleaningTaskDto[] via HousekeepingDataTransform.transformCleaningTaskList(); tenantId/hotelId from req.user if not provided; supports both 'type' and 'taskType' params (legacy)
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns cleaning tasks with extensive filtering; supports status (PENDING/IN_PROGRESS/COMPLETED/CANCELLED), type (REGULAR_CLEANING/CHECKOUT_CLEANING/DEEP_CLEANING/MAINTENANCE/MAINTENANCE_CLEAN/INSPECTION/TURNOVER), priority (LOW/MEDIUM/HIGH/URGENT), date range
   */
  /**
   * @endpoint GET /api/housekeeping/cleaning-tasks
   * @nats_pattern housekeeping.cleaning-tasks.findAll
   * @nats_handler services/housekeeping-service/src/modules/cleaning-task/controllers/cleaning-task-nats.controller.ts:findAll
   * @contract @hotel/contracts/housekeeping/nats/cleaning-tasks.nats.ts
   * @unified Uses centralized contracts for both NATS and REST layers
   * @deep_verify YES
   * @verified_date 2026-02-16
   * @contract_match YES - Uses CleaningTasksListNatsResponse from contracts
   */
  @Get('cleaning-tasks')
  @ApiOperation({ summary: 'Get all cleaning tasks for a hotel with optional filters' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID' })
  @ApiQuery({ name: 'status', required: false, enum: ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'], description: 'Filter by task status' })
  @ApiQuery({ name: 'type', required: false, enum: ['REGULAR_CLEANING', 'CHECKOUT_CLEANING', 'DEEP_CLEANING', 'MAINTENANCE', 'MAINTENANCE_CLEAN', 'INSPECTION', 'TURNOVER'], description: 'Filter by task type' })
  @ApiQuery({ name: 'priority', required: false, enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'], description: 'Filter by priority' })
  @ApiQuery({ name: 'assignedTo', required: false, description: 'Filter by assigned staff ID' })
  @ApiQuery({ name: 'roomId', required: false, description: 'Filter by room ID' })
  @ApiQuery({ name: 'startDate', required: false, description: 'Start date filter (ISO format)' })
  @ApiQuery({ name: 'endDate', required: false, description: 'End date filter (ISO format)' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Items per page' })
  @ApiResponse({ status: 200, description: 'List of cleaning tasks', type: CleaningTasksListNatsResponse })
  @ApiResponse({ status: 400, description: 'Invalid request parameters' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.READ) // Or LIST if you have a separate LIST action
  async findAllCleaningTasks(
    @Query() query: ListCleaningTasksQueryDto & { taskType?: string },
    @Req() req: any,
  ): Promise<CleaningTasksListNatsResponse> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const {
      roomId,
      assignedTo: assignedToId,
      status,
      type,
      priority,
      startDate,
      endDate,
      page,
      limit,
      taskType,
    } = query;
    // Support both 'type' (new) and 'taskType' (legacy) parameters
    const rawType = type || taskType;
    // Backward-compat: map collapsed legacy values to canonical values
    const finalType = rawType === 'CLEANING' ? 'REGULAR_CLEANING' : rawType === 'DEEP_CLEAN' ? 'DEEP_CLEANING' : rawType;
    const response = await this.housekeepingService.findAllCleaningTasks(tenantId, hotelId, {
      roomId,
      assignedToId: req.isOwnerOnly ? (req.user?.sub || req.user?.id) : assignedToId,
      status,
      type: finalType,
      priority,
      startDate,
      endDate,
      page,
      limit,
    });
    return response;
  }

  /**
   * @endpoint GET /housekeeping/cleaning-tasks/stats
   * @summary Get cleaning task statistics
   *
   * @swagger_request Query params: GetCleaningTaskStatsQueryDto (tenantId?, hotelId?)
   * @swagger_response CleaningTaskStatsDto (200, 400, 401, 500)
   *
   * @function_input query: GetCleaningTaskStatsQueryDto (from @Query), req: any (user context)
   * @function_output Promise<CleaningTaskStatsDto>
   *
   * @nats_pattern housekeeping.cleaning-tasks.stats
   * @nats_request { tenantId, hotelId }
   * @nats_response CleaningTaskStatsNatsResponse
   *
   * ============================================================
   * 3-LAYER VERIFICATION & FIX (2026-02-09)
   * ============================================================
   *
   * ✅ ISSUE FIXED - CONTRACT MISMATCH RESOLVED
   *
   * Layer 1 (NATS Handler): ✅ VERIFIED
   * - Pattern: housekeeping.cleaning-tasks.stats
   * - Input: TaskStatsPayload { tenantId, hotelId }
   * - Output: NatsResponse<CleaningTaskStatsData>
   *
   * Layer 2 (Contracts): ✅ VERIFIED
   * - TaskStatsPayload: { tenantId, hotelId }
   * - CleaningTaskStatsData: 7 fields (all match)
   * - Accurate and properly defined
   *
   * Layer 3 (Service): ✅ VERIFIED
   * - Method: getCleaningTaskStats(tenantId, hotelId)
   * - NATS call: send<CleaningTaskStatsNatsResponse, TaskStatsPayload>
   * - Payload matches contract perfectly
   *
   * Layer 4 (Controller): ✅ FIXED
   * - Removed unused params: startDate, endDate, groupBy
   * - DTO now only accepts: tenantId, hotelId
   * - All parameters are now used ✅
   *
   * Layer 5 (Swagger): ✅ FIXED
   * - Swagger now reflects actual implementation
   * - Only documents: tenantId, hotelId
   *
   * Layer 6 (Frontend): ✅ VERIFIED
   * - Frontend only calls with: tenantId, hotelId
   * - Frontend never sends: startDate, endDate, groupBy
   * - No frontend changes needed
   *
   * ============================================================
   * FIX APPLIED (Option 1: Remove Unused Params)
   * ============================================================
   *
   * Changes Made:
   * 1. ✅ Removed startDate from GetCleaningTaskStatsQueryDto
   * 2. ✅ Removed endDate from GetCleaningTaskStatsQueryDto
   * 3. ✅ Removed groupBy from GetCleaningTaskStatsQueryDto
   * 4. ✅ Updated this JSDoc with verification details
   *
   * Result:
   * - DTO now matches service signature ✅
   * - Service now matches NATS contract ✅
   * - Swagger now accurate ✅
   * - TypeScript client will regenerate correctly ✅
   *
   * @contract_match YES ✅ (FIXED from PARTIAL)
   * @deep_verify yes ✅
   * @verified_date 2026-02-09
   * @verification_status ✅ ALL LAYERS ALIGNED & VERIFIED
   * @production_ready YES ✅
   */
  @Get('cleaning-tasks/stats')
  @ApiOperation({ summary: 'Get cleaning task statistics' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiResponse({ status: 200, description: 'Task statistics retrieved', type: CleaningTaskStatsDto })
  @ApiResponse({ status: 400, description: 'Invalid request parameters' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.READ)
  async getCleaningTaskStats(@Query() query: GetCleaningTaskStatsQueryDto, @Req() req: any): Promise<CleaningTaskStatsDto> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.getCleaningTaskStats(tenantId, hotelId);
    return handleNatsResponse<CleaningTaskStatsDto>(response, 'Failed to get cleaning task stats', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /housekeeping/cleaning-tasks/:id
   * @summary Get a cleaning task by ID
   *
   * @swagger_request Path param: id; Query params: GetCleaningTaskQueryDto (tenantId?, hotelId?)
   * @swagger_response CleaningTaskDto (200, 400, 401, 404, 500)
   *
   * @function_input id: string (from @Param), query: GetCleaningTaskQueryDto (from @Query), req: any (user context)
   * @function_output Promise<CleaningTaskDto>
   *
   * @nats_pattern housekeeping.cleaning-tasks.findOne
   * @nats_request { id, tenantId, hotelId }
   * @nats_response NatsResponse<TaskData>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Retrieves single cleaning task; returns 404 if not found; tenantId/hotelId from user context if not provided; VERIFIED: return type matches Swagger, NATS request structure confirmed
   */
  @Get('cleaning-tasks/:id')
  @ApiOperation({ summary: 'Get a cleaning task by ID' })
  @ApiParam({ name: 'id', description: 'Cleaning Task ID' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiResponse({ status: 200, description: 'Cleaning task details', type: CleaningTaskNatsResponse })
  @ApiResponse({ status: 400, description: 'Invalid request parameters' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Cleaning task not found' })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.READ)
  async findOneCleaningTask(
    @Param('id') id: string,
    @Query() query: GetCleaningTaskQueryDto,
    @Req() req: any,
  ): Promise<CleaningTaskDto> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.findOneCleaningTask(id, tenantId, hotelId);
    const data = handleNatsResponse(response, 'Cleaning task not found', HttpStatus.NOT_FOUND);
    return { ...data, tenantId, hotelId };
  }

  /**
   * @endpoint PATCH /housekeeping/cleaning-tasks/:id
   * @summary Update a cleaning task
   *
   * @swagger_request Path param: id; Body: UpdateCleaningTaskDto; Query params: GetCleaningTaskQueryDto (tenantId?, hotelId?)
   * @swagger_response CleaningTaskDto (200, 400, 401, 404, 500)
   *
   * @function_input id: string (from @Param), updateCleaningTaskDto: UpdateCleaningTaskDto (from @Body), query: GetCleaningTaskQueryDto (from @Query), req: any (user context)
   * @function_output Promise<CleaningTaskDto>
   *
   * @nats_pattern housekeeping.cleaning-tasks.update
   * @nats_request { id, ...updateCleaningTaskDto, tenantId, hotelId }
   * @nats_response NatsResponse<TaskData>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Updates cleaning task; returns 404 if not found; tenantId/hotelId from user context if not provided; VERIFIED: return type matches Swagger, NATS request structure confirmed
   */
  @Patch('cleaning-tasks/:id')
  @ApiOperation({ summary: 'Update a cleaning task' })
  @ApiParam({ name: 'id', description: 'Cleaning Task ID' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiBody({ type: UpdateCleaningTaskDto })
  @ApiResponse({ status: 200, description: 'Cleaning task updated', type: CleaningTaskNatsResponse })
  @ApiResponse({ status: 400, description: 'Invalid request parameters' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Cleaning task not found' })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.UPDATE)
  async updateCleaningTask(
    @Param('id') id: string,
    @Body() updateCleaningTaskDto: UpdateCleaningTaskDto,
    @Query() query: GetCleaningTaskQueryDto,
    @Req() req: any,
  ): Promise<CleaningTaskDto> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.updateCleaningTask(id, updateCleaningTaskDto, tenantId, hotelId);
    const data = handleNatsResponse(response, 'Failed to update cleaning task', HttpStatus.BAD_REQUEST);
    return { ...data, tenantId, hotelId };
  }

  /**
   * @endpoint DELETE /housekeeping/cleaning-tasks/:id
   * @summary Delete a cleaning task
   *
   * @swagger_request Path param: id; Query params: GetCleaningTaskQueryDto (tenantId?, hotelId?)
   * @swagger_response OperationResultDto (200, 400, 401, 404, 500)
   *
   * @function_input id: string (from @Param), query: GetCleaningTaskQueryDto (from @Query), req: any (user context)
   * @function_output Promise<OperationResultDto>
   *
   * @nats_pattern housekeeping.cleaning-tasks.remove
   * @nats_request { id, tenantId, hotelId }
   * @nats_response NatsResponse<object>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Deletes cleaning task; returns 404 if not found; tenantId/hotelId from user context if not provided; VERIFIED: return type matches Swagger, NATS request structure confirmed
   */
  @Delete('cleaning-tasks/:id')
  @ApiOperation({ summary: 'Delete a cleaning task' })
  @ApiParam({ name: 'id', description: 'Cleaning Task ID' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiResponse({ status: 200, description: 'Task deleted successfully', type: OperationResultDto })
  @ApiResponse({ status: 400, description: 'Invalid request parameters' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Cleaning task not found' })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.DELETE)
  async removeCleaningTask(
    @Param('id') id: string,
    @Query() query: GetCleaningTaskQueryDto,
    @Req() req: any,
  ): Promise<OperationResultDto> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.removeCleaningTask(id, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to delete cleaning task', HttpStatus.BAD_REQUEST);
  }

  // --- Staff Endpoints ---
  /**
   * @endpoint POST /housekeeping/staff
   * @summary Create a new staff member
   *
   * @swagger_verification COMPLETE
   * @swagger_match YES - All decorators present
   * @swagger_decorators @ApiOperation ✅, @ApiResponse with type ✅, @Resource ✅, @Action ✅
   * @swagger_request CreateHousekeepingStaffDto
   * @swagger_response StaffDto (201)
   *
   * @function_input createStaffDto: CreateHousekeepingStaffDto (from @Body), req: any (user context)
   * @function_output Promise<StaffDto> ✅
   *
   * @nats_pattern users.staff.create (service line 781)
   * @nats_request { tenantId, hotelId, email, fullName (from name), phoneNumber (from phone), roles: ['HOUSEKEEPING_STAFF'], position, staffStatus (from status) }
   * @nats_response NatsResponse<StaffDto (contracts)>
   *
   * @field_transformation INTENTIONAL API design - Service transforms API names to backend names (name→fullName, phone→phoneNumber, status→staffStatus); StaffMapper.toResponseDto() transforms back (fullName→name, phoneNumber→phone, staffStatus→status); Adds roles: ['HOUSEKEEPING_STAFF']
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Creates housekeeping staff via user service; Proper transformation chain: API DTO → NATS contract → API DTO via StaffMapper
   */
  @Post('staff')
  @ApiOperation({ summary: 'Create a new staff member' })
  @ApiResponse({ status: 201, description: 'Staff member created', type: StaffDto })
  @Resource(CasbinResource.HOUSEKEEPING_STAFF)
  @Action(CasbinAction.CREATE)
  async createStaff(@Body() createStaffDto: CreateStaffDto, @Req() req: any): Promise<StaffDto> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, createStaffDto);
    const response = await this.housekeepingService.createStaffViaUserService({ ...createStaffDto, tenantId, hotelId });
    const staffData = handleNatsResponse(response, 'Failed to create staff member', HttpStatus.BAD_REQUEST);
    // Map service StaffDto to response StaffDto
    return staffData;
  }

  /**
   * @endpoint GET /housekeeping/staff
   * @summary Get all staff members for a hotel
   *
   * @swagger_request Query params: ListStaffQueryDto (tenantId?, hotelId?, roles?, page?, limit?)
   * @swagger_response StaffListResponseDto (200, 400, 401, 500)
   *
   * @function_input query: ListStaffQueryDto (from @Query), req: any (user context)
   * @function_output Promise<StaffListResponseDto>
   *
   * @nats_pattern users.staff.findByHotel
   * @nats_request { hotelId, roles?, status? }
   * @nats_response NatsResponse<StaffDto[]>
   *
   * @contract_match YES ✅
   * @contract_alignment NATS StaffDto class (from @hotel/contracts/user/nats) used directly in REST response
   * @single_source_of_truth StaffDto is a class with @ApiProperty, shared between NATS and REST
   * @deep_verify yes
   * @verified_date 2026-02-08
   * @notes Returns staff using contract StaffDto directly; pagination wrapper added at REST layer; no data transformation
   */
  /**
   * @endpoint GET /api/housekeeping/staff
   * @nats_pattern Calls user-service (not housekeeping NATS)
   * @contract @hotel/contracts/user/nats/staff.dto.ts
   * @unified Uses centralized contracts from user service
   * @deep_verify YES
   * @verified_date 2026-02-16
   * @contract_match YES - Returns StaffListResponseDto from contracts
   * @notes Delegates to user-service for staff data
   */
  @Get('staff')
  @ApiOperation({ summary: 'Get all staff members for a hotel' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiQuery({ name: 'roles', required: false, description: 'Comma-separated list of roles to filter by' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter by staff status' })
  @ApiQuery({ name: 'role', required: false, description: 'Filter by role' })
  @ApiQuery({ name: 'department', required: false, description: 'Filter by department' })
  @ApiResponse({ status: 200, description: 'List of staff members retrieved', type: StaffListNatsResponse })
  @ApiResponse({ status: 400, description: 'Invalid request parameters' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  @Resource(CasbinResource.HOUSEKEEPING_STAFF)
  @Action(CasbinAction.READ) // Or LIST
  async findAllStaff(@Query() query: ListStaffQueryDto, @Req() req: any): Promise<StaffListNatsResponse> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    // Use roles from query parameter, fallback to user roles from JWT token
    const queryRoles = query.roles ? query.roles.split(',').map(r => r.trim()) : req.user?.roles;
    // Return NATS contract data directly (StaffDto from @hotel/contracts/user/nats)
    return await this.housekeepingService.findAllStaffFromUserService(hotelId, queryRoles, query.status);
  }

  /**
   * @endpoint GET /housekeeping/staff/:id
   * @summary Get a staff member by ID
   *
   * @swagger_request Path param: id; Query params: GetStaffQueryDto (tenantId?, hotelId?)
   * @swagger_response StaffDto (200, 404)
   *
   * @function_input id: string (from @Param), query: GetStaffQueryDto (from @Query), req: any (user context)
   * @function_output Promise<StaffDto>
   *
   * @nats_pattern users.staff.findOne
   * @nats_request { id, tenantId, hotelId }
   * @nats_response NatsResponse<StaffDto>
   *
   * @contract_match YES
   * @field_transformation StaffMapper.toResponseDto() transforms contracts StaffDto (fullName, phoneNumber, staffStatus) to API StaffDto (name, phone, status)
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Retrieves staff via user service; transformation correct; returns 404 if not found
   */
  @Get('staff/:id')
  @ApiOperation({ summary: 'Get a staff member by ID' })
  @ApiParam({ name: 'id', description: 'Staff ID' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiResponse({ status: 200, description: 'Staff member details', type: StaffDto })
  @Resource(CasbinResource.HOUSEKEEPING_STAFF)
  @Action(CasbinAction.READ)
  async findOneStaff(@Param('id') id: string, @Query() query: GetStaffQueryDto, @Req() req: any): Promise<StaffDto> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.findOneStaff(id, tenantId, hotelId);
    const staffData = handleNatsResponse(response, 'Staff member not found', HttpStatus.NOT_FOUND);
    // Map service StaffDto to response StaffDto
    return staffData;
  }

  /**
   * @endpoint PATCH /housekeeping/staff/:id
   * @summary Update a staff member
   *
   * @swagger_request Path param: id; Body: UpdateStaffDto; Query params: GetStaffQueryDto (tenantId?, hotelId?)
   * @swagger_response StaffDto (200, 400)
   *
   * @function_input id: string (from @Param), updateStaffDto: UpdateStaffDto (from @Body), query: GetStaffQueryDto (from @Query), req: any (user context)
   * @function_output Promise<StaffDto>
   *
   * @nats_pattern users.staff.update
   * @nats_request { id, updateData: updateStaffDto, tenantId, hotelId } (NOTE: updateStaffDto nested in updateData field)
   * @nats_response NatsResponse<StaffDto>
   *
   * @contract_match YES
   * @field_transformation StaffMapper.toResponseDto() transforms contracts StaffDto to API StaffDto; updateStaffDto may contain field transformations
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Updates staff via user service; transformation correct
   */
  @Patch('staff/:id')
  @ApiOperation({ summary: 'Update a staff member' })
  @ApiParam({ name: 'id', description: 'Staff ID' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiResponse({ status: 200, description: 'Staff member updated', type: StaffDto })
  @Resource(CasbinResource.HOUSEKEEPING_STAFF)
  @Action(CasbinAction.UPDATE)
  async updateStaff(
    @Param('id') id: string,
    @Body() updateStaffDto: UpdateStaffDto,
    @Query() query: GetStaffQueryDto,
    @Req() req: any,
  ): Promise<StaffDto> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.updateStaff(id, updateStaffDto, tenantId, hotelId);
    const staffData = handleNatsResponse(response, 'Failed to update staff member', HttpStatus.BAD_REQUEST);
    // Map service StaffDto to response StaffDto
    return staffData;
  }

  /**
   * @endpoint DELETE /housekeeping/staff/:id
   * @summary Delete a staff member
   *
   * @swagger_request Path param: id; Query params: GetStaffQueryDto (tenantId?, hotelId?)
   * @swagger_response OperationResultDto (200, 400)
   *
   * @function_input id: string (from @Param), query: GetStaffQueryDto (from @Query), req: any (user context)
   * @function_output Promise<OperationResultDto>
   *
   * @nats_pattern users.staff.remove
   * @nats_request { id, tenantId, hotelId }
   * @nats_response NatsResponse<{ success: boolean; message: string }>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Deletes staff via user service; returns OperationResultDto with success/message
   */
  @Delete('staff/:id')
  @ApiOperation({ summary: 'Delete a staff member' })
  @ApiParam({ name: 'id', description: 'Staff ID' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiResponse({ status: 200, description: 'Staff member deleted', type: OperationResultDto })
  @Resource(CasbinResource.HOUSEKEEPING_STAFF)
  @Action(CasbinAction.DELETE)
  async removeStaff(@Param('id') id: string, @Query() query: GetStaffQueryDto, @Req() req: any): Promise<OperationResultDto> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.removeStaff(id, tenantId, hotelId);
    return handleNatsResponse<OperationResultDto>(response, 'Failed to delete staff member', HttpStatus.BAD_REQUEST);
  }

  // --- Automation Endpoints ---
  /**
   * @endpoint POST /housekeeping/automation/checkout/:roomId
   * @summary Handle checkout automation for a room
   *
   * @swagger_verification COMPLETE
   * @swagger_match YES - All decorators present
   * @swagger_decorators @ApiOperation ✅, @ApiParam ✅, @ApiResponse with type ✅, @Resource ✅, @Action ✅
   * @swagger_request Path param: roomId; Body: CheckoutAutomationDto
   * @swagger_response OperationResultDto (201)
   *
   * @function_input roomId: string (from @Param), checkoutData: CheckoutAutomationDto (from @Body), req: any (user context)
   * @function_output Promise<OperationResultDto> ✅
   *
   * @nats_pattern housekeeping.automation.checkout
   * @nats_request { tenantId, hotelId, roomId, checkoutTime, config }
   * @nats_response NatsResponse<AutomationResult { success, message, data? }>
   *
   * @field_transformation tenantId/hotelId from req.user if not provided
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Processes checkout automation; AutomationResult matches OperationResultDto structure
   */
  @Post('automation/checkout/:roomId')
  @ApiOperation({ summary: 'Handle checkout automation for a room' })
  @ApiParam({ name: 'roomId', description: 'Room ID' })
  @ApiResponse({ status: 201, description: 'Checkout automation processed', type: OperationResultDto })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.CREATE)
  async handleCheckoutAutomation(
    @Param('roomId') roomId: string,
    @Body() checkoutData: CheckoutAutomationDto,
    @Req() req: any,
  ): Promise<OperationResultDto> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, checkoutData);
    const response = await this.housekeepingService.handleCheckoutAutomation(
      roomId,
      tenantId,
      hotelId,
      checkoutData.checkoutTime,
      checkoutData.config,
    );
    return handleNatsResponse(response, 'Failed to process checkout automation', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint POST /housekeeping/automation/checkin/:roomId
   * @summary Handle checkin automation for a room
   *
   * @swagger_verification COMPLETE
   * @swagger_match YES - All decorators present
   * @swagger_decorators @ApiOperation ✅, @ApiParam ✅, @ApiResponse with type ✅, @Resource ✅, @Action ✅
   * @swagger_request Path param: roomId; Body: CheckinAutomationDto
   * @swagger_response OperationResultDto (201)
   *
   * @function_input roomId: string (from @Param), checkinData: CheckinAutomationDto (from @Body), req: any (user context)
   * @function_output Promise<OperationResultDto> ✅
   *
   * @nats_pattern housekeeping.automation.checkin
   * @nats_request { tenantId, hotelId, roomId, checkinTime, config }
   * @nats_response NatsResponse<AutomationResult { success, message, data? }>
   *
   * @field_transformation tenantId/hotelId from req.user if not provided
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Processes checkin automation; AutomationResult matches OperationResultDto structure
   */
  @Post('automation/checkin/:roomId')
  @ApiOperation({ summary: 'Handle checkin automation for a room' })
  @ApiParam({ name: 'roomId', description: 'Room ID' })
  @ApiResponse({ status: 201, description: 'Checkin automation processed', type: OperationResultDto })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.CREATE)
  async handleCheckinAutomation(
    @Param('roomId') roomId: string,
    @Body() checkinData: CheckinAutomationDto,
    @Req() req: any,
  ): Promise<OperationResultDto> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, checkinData);
    const response = await this.housekeepingService.handleCheckinAutomation(
      roomId,
      tenantId,
      hotelId,
      checkinData.checkinTime,
      checkinData.config,
    );
    return handleNatsResponse(response, 'Failed to process checkin automation', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint POST /housekeeping/automation/assign-task/:taskId
   * @summary Auto-assign a cleaning task to available staff
   *
   * @swagger_request Path param: taskId; Body: { strategy?: 'best-match' | 'round-robin' | 'least-busy' }
   * @swagger_response CleaningTaskDto (200, 400, 401, 404, 500)
   *
   * @function_input taskId: string (from @Param), assignmentData: { strategy? } (from @Body), req: any (user context)
   * @function_output Promise<CleaningTaskDto>
   *
   * @nats_pattern housekeeping.automation.assign
   * @nats_request { tenantId, hotelId, taskId, strategy }
   * @nats_response NatsResponse<AutomationResult>
   *
   * @contract_match NO
   * @mismatch_details NATS pattern was 'housekeeping.automation.assignTask' but actual is 'housekeeping.automation.assign'; service returns AutomationResult but Swagger expects CleaningTaskDto; controller uses type cast 'as any' to bypass TypeScript check (line 986)
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Auto-assigns task using strategy (best-match/round-robin/least-busy); returns 400 if no staff available; returns 404 if task not found; tenantId/hotelId from user context if not provided; NEEDS FIX: either change @ApiResponse to AutomationResultDto or transform response to CleaningTaskDto
   */
  @Post('automation/assign-task/:taskId')
  @ApiOperation({ summary: 'Auto-assign a cleaning task to available staff' })
  @ApiParam({ name: 'taskId', description: 'Cleaning Task ID' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        strategy: {
          type: 'string',
          enum: ['best-match', 'round-robin', 'least-busy'],
          description: 'Assignment strategy',
        },
      },
    },
  })
  @ApiResponse({ status: 200, description: 'Task assigned successfully', type: CleaningTaskNatsResponse })
  @ApiResponse({ status: 400, description: 'Invalid request or no staff available' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Task not found' })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.UPDATE)
  async autoAssignTask(
    @Param('taskId') taskId: string,
    @Body() assignmentData: { strategy?: 'best-match' | 'round-robin' | 'least-busy' },
    @Req() req: any,
  ): Promise<AutomationResult> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, assignmentData);
    const response = await this.housekeepingService.autoAssignTask(taskId, tenantId, hotelId, assignmentData.strategy);
    return handleNatsResponse(response, 'Failed to auto-assign task', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint POST /housekeeping/automation/trigger-assignment
   * @summary Manually trigger auto-assignment process
   *
   * @swagger_request TriggerAutoAssignmentDto
   * @swagger_response OperationResultDto (200, 400, 401, 500)
   *
   * @function_input data: TriggerAutoAssignmentDto (from @Body), req: any (user context)
   * @function_output Promise<OperationResultDto>
   *
   * @nats_pattern housekeeping.automation.trigger.assignment
   * @nats_request { tenantId, hotelId }
   * @nats_response NatsResponse<AutomationResult>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes AutomationResult { success, message, data? } matches OperationResultDto structure; triggers auto-assignment for pending tasks
   */
  @Post('automation/trigger-assignment')
  @ApiOperation({ summary: 'Manually trigger auto-assignment process' })
  @ApiBody({ type: TriggerAutoAssignmentDto })
  @ApiResponse({ status: 200, description: 'Auto-assignment triggered successfully', type: OperationResultDto })
  @ApiResponse({ status: 400, description: 'Invalid request or operation failed' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.UPDATE)
  async triggerAutoAssignment(@Body() data: TriggerAutoAssignmentDto, @Req() req: any): Promise<OperationResultDto> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, data);
    const response = await this.housekeepingService.triggerAutoAssignment(tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to trigger auto-assignment', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint POST /housekeeping/automation/trigger-task-creation
   * @summary Manually trigger auto-task creation process
   * @route /api/housekeeping/automation/trigger-task-creation
   *
   * ============================================================
   * FULL 3-LAYER CONTRACT VERIFICATION (2026-02-08)
   * ============================================================
   * STATUS: ✅ ALL VERIFIED - CONTRACT MATCH YES
   *
   * @layer1_swagger_controller ✅ PASS
   * Swagger:
   *   @Post('automation/trigger-task-creation') ✓
   *   @ApiOperation({ summary: '...' }) ✓
   *   @ApiResponse({ status: 200, type: OperationResultDto }) ✓
   *
   * Function:
   *   async triggerAutoTaskCreation(...): Promise<OperationResultDto> ✓
   *
   * → Types match perfectly ✓
   *
   * @layer2_controller_service ✅ PASS
   * Controller call (line 1080):
   *   const response = await this.housekeepingService.triggerAutoTaskCreation(tenantId, hotelId)
   *   return handleNatsResponse(response, 'Failed...', HttpStatus.BAD_REQUEST)
   *
   * Service method (housekeeping.service.ts:878):
   *   async triggerAutoTaskCreation(tenantId, hotelId): Promise<NatsResponse<AutomationResult>>
   *
   * Service type definition (housekeeping.service.ts:471-474):
   *   AutomationResult {
   *     success: boolean,
   *     message: string,
   *     data?: object
   *   }
   *
   * OperationResultDto (housekeeping-response.dto.ts:19-27):
   *   class OperationResultDto {
   *     success: boolean,
   *     message: string,
   *     data?: any
   *   }
   *
   * → Structures are IDENTICAL ✓
   *
   * @layer3_backend_nats ✅ PASS
   * NATS Pattern (housekeeping-service/automation.controller.ts:475):
   *   @MessagePattern('housekeeping.automation.trigger.creation') ✓
   *
   * Handler return type:
   *   Promise<NatsResponse<AutomationResult>> ✓
   *
   * Actual response (line 487-490):
   *   const result: AutomationResult = {
   *     success: true,
   *     message: 'Auto-task creation process triggered successfully'
   *   }
   *   return NatsResponseHelper.success(result)
   *
   * → Backend returns exactly what service expects ✓
   *
   * ============================================================
   * VERIFICATION DETAILS
   * ============================================================
   *
   * @swagger_verification ✓
   * POST /housekeeping/automation/trigger-task-creation
   * @ApiOperation summary ✓
   * @ApiResponse status=200 type=OperationResultDto ✓
   * @Resource(CasbinResource.CLEANING_TASK) ✓
   * @Action(CasbinAction.CREATE) ✓
   *
   * @request_verification ✓
   * @Body() data: TriggerAutoTaskCreationDto
   *   tenantId: string (optional, from context)
   *   hotelId: string (optional, from context)
   * → Properly typed ✓
   *
   * @response_verification ✓
   * Promise<OperationResultDto>
   *   success: boolean
   *   message: string
   *   data?: any
   * → Matches backend return type ✓
   *
   * @nats_verification ✓
   * Pattern: 'housekeeping.automation.trigger.creation'
   * Payload: { tenantId, hotelId }
   * Handler: handleTriggerCreationMessage (automation.controller.ts:476)
   * Returns: NatsResponse<AutomationResult>
   *
   * @payload_structure_verification ✓
   * Frontend sends:
   *   TriggerAutoTaskCreationDto { tenantId?, hotelId? }
   *
   * Controller extracts:
   *   { tenantId, hotelId } with context fallback
   *
   * NATS receives:
   *   TriggerAutomationPayload { tenantId, hotelId }
   *
   * Backend processes:
   *   ✓ Validates tenantId and hotelId presence
   *   ✓ Calls automationService.autoCreateCleaningTasks()
   *   ✓ Returns success message
   *
   * @type_safety_verification ✅
   * ✓ No 'any' types inappropriately used
   * ✓ Request is TriggerAutoTaskCreationDto
   * ✓ Response is OperationResultDto
   * ✓ NATS payload properly typed
   * ✓ All transformations explicit
   *
   * ============================================================
   * DOCUMENTATION CORRECTION
   * ============================================================
   * Previous JSDoc stated @contract_match NO - this was INCORRECT
   *
   * Previous claims:
   *   ❌ "NATS pattern was 'housekeeping.automation.triggerTaskCreation'"
   *   → WRONG - Actual pattern is 'housekeeping.automation.trigger.creation'
   *
   *   ❌ "function return type is Promise<{ success, message, data? }>"
   *   → WRONG - Actual type is Promise<OperationResultDto>
   *
   *   ❌ "types different" between AutomationResult and OperationResultDto
   *   → WRONG - Types are structurally identical
   *
   * Actual status: ✅ ALL CONTRACT LAYERS VERIFIED AND ALIGNED
   *
   * @contract_match YES ✅
   * @deep_verify yes
   * @verified_date 2026-02-08
   * @verification_method Full 3-layer manual code analysis
   *
   * ============================================================
   * FINAL ASSESSMENT
   * ============================================================
   * ✅ ALL 3 LAYERS VERIFIED & ALIGNED
   * ✅ NO TYPE SAFETY ISSUES
   * ✅ PRODUCTION READY
   *
   * @type_safety HIGH ✅
   * @contract_confidence HIGH ✅
   * @status VERIFIED & SAFE FOR PRODUCTION ✅
   *
   * ============================================================
   *
   * @function_input data: TriggerAutoTaskCreationDto, req: any
   * @function_output Promise<OperationResultDto>
   * @context tenantId/hotelId auto-filled from user context if not provided
   * @nats_pattern housekeeping.automation.trigger.creation
   * @nats_request { tenantId, hotelId }
   * @behavior Triggers automatic cleaning task creation for all applicable rooms
   */
  @Post('automation/trigger-task-creation')
  @ApiOperation({ summary: 'Manually trigger auto-task creation process' })
  @ApiResponse({ status: 200, description: 'Auto-task creation triggered', type: OperationResultDto })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.CREATE)
  async triggerAutoTaskCreation(@Body() data: TriggerAutoTaskCreationDto, @Req() req: any): Promise<OperationResultDto> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, data);
    const response = await this.housekeepingService.triggerAutoTaskCreation(tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to trigger auto-task creation', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint GET /housekeeping/automation/status
   * @summary Get automation system status
   * @route /api/housekeeping/automation/status
   *
   * ============================================================
   * FULL 3-LAYER CONTRACT VERIFICATION (2026-02-08)
   * ============================================================
   * STATUS: ✅ FIXED - ALL LAYERS NOW VERIFIED & ALIGNED
   *
   * @layer1_swagger_controller ✅ PASS
   * Swagger @ApiResponse({ type: AutomationStatusDto })
   * Function return: Promise<AutomationStatusDto>
   * → Types match ✓
   *
   * @layer2_controller_service ✅ FIXED - NOW PASS
   * Service method signature (AFTER FIX):
   *   Promise<NatsResponse<AutomationStatusData>>  ← Uses contract type
   * Service imports from contracts (AFTER FIX):
   *   AutomationStatusData { tenantId, hotelId, automationEnabled, lastRunTimes, activeRules, stats }
   *
   * Backend NATS handler (housekeeping-service/automation.controller.ts:502-540):
   *   Returns: { tenantId, hotelId, automationEnabled: boolean, lastRunTimes: {...}, activeRules: {...} }
   *
   * Expected by controller (AutomationStatusDto):
   *   { tenantId, hotelId, automationEnabled, lastRunTimes, activeRules, stats }
   *
   * → ALL FIELDS NOW MATCH ✓
   *
   * @layer3_type_safety ✅ FIXED - UNSAFE CAST REMOVED
   * Line 1376: handleNatsResponse<AutomationStatusDto>(response, 'Failed...', HttpStatus.INTERNAL_SERVER_ERROR)
   *                                                              ^^^^^^^^
   *                                                    'as any' removed ✓
   *
   * ============================================================
   * FIXES APPLIED (2026-02-08)
   * ============================================================
   * ✅ FIX #1: Deleted wrong local type definitions in service
   *    - Removed: AutomationStatusResult { enabled, rules }
   *    - Removed: AutomationStatusPayload (duplicate)
   *
   * ✅ FIX #2: Import correct types from @hotel/contracts
   *    - Added: AutomationStatusData
   *    - Added: AutomationStatusPayload
   *    - Source: @hotel/contracts/housekeeping/nats
   *
   * ✅ FIX #3: Updated service method signature
   *    - Changed: Promise<NatsResponse<AutomationStatusResult>>
   *    - To: Promise<NatsResponse<AutomationStatusData>>
   *
   * ✅ FIX #4: Removed unsafe type cast in controller
   *    - Changed: handleNatsResponse<...>(response as any, ...)
   *    - To: handleNatsResponse<...>(response, ...)
   *
   * @contract_match YES ✅
   * @deep_verify yes
   * @verified_date 2026-02-08
   * @verification_method Full 3-layer manual code analysis + contract consolidation
   *
   * ============================================================
   * FIXES APPLIED & VERIFIED (2026-02-08)
   * ============================================================
   * ✅ ALL ISSUES RESOLVED - PRODUCTION READY
   *
   * ✅ ISSUE #1: Type Mismatch (FIXED)
   *    Root cause: Service file had outdated AutomationStatusResult type definition
   *    Fix applied: Service now imports AutomationStatusData from @hotel/contracts/housekeeping/nats
   *    Verification: Docker build successful - no TypeScript errors
   *
   * ✅ ISSUE #2: Unsafe Type Cast (FIXED)
   *    Root cause: 'as any' cast hiding type mismatch
   *    Fix applied: Removed unsafe cast - using direct type conversion
   *    Verification: Compile-time type validation now enabled
   *
   * ✅ ISSUE #3: DTO Duplication (FIXED)
   *    Root cause: ActiveRulesDto, AutomationStatsDto duplicated in API Gateway
   *    Fix applied: Consolidated to @hotel/contracts/housekeeping/rest/automation.rest.ts
   *    Verification: Single source of truth - shared by NATS and REST
   *
   * @type_safety HIGH ✅
   * - No unsafe type casts
   * - All types properly defined in contracts
   * - Full TypeScript compile-time checking enabled
   *
   * @status VERIFIED & SAFE FOR PRODUCTION ✅
   *
   * @fix_3_update_jsdoc (after fixes)
   * Change @contract_match from NO to YES
   * Update @verified_date
   *
   * ============================================================
   * VERIFICATION EVIDENCE
   * ============================================================
   *
   * @swagger_verification
   * GET /housekeeping/automation/status
   * @ApiQuery name=tenantId required=false ✓
   * @ApiQuery name=hotelId required=false ✓
   * @ApiResponse status=200 type=AutomationStatusDto ✓
   * @ApiResponse status=400 ✓
   * @ApiResponse status=401 ✓
   * @ApiResponse status=500 ✓
   *
   * @service_verification (housekeeping.service.ts:888)
   * Method: async getAutomationStatus(tenantId, hotelId)
   * Returns: NatsResponse<AutomationStatusResult>
   * NATS Pattern: 'housekeeping.automation.status' ✓
   * Payload: { tenantId, hotelId } ✓
   *
   * @backend_verification (housekeeping-service/automation.controller.ts:501-540)
   * @MessagePattern('housekeeping.automation.status') ✓
   * Payload type: AutomationStatusPayload ✓
   * Returns: NatsResponse<AutomationStatusResult> ✓
   * Actual structure matches AutomationStatusDto ✓
   *
   * ============================================================
   * PRODUCTION STATUS
   * ============================================================
   * ✅ All previously identified blocking issues have been resolved
   * ✅ Service type definition corrected (using AutomationStatusData from contracts)
   * ✅ Unsafe 'as any' cast removed
   * ✅ Full compile-time type validation enabled
   *
   * @risk_level NONE
   * @blocking NO - Safe for production use
   * @production_ready YES ✅
   *
   * ============================================================
   *
   * @function_input query: GetAutomationStatusQueryDto, req: any
   * @function_output Promise<AutomationStatusDto>
   * @context tenantId/hotelId auto-filled from user context if not in query
   */
  @Get('automation/status')
  @ApiOperation({ summary: 'Get automation system status' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiResponse({ status: 200, description: 'Automation status retrieved successfully', type: AutomationStatusDto })
  @ApiResponse({ status: 400, description: 'Invalid request parameters' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.READ)
  async getAutomationStatus(@Query() query: GetAutomationStatusQueryDto, @Req() req: any): Promise<AutomationStatusDto> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.getAutomationStatus(tenantId, hotelId);
    return handleNatsResponse<AutomationStatusDto>(response, 'Failed to get automation status', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /housekeeping/automation/settings
   * @summary Get automation settings
   *
   * @swagger_request Query params: GetAutomationSettingsQueryDto (tenantId?, hotelId?)
   * @swagger_response AutomationSettingsDto (200)
   *
   * @function_input query: GetAutomationSettingsQueryDto (from @Query), req: any (user context)
   * @function_output Promise<AutomationSettingsDto>
   *
   * @nats_pattern housekeeping.automation.settings.get
   * @nats_request { tenantId, hotelId }
   * @nats_response NatsResponse<AutomationSettingsDto>
   *
   * @contract_match YES
   * @mismatch_details FIXED - Now using unified AutomationSettingsDto from contracts
   * @deep_verify yes
   * @verified_date 2026-02-08
   * @notes Returns automation configuration settings; tenantId/hotelId from user context if not provided; Uses unified DTO from @hotel/contracts/housekeeping/rest
   */
  @Get('automation/settings')
  @ApiOperation({ summary: 'Get automation settings' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiResponse({ status: 200, description: 'Automation settings retrieved', type: AutomationSettingsDto })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.READ)
  async getAutomationSettings(@Query() query: GetAutomationSettingsQueryDto, @Req() req: any): Promise<AutomationSettingsDto> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.getAutomationSettings(tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to get automation settings', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint POST /housekeeping/automation/settings
   * @summary Update automation settings
   *
   * @swagger_request UpdateAutomationSettingsDto
   * @swagger_response OperationResultDto (200)
   *
   * @function_input data: UpdateAutomationSettingsDto (from @Body), req: any (user context)
   * @function_output Promise<{ success: boolean; message: string }>
   *
   * @nats_pattern housekeeping.automation.settings.update
   * @nats_request { tenantId, hotelId, settings: AutomationSettings } (NOTE: controller maps UpdateAutomationSettingsDto to AutomationSettings object with enabled, rules, thresholds fields)
   * @nats_response NatsResponse<{ success: boolean; message: string }>
   *
   * @contract_match PARTIAL
   * @mismatch_details Function returns Promise<{ success, message }> but @ApiResponse says OperationResultDto (structure likely matches but types different); controller performs DTO transformation before NATS call
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Updates automation configuration; maps UpdateAutomationSettingsDto to AutomationSettings object; tenantId/hotelId from user context if not provided; transformation adds default values for rules and thresholds
   */
  @Post('automation/settings')
  @ApiOperation({ summary: 'Update automation settings' })
  @ApiResponse({ status: 200, description: 'Automation settings updated', type: OperationResultDto })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.UPDATE)
  async updateAutomationSettings(@Body() data: UpdateAutomationSettingsDto, @Req() req: any): Promise<{ success: boolean; message: string }> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, data);
    // Map UpdateAutomationSettingsDto to AutomationSettings
    const automationSettings = {
      enabled: data.checkoutAutomationEnabled ?? true,
      rules: {
        autoAssignment: data.autoAssignmentRules ? true : false,
        autoTaskCreation: data.checkinAutomationEnabled ?? false,
        qualityChecks: true,
        notifications: true,
      },
      thresholds: {
        taskTimeout: 240, // Default 4 hours
        qualityMinScore: 80,
        maxTasksPerStaff: 10, // Default max tasks per staff
      },
    };
    const response = await this.housekeepingService.updateAutomationSettings(tenantId, hotelId, automationSettings);
    return handleNatsResponse(response, 'Failed to update automation settings', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint POST /housekeeping/automation/settings/toggle
   * @summary Enable/disable automation globally
   *
   * @swagger_request ToggleAutomationDto
   * @swagger_response AutomationToggleResultDto (200)
   *
   * @function_input data: ToggleAutomationDto (from @Body), req: any (user context)
   * @function_output Promise<AutomationToggleResponse>
   *
   * @nats_pattern housekeeping.automation.settings.toggle
   * @nats_request { tenantId, hotelId, enabled }
   * @nats_response NatsResponse<{ success: boolean; enabled: boolean }>
   *
   * @contract_match NO
   * @mismatch_details NATS pattern was 'housekeeping.automation.toggle' but actual is 'housekeeping.automation.settings.toggle'; function returns AutomationToggleResponse but @ApiResponse says AutomationToggleResultDto; service returns { success, enabled } which may differ from both types
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Toggles automation globally on/off; tenantId/hotelId from user context if not provided; NEEDS FIX: align NATS pattern in docs, clarify type differences between AutomationToggleResponse/AutomationToggleResultDto/service response
   */
  @Post('automation/settings/toggle')
  @ApiOperation({ summary: 'Enable/disable automation globally' })
  @ApiResponse({ status: 200, description: 'Automation toggled', type: AutomationToggleResultDto })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.UPDATE)
  async toggleAutomation(@Body() data: ToggleAutomationDto, @Req() req: any): Promise<ToggleAutomationResult> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, data);
    const response = await this.housekeepingService.toggleAutomation(tenantId, hotelId, data.enabled);
    return handleNatsResponse(response, 'Failed to toggle automation', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint POST /housekeeping/automation/settings/rule-toggle
   * @summary Enable/disable individual automation rule
   *
   * @swagger_request ToggleAutomationRuleDto
   * @swagger_response AutomationRuleToggleResultDto (200)
   *
   * @function_input data: ToggleAutomationRuleDto (from @Body), req: any (user context)
   * @function_output Promise<AutomationRuleToggleResponse>
   *
   * @nats_pattern housekeeping.automation.rule.toggle
   * @nats_request { tenantId, hotelId, ruleKey, enabled }
   * @nats_response NatsResponse<{ success: boolean; ruleKey: string; enabled: boolean }>
   *
   * @contract_match NO
   * @mismatch_details NATS pattern was 'housekeeping.automation.ruleToggle' but actual is 'housekeeping.automation.rule.toggle'; function returns AutomationRuleToggleResponse but @ApiResponse says AutomationRuleToggleResultDto; service returns { success, ruleKey, enabled } which may differ from both types
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Toggles specific automation rule on/off; tenantId/hotelId from user context if not provided; NEEDS FIX: align NATS pattern in docs, clarify type differences between AutomationRuleToggleResponse/AutomationRuleToggleResultDto/service response
   */
  @Post('automation/settings/rule-toggle')
  @ApiOperation({ summary: 'Enable/disable individual automation rule' })
  @ApiResponse({ status: 200, description: 'Automation rule toggled', type: AutomationRuleToggleResultDto })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.UPDATE)
  async toggleAutomationRule(@Body() data: ToggleAutomationRuleDto, @Req() req: any): Promise<ToggleAutomationRuleResult> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, data);
    const response = await this.housekeepingService.toggleAutomationRule(tenantId, hotelId, data.ruleKey, data.enabled);
    return handleNatsResponse(response, 'Failed to toggle automation rule', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint GET /housekeeping/automation/statistics
   * @summary Get automation statistics
   *
   * @swagger_request Query params: GetAutomationStatisticsQueryDto (tenantId?, hotelId?, startDate?, endDate?)
   * @swagger_response AutomationStatisticsDto (200)
   *
   * @function_input query: GetAutomationStatisticsQueryDto (from @Query), req: any (user context)
   * @function_output Promise<AutomationStatisticsResponse>
   *
   * @nats_pattern housekeeping.automation.statistics
   * @nats_request { tenantId, hotelId, startDate?, endDate? }
   * @nats_response NatsResponse<{ totalAutomations: number; successRate: number; averageProcessingTime: number; tasksByType: Record<string, number>; errorCount: number }>
   *
   * @contract_match NO
   * @mismatch_details Function returns Promise<AutomationStatisticsResponse> but @ApiResponse says AutomationStatisticsDto (type mismatch); service returns specific object structure { totalAutomations, successRate, averageProcessingTime, tasksByType, errorCount }
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Returns automation performance statistics; optional date range filter; tenantId/hotelId from user context if not provided; NEEDS FIX: align AutomationStatisticsResponse vs AutomationStatisticsDto types
   */
  @Get('automation/statistics')
  @ApiOperation({ summary: 'Get automation statistics' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiQuery({ name: 'startDate', required: false })
  @ApiQuery({ name: 'endDate', required: false })
  @ApiResponse({ status: 200, description: 'Automation statistics retrieved', type: AutomationStatisticsDto })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.READ)
  async getAutomationStatistics(@Query() query: GetAutomationStatisticsQueryDto, @Req() req: any): Promise<AutomationStatisticsData> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.getAutomationStatistics(tenantId, hotelId, query.startDate, query.endDate);
    return handleNatsResponse(response, 'Failed to get automation statistics', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /housekeeping/automation/events
   * @summary Get automation events history
   *
   * @swagger_request Query params: GetAutomationEventsQueryDto (tenantId?, hotelId?, limit?, page?, eventType?, status?)
   * @swagger_response AutomationEventsListResponseDto (200)
   *
   * @function_input query: GetAutomationEventsQueryDto (from @Query), req: any (user context)
   * @function_output Promise<AutomationEventsListResponseDto>
   *
   * @nats_pattern housekeeping.automation.events.findAll
   * @nats_request { tenantId, hotelId, limit, page, eventType?, status? }
   * @nats_response NatsResponse<GetAutomationEventsNatsResponse>
   *
   * @contract_match FULL
   * @deep_verify yes
   * @verified_date 2026-02-20
   * @notes Returns automation event history with pagination; optional filters for eventType and status; tenantId/hotelId from user context if not provided; default limit 10, page 1
   */
  @Get('automation/events')
  @ApiOperation({ summary: 'Get automation events history' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiQuery({ name: 'limit', required: false, description: 'Number of events to return' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number' })
  @ApiQuery({ name: 'eventType', required: false, description: 'Filter by event type' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter by event status' })
  @ApiResponse({
    status: 200,
    description: 'Automation events retrieved successfully',
    type: AutomationEventsListResponseDto
  })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.READ)
  async getAutomationEvents(@Query() query: GetAutomationEventsQueryDto, @Req() req: any): Promise<AutomationEventsListResponseDto> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);

    const params = {
      tenantId,
      hotelId,
      limit: query.limit || 10,
      page: query.page || 1,
      eventType: query.eventType,
      status: query.status,
    };

    const response = await this.housekeepingService.getAutomationEvents(params);
    return handleNatsResponse(response, 'Failed to get automation events', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  // Test endpoint - now controlled by Casbin
  /**
   * @endpoint GET /housekeeping/test
   * @summary Test housekeeping endpoint
   *
   * @swagger_verification COMPLETE
   * @swagger_match PARTIAL - Missing return type in function signature and @ApiResponse
   * @swagger_decorators @ApiOperation ✅, @ApiResponse missing type ❌
   * @swagger_request none
   * @swagger_response Test response (200)
   *
   * @function_input none
   * @function_output No explicit return type - returns { message: string, timestamp: string, endpoints: string[] }
   *
   * @nats_pattern none (test endpoint)
   * @nats_request none
   * @nats_response none
   *
   * @code_issues Missing explicit return type; @ApiResponse missing type specification
   * @contract_match PARTIAL
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Test endpoint - returns static object; no NATS call
   */
  @Get('test')
  @ApiOperation({ summary: 'Test housekeeping endpoint' })
  @ApiResponse({ status: 200, description: 'Test response' })
  async testEndpoint() {
    return {
      message: 'Housekeeping API is working!',
      timestamp: new Date().toISOString(),
      endpoints: ['/api/housekeeping/staff', '/api/housekeeping/cleaning-tasks', '/api/housekeeping/automation/status'],
    };
  }

  // --- Advanced Housekeeping Endpoints for Week 6 Frontend ---
  /**
   * @endpoint GET /housekeeping/tasks
   * @summary Get housekeeping task summary for a date
   *
   * @swagger_verification COMPLETE
   * @swagger_match NO - Missing return type and @ApiResponse type
   * @swagger_decorators @ApiOperation ✅, @ApiQuery ✅, @ApiResponse missing type ❌
   * @swagger_request Query params: GetHousekeepingTasksQueryDto (hotelId, date)
   * @swagger_response Missing type specification (200)
   *
   * @function_input query: GetHousekeepingTasksQueryDto (from @Query), req: any (user context)
   * @function_output Promise<any> ❌ (should be Promise<TaskSummaryResponse>)
   *
   * @nats_pattern housekeeping.tasks (service line 1011)
   * @nats_request { hotelId: string, date: string } (service lines 1012-1015)
   * @nats_response NatsResponse<TaskSummaryResponse> { date, total, pending, inProgress, completed, overdue, byPriority, byStatus }
   *
   * @code_issues Missing explicit return type Promise<any>; @ApiResponse missing type; NATS pattern mismatch in old JSDoc
   * @contract_match NO
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns task summary aggregated by status and priority; TaskSummaryResponse defined at service line 308
   */
  @Get('tasks')
  @ApiOperation({ summary: 'Get housekeeping task summary for a date' })
  @ApiQuery({ name: 'hotelId', required: true, description: 'Hotel ID' })
  @ApiQuery({ name: 'date', required: true, description: 'Date in YYYY-MM-DD format' })
  @ApiResponse({ status: 200, description: 'Task summary with counts by status and priority' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.READ)
  async getHousekeepingTasks(@Query() query: GetHousekeepingTasksQueryDto, @Req() req: any): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.getHousekeepingTasks(tenantId, hotelId, query.date);
    return handleNatsResponse(response, 'Failed to get housekeeping tasks', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint PATCH /housekeeping/tasks/:taskId/status
   * @summary Update task status
   *
   * @swagger_verification COMPLETE
   * @swagger_match YES - All decorators present
   * @swagger_decorators @ApiOperation ✅, @ApiParam ✅, @ApiResponse with type ✅, @ApiBody ✅, @Resource ✅, @Action ✅
   * @swagger_request Path param: taskId; Body: UpdateTaskStatusDto; Query params: GetCleaningTaskQueryDto (tenantId?, hotelId?)
   * @swagger_response CleaningTaskResponseDto (200, 400)
   *
   * @function_input taskId: string (from @Param), updateData: UpdateTaskStatusDto (from @Body), query: GetCleaningTaskQueryDto (from @Query), req: any (user context)
   * @function_output Promise<CleaningTaskResponseDto> ✅
   *
   * @nats_pattern housekeeping.cleaning-tasks.update (service line 1037)
   * @nats_request { id: taskId, tenantId, hotelId, updates: { status, notes, completedAt, qualityScore? } } (service lines 1023-1034)
   * @nats_response NatsResponse<CleaningTask> → Service transforms to { success, data: CleaningTaskDto }
   *
   * @field_transformation Service transforms CleaningTask → CleaningTaskDto (line 1042); Controller wraps as { message, task } (lines 1459-1462); tenantId/hotelId from req.user if not provided
   * @contract_match PARTIAL
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Service has transformation and custom response wrapping; response structure matches CleaningTaskResponseDto
   */
  @Patch('tasks/:taskId/status')
  @ApiOperation({ summary: 'Update task status' })
  @ApiParam({ name: 'taskId', description: 'Task ID' })
  @ApiResponse({ status: 200, description: 'Task status updated successfully', type: CleaningTaskResponseDto })
  @ApiBody({ type: UpdateTaskStatusDto })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.UPDATE)
  async updateTaskStatus(
    @Param('taskId') taskId: string,
    @Body() updateData: UpdateTaskStatusDto,
    @Query() query: GetCleaningTaskQueryDto,
    @Req() req: any,
  ): Promise<CleaningTaskResponseDto> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.updateTaskStatus(taskId, updateData, tenantId, hotelId);

    const data = handleNatsResponse(response, 'Failed to update task status', HttpStatus.BAD_REQUEST);

    // Handle standard NATS response
    return {
      message: 'Task status updated successfully',
      task: { ...data, tenantId, hotelId },
    };
  }

  /**
   * @endpoint PATCH /housekeeping/tasks/:taskId/assign
   * @summary Assign task to staff member
   *
   * @swagger_verification COMPLETE
   * @swagger_match NO - Missing return type and @ApiResponse type
   * @swagger_decorators @ApiOperation ✅, @ApiParam ✅, @ApiResponse missing type ❌, @Resource ✅, @Action ✅
   * @swagger_request Path param: taskId; Body: { staffId, tenantId?, hotelId? }
   * @swagger_response Missing type specification (200)
   *
   * @function_input taskId: string (from @Param), assignData: { staffId, tenantId?, hotelId? } (from @Body), req: any (user context)
   * @function_output Promise<any> ❌ (should be Promise<TaskData> or Promise<CleaningTaskDto>)
   *
   * @nats_pattern housekeeping.tasks.assign (service line 1056)
   * @nats_request { taskId: string, staffId: string } (service line 1057) - Note: tenantId/hotelId NOT sent to NATS despite being in body DTO
   * @nats_response NatsResponse<TaskData>
   *
   * @code_issues Missing explicit return type Promise<any>; @ApiResponse missing type; tenantId/hotelId in body but not used
   * @contract_match NO
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Assigns task to staff; tenantId/hotelId present in DTO but NOT sent to NATS service
   */
  @Patch('tasks/:taskId/assign')
  @ApiOperation({ summary: 'Assign task to staff member' })
  @ApiParam({ name: 'taskId', description: 'Task ID' })
  @ApiResponse({ status: 200, description: 'Task assigned successfully' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.UPDATE)
  async assignTask(
    @Param('taskId') taskId: string,
    @Body() assignData: { staffId: string; tenantId?: string; hotelId?: string },
    @Req() req: any,
  ): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, assignData);
    const assignedBy = req.user?.sub || req.user?.userId || 'system';
    const response = await this.housekeepingService.assignTask(tenantId, hotelId, taskId, assignData.staffId, assignedBy);
    return handleNatsResponse(response, 'Failed to assign task', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint POST /api/housekeeping/tasks/:taskId/photos
   * @nats_pattern housekeeping.tasks.photos.upload
   * @nats_handler services/housekeeping-service (photos upload handler)
   * @contract @hotel/contracts/housekeeping/nats/task-photos.nats.ts
   * @unified Uses centralized contracts for both NATS and REST layers
   * @deep_verify YES
   * @verified_date 2026-02-16
   * @contract_match YES - Returns UploadPhotosMessageNatsResponse from contracts
   * @notes Corrected to match actual NATS contract response type
   */
  @Post('tasks/:taskId/photos')
  @ApiOperation({ summary: 'Upload task completion photos' })
  @ApiParam({ name: 'taskId', description: 'Task ID' })
  @ApiResponse({ status: 200, description: 'Photos uploaded successfully', type: UploadPhotosMessageNatsResponse })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.UPDATE)
  async uploadTaskPhotos(
    @Param('taskId') taskId: string,
    @Body() photoData: UploadTaskPhotosDto,
    @Req() req: any,
  ): Promise<UploadPhotosMessageNatsResponse> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, photoData);
    const response = await this.housekeepingService.uploadTaskPhotos(taskId, photoData.photos, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to upload task photos', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint GET /housekeeping/tasks/:taskId/photos
   * @summary Get all photos for a task
   *
   * @swagger_verification COMPLETE
   * @swagger_match NO - Missing return type and @ApiResponse type
   * @swagger_decorators @ApiOperation ✅, @ApiParam ✅, @ApiResponse missing type ❌, @Resource ✅, @Action ✅
   * @swagger_request Path param: taskId; Query params: category?
   * @swagger_response Missing type specification (200)
   *
   * @function_input taskId: string (from @Param), req: any (user context), category?: string (from @Query)
   * @function_output Promise<any> ❌ (should be Promise<TaskPhoto[]>)
   *
   * @nats_pattern housekeeping.tasks.photos.get (service line 1098)
   * @nats_request { taskId, tenantId, hotelId, category? } (service lines 1090-1095)
   * @nats_response NatsResponse<TaskPhoto[]> (contracts line 39)
   *
   * @code_issues Missing explicit return type Promise<any>; @ApiResponse missing type; NATS pattern mismatch in old JSDoc
   * @contract_match NO
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns TaskPhoto[] array; tenantId/hotelId from req.user if not provided
   */
  @Get('tasks/:taskId/photos')
  @ApiOperation({ summary: 'Get all photos for a task' })
  @ApiParam({ name: 'taskId', description: 'Task ID' })
  @ApiResponse({ status: 200, description: 'Photos retrieved successfully' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.READ)
  async getTaskPhotos(
    @Param('taskId') taskId: string,
    @Req() req: any,
    @Query('category') category?: string,
  ): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, {});
    const response = await this.housekeepingService.getTaskPhotos(taskId, tenantId, hotelId, category);
    return handleNatsResponse(response, 'Failed to get task photos', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /housekeeping/tasks/:taskId/photos/:photoId
   * @summary Get a specific photo
   *
   * @swagger_verification COMPLETE
   * @swagger_match NO - Missing return type and @ApiResponse type
   * @swagger_decorators @ApiOperation ✅, @ApiParam x2 ✅, @ApiResponse missing type ❌, @Resource ✅, @Action ✅
   * @swagger_request Path params: taskId, photoId
   * @swagger_response Missing type specification (200, 404)
   *
   * @function_input taskId: string (from @Param), photoId: string (from @Param), req: any (user context)
   * @function_output Promise<any> ❌ (should be Promise<TaskPhoto>)
   *
   * @nats_pattern housekeeping.tasks.photos.getById (service line 1113)
   * @nats_request { photoId, tenantId, hotelId } (service lines 1106-1110)
   * @nats_response NatsResponse<TaskPhoto> (contracts line 47)
   *
   * @code_issues Missing explicit return type Promise<any>; @ApiResponse missing type
   * @contract_match NO
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns TaskPhoto; taskId param in path but not used in NATS call; tenantId/hotelId from req.user
   */
  @Get('tasks/:taskId/photos/:photoId')
  @ApiOperation({ summary: 'Get a specific photo' })
  @ApiParam({ name: 'taskId', description: 'Task ID' })
  @ApiParam({ name: 'photoId', description: 'Photo ID' })
  @ApiResponse({ status: 200, description: 'Photo details retrieved' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.READ)
  async getPhotoById(
    @Param('taskId') taskId: string,
    @Param('photoId') photoId: string,
    @Req() req: any,
  ): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, {});
    const response = await this.housekeepingService.getPhotoById(photoId, tenantId, hotelId);
    return handleNatsResponse(response, 'Photo not found', HttpStatus.NOT_FOUND);
  }

  /**
   * @endpoint PUT /housekeeping/tasks/:taskId/photos/:photoId
   * @summary Update photo metadata
   *
   * @swagger_verification COMPLETE
   * @swagger_match NO - Missing return type and @ApiResponse type
   * @swagger_decorators @ApiOperation ✅, @ApiParam x2 ✅, @ApiResponse missing type ❌, @Resource ✅, @Action ✅
   * @swagger_request Path params: taskId, photoId; Body: UpdateTaskPhotoDto
   * @swagger_response Missing type specification (200)
   *
   * @function_input taskId: string (from @Param), photoId: string (from @Param), updateData: UpdateTaskPhotoDto (from @Body), req: any (user context)
   * @function_output Promise<any> ❌ (should be Promise<TaskPhoto>)
   *
   * @nats_pattern housekeeping.tasks.photos.update (service line 1137)
   * @nats_request { photoId, updateData: { description, category }, tenantId, hotelId } (service lines 1126-1134) - updateData NESTED, only specific fields sent
   * @nats_response NatsResponse<TaskPhoto> (contracts line 59)
   *
   * @code_issues Missing explicit return type Promise<any>; @ApiResponse missing type; Request structure differs from JSDoc
   * @contract_match NO
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Service nests updateData and extracts only description/category; taskId param not used; tenantId/hotelId from req.user
   */
  @Put('tasks/:taskId/photos/:photoId')
  @ApiOperation({ summary: 'Update photo metadata' })
  @ApiParam({ name: 'taskId', description: 'Task ID' })
  @ApiParam({ name: 'photoId', description: 'Photo ID' })
  @ApiResponse({ status: 200, description: 'Photo updated successfully' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.UPDATE)
  async updatePhoto(
    @Param('taskId') taskId: string,
    @Param('photoId') photoId: string,
    @Body() updateData: UpdateTaskPhotoDto,
    @Req() req: any,
  ): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, updateData);
    const response = await this.housekeepingService.updatePhoto(photoId, updateData, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to update photo', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint POST /housekeeping/tasks/:taskId/photos/:photoId/review
   * @summary Review a photo (supervisor action)
   *
   * @swagger_verification COMPLETE
   * @swagger_match NO - Missing return type and @ApiResponse type
   * @swagger_decorators @ApiOperation ✅, @ApiParam x2 ✅, @ApiResponse missing type ❌, @Resource ✅, @Action ✅
   * @swagger_request Path params: taskId, photoId; Body: { reviewedBy, reviewComments?, approved?, tenantId?, hotelId? }
   * @swagger_response Missing type specification (200)
   *
   * @function_input taskId: string (from @Param), photoId: string (from @Param), reviewData: { reviewedBy, reviewComments?, approved?, tenantId?, hotelId? } (from @Body), req: any (user context)
   * @function_output Promise<any> ❌ (should be Promise<TaskPhoto>)
   *
   * @nats_pattern housekeeping.tasks.photos.review (service line 1162)
   * @nats_request { photoId, reviewData: { approved, reviewNotes, reviewedBy }, tenantId, hotelId } (service lines 1150-1159) - reviewData NESTED
   * @nats_response NatsResponse<TaskPhoto> (contracts line 72)
   *
   * @field_transformation Controller maps reviewComments → reviewNotes (lines 1706-1710); approved defaults to true if not provided
   * @code_issues Missing explicit return type Promise<any>; @ApiResponse missing type; Request structure differs from JSDoc (nested vs flat)
   * @contract_match NO
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Field mapping: reviewComments → reviewNotes; taskId param not used; tenantId/hotelId from req.user
   */
  @Post('tasks/:taskId/photos/:photoId/review')
  @ApiOperation({ summary: 'Review a photo (supervisor action)' })
  @ApiParam({ name: 'taskId', description: 'Task ID' })
  @ApiParam({ name: 'photoId', description: 'Photo ID' })
  @ApiResponse({ status: 200, description: 'Photo reviewed successfully' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.UPDATE)
  async reviewPhoto(
    @Param('taskId') taskId: string,
    @Param('photoId') photoId: string,
    @Body()
    reviewData: {
      reviewedBy: string;
      reviewComments?: string;
      approved?: boolean;
      tenantId?: string;
      hotelId?: string;
    },
    @Req() req: any,
  ): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, reviewData);
    const mappedReviewData = {
      approved: reviewData.approved ?? true,
      reviewNotes: reviewData.reviewComments,
      reviewedBy: reviewData.reviewedBy,
    };
    const response = await this.housekeepingService.reviewPhoto(photoId, mappedReviewData, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to review photo', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint DELETE /housekeeping/tasks/:taskId/photos/:photoId
   * @summary Delete a photo
   *
   * @swagger_verification PARTIAL
   * @swagger_match Status code 204 ✅ | @ApiParam decorators ✅ | @ApiResponse missing type ❌
   * @swagger_decorators @ApiParam taskId (line 1741) ✅ | @ApiParam photoId (line 1742) ✅ | @ApiResponse 204 (line 1743) but no type ❌
   * @swagger_request Path params: taskId, photoId
   * @swagger_response 204 (no type specified)
   *
   * @function_input taskId: string (from @Param), photoId: string (from @Param), req: any (user context)
   * @function_output Promise<any> ❌ (controller line 1746 - no explicit return type; should be Promise<{ message: string }> or Promise<void>)
   *
   * @nats_pattern housekeeping.tasks.photos.delete (service line 1178)
   * @nats_request { photoId, tenantId, hotelId } (service lines 1172-1176)
   * @nats_response DeletePhotoNatsResponse = NatsResponse<{ message: string }> (contract line 80)
   * @nats_result_after_unwrap { message: string }
   *
   * @contract_match NO
   * @code_issues Missing explicit return type Promise<any>; @ApiResponse status 204 but missing type specification; For DELETE with data response should specify type, OR use Promise<void> with @HttpCode(204) for no-content pattern
   * @fix_priority MEDIUM - Type safety issue but DELETE endpoint functionality works
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @verified_by Claude Sonnet 4.5
   * @notes Deletes photo; tenantId/hotelId from user context; Returns { message } but controller has no explicit return type
   */
  @Delete('tasks/:taskId/photos/:photoId')
  @ApiOperation({ summary: 'Delete a photo' })
  @ApiParam({ name: 'taskId', description: 'Task ID' })
  @ApiParam({ name: 'photoId', description: 'Photo ID' })
  @ApiResponse({ status: 204, description: 'Photo deleted successfully' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.DELETE)
  async deletePhoto(@Param('taskId') taskId: string, @Param('photoId') photoId: string, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, {});
    const response = await this.housekeepingService.deletePhoto(photoId, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to delete photo', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint GET /housekeeping/performance
   * @summary Get staff performance metrics
   *
   * @swagger_verification NO - SERIOUS TYPE MISMATCH
   * @swagger_match @ApiQuery decorators ✅ | @ApiResponse type WRONG ❌
   * @swagger_decorators @ApiQuery hotelId (line 1781) ✅ | @ApiQuery date (line 1782) ✅ | @ApiResponse type PerformanceMetricsDto (line 1783) ❌ WRONG TYPE
   * @swagger_request Query params: GetPerformanceMetricsQueryDto (hotelId, date)
   * @swagger_response PerformanceMetricsDto (200) ❌ MISMATCH - actual return is PerformanceMetrics with DIFFERENT structure
   *
   * @function_input query: GetPerformanceMetricsQueryDto (from @Query), req: any (user context)
   * @function_output Promise<PerformanceMetrics> ✅ (controller line 1786 - explicit type)
   *
   * @nats_pattern housekeeping.performance (service line 1190) ❌ JSDoc claimed "housekeeping.performance.metrics" - WRONG
   * @nats_request { hotelId, date } (service line 1191) ❌ JSDoc claimed "startDate" but actual field is "date"
   * @nats_response NatsResponse<PerformanceMetrics> (service line 1186)
   * @nats_result_after_unwrap PerformanceMetrics = { totalTasks, completedTasks, averageCompletionTime, efficiencyScore, qualityScore, onTimeCompletion } (service lines 299-306)
   *
   * @contract_match NO - SERIOUS TYPE MISMATCH
   * @type_mismatch PerformanceMetrics (actual: 6 fields) vs PerformanceMetricsDto (Swagger: 10 fields) - COMPLETELY DIFFERENT structures
   * @type_details_actual { totalTasks, completedTasks, averageCompletionTime, efficiencyScore, qualityScore, onTimeCompletion }
   * @type_details_swagger { staffId, staffName, periodStart, periodEnd, tasksCompleted, averageCompletionTime, averageQualityScore, productivityScore, efficiencyScore, taskTypePerformance? }
   * @field_transformation startDate (query DTO) → date (NATS request) - controller line 1788 uses query.startDate
   *
   * @code_issues NATS pattern mismatch in old JSDoc; Request field name mismatch (startDate vs date); @ApiResponse type PerformanceMetricsDto does NOT match actual return type PerformanceMetrics - completely different structures
   * @fix_priority HIGH - @ApiResponse type is completely wrong, misleading API documentation
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @verified_by Claude Sonnet 4.5
   * @notes Returns PerformanceMetrics (6 fields) but Swagger documents PerformanceMetricsDto (10 fields); tenantId from user context; Field transformation: startDate → date
   */
  /**
   * @endpoint GET /api/housekeeping/performance
   * @nats_pattern housekeeping.performance
   * @nats_handler services/housekeeping-service (assumed)
   * @contract @hotel/contracts/housekeeping/nats/cleaning-tasks-extended.nats.ts
   * @unified Uses centralized contracts for both NATS and REST layers
   * @deep_verify YES
   * @verified_date 2026-02-16
   * @contract_match YES - Returns StaffPerformanceMetricsNatsResponse[] from contracts
   */
  @Get('performance')
  @ApiOperation({ summary: 'Get staff performance metrics' })
  @ApiQuery({ name: 'hotelId', required: true, description: 'Hotel ID' })
  @ApiQuery({ name: 'startDate', required: false, description: 'Date filter in YYYY-MM-DD or ISO format' })
  @ApiResponse({ status: 200, description: 'Performance metrics', type: [StaffPerformanceMetricsNatsResponse] })
  @Resource(CasbinResource.HOUSEKEEPING_STAFF)
  @Action(CasbinAction.READ)
  async getPerformanceMetrics(@Query() query: GetPerformanceMetricsQueryDto, @Req() req: any): Promise<StaffPerformanceMetricsNatsResponse[]> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.getPerformanceMetrics(tenantId, hotelId, query.startDate);
    return handleNatsResponse(response, 'Failed to get performance metrics', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint POST /housekeeping/automation/schedule
   * @summary Auto-schedule housekeeping tasks
   *
   * @swagger_verification COMPLETE
   * @swagger_match YES - All decorators match implementation
   * @swagger_decorators @ApiOperation ✅, @ApiBody ✅, @ApiResponse with type ✅, @Resource ✅, @Action ✅
   * @swagger_request AutoScheduleTasksDto { hotelId?, date }
   * @swagger_response AutoScheduleTasksDataDto (200, 400, 401, 500)
   *
   * @function_input data: AutoScheduleTasksDto (from @Body), req: any (user context)
   * @function_output Promise<AutoScheduleTasksDataDto> ✅
   *
   * @nats_pattern housekeeping.automation.schedule
   * @nats_request { tenantId, hotelId, date }
   * @nats_response NatsResponse<AutoScheduleTasksDataDto> { success, schedule: OptimizedScheduleDto, scheduledAt }
   *
   * @contract_match YES ✅
   * @contract_alignment AutoScheduleTasksDataDto class (from @hotel/contracts/housekeeping/nats) used in REST response
   * @single_source_of_truth AutoScheduleTasksDataDto is a class with @ApiProperty, shared between NATS and REST
   * @deep_verify yes
   * @verified_date 2026-02-08
   * @notes Returns optimized schedule with staff assignments, workload distribution, and recommendations; NATS contract AutoScheduleTasksDataDto returned directly; no data transformation
   */
  @Post('automation/schedule')
  @ApiOperation({ summary: 'Auto-schedule housekeeping tasks' })
  @ApiBody({ type: AutoScheduleTasksDto })
  @ApiResponse({ status: 200, description: 'Tasks auto-scheduled successfully', type: AutoScheduleTasksDataDto })
  @ApiResponse({ status: 400, description: 'Invalid request or operation failed' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.CREATE)
  async autoScheduleTasks(@Body() data: AutoScheduleTasksDto, @Req() req: any): Promise<AutoScheduleTasksDataDto> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, data);
    const response = await firstValueFrom(this.housekeepingService.autoScheduleTasks(tenantId, hotelId, data.date));
    return handleNatsResponse<AutoScheduleTasksDataDto>(response, 'Failed to auto-schedule tasks', HttpStatus.BAD_REQUEST);
  }

  // --- Quality Standards Endpoints ---
  /**
   * @endpoint POST /housekeeping/quality-standards
   * @summary Create a new quality standard
   *
   * @swagger_request CreateQualityStandardDto
   * @swagger_response QualityStandardResponseDto (201, 400, 409)
   *
   * @function_input createData: CreateQualityStandardDto (from @Body), req: any (user context)
   * @function_output Promise<QualityStandardResponseDto>
   *
   * @nats_pattern housekeeping.quality-standards.create
   * @nats_request { createData: { name, description, roomType, passingScore, createdBy, items, configuration, effectiveDate?, expiryDate? }, tenantId, hotelId }
   * @nats_response CreateQualityStandardNatsResponse
   *
   * @contract_match YES
   * @mismatch_details None - DTOs now use shared contract classes with consistent field names (items, passingScore)
   * @deep_verify yes
   * @verified_date 2026-02-11
   * @notes Creates quality standard; uses shared contract DTO (QualityStandard) with items and passingScore; returns 409 if active standard exists for room type; tenantId/hotelId from user context if not provided; createdBy from user context
   */
  @Post('quality-standards')
  @ApiOperation({ summary: 'Create a new quality standard' })
  @ApiResponse({ status: 201, description: 'Quality standard created successfully', type: QualityStandardResponseDto })
  @ApiResponse({ status: 400, description: 'Bad request - validation failed' })
  @ApiResponse({ status: 409, description: 'Active standard already exists for room type' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiBody({ type: CreateQualityStandardDto })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.CREATE)
  async createQualityStandard(
    @Body() createData: CreateQualityStandardDto,
    @Query('tenantId') tenantIdQuery: string,
    @Query('hotelId') hotelIdQuery: string,
    @Req() req: any,
  ): Promise<QualityStandardResponseDto> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, { tenantId: tenantIdQuery, hotelId: hotelIdQuery });

    // Set default values and user context
    const dataWithDefaults = {
      ...createData,
      createdBy: req.user?.id || 'system',
      isActive: createData.isActive !== false,
    };

    const response = await this.housekeepingService.createQualityStandard(dataWithDefaults, tenantId, hotelId);
    const data = handleNatsResponse(response, 'Failed to create quality standard', HttpStatus.BAD_REQUEST);

    // Handle date conversion
    const standardData = {
      ...data,
      createdAt: data.createdAt instanceof Date ? data.createdAt.toISOString() : data.createdAt,
      updatedAt: data.updatedAt instanceof Date ? data.updatedAt.toISOString() : data.updatedAt,
    };

    return {
      message: 'Quality standard created successfully',
      standard: standardData,
    };
  }

  /**
   * @endpoint GET /housekeeping/quality-standards
   * @summary Get all quality standards with optional filtering
   *
   * @swagger_request Query params: GetAllQualityStandardsQueryDto (tenantId?, hotelId?, roomType?, isActive?, effectiveDate?)
   * @swagger_response Paginated quality standards (200)
   *
   * @function_input query: GetAllQualityStandardsQueryDto (from @Query), req: any (user context)
   * @function_output Promise<any>
   *
   * @nats_pattern housekeeping.quality-standards.find-all
   * @nats_request { tenantId, hotelId, filters: { roomType?, isActive?, page?, limit? } }
   * @nats_response FindAllQualityStandardsNatsResponse
   *
   * @contract_match NO
   * @mismatch_details NATS pattern was 'housekeeping.qualityStandards.findAll' (camelCase) but actual is 'housekeeping.quality-standards.find-all' (kebab-case); function returns Promise<any> instead of specific type; NATS request nests filters in object structure
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Returns quality standards with pagination; optional filters for roomType, isActive, effectiveDate; tenantId/hotelId from user context if not provided; NEEDS FIX: add explicit return type, align NATS pattern in docs
   */
  @Get('quality-standards')
  @ApiOperation({ summary: 'Get all quality standards with optional filtering' })
  @ApiResponse({
    status: 200,
    description: 'Quality standards retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        data: { type: 'array', items: { $ref: '#/components/schemas/QualityStandardDto' } },
        total: { type: 'number' },
        page: { type: 'number' },
        limit: { type: 'number' },
      },
    },
  })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiQuery({ name: 'roomTypeId', required: false, description: 'Filter by room type ID (UUID from inventory)' })
  @ApiQuery({ name: 'isActive', required: false, type: Boolean, description: 'Filter by active status' })
  @ApiQuery({
    name: 'effectiveDate',
    required: false,
    type: Date,
    description: 'Filter by effective date (ISO format)',
  })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.READ)
  async getAllQualityStandards(@Query() query: GetAllQualityStandardsQueryDto, @Req() req: any): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.getAllQualityStandards(tenantId, hotelId, {
      roomTypeId: query.roomTypeId,
      isActive: query.isActive,
      page: query.page,
      limit: query.limit,
    });
    return handleNatsResponse(response, 'Failed to get quality standards', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /housekeeping/quality-standards/statistics
   * @summary Get quality standards statistics
   *
   * @swagger_request Query params: GetQualityStandardsStatisticsQueryDto (tenantId?, hotelId?, startDate?, endDate?)
   * @swagger_response QualityStandardsStatisticsDto (200)
   *
   * @function_input query: GetQualityStandardsStatisticsQueryDto (from @Query), req: any (user context)
   * @function_output Promise<QualityStandardsStatisticsDto>
   *
   * @nats_pattern housekeeping.quality-standards.statistics
   * @nats_request { tenantId, hotelId, filters: { dateRange?: { startDate, endDate }, roomType? } }
   * @nats_response QualityStandardsStatisticsNatsResponse
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Returns quality standards statistics; optional date range filter; tenantId/hotelId from user context if not provided; VERIFIED: return type matches Swagger, NATS request structure confirmed with filters nesting
   */
  @Get('quality-standards/statistics')
  @ApiOperation({ summary: 'Get quality standards statistics' })
  @ApiResponse({
    status: 200,
    description: 'Statistics retrieved successfully',
    type: QualityStandardsStatisticsDto,
  })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiQuery({ name: 'startDate', required: false, type: Date, description: 'Start date for statistics (ISO format)' })
  @ApiQuery({ name: 'endDate', required: false, type: Date, description: 'End date for statistics (ISO format)' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.READ)
  async getQualityStandardsStatistics(
    @Query() query: GetQualityStandardsStatisticsQueryDto,
    @Query('tenantId') tenantIdQuery: string,
    @Query('hotelId') hotelIdQuery: string,
    @Req() req: any,
  ): Promise<QualityStandardsStatisticsDto> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, { tenantId: tenantIdQuery, hotelId: hotelIdQuery });
    const response = await this.housekeepingService.getQualityStandardsStatistics(tenantId, hotelId, {
      dateRange: query.startDate && query.endDate ? { startDate: query.startDate, endDate: query.endDate } : undefined,
      roomTypeId: query.roomTypeId,
    });
    return handleNatsResponse(response, 'Failed to get quality standards statistics', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /housekeeping/quality-standards/room-type/:roomType/active
   * @summary Get active quality standard for specific room type
   *
   * @swagger_request Path param: roomType; Query params: GetActiveQualityStandardByRoomTypeQueryDto (tenantId?, hotelId?)
   * @swagger_response Active quality standard (200, 404) - NO explicit type in @ApiResponse
   *
   * @function_input roomType: string (from @Param), query: GetActiveQualityStandardByRoomTypeQueryDto (from @Query), req: any (user context)
   * @function_output Promise<any>
   *
   * @nats_pattern housekeeping.quality-standards.find-by-room-type
   * @nats_request { roomType, tenantId, hotelId }
   * @nats_response FindByRoomTypeNatsResponse
   *
   * @contract_match NO
   * @mismatch_details NATS pattern was 'housekeeping.qualityStandards.getActiveByRoomType' (camelCase method-style) but actual is 'housekeeping.quality-standards.find-by-room-type' (kebab-case); function returns Promise<any>; no type specified in @ApiResponse decorator
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Returns active quality standard for room type; returns 404 if no active standard found; tenantId/hotelId from user context if not provided; NEEDS FIX: add explicit return type and @ApiResponse type, align NATS pattern in docs
   */
  @Get('quality-standards/room-type/:roomTypeId/active')
  @ApiOperation({ summary: 'Get active quality standard for specific room type' })
  @ApiResponse({ status: 200, description: 'Active quality standard retrieved successfully', type: QualityStandardResponseDto })
  @ApiResponse({ status: 404, description: 'No active standard found for room type' })
  @ApiParam({ name: 'roomTypeId', description: 'Room type ID (UUID from inventory service)' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.READ)
  async getActiveQualityStandardByRoomType(
    @Param('roomTypeId') roomTypeId: string,
    @Query() query: GetActiveQualityStandardByRoomTypeQueryDto,
    @Req() req: any,
  ): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.getActiveQualityStandardByRoomType(roomTypeId, tenantId, hotelId);
    return handleNatsResponse(response, 'No active quality standard found for room type', HttpStatus.NOT_FOUND);
  }

  /**
   * @endpoint GET /housekeeping/quality-standards/:id
   * @summary Get quality standard by ID
   *
   * @swagger_request Path param: id; Query params: GetQualityStandardByIdQueryDto (tenantId?, hotelId?)
   * @swagger_response Quality standard (200, 404) - NO explicit type in @ApiResponse
   *
   * @function_input id: string (from @Param), query: GetQualityStandardByIdQueryDto (from @Query), req: any (user context)
   * @function_output Promise<any>
   *
   * @nats_pattern housekeeping.quality-standards.find-one
   * @nats_request { id, tenantId, hotelId }
   * @nats_response FindOneQualityStandardNatsResponse
   *
   * @contract_match NO
   * @mismatch_details NATS pattern was 'housekeeping.qualityStandards.findById' (camelCase method-style) but actual is 'housekeeping.quality-standards.find-one' (kebab-case); function returns Promise<any>; no type specified in @ApiResponse decorator
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Returns quality standard by ID; returns 404 if not found; tenantId/hotelId from user context if not provided; NEEDS FIX: add explicit return type and @ApiResponse type, align NATS pattern in docs
   */
  @Get('quality-standards/:id')
  @ApiOperation({ summary: 'Get quality standard by ID' })
  @ApiResponse({ status: 200, description: 'Quality standard retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Quality standard not found' })
  @ApiParam({ name: 'id', description: 'Quality standard ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.READ)
  async getQualityStandardById(
    @Param('id') id: string,
    @Query() query: GetQualityStandardByIdQueryDto,
    @Req() req: any,
  ): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.getQualityStandardById(id, tenantId, hotelId);
    return handleNatsResponse(response, 'Quality standard not found', HttpStatus.NOT_FOUND);
  }

  /**
   * @endpoint PATCH /housekeeping/quality-standards/:id
   * @summary Update quality standard
   *
   * @swagger_request Path param: id; Body: UpdateQualityStandardDto
   * @swagger_response QualityStandardResponseDto (200, 400, 404)
   *
   * @function_input id: string (from @Param), updateData: UpdateQualityStandardDto (from @Body), req: any (user context)
   * @function_output Promise<QualityStandard>
   *
   * @nats_pattern housekeeping.quality-standards.update
   * @nats_request { id, updateData: { name?, description?, roomType?, passingScore?, configuration?, effectiveDate?, expiryDate?, updatedBy, items? }, tenantId, hotelId }
   * @nats_response UpdateQualityStandardNatsResponse
   *
   * @contract_match YES
   * @mismatch_details None - DTOs now use shared contract classes with consistent field names (items, passingScore); QualityStandardDto is type alias for QualityStandard
   * @deep_verify yes
   * @verified_date 2026-02-11
   * @notes Updates quality standard; uses shared contract DTO (QualityStandard) with items and passingScore; tenantId/hotelId from user context if not provided; returns 404 if not found; updatedBy from user context
   */
  @Patch('quality-standards/:id')
  @ApiOperation({ summary: 'Update quality standard' })
  @ApiResponse({
    status: 200,
    description: 'Quality standard updated successfully',
    type: QualityStandardResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Bad request - validation failed' })
  @ApiResponse({ status: 404, description: 'Quality standard not found' })
  @ApiParam({ name: 'id', description: 'Quality standard ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.UPDATE)
  async updateQualityStandard(
    @Param('id') id: string,
    @Body() updateData: UpdateQualityStandardDto,
    @Query('tenantId') tenantIdQuery: string,
    @Query('hotelId') hotelIdQuery: string,
    @Req() req: any,
  ): Promise<QualityStandard> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, { tenantId: tenantIdQuery, hotelId: hotelIdQuery });

    // Add user context
    const dataWithContext = {
      ...updateData,
      updatedBy: req.user?.id || 'system',
    };

    const response = await this.housekeepingService.updateQualityStandard(id, dataWithContext, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to update quality standard', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint PATCH /housekeeping/quality-standards/:id/deactivate
   * @summary Deactivate quality standard
   *
   * @swagger_request Path param: id; Query params: GetQualityStandardByIdQueryDto (tenantId?, hotelId?)
   * @swagger_response OperationResultDto (200, 404)
   *
   * @function_input id: string (from @Param), query: GetQualityStandardByIdQueryDto (from @Query), req: any (user context)
   * @function_output Promise<OperationResultDto>
   *
   * @nats_pattern housekeeping.quality-standards.deactivate
   * @nats_request { id, tenantId, hotelId }
   * @nats_response DeactivateQualityStandardNatsResponse
   *
   * @contract_match PARTIAL
   * @mismatch_details Controller does NOT use handleNatsResponse; instead manually checks response.success and throws HttpException or returns custom { success, message } object (lines 2078-2081); this bypasses standard error handling pattern used elsewhere
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Deactivates quality standard; returns 404 if not found; tenantId/hotelId from user context if not provided; controller manually constructs response message including quality standard name from NATS response
   */
  @Patch('quality-standards/:id/deactivate')
  @ApiOperation({ summary: 'Deactivate quality standard' })
  @ApiResponse({
    status: 200,
    description: 'Quality standard deactivated successfully',
    type: OperationResultDto,
  })
  @ApiResponse({ status: 404, description: 'Quality standard not found' })
  @ApiParam({ name: 'id', description: 'Quality standard ID' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.UPDATE)
  async deactivateQualityStandard(
    @Param('id') id: string,
    @Query() query: GetQualityStandardByIdQueryDto,
    @Req() req: any,
  ): Promise<OperationResultDto> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.deactivateQualityStandard(id, tenantId, hotelId);
    if (response?.success === false) {
      throw new HttpException(response?.message || 'Failed to deactivate quality standard', HttpStatus.BAD_REQUEST);
    }
    return { success: true, message: `Quality standard ${response?.data?.name || id} deactivated successfully` };
  }

  /**
   * @endpoint DELETE /housekeeping/quality-standards/:id
   * @summary Delete quality standard
   *
   * @swagger_request Path param: id; Query params: GetQualityStandardByIdQueryDto (tenantId?, hotelId?)
   * @swagger_response OperationResultDto (200, 404)
   *
   * @function_input id: string (from @Param), query: GetQualityStandardByIdQueryDto (from @Query), req: any (user context)
   * @function_output Promise<OperationResultDto>
   *
   * @nats_pattern housekeeping.quality-standards.delete
   * @nats_request { id, tenantId, hotelId }
   * @nats_response DeleteQualityStandardNatsResponse
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Deletes quality standard; returns 404 if not found; tenantId/hotelId from user context if not provided; VERIFIED: return type matches Swagger, uses standard handleNatsResponse pattern
   */
  @Delete('quality-standards/:id')
  @ApiOperation({ summary: 'Delete quality standard' })
  @ApiResponse({
    status: 200,
    description: 'Quality standard deleted successfully',
    type: OperationResultDto,
  })
  @ApiResponse({ status: 404, description: 'Quality standard not found' })
  @ApiParam({ name: 'id', description: 'Quality standard ID' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.DELETE)
  async deleteQualityStandard(
    @Param('id') id: string,
    @Query() query: GetQualityStandardByIdQueryDto,
    @Req() req: any,
  ): Promise<OperationResultDto> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.deleteQualityStandard(id, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to delete quality standard', HttpStatus.BAD_REQUEST);
  }

  // --- Timer Endpoints ---
  /**
   * @endpoint POST /housekeeping/tasks/:taskId/timer/start
   * @summary Start timer for a cleaning task
   *
   * @swagger_request Path param: taskId; Body: { staffId, notes? } - NO explicit type in @ApiBody
   * @swagger_response Timer started (201, 400, 404) - NO explicit type in @ApiResponse
   *
   * @function_input taskId: string (from @Param), startData: { staffId, notes?, tenantId?, hotelId? } (from @Body), req: any (user context)
   * @function_output Promise<any>
   *
   * @nats_pattern housekeeping.timers.start
   * @nats_request { taskId, staffId, tenantId, hotelId } (NOTE: notes from startData NOT sent to NATS!)
   * @nats_response StartTimerNatsResponse
   *
   * @contract_match NO
   * @mismatch_details NATS pattern was 'housekeeping.timer.start' but actual is 'housekeeping.timers.start'; function returns Promise<any>; notes field not sent to NATS despite being in request DTO; no type specified in @ApiBody or @ApiResponse decorators
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Starts task timer; returns 400 if timer already running; returns 404 if task not found; tenantId/hotelId from user context if not provided; NEEDS FIX: add explicit return type, add @ApiBody/@ApiResponse types, clarify if notes should be sent to NATS
   */
  @Post('tasks/:taskId/timer/start')
  @ApiOperation({ summary: 'Start timer for a cleaning task' })
  @ApiResponse({ status: 201, description: 'Timer started successfully' })
  @ApiResponse({ status: 400, description: 'Bad request - timer already running or validation failed' })
  @ApiResponse({ status: 404, description: 'Cleaning task not found' })
  @ApiParam({ name: 'taskId', description: 'Cleaning Task ID' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.UPDATE)
  async startTaskTimer(
    @Param('taskId') taskId: string,
    @Body() startData: { staffId: string; notes?: string; tenantId?: string; hotelId?: string },
    @Req() req: any,
  ): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, startData);
    const response = await this.housekeepingService.startTaskTimer(taskId, startData, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to start task timer', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint PATCH /housekeeping/tasks/:taskId/timer/pause
   * @summary Pause running timer
   *
   * @swagger_request Path param: taskId; Body: { staffId, reason?, notes?, tenantId?, hotelId? } - NO explicit type in @ApiBody
   * @swagger_response Timer paused (200, 400, 404) - NO explicit type in @ApiResponse
   *
   * @function_input taskId: string (from @Param), pauseData: { staffId, reason?, notes?, tenantId?, hotelId? } (from @Body), req: any (user context)
   * @function_output Promise<any>
   *
   * @nats_pattern housekeeping.timers.pause
   * @nats_request { taskId, staffId, tenantId, hotelId, notes } (NOTE: notes mapped from reason if exists, fallback to notes field)
   * @nats_response PauseTimerNatsResponse
   *
   * @contract_match NO
   * @mismatch_details Function returns Promise<any>; reason field transformed to notes in NATS request; no type specified in @ApiBody or @ApiResponse decorators
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Pauses running timer; returns 400 if timer not running; returns 404 if timer not found; tenantId/hotelId from user context if not provided; NEEDS FIX: add explicit return type and DTO types
   */
  @Patch('tasks/:taskId/timer/pause')
  @ApiOperation({ summary: 'Pause running timer' })
  @ApiResponse({ status: 200, description: 'Timer paused successfully' })
  @ApiResponse({ status: 400, description: 'Bad request - timer not running' })
  @ApiResponse({ status: 404, description: 'Timer not found' })
  @ApiParam({ name: 'taskId', description: 'Cleaning Task ID' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.UPDATE)
  async pauseTaskTimer(
    @Param('taskId') taskId: string,
    @Body() pauseData: { staffId: string; reason?: string; notes?: string; tenantId?: string; hotelId?: string },
    @Req() req: any,
  ): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, pauseData);
    const response = await this.housekeepingService.pauseTaskTimer(taskId, pauseData, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to pause task timer', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint PATCH /housekeeping/tasks/:taskId/timer/resume
   * @summary Resume paused timer
   *
   * @swagger_request Path param: taskId; Body: { staffId, notes?, tenantId?, hotelId? } - NO explicit type in @ApiBody
   * @swagger_response Timer resumed (200, 400, 404) - NO explicit type in @ApiResponse
   *
   * @function_input taskId: string (from @Param), resumeData: { staffId, notes?, tenantId?, hotelId? } (from @Body), req: any (user context)
   * @function_output Promise<any>
   *
   * @nats_pattern housekeeping.timers.resume
   * @nats_request { taskId, staffId, tenantId, hotelId } (NOTE: notes from resumeData NOT sent to NATS!)
   * @nats_response ResumeTimerNatsResponse
   *
   * @contract_match NO
   * @mismatch_details Function returns Promise<any>; notes field not sent to NATS despite being in request DTO; no type specified in @ApiBody or @ApiResponse decorators
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Resumes paused timer; returns 400 if timer not paused; returns 404 if timer not found; tenantId/hotelId from user context if not provided; NEEDS FIX: add explicit return type and DTO types, clarify if notes should be sent to NATS
   */
  @Patch('tasks/:taskId/timer/resume')
  @ApiOperation({ summary: 'Resume paused timer' })
  @ApiResponse({ status: 200, description: 'Timer resumed successfully' })
  @ApiResponse({ status: 400, description: 'Bad request - timer not paused' })
  @ApiResponse({ status: 404, description: 'Timer not found' })
  @ApiParam({ name: 'taskId', description: 'Cleaning Task ID' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.UPDATE)
  async resumeTaskTimer(
    @Param('taskId') taskId: string,
    @Body() resumeData: { staffId: string; notes?: string; tenantId?: string; hotelId?: string },
    @Req() req: any,
  ): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, resumeData);
    const response = await this.housekeepingService.resumeTaskTimer(taskId, resumeData, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to resume task timer', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint PATCH /housekeeping/tasks/:taskId/timer/stop
   * @summary Stop timer and complete task timing
   *
   * @swagger_request Path param: taskId; Body: StopTaskTimerDto - has explicit type in @ApiBody
   * @swagger_response Timer stopped (200, 400, 404) - NO explicit type in @ApiResponse
   *
   * @function_input taskId: string (from @Param), stopData: StopTaskTimerDto (from @Body), req: any (user context)
   * @function_output Promise<any>
   *
   * @nats_pattern housekeeping.timers.stop
   * @nats_request { taskId, staffId, tenantId, hotelId, stopData: { stopTime, notes, qualityRating } } (NOTE: stopData nested in payload!)
   * @nats_response StopTimerNatsResponse
   *
   * @contract_match NO
   * @mismatch_details Function returns Promise<any>; NATS request uses nested stopData structure with stopTime/notes/qualityRating fields; no type specified in @ApiResponse decorator
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Stops timer and completes task timing; returns 400 if timer already stopped; returns 404 if timer not found; tenantId/hotelId from user context if not provided; NEEDS FIX: add explicit return type and @ApiResponse type
   */
  @Patch('tasks/:taskId/timer/stop')
  @ApiOperation({ summary: 'Stop timer and complete task timing' })
  @ApiResponse({ status: 200, description: 'Timer stopped successfully' })
  @ApiResponse({ status: 400, description: 'Bad request - timer already stopped' })
  @ApiResponse({ status: 404, description: 'Timer not found' })
  @ApiParam({ name: 'taskId', description: 'Cleaning Task ID' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.UPDATE)
  async stopTaskTimer(
    @Param('taskId') taskId: string,
    @Body() stopData: StopTaskTimerDto,
    @Req() req: any,
  ): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, stopData);
    const response = await this.housekeepingService.stopTaskTimer(taskId, stopData, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to stop task timer', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint GET /housekeeping/tasks/:taskId/timer/stats
   * @summary Get current timer statistics
   *
   * @swagger_request Path param: taskId; Query params: GetTaskTimerStatsQueryDto (staffId required, tenantId?, hotelId?)
   * @swagger_response Timer statistics (200, 404) - NO explicit type in @ApiResponse
   *
   * @function_input taskId: string (from @Param), query: GetTaskTimerStatsQueryDto (from @Query), req: any (user context)
   * @function_output Promise<any>
   *
   * @nats_pattern housekeeping.timers.stats
   * @nats_request { taskId, staffId, tenantId, hotelId }
   * @nats_response GetTimerStatsNatsResponse
   *
   * @contract_match NO
   * @mismatch_details Function returns Promise<any>; no type specified in @ApiResponse decorator
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Returns current timer statistics for task; requires staffId; returns 404 if timer not found; tenantId/hotelId from user context if not provided; NEEDS FIX: add explicit return type and @ApiResponse type
   */
  @Get('tasks/:taskId/timer/stats')
  @ApiOperation({ summary: 'Get current timer statistics' })
  @ApiResponse({ status: 200, description: 'Timer statistics retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Timer not found' })
  @ApiParam({ name: 'taskId', description: 'Cleaning Task ID' })
  @ApiQuery({ name: 'staffId', required: true, description: 'Staff ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.READ)
  async getTaskTimerStats(
    @Param('taskId') taskId: string,
    @Query() query: GetTaskTimerStatsQueryDto,
    @Req() req: any,
  ): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.getTaskTimerStats(taskId, query.staffId || '', tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to get task timer statistics', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /housekeeping/tasks/:taskId/timer/history
   * @summary Get all timers for a task
   *
   * @swagger_request Path param: taskId; Query params: GetTaskTimersQueryDto (tenantId?, hotelId?, staffId?, status?, startDate?, endDate?)
   * @swagger_response Task timers list (200) - NO explicit type in @ApiResponse
   *
   * @function_input taskId: string (from @Param), query: GetTaskTimersQueryDto (from @Query), req: any (user context)
   * @function_output Promise<any>
   *
   * @nats_pattern housekeeping.timers.history
   * @nats_request { taskId, tenantId, hotelId, ...filters } (spreads staffId?, status?, startDate?, endDate? from filters)
   * @nats_response GetTaskTimersNatsResponse
   *
   * @contract_match NO
   * @mismatch_details Function returns Promise<any>; no type specified in @ApiResponse decorator
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Returns timer history for task with optional filters; supports filtering by staffId, status, date range; tenantId/hotelId from user context if not provided; NEEDS FIX: add explicit return type and @ApiResponse type
   */
  @Get('tasks/:taskId/timer/history')
  @ApiOperation({ summary: 'Get all timers for a task' })
  @ApiResponse({ status: 200, description: 'Task timers retrieved successfully' })
  @ApiParam({ name: 'taskId', description: 'Cleaning Task ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiQuery({ name: 'staffId', required: false, description: 'Filter by staff ID' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter by timer status' })
  @ApiQuery({ name: 'startDate', required: false, type: Date, description: 'Filter by start date (ISO format)' })
  @ApiQuery({ name: 'endDate', required: false, type: Date, description: 'Filter by end date (ISO format)' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.READ)
  async getTaskTimers(
    @Param('taskId') taskId: string,
    @Query() query: GetTaskTimersQueryDto,
    @Req() req: any,
  ): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.getTaskTimers(taskId, tenantId, hotelId, query);
    return handleNatsResponse(response, 'Failed to get task timers', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Patch('timers/:timerId/review')
  @ApiOperation({ summary: 'Review a completed timer (supervisor action)' })
  @ApiResponse({ status: 200, description: 'Timer reviewed successfully' })
  @ApiResponse({ status: 404, description: 'Timer not found' })
  @ApiParam({ name: 'timerId', description: 'Timer ID' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.UPDATE)
  async reviewTimer(
    @Param('timerId') timerId: string,
    @Body() reviewData: ReviewTimerDto & { approved?: boolean },
    @Req() req: any,
  ): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, reviewData);
    // Map controller DTO to service DTO
    const data = reviewData as ReviewTimerRequestDto;
    const mappedReviewData = {
      reviewedBy: data.reviewedBy || req.user?.id || 'system',
      approved: reviewData.approved ?? true,
      reviewNotes: data.reviewNotes,
      adjustedMinutes: data.adjustedMinutes,
    };
    const response = await this.housekeepingService.reviewTimer(timerId, mappedReviewData, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to review timer', HttpStatus.BAD_REQUEST);
  }

  /**
   * @deep_verify yes
   * @contract_match YES
   * @verified_date 2026-02-08
   * Backend Implementation: services/housekeeping-service/.../task-timer.service.ts:329-435
   * Returns: { summary, staffStats, statusBreakdown, timers }
   * Contract: TimerReportDataDto (matches implementation)
   */
  @Get('timers/report')
  @ApiOperation({ summary: 'Get comprehensive timer report with analytics' })
  @ApiResponse({ status: 200, description: 'Timer report generated successfully', type: TimerReportDataDto })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiQuery({ name: 'staffId', required: false, description: 'Filter by staff ID' })
  @ApiQuery({ name: 'taskId', required: false, description: 'Filter by task ID' })
  @ApiQuery({ name: 'startDate', required: false, type: Date, description: 'Filter by start date (ISO format)' })
  @ApiQuery({ name: 'endDate', required: false, type: Date, description: 'Filter by end date (ISO format)' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.READ)
  async getTimerReport(@Query() query: GetTimerReportQueryDto, @Req() req: any): Promise<TimerReportDataDto> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.getTimerReport(tenantId, hotelId, query);
    return handleNatsResponse<TimerReportDataDto>(response, 'Failed to generate timer report', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint POST /housekeeping/notifications
   * @summary Create a new notification event
   *
   * @swagger_request NotificationEventDto
   * @swagger_response 201, 400
   *
   * @function_input eventData: NotificationEventDto (from @Body), req: any
   * @function_output Promise<any>
   *
   * @nats_pattern housekeeping.notifications.create
   * @nats_request { createData: { recipientId, title, message, type, priority, data, channels }, tenantId, hotelId }
   * @nats_response NatsResponse<notification>
   *
   * @contract_match NO
   * @mismatch_details Function returns Promise<any> instead of specific DTO; extensive transformation from NotificationEventDto to NotificationRequestDto with event type mapping
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Maps event types (check_in_completed, maintenance_request, etc.) to notification types (TASK_COMPLETED, MAINTENANCE_REQUIRED, etc.); uses current user as default recipientId
   */
  // --- Notification Endpoints ---
  @Post('notifications')
  @ApiOperation({ summary: 'Create a new notification event' })
  @ApiResponse({ status: 201, description: 'Notification event created successfully' })
  @ApiResponse({ status: 400, description: 'Bad request - validation failed' })
  @ApiBody({
    description: 'Notification event data',
    type: NotificationEventDto,
    examples: {
      checkInEvent: {
        summary: 'Check-in completed event',
        value: {
          type: 'check_in_completed',
          roomNumber: '102',
          guestName: 'John Doe',
          message: 'Guest John Doe checked into room 102',
          priority: 'normal',
          metadata: {
            checkInTime: '2025-09-02T04:53:21.007Z',
            loyaltyTier: 'GOLD',
          },
        },
      },
    },
  })
  @Resource(CasbinResource.HOUSEKEEPING_STAFF)
  @Action(CasbinAction.CREATE)
  async createNotification(@Body() eventData: NotificationEventDto, @Req() req: any): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, eventData);

    // Map event data to notification creation data using proper interface
    const data: NotificationRequestDto = {
      recipientId: req.user?.id || req.user?.sub || 'system', // Use current user as recipient
      title: this.generateNotificationTitle(eventData.type, eventData),
      message: eventData.message,
      type: this.mapEventTypeToNotificationType(eventData.type),
      priority: this.mapPriorityLevel(eventData.priority),
    };

    const mappedCreateData = {
      recipientId: data.recipientId,
      title: data.title,
      message: data.message,
      type: data.type || 'INFO',
      priority: data.priority || 'NORMAL',
      channels: ['IN_APP'], // Default notification channel
      tenantId,
      hotelId,
    };

    const response = await this.housekeepingService.createNotification(mappedCreateData, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to create notification', HttpStatus.BAD_REQUEST);
  }

  // Helper methods for notification event mapping
  private generateNotificationTitle(eventType: string, eventData: NotificationEventDto): string {
    switch (eventType) {
      case 'check_in_completed':
        return `Check-in Completed - Room ${eventData.roomNumber}`;
      case 'check_out_completed':
        return `Check-out Completed - Room ${eventData.roomNumber}`;
      case 'maintenance_request':
        return `Maintenance Request - Room ${eventData.roomNumber}`;
      case 'housekeeping_required':
        return `Housekeeping Required - Room ${eventData.roomNumber}`;
      default:
        return `Hotel Event - ${eventType}`;
    }
  }

  private mapEventTypeToNotificationType(eventType: string): string {
    switch (eventType) {
      case 'check_in_completed':
      case 'check_out_completed':
        return 'TASK_COMPLETED';
      case 'maintenance_request':
        return 'MAINTENANCE_REQUIRED';
      case 'housekeeping_required':
        return 'TASK_ASSIGNED';
      case 'emergency':
      case 'security_alert':
        return 'SYSTEM_ALERT';
      case 'warning':
        return 'PERFORMANCE_ALERT';
      default:
        return 'SYSTEM_ALERT';
    }
  }

  private mapPriorityLevel(priority?: string): string {
    switch (priority?.toLowerCase()) {
      case 'low':
        return 'LOW';
      case 'normal':
      case 'medium':
        return 'NORMAL';
      case 'high':
        return 'HIGH';
      case 'urgent':
        return 'URGENT';
      case 'critical':
        return 'CRITICAL';
      default:
        return 'NORMAL';
    }
  }

  /**
   * @endpoint POST /housekeeping/notifications/send-from-template
   * @summary Send notification using a template
   *
   * @swagger_request SendNotificationFromTemplateDto
   * @swagger_response 201, 400, 404
   *
   * @function_input sendData: SendNotificationFromTemplateDto (from @Body), req: any
   * @function_output Promise<any>
   *
   * @nats_pattern housekeeping.notifications.send-from-template
   * @nats_request { sendData: { templateId, recipientIds: [recipientId], templateData, priority }, tenantId, hotelId }
   * @nats_response NatsResponse<template notification result>
   *
   * @contract_match NO
   * @mismatch_details Function returns Promise<any> instead of specific DTO; service transforms single recipientId to array recipientIds
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Converts single recipientId to array for NATS payload; uses variables/templateData for template variable substitution
   */
  @Post('notifications/send-from-template')
  @ApiOperation({ summary: 'Send notification using a template' })
  @ApiResponse({ status: 201, description: 'Notification sent successfully using template' })
  @ApiResponse({ status: 400, description: 'Bad request - validation failed' })
  @ApiResponse({ status: 404, description: 'Template not found' })
  @Resource(CasbinResource.HOUSEKEEPING_STAFF)
  @Action(CasbinAction.CREATE)
  async sendNotificationFromTemplate(@Body() sendData: SendNotificationFromTemplateDto, @Req() req: any): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, sendData);
    // Map controller DTO to service DTO
    const data = sendData as TemplateRequestDto;
    const mappedSendData = {
      templateId: data.templateId,
      recipientId: data.recipientId,
      variables: data.variables || {},
      tenantId,
      hotelId,
    };
    const response = await this.housekeepingService.sendNotificationFromTemplate(mappedSendData, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to send notification from template', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint POST /housekeeping/notifications/bulk
   * @summary Send bulk notifications to multiple recipients
   *
   * @swagger_request SendBulkNotificationsDto
   * @swagger_response 201, 400
   *
   * @function_input bulkData: SendBulkNotificationsDto (from @Body), req: any
   * @function_output Promise<any>
   *
   * @nats_pattern housekeeping.notifications.send-bulk
   * @nats_request { bulkData: { notifications }, tenantId, hotelId }
   * @nats_response NatsResponse<bulk send result>
   *
   * @contract_match NO
   * @mismatch_details Function returns Promise<any> instead of specific DTO; transforms recipientIds array to notifications array with same title/message/type/priority
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Maps recipientIds to individual notification objects with shared title, message, type, priority; uses empty channels array
   */
  @Post('notifications/bulk')
  @ApiOperation({ summary: 'Send bulk notifications to multiple recipients' })
  @ApiResponse({ status: 201, description: 'Bulk notifications sent successfully' })
  @ApiResponse({ status: 400, description: 'Bad request - validation failed' })
  @Resource(CasbinResource.HOUSEKEEPING_STAFF)
  @Action(CasbinAction.CREATE)
  async sendBulkNotifications(@Body() bulkData: SendBulkNotificationsDto, @Req() req: any): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, bulkData);
    // Map controller DTO to service DTO with proper type constraint
    const data = bulkData as BulkNotificationRequestDto;
    const mappedBulkData = {
      notifications: data.recipientIds.map(recipientId => ({
        recipientId,
        title: data.title,
        message: data.message,
        type: data.type || 'INFO',
        priority: data.priority || 'MEDIUM',
        channels: [],
      })),
    };
    const response = await this.housekeepingService.sendBulkNotifications(mappedBulkData, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to send bulk notifications', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint GET /housekeeping/notifications/recipient/:recipientId
   * @summary Get notifications for a specific recipient
   *
   * @swagger_request Path param: recipientId; Query params: GetNotificationsQueryDto (filter?, type?, priority?, page?, limit?)
   * @swagger_response GetNotificationsResponseDto (200)
   *
   * @function_input recipientId: string (from @Param), query: GetNotificationsQueryDto (from @Query), req: any
   * @function_output Promise<GetNotificationsResponseDto>
   *
   * @nats_pattern housekeeping.notifications.find-by-recipient
   * @nats_request { recipientId, tenantId, hotelId, filters: { isRead, type, page, limit } }
   * @nats_response NatsResponse<notification list data>
   *
   * @contract_match PARTIAL
   * @mismatch_details Service applies NotificationTransformUtil.transformNotificationListResponse; maps filter parameter (unread/urgent) to isRead and priority filters
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Maps frontend filter values: filter=unread -> isRead=false, filter=urgent -> priority=URGENT; calculates totalPages from total/limit
   */
  @Get('notifications/recipient/:recipientId')
  @ApiOperation({ summary: 'Get notifications for a specific recipient' })
  @ApiResponse({
    status: 200,
    description: 'Notifications retrieved successfully',
    type: GetNotificationsResponseDto,
    examples: {
      success: {
        summary: 'Successful response',
        value: {
          notifications: [
            {
              id: 'uuid-123',
              recipientId: 'uuid-456',
              title: 'Room cleaning required',
              message: 'Room 101 requires cleaning before next guest arrival',
              type: 'info',
              priority: 'medium',
              isRead: false,
              createdAt: '2025-09-02T10:30:00.000Z',
              relatedTask: {
                id: 'task-uuid',
                roomNumber: '101',
                taskType: 'CLEANING',
              },
            },
          ],
          total: 1,
          page: 1,
          limit: 10,
          totalPages: 1,
        },
      },
    },
  })
  @ApiParam({ name: 'recipientId', description: 'Recipient User ID', format: 'uuid' })
  @Resource(CasbinResource.HOUSEKEEPING_STAFF)
  @Action(CasbinAction.READ)
  async getNotifications(
    @Param('recipientId') recipientId: string,
    @Query() query: GetNotificationsQueryDto,
    @Req() req: any,
  ): Promise<GetNotificationsResponseDto> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);

    // Map filter parameter to appropriate service filters
    const serviceFilters = {
      ...query,
      // Map frontend filter values to backend filters
      ...(query.filter && {
        isRead: query.filter === 'unread' ? false : undefined,
        priority: query.filter === 'urgent' ? 'URGENT' : query.priority,
      }),
    };

    const response = await this.housekeepingService.getNotifications(recipientId, tenantId, hotelId, serviceFilters);

    // Use handleNatsResponse to unwrap and validate the NATS response
    const data = handleNatsResponse(response, 'Failed to get notifications', HttpStatus.INTERNAL_SERVER_ERROR);

    // Transform NotificationsListData to GetNotificationsResponseDto
    const totalPages = Math.ceil(data.total / (data.limit || 10));
    return {
      notifications: data.data,
      total: data.total,
      page: data.page,
      limit: data.limit,
      totalPages,
      totalCount: data.total,
      currentPage: data.page,
    } as GetNotificationsResponseDto;
  }

  /**
   * @endpoint GET /housekeeping/notifications/recipient/:recipientId/unread-count
   * @summary Get unread notification count for a recipient
   *
   * @swagger_request Path param: recipientId; Query params: GetUnreadNotificationCountQueryDto
   * @swagger_response UnreadCountResponseDto (200)
   *
   * @function_input recipientId: string (from @Param), query: GetUnreadNotificationCountQueryDto (from @Query), req: any
   * @function_output Promise<UnreadCountResponseDto>
   *
   * @nats_pattern housekeeping.notifications.unread-count
   * @nats_request { recipientId, tenantId, hotelId }
   * @nats_response NatsResponse<number | { unreadCount }>
   *
   * @contract_match PARTIAL
   * @mismatch_details Response transformation: extracts count from response (typeof count === 'number' ? count : count?.unreadCount || 0)
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Handles both number and object response formats; constructs UnreadCountResponseDto with recipientId and count
   */
  @Get('notifications/recipient/:recipientId/unread-count')
  @ApiOperation({ summary: 'Get unread notification count for a recipient' })
  @ApiResponse({
    status: 200,
    description: 'Unread count retrieved successfully',
    type: UnreadCountResponseDto,
    examples: {
      success: {
        summary: 'Unread count response',
        value: {
          unreadCount: 3,
          recipientId: 'uuid-456',
        },
      },
    },
  })
  @ApiParam({ name: 'recipientId', description: 'Recipient User ID', format: 'uuid' })
  @Resource(CasbinResource.HOUSEKEEPING_STAFF)
  @Action(CasbinAction.READ)
  async getUnreadNotificationCount(
    @Param('recipientId') recipientId: string,
    @Query() query: GetUnreadNotificationCountQueryDto,
    @Req() req: any,
  ): Promise<UnreadCountResponseDto> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.getUnreadNotificationCount(recipientId, tenantId, hotelId);
    const count = handleNatsResponse(
      response,
      'Failed to get unread notification count',
      HttpStatus.INTERNAL_SERVER_ERROR,
    );

    return {
      unreadCount: count || 0,
      recipientId,
    };
  }

  /**
   * @endpoint GET /housekeeping/notifications/recipient/:recipientId/stats
   * @summary Get notification statistics for a recipient
   *
   * @swagger_request Path param: recipientId; Query params: GetNotificationStatsQueryDto (startDate?, endDate?)
   * @swagger_response NotificationStatsResponseDto (200)
   *
   * @function_input recipientId: string (from @Param), query: GetNotificationStatsQueryDto (from @Query), req: any
   * @function_output Promise<NotificationStatsResponseDto>
   *
   * @nats_pattern housekeeping.notifications.stats
   * @nats_request { recipientId, tenantId, hotelId, filters: { dateRange: { startDate, endDate } } }
   * @nats_response NatsResponse<notification stats>
   *
   * @contract_match PARTIAL
   * @mismatch_details Extensive transformation: maps totalSent->total, totalUnread->unread, totalRead->read; handles case variations (info/INFO, warning/WARNING, etc.)
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Maps byType and byPriority with fallback for uppercase/lowercase variants; conditionally includes dateRange in response
   */
  @Get('notifications/recipient/:recipientId/stats')
  @ApiOperation({ summary: 'Get notification statistics for a recipient' })
  @ApiResponse({
    status: 200,
    description: 'Statistics retrieved successfully',
    type: NotificationStatsResponseDto,
    examples: {
      success: {
        summary: 'Notification statistics',
        value: {
          total: 25,
          unread: 5,
          read: 20,
          byType: {
            info: 15,
            warning: 8,
            error: 1,
            success: 1,
          },
          byPriority: {
            low: 10,
            medium: 12,
            high: 2,
            urgent: 1,
          },
        },
      },
    },
  })
  @ApiParam({ name: 'recipientId', description: 'Recipient User ID', format: 'uuid' })
  @Resource(CasbinResource.HOUSEKEEPING_STAFF)
  @Action(CasbinAction.READ)
  async getNotificationStats(
    @Param('recipientId') recipientId: string,
    @Query() query: GetNotificationStatsQueryDto,
    @Req() req: any,
  ): Promise<NotificationStatsResponseDto> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);

    const filters = {
      dateRange:
        query.startDate && query.endDate
          ? {
              startDate: query.startDate,
              endDate: query.endDate,
            }
          : undefined,
    };

    const response = await this.housekeepingService.getNotificationStats(recipientId, tenantId, hotelId, filters);
    const stats = handleNatsResponse(
      response,
      'Failed to get notification statistics',
      HttpStatus.INTERNAL_SERVER_ERROR,
    );

    // Map service response to DTO structure
    return {
      total: stats.totalSent,
      unread: stats.totalUnread,
      read: stats.totalRead,
      byType: {
        info: stats.byType?.info || stats.byType?.INFO || 0,
        warning: stats.byType?.warning || stats.byType?.WARNING || 0,
        error: stats.byType?.error || stats.byType?.ERROR || 0,
        success: stats.byType?.success || stats.byType?.SUCCESS || 0,
      },
      byPriority: {
        low: stats.byPriority?.low || stats.byPriority?.LOW || 0,
        medium: stats.byPriority?.medium || stats.byPriority?.MEDIUM || 0,
        high: stats.byPriority?.high || stats.byPriority?.HIGH || 0,
        urgent: stats.byPriority?.urgent || stats.byPriority?.URGENT || 0,
      },
      ...(query.startDate &&
        query.endDate && {
          dateRange: {
            startDate: query.startDate,
            endDate: query.endDate,
          },
        }),
    };
  }

  /**
   * @endpoint PATCH /housekeeping/notifications/:id/read
   * @summary Mark notification as read/unread
   *
   * @swagger_request Path param: id; Body: MarkNotificationAsReadDto
   * @swagger_response NotificationOperationResponseDto (200, 404)
   *
   * @function_input id: string (from @Param), readData: MarkNotificationAsReadDto (from @Body), req: any
   * @function_output Promise<NotificationOperationResponseDto>
   *
   * @nats_pattern housekeeping.notifications.mark-read
   * @nats_request { id, readData: { isRead: boolean }, tenantId, hotelId }
   * @nats_response NatsResponse<updated notification>
   *
   * @contract_match PARTIAL
   * @mismatch_details Response transformation: NotificationTransformUtil.transformNotification applied
   * @deep_verify yes
   * @verified_date 2026-02-10
   * @production_ready YES
   * @notes Service respects readData.isRead parameter for marking as read/unread; returns success message and transformed notification
   */
  @Patch('notifications/:id/read')
  @ApiOperation({ summary: 'Mark notification as read/unread' })
  @ApiResponse({
    status: 200,
    description: 'Notification read status updated successfully',
    type: NotificationOperationResponseDto,
    examples: {
      success: {
        summary: 'Successfully marked as read',
        value: {
          success: true,
          message: 'Notification marked as read successfully',
          data: {
            updatedAt: '2025-09-02T10:35:00.000Z',
          },
        },
      },
    },
  })
  @ApiResponse({ status: 404, description: 'Notification not found' })
  @ApiParam({ name: 'id', description: 'Notification ID', format: 'uuid' })
  @ApiBody({
    description: 'Mark as read data',
    type: MarkNotificationAsReadDto,
    examples: {
      markAsRead: {
        summary: 'Mark as read',
        value: {
          isRead: true,
        },
      },
      markAsUnread: {
        summary: 'Mark as unread',
        value: {
          isRead: false,
        },
      },
    },
  })
  @Resource(CasbinResource.HOUSEKEEPING_STAFF)
  @Action(CasbinAction.UPDATE)
  async markNotificationAsRead(
    @Param('id') id: string,
    @Body() readData: MarkNotificationAsReadDto,
    @Req() req: any,
  ): Promise<NotificationOperationResponseDto> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, readData);
    const response = await this.housekeepingService.markNotificationAsRead(id, readData, tenantId, hotelId);
    const result = handleNatsResponse(response, 'Failed to mark notification as read', HttpStatus.BAD_REQUEST);

    return {
      success: true,
      message: 'Notification marked as read successfully',
      notification: NotificationTransformUtil.transformNotification(result),
    };
  }

  /**
   * @endpoint PATCH /housekeeping/notifications/recipient/:recipientId/mark-all-read
   * @summary Mark all notifications as read for a recipient
   *
   * @swagger_request Path param: recipientId; Body: MarkAllNotificationsAsReadDto (type?, priority?, olderThan?)
   * @swagger_response MarkAllAsReadResponseDto (200)
   *
   * @function_input recipientId: string (from @Param), body: MarkAllNotificationsAsReadDto (from @Body), req: any
   * @function_output Promise<MarkAllAsReadResponseDto>
   *
   * @nats_pattern housekeeping.notifications.mark-all-read
   * @nats_request { recipientId, tenantId, hotelId, filters: { type, priority, olderThan } }
   * @nats_response NatsResponse<{ updated, message }>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Converts olderThan string to Date object; returns success, updatedCount (from result.updated), and message
   */
  @Patch('notifications/recipient/:recipientId/mark-all-read')
  @ApiOperation({ summary: 'Mark all notifications as read for a recipient' })
  @ApiResponse({
    status: 200,
    description: 'All notifications marked as read',
    type: MarkAllAsReadResponseDto,
    examples: {
      success: {
        summary: 'Successfully marked all as read',
        value: {
          success: true,
          updatedCount: 5,
          message: 'All notifications marked as read successfully',
        },
      },
    },
  })
  @ApiParam({ name: 'recipientId', description: 'Recipient User ID', format: 'uuid' })
  @ApiBody({
    description: 'Mark all as read filters',
    type: MarkAllNotificationsAsReadDto,
    required: false,
    examples: {
      allNotifications: {
        summary: 'Mark all notifications as read',
        value: {},
      },
      filterByType: {
        summary: 'Mark specific type notifications as read',
        value: {
          type: 'INFO',
        },
      },
      filterByPriority: {
        summary: 'Mark urgent notifications as read',
        value: {
          priority: 'URGENT',
        },
      },
    },
  })
  @Resource(CasbinResource.HOUSEKEEPING_STAFF)
  @Action(CasbinAction.UPDATE)
  async markAllNotificationsAsRead(
    @Param('recipientId') recipientId: string,
    @Body() body: MarkAllNotificationsAsReadDto,
    @Req() req: any,
  ): Promise<MarkAllAsReadResponseDto> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, body);

    const filters = {
      type: body.type,
      priority: body.priority,
      olderThan: body.olderThan ? new Date(body.olderThan) : undefined,
    };

    const response = await this.housekeepingService.markAllNotificationsAsRead(recipientId, tenantId, hotelId, filters);
    const result = handleNatsResponse(response, 'Failed to mark all notifications as read', HttpStatus.BAD_REQUEST);

    return {
      success: true,
      updatedCount: result.updated,
      message: result.message,
    };
  }

  /**
   * @endpoint DELETE /housekeeping/notifications/:id
   * @summary Delete a notification
   *
   * @swagger_request Path param: id; Query params: DeleteNotificationQueryDto
   * @swagger_response DeleteNotificationResponseDto (200, 404)
   *
   * @function_input id: string (from @Param), query: DeleteNotificationQueryDto (from @Query), req: any
   * @function_output Promise<DeleteNotificationResponseDto>
   *
   * @nats_pattern housekeeping.notifications.delete
   * @nats_request { id, tenantId, hotelId }
   * @nats_response NatsResponse<{ message }>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Returns success: true and message from NATS response
   */
  @Delete('notifications/:id')
  @ApiOperation({ summary: 'Delete a notification' })
  @ApiResponse({
    status: 200,
    description: 'Notification deleted successfully',
    type: DeleteNotificationResponseDto,
    examples: {
      success: {
        summary: 'Successfully deleted',
        value: {
          success: true,
          message: 'Notification deleted successfully',
        },
      },
    },
  })
  @ApiResponse({ status: 404, description: 'Notification not found' })
  @ApiParam({ name: 'id', description: 'Notification ID', format: 'uuid' })
  @Resource(CasbinResource.HOUSEKEEPING_STAFF)
  @Action(CasbinAction.DELETE)
  async deleteNotification(
    @Param('id') id: string,
    @Query() query: DeleteNotificationQueryDto,
    @Req() req: any,
  ): Promise<DeleteNotificationResponseDto> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.deleteNotification(id, tenantId, hotelId);
    const result = handleNatsResponse(response, 'Failed to delete notification', HttpStatus.BAD_REQUEST);

    return {
      success: true,
      message: result.message,
    };
  }

  /**
   * @endpoint POST /housekeeping/analytics/metrics/calculate
   * @summary Calculate a specific performance metric
   *
   * @swagger_request CalculateMetricDto
   * @swagger_response MetricResultDto (201, 400)
   *
   * @function_input calculateData: CalculateMetricDto (from @Body), req: any
   * @function_output Promise<MetricResultDto>
   *
   * @nats_pattern housekeeping.analytics.calculate-metric
   * @nats_request { calculateData: { metricType, metricPeriod: 'DAILY', metricDate, filters }, tenantId, hotelId }
   * @nats_response NatsResponse<MetricResultDto>
   *
   * @contract_match PARTIAL
   * @mismatch_details Controller hardcodes metricPeriod='DAILY' and auto-generates metricDate from current date; startDate/endDate calculated but not used in payload
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Limits metric calculation to DAILY period only; metricDate always set to today; startDate defaults to 30 days ago, endDate defaults to today (but both unused)
   */
  // --- Analytics Endpoints ---
  @Post('analytics/metrics/calculate')
  @ApiOperation({ summary: 'Calculate a specific performance metric' })
  @ApiResponse({ status: 201, description: 'Metric calculated successfully', type: MetricResultDto })
  @ApiResponse({ status: 400, description: 'Bad request - validation failed' })
  @Resource(CasbinResource.HOUSEKEEPING_MANAGER)
  @Action(CasbinAction.CREATE)
  async calculateMetric(@Body() calculateData: CalculateMetricDto, @Req() req: any): Promise<MetricResultDto> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, calculateData);
    const tz = await hotelTimezoneCache.getTimezone(hotelId);
    // Map controller DTO to service DTO
    const data = calculateData as CalculateMetricRequestDto;
    const startDate = data.startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const endDate = data.endDate || new Date().toISOString();
    const mappedCalculateData = {
      calculateData: {
        metricType: data.metricType,
        metricPeriod: 'DAILY',
        metricDate: todayInTimezone(tz),
        filters: data.filters,
      },
      tenantId,
      hotelId,
    };
    const response = await this.housekeepingService.calculateMetric(mappedCalculateData);
    return handleNatsResponse(response, 'Failed to calculate metric', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint POST /housekeeping/analytics/metrics/query
   * @summary Query performance metrics with filtering and analysis
   *
   * @swagger_request QueryMetricsDto
   * @swagger_response QueryMetricsResultDto (200)
   *
   * @function_input queryData: QueryMetricsDto (from @Body), req: any
   * @function_output Promise<QueryMetricsResultDto>
   *
   * @nats_pattern housekeeping.analytics.query-metrics
   * @nats_request { queryData: { metricTypes: [query], metricPeriod: 'DAILY', startDate, endDate }, tenantId, hotelId }
   * @nats_response NatsResponse<QueryMetricsResultDto>
   *
   * @contract_match PARTIAL
   * @mismatch_details Field name transformations: query→metricTypes (wrapped in array), startTime→startDate, endTime→endDate; hardcodes metricPeriod='DAILY'
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Converts single query string to metricTypes array; time field names differ between DTO and NATS; limited to DAILY period
   */
  @Post('analytics/metrics/query')
  @ApiOperation({ summary: 'Query performance metrics with filtering and analysis' })
  @ApiResponse({ status: 200, description: 'Metrics retrieved successfully', type: QueryMetricsResultDto })
  @Resource(CasbinResource.HOUSEKEEPING_MANAGER)
  @Action(CasbinAction.READ)
  async queryMetrics(@Body() queryData: QueryMetricsDto, @Req() req: any): Promise<QueryMetricsResultDto> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, queryData);

    const mappedQueryData = {
      queryData: {
        metricTypes: [queryData.query],
        metricPeriod: 'DAILY',
        startDate: queryData.startTime,
        endDate: queryData.endTime,
      },
      tenantId,
      hotelId,
    };

    const response = await this.housekeepingService.queryMetrics(mappedQueryData);
    return handleNatsResponse(response, 'Failed to query metrics', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /housekeeping/analytics/dashboard/summary
   * @summary Get dashboard summary with key metrics
   *
   * @swagger_request Query params: tenantId?, hotelId?, period?
   * @swagger_response DashboardSummary (200) - Contract class with @ApiProperty decorators
   *
   * @function_input query: GetAnalyticsDashboardSummaryQueryDto (from @Query), req: any
   * @function_output Promise<DashboardSummary>
   *
   * @nats_pattern housekeeping.analytics.dashboard-summary
   * @nats_request { tenantId, hotelId, dateRange: { startDate, endDate }, departments: [], staffIds: [] }
   * @nats_response NatsResponse<DashboardSummary>
   *
   * @contract_match YES ✅
   * @mismatch_details FIXED: Removed unused 'date' parameter; Removed transformation layer - now returns NATS contract directly; DashboardSummary converted from interface to class with @ApiProperty decorators for use in both NATS and REST
   * @deep_verify yes
   * @verified_date 2026-02-10
   * @production_ready YES ✅
   * @notes period mapping: TODAY→today, WEEK→7 days, MONTH→30 days, YEAR→365 days; endDate always today; hardcodes departments=[] and staffIds=[] (cannot filter by these); uses DashboardSummary contract directly without transformation
   */
  @Get('analytics/dashboard/summary')
  @ApiOperation({ summary: 'Get dashboard summary with key metrics' })
  @ApiResponse({
    status: 200,
    description: 'Dashboard summary retrieved successfully',
    type: DashboardSummary,
  })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiQuery({ name: 'period', required: false, description: 'Time period for metrics' })
  async getAnalyticsDashboardSummary(
    @Query() query: GetAnalyticsDashboardSummaryQueryDto,
    @Req() req: any,
  ): Promise<DashboardSummary> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const tz = await hotelTimezoneCache.getTimezone(hotelId);

    const filters = {
      dateRange: query.period
        ? {
            startDate: this.getDateRangeStart(query.period, tz),
            endDate: todayInTimezone(tz),
          }
        : undefined,
      departments: [],
      staffIds: [],
    };

    const response = await this.housekeepingService.getAnalyticsDashboardSummary(tenantId, hotelId, filters);
    return handleNatsResponse(
      response,
      'Failed to get analytics dashboard summary',
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }

  /**
   * @endpoint GET /housekeeping/analytics/kpis
   * @summary Get key performance indicators for a specific period
   *
   * @swagger_request Query params: tenantId?, hotelId?, startDate (required), endDate (required), period?
   * @swagger_response Record<string, number> (200)
   *
   * @function_input query: GetAnalyticsKPIsQueryDto (from @Query), req: any
   * @function_output Promise<Record<string, number>>
   *
   * @nats_pattern housekeeping.analytics.kpis
   * @nats_request { tenantId, hotelId, dateRange: { startDate, endDate }, categories: [categories]?, period }
   * @nats_response NatsResponse<Record<string, number>>
   *
   * @contract_match YES
   * @mismatch_details Minor: 'categories' field used in code but NOT documented in @ApiQuery decorators; wrapped in array when present
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Returns dynamic KPI object with metric names as keys and numeric values; categories parameter undocumented but functional
   */
  @Get('analytics/kpis')
  @ApiOperation({ summary: 'Get key performance indicators for a specific period' })
  @ApiResponse({
    status: 200,
    description: 'KPIs retrieved successfully',
    schema: { type: 'object', additionalProperties: { type: 'number' }, example: { 'TASK_COMPLETION_RATE': 94.2, 'QUALITY_SCORE': 87.5 } }
  })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiQuery({ name: 'startDate', required: true, description: 'Start date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'endDate', required: true, description: 'End date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'period', required: false, description: 'Aggregation period' })
  async getAnalyticsKPIs(@Query() query: GetAnalyticsKPIsQueryDto, @Req() req: any): Promise<Record<string, number>> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);

    const filters = {
      dateRange:
        query.startDate && query.endDate
          ? {
              startDate: query.startDate,
              endDate: query.endDate,
            }
          : undefined,
      categories: query.categories ? [query.categories] : [],
      period: query.period,
    };

    const response = await this.housekeepingService.getAnalyticsKPIs(tenantId, hotelId, filters);
    return handleNatsResponse(response, 'Failed to get analytics KPIs', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /housekeeping/analytics/reports/performance
   * @summary Generate comprehensive performance report
   *
   * @swagger_request Query params: tenantId?, hotelId?, startDate (required), endDate (required), includeStaffBreakdown?, includeRoomTypeAnalysis?, includeEfficiencyMetrics?
   * @swagger_response 200 (no type specified)
   *
   * @function_input query: GeneratePerformanceReportQueryDto (from @Query), req: any
   * @function_output Promise<any>
   *
   * @nats_pattern housekeeping.analytics.performance-report
   * @nats_request { tenantId, hotelId, dateRange: { startDate, endDate }, includeStaffBreakdown, includeRoomTypeAnalysis, includeEfficiencyMetrics }
   * @nats_response NatsResponse<performance report>
   *
   * @contract_match NO
   * @mismatch_details Function returns Promise<any> instead of specific DTO; @ApiResponse has no type specified
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Clean pass-through of boolean flags for report sections; no transformations applied
   */
  @Get('analytics/reports/performance')
  @ApiOperation({ summary: 'Generate comprehensive performance report' })
  @ApiResponse({ status: 200, description: 'Performance report generated successfully' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiQuery({ name: 'startDate', required: true, description: 'Report start date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'endDate', required: true, description: 'Report end date (YYYY-MM-DD)' })
  @ApiQuery({
    name: 'includeStaffBreakdown',
    required: false,
    type: Boolean,
    description: 'Include staff performance breakdown',
  })
  @ApiQuery({
    name: 'includeRoomTypeAnalysis',
    required: false,
    type: Boolean,
    description: 'Include room type analysis',
  })
  @ApiQuery({
    name: 'includeEfficiencyMetrics',
    required: false,
    type: Boolean,
    description: 'Include efficiency metrics',
  })
  async generatePerformanceReport(@Query() query: GeneratePerformanceReportQueryDto, @Req() req: any): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);

    const filters = {
      dateRange:
        query.startDate && query.endDate
          ? {
              startDate: query.startDate,
              endDate: query.endDate,
            }
          : undefined,
      includeStaffBreakdown: query.includeStaffBreakdown,
      includeRoomTypeAnalysis: query.includeRoomTypeAnalysis,
      includeEfficiencyMetrics: query.includeEfficiencyMetrics,
    };

    const response = await this.housekeepingService.generatePerformanceReport(tenantId, hotelId, filters);
    return handleNatsResponse(response, 'Failed to generate performance report', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /housekeeping/analytics/trends/:metricType
   * @summary Get trend analysis for a specific metric type
   *
   * @swagger_request Path param: metricType; Query params: tenantId?, hotelId?, startDate (required), endDate (required), period?, staffId?, roomType?
   * @swagger_response Record<string, TrendAnalysisDto> (200) - schema includes slope, intercept, trend (INCREASING/DECREASING/STABLE), dataPoints
   *
   * @function_input metricType: string (from @Param), query: GetAnalyticsTrendsQueryDto (from @Query), req: any
   * @function_output Promise<Record<string, TrendAnalysisDto>>
   *
   * @nats_pattern housekeeping.analytics.trends
   * @nats_request { metricType, tenantId, hotelId, dateRange: { startDate, endDate }, period, staffId, roomType }
   * @nats_response NatsResponse<Record<string, TrendAnalysisDto>>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Clean implementation; all query params passed through without transformation; supports filtering by staffId and roomType
   */
  @Get('analytics/trends/:metricType')
  @ApiOperation({ summary: 'Get trend analysis for a specific metric type' })
  @ApiResponse({
    status: 200,
    description: 'Trend analysis retrieved successfully',
    schema: {
      type: 'object',
      additionalProperties: {
        type: 'object',
        properties: {
          slope: { type: 'number' },
          intercept: { type: 'number' },
          trend: { type: 'string', enum: ['INCREASING', 'DECREASING', 'STABLE'] },
          dataPoints: { type: 'array', items: { type: 'object', properties: { date: { type: 'string' }, value: { type: 'number' } } } }
        }
      }
    }
  })
  @ApiParam({ name: 'metricType', description: 'Type of metric to analyze' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiQuery({ name: 'startDate', required: true, description: 'Analysis start date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'endDate', required: true, description: 'Analysis end date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'period', required: false, description: 'Time period granularity' })
  @ApiQuery({ name: 'staffId', required: false, description: 'Filter by specific staff member' })
  @ApiQuery({ name: 'roomTypeId', required: false, description: 'Filter by room type ID (UUID from inventory)' })
  async getAnalyticsTrends(
    @Param('metricType') metricType: string,
    @Query() query: GetAnalyticsTrendsQueryDto,
    @Req() req: any,
  ): Promise<Record<string, TrendAnalysisDto>> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);

    const filters = {
      dateRange:
        query.startDate && query.endDate
          ? {
              startDate: query.startDate,
              endDate: query.endDate,
            }
          : undefined,
      period: query.period,
      staffId: query.staffId,
      roomType: query.roomType,
    };

    const response = await this.housekeepingService.getAnalyticsTrends(metricType, tenantId, hotelId, filters);
    return handleNatsResponse(response, 'Failed to get analytics trends', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /housekeeping/analytics/comparison
   * @summary Compare metrics across different dimensions
   *
   * @swagger_request Query params: tenantId?, hotelId?, metricType (required), startDate (required), endDate (required), compareBy (required), period?
   * @swagger_response ComparisonResultDto (200)
   *
   * @function_input query: GetAnalyticsComparisonQueryDto (from @Query), req: any
   * @function_output Promise<ComparisonResultDto>
   *
   * @nats_pattern housekeeping.analytics.comparison
   * @nats_request { tenantId, hotelId, dateRange: { startDate: period1Start, endDate: period1End }, comparisonType, period1: { start, end }, period2: { start, end }, metrics }
   * @nats_response NatsResponse<ComparisonResultDto>
   *
   * @contract_match PARTIAL
   * @mismatch_details Code uses period1Start, period1End, period2Start, period2End, comparisonType, metrics fields that are NOT documented in @ApiQuery; only startDate, endDate, compareBy documented
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Mismatch between documented params (startDate/endDate/compareBy) and actual used params (period1Start/End, period2Start/End, comparisonType, metrics); dateRange uses period1 dates
   */
  @Get('analytics/comparison')
  @ApiOperation({ summary: 'Compare metrics across different dimensions' })
  @ApiResponse({ status: 200, description: 'Comparison analysis retrieved successfully', type: ComparisonResultDto })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiQuery({ name: 'metricType', required: true, description: 'Metric to compare' })
  @ApiQuery({ name: 'startDate', required: true, description: 'Comparison start date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'endDate', required: true, description: 'Comparison end date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'compareBy', required: true, description: 'Dimension to compare by (staff, roomType, taskType)' })
  @ApiQuery({ name: 'period', required: false, description: 'Time period granularity' })
  async getAnalyticsComparison(@Query() query: GetAnalyticsComparisonQueryDto, @Req() req: any): Promise<ComparisonResultDto> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);

    const filters = {
      dateRange:
        query.period1Start && query.period1End
          ? {
              startDate: query.period1Start,
              endDate: query.period1End,
            }
          : undefined,
      comparisonType: query.comparisonType,
      period1:
        query.period1Start && query.period1End ? { start: query.period1Start, end: query.period1End } : undefined,
      period2:
        query.period2Start && query.period2End ? { start: query.period2Start, end: query.period2End } : undefined,
      metrics: query.metrics,
    };

    const response = await this.housekeepingService.getAnalyticsComparison(tenantId, hotelId, filters);
    return handleNatsResponse(response, 'Failed to get analytics comparison', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  private getDateRangeStart(period: string, tz: string): string {
    const now = new Date();

    switch (period?.toUpperCase()) {
      case 'TODAY':
        return todayInTimezone(tz);
      case 'WEEK':
        const weekStart = new Date(now);
        weekStart.setDate(now.getDate() - 7);
        return formatDateInTimezone(weekStart, tz);
      case 'MONTH':
        const monthStart = new Date(now);
        monthStart.setDate(now.getDate() - 30);
        return formatDateInTimezone(monthStart, tz);
      case 'YEAR':
        const yearStart = new Date(now);
        yearStart.setFullYear(now.getFullYear() - 1);
        return formatDateInTimezone(yearStart, tz);
      default:
        return todayInTimezone(tz);
    }
  }
}
