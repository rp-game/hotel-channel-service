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
} from '@nestjs/common';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { HousekeepingService } from './housekeeping.service';
import { firstValueFrom } from 'rxjs';
import { CreateAmenityDto } from './dtos/create-amenity.dto';
import { UpdateAmenityDto } from './dtos/update-amenity.dto';
import { CreateCleaningTaskDto } from './dtos/create-cleaning-task.dto';
import { UpdateCleaningTaskDto } from './dtos/update-cleaning-task.dto';
import { CreateStaffDto } from './dtos/create-staff.dto';
import { UpdateStaffDto } from './dtos/update-staff.dto';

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
  type?: 'INFO' | 'WARNING' | 'ERROR' | 'SUCCESS';
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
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
  CreateNotificationDto,
  SendNotificationFromTemplateDto,
  SendBulkNotificationsDto,
  CalculateMetricDto,
  QueryMetricsDto,
} from './dto/housekeeping-request.dto';

// Import new Response DTOs
import {
  AmenitiesListResponseDto,
  AmenityResponseDto,
  CleaningTasksListResponseDto,
  CleaningTaskResponseDto,
  CleaningTaskStatsDto,
} from './dto/housekeeping-response.dto';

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
  @Post('amenities')
  @ApiOperation({ summary: 'Create a new amenity definition' })
  @ApiResponse({ status: 201, description: 'Amenity definition created', type: AmenityResponseDto })
  @Resource(CasbinResource.AMENITY_DEFINITION)
  @Action(CasbinAction.CREATE)
  async createAmenity(@Body() createAmenityDto: CreateAmenityDto, @Req() req: any): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, createAmenityDto);
    const response = await this.housekeepingService.createAmenity({ ...createAmenityDto, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to create amenity', HttpStatus.BAD_REQUEST);
  }

  @Get('amenities')
  @ApiOperation({ summary: 'Get all amenity definitions for a hotel' })
  @ApiResponse({ status: 200, description: 'List of amenity definitions', type: AmenitiesListResponseDto })
  @Resource(CasbinResource.AMENITY_DEFINITION)
  @Action(CasbinAction.READ)
  async findAllAmenities(@Query() query: ListAmenitiesQueryDto, @Req() req: any): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.findAllAmenities(tenantId, hotelId, query.category, {
      page: query.page,
      limit: query.limit,
    });
    return handleNatsResponse(response, 'Failed to get amenities', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('amenities/:id')
  @ApiOperation({ summary: 'Get an amenity definition by ID' })
  @ApiParam({ name: 'id', description: 'Amenity Definition ID' })
  @ApiResponse({ status: 200, description: 'Amenity definition details', type: AmenityResponseDto })
  @Resource(CasbinResource.AMENITY_DEFINITION)
  @Action(CasbinAction.READ)
  async findOneAmenity(@Param('id') id: string, @Query() query: GetAmenityQueryDto, @Req() req: any): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.findOneAmenity(id, tenantId, hotelId);
    return handleNatsResponse(response, 'Amenity not found', HttpStatus.NOT_FOUND);
  }

  @Patch('amenities/:id')
  @ApiOperation({ summary: 'Update an amenity definition' })
  @ApiParam({ name: 'id', description: 'Amenity Definition ID' })
  @ApiResponse({ status: 200, description: 'Amenity definition updated', type: AmenityResponseDto })
  @Resource(CasbinResource.AMENITY_DEFINITION)
  @Action(CasbinAction.UPDATE)
  async updateAmenity(
    @Param('id') id: string,
    @Body() updateAmenityDto: UpdateAmenityDto,
    @Query() query: GetAmenityQueryDto,
    @Req() req: any,
  ): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.updateAmenity(id, updateAmenityDto, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to update amenity', HttpStatus.BAD_REQUEST);
  }

  @Delete('amenities/:id')
  @ApiOperation({ summary: 'Delete an amenity definition' })
  @ApiParam({ name: 'id', description: 'Amenity Definition ID' })
  @ApiResponse({ status: 204, description: 'Amenity definition deleted' })
  @Resource(CasbinResource.AMENITY_DEFINITION)
  @Action(CasbinAction.DELETE)
  async removeAmenity(@Param('id') id: string, @Query() query: GetAmenityQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.removeAmenity(id, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to delete amenity', HttpStatus.BAD_REQUEST);
  }

  // --- Cleaning Tasks Endpoints ---
  @Post('cleaning-tasks')
  @ApiOperation({ summary: 'Create a new cleaning task' })
  @ApiResponse({ status: 201, description: 'Cleaning task created', type: CleaningTaskResponseDto })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.CREATE)
  async createCleaningTask(@Body() createCleaningTaskDto: CreateCleaningTaskDto, @Req() req: any): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, createCleaningTaskDto);
    const response = await this.housekeepingService.createCleaningTask({ ...createCleaningTaskDto, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to create cleaning task', HttpStatus.BAD_REQUEST);
  }

  @Get('cleaning-tasks')
  @ApiOperation({ summary: 'Get all cleaning tasks for a hotel' })
  @ApiResponse({ status: 200, description: 'List of cleaning tasks', type: CleaningTasksListResponseDto })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.READ) // Or LIST if you have a separate LIST action
  async findAllCleaningTasks(@Query() query: ListCleaningTasksQueryDto & { taskType?: string }, @Req() req: any): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const { roomId, assignedTo: assignedToId, status, type, priority, startDate, endDate, page, limit, taskType } = query;
    // Support both 'type' (new) and 'taskType' (legacy) parameters
    const finalType = type || taskType;
    const response = await this.housekeepingService.findAllCleaningTasks(tenantId, hotelId, {
      roomId,
      assignedToId,
      status,
      type: finalType,
      priority,
      startDate,
      endDate,
      page,
      limit,
    });
    return handleNatsResponse(response, 'Failed to get cleaning tasks', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('cleaning-tasks/stats')
  @ApiOperation({ summary: 'Get cleaning task statistics' })
  @ApiResponse({ status: 200, description: 'Task statistics', type: CleaningTaskStatsDto })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.READ)
  async getCleaningTaskStats(@Query() query: GetCleaningTaskStatsQueryDto, @Req() req: any): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.getCleaningTaskStats(tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to get cleaning task stats', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('cleaning-tasks/:id')
  @ApiOperation({ summary: 'Get a cleaning task by ID' })
  @ApiParam({ name: 'id', description: 'Cleaning Task ID' })
  @ApiResponse({ status: 200, description: 'Cleaning task details', type: CleaningTaskResponseDto })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.READ)
  async findOneCleaningTask(
    @Param('id') id: string,
    @Query() query: GetCleaningTaskQueryDto,
    @Req() req: any,
  ): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.findOneCleaningTask(id, tenantId, hotelId);
    return handleNatsResponse(response, 'Cleaning task not found', HttpStatus.NOT_FOUND);
  }

  @Patch('cleaning-tasks/:id')
  @ApiOperation({ summary: 'Update a cleaning task' })
  @ApiParam({ name: 'id', description: 'Cleaning Task ID' })
  @ApiResponse({ status: 200, description: 'Cleaning task updated', type: CleaningTaskResponseDto })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.UPDATE)
  async updateCleaningTask(
    @Param('id') id: string,
    @Body() updateCleaningTaskDto: UpdateCleaningTaskDto,
    @Query() query: GetCleaningTaskQueryDto,
    @Req() req: any,
  ): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.updateCleaningTask(id, updateCleaningTaskDto, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to update cleaning task', HttpStatus.BAD_REQUEST);
  }

  @Delete('cleaning-tasks/:id')
  @ApiOperation({ summary: 'Delete a cleaning task' })
  @ApiParam({ name: 'id', description: 'Cleaning Task ID' })
  @ApiResponse({ status: 204, description: 'Cleaning task deleted' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.DELETE)
  async removeCleaningTask(
    @Param('id') id: string,
    @Query() query: GetCleaningTaskQueryDto,
    @Req() req: any,
  ): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.removeCleaningTask(id, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to delete cleaning task', HttpStatus.BAD_REQUEST);
  }

  // --- Staff Endpoints ---
  @Post('staff')
  @ApiOperation({ summary: 'Create a new staff member' })
  @ApiResponse({ status: 201, description: 'Staff member created' })
  @Resource(CasbinResource.HOUSEKEEPING_STAFF)
  @Action(CasbinAction.CREATE)
  async createStaff(@Body() createStaffDto: CreateStaffDto, @Req() req: any): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, createStaffDto);
    const response = await this.housekeepingService.createStaffViaUserService({ ...createStaffDto, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to create staff member', HttpStatus.BAD_REQUEST);
  }

  @Get('staff')
  @ApiOperation({ summary: 'Get all staff members for a hotel' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiQuery({ name: 'roles', required: false, description: 'Comma-separated list of roles to filter by' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number for pagination' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of items per page' })
  @ApiResponse({ status: 200, description: 'List of staff members' })
  @Resource(CasbinResource.HOUSEKEEPING_STAFF)
  @Action(CasbinAction.READ) // Or LIST
  async findAllStaff(@Query() query: ListStaffQueryDto, @Req() req: any): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    // Use roles from query parameter, fallback to user roles from JWT token
    const queryRoles = query.roles ? query.roles.split(',') : req.user?.roles;
    return await this.housekeepingService.findAllStaffFromUserService(hotelId, queryRoles);
  }

  @Get('staff/:id')
  @ApiOperation({ summary: 'Get a staff member by ID' })
  @ApiParam({ name: 'id', description: 'Staff ID' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiResponse({ status: 200, description: 'Staff member details' })
  @Resource(CasbinResource.HOUSEKEEPING_STAFF)
  @Action(CasbinAction.READ)
  async findOneStaff(@Param('id') id: string, @Query() query: GetStaffQueryDto, @Req() req: any): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.findOneStaff(id, tenantId, hotelId);
    return handleNatsResponse(response, 'Staff member not found', HttpStatus.NOT_FOUND);
  }

  @Patch('staff/:id')
  @ApiOperation({ summary: 'Update a staff member' })
  @ApiParam({ name: 'id', description: 'Staff ID' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiResponse({ status: 200, description: 'Staff member updated' })
  @Resource(CasbinResource.HOUSEKEEPING_STAFF)
  @Action(CasbinAction.UPDATE)
  async updateStaff(
    @Param('id') id: string,
    @Body() updateStaffDto: UpdateStaffDto,
    @Query() query: GetStaffQueryDto,
    @Req() req: any,
  ): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.updateStaff(id, updateStaffDto, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to update staff member', HttpStatus.BAD_REQUEST);
  }

  @Delete('staff/:id')
  @ApiOperation({ summary: 'Delete a staff member' })
  @ApiParam({ name: 'id', description: 'Staff ID' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiResponse({ status: 204, description: 'Staff member deleted' })
  @Resource(CasbinResource.HOUSEKEEPING_STAFF)
  @Action(CasbinAction.DELETE)
  async removeStaff(@Param('id') id: string, @Query() query: GetStaffQueryDto, @Req() req: any): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.removeStaff(id, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to delete staff member', HttpStatus.BAD_REQUEST);
  }

  // --- Automation Endpoints ---
  @Post('automation/checkout/:roomId')
  @ApiOperation({ summary: 'Handle checkout automation for a room' })
  @ApiParam({ name: 'roomId', description: 'Room ID' })
  @ApiResponse({ status: 201, description: 'Checkout automation processed' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.CREATE)
  async handleCheckoutAutomation(
    @Param('roomId') roomId: string,
    @Body() checkoutData: CheckoutAutomationDto,
    @Req() req: any,
  ) {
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

  @Post('automation/checkin/:roomId')
  @ApiOperation({ summary: 'Handle checkin automation for a room' })
  @ApiParam({ name: 'roomId', description: 'Room ID' })
  @ApiResponse({ status: 201, description: 'Checkin automation processed' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.CREATE)
  async handleCheckinAutomation(
    @Param('roomId') roomId: string,
    @Body() checkinData: CheckinAutomationDto,
    @Req() req: any,
  ) {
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

  @Post('automation/assign-task/:taskId')
  @ApiOperation({ summary: 'Auto-assign a cleaning task to available staff' })
  @ApiParam({ name: 'taskId', description: 'Cleaning Task ID' })
  @ApiResponse({ status: 200, description: 'Task assignment processed' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.UPDATE)
  async autoAssignTask(
    @Param('taskId') taskId: string,
    @Body() assignmentData: { strategy?: 'best-match' | 'round-robin' | 'least-busy' },
    @Req() req: any,
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, assignmentData);
    const response = await this.housekeepingService.autoAssignTask(taskId, tenantId, hotelId, assignmentData.strategy);
    return handleNatsResponse(response, 'Failed to auto-assign task', HttpStatus.BAD_REQUEST);
  }

  @Post('automation/trigger-assignment')
  @ApiOperation({ summary: 'Manually trigger auto-assignment process' })
  @ApiResponse({ status: 200, description: 'Auto-assignment triggered' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.UPDATE)
  async triggerAutoAssignment(@Body() data: TriggerAutoAssignmentDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, data);
    const response = await this.housekeepingService.triggerAutoAssignment(tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to trigger auto-assignment', HttpStatus.BAD_REQUEST);
  }

  @Post('automation/trigger-task-creation')
  @ApiOperation({ summary: 'Manually trigger auto-task creation process' })
  @ApiResponse({ status: 200, description: 'Auto-task creation triggered' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.CREATE)
  async triggerAutoTaskCreation(@Body() data: TriggerAutoTaskCreationDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, data);
    const response = await this.housekeepingService.triggerAutoTaskCreation(tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to trigger auto-task creation', HttpStatus.BAD_REQUEST);
  }

  @Get('automation/status')
  @ApiOperation({ summary: 'Get automation system status' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiResponse({ status: 200, description: 'Automation status retrieved' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.READ)
  async getAutomationStatus(@Query() query: GetAutomationStatusQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.getAutomationStatus(tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to get automation status', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('automation/settings')
  @ApiOperation({ summary: 'Get automation settings' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiResponse({ status: 200, description: 'Automation settings retrieved' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.READ)
  async getAutomationSettings(@Query() query: GetAutomationSettingsQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.getAutomationSettings(tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to get automation settings', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Post('automation/settings')
  @ApiOperation({ summary: 'Update automation settings' })
  @ApiResponse({ status: 200, description: 'Automation settings updated' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.UPDATE)
  async updateAutomationSettings(@Body() data: UpdateAutomationSettingsDto, @Req() req: any) {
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

  @Post('automation/settings/toggle')
  @ApiOperation({ summary: 'Enable/disable automation globally' })
  @ApiResponse({ status: 200, description: 'Automation toggled' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.UPDATE)
  async toggleAutomation(@Body() data: ToggleAutomationDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, data);
    const response = await this.housekeepingService.toggleAutomation(tenantId, hotelId, data.enabled);
    return handleNatsResponse(response, 'Failed to toggle automation', HttpStatus.BAD_REQUEST);
  }

  @Post('automation/settings/rule-toggle')
  @ApiOperation({ summary: 'Enable/disable individual automation rule' })
  @ApiResponse({ status: 200, description: 'Automation rule toggled' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.UPDATE)
  async toggleAutomationRule(@Body() data: ToggleAutomationRuleDto, @Req() req: any): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, data);
    const response = await this.housekeepingService.toggleAutomationRule(tenantId, hotelId, data.ruleId, data.enabled);
    return handleNatsResponse(response, 'Failed to toggle automation rule', HttpStatus.BAD_REQUEST);
  }

  @Get('automation/statistics')
  @ApiOperation({ summary: 'Get automation statistics' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiQuery({ name: 'startDate', required: false })
  @ApiQuery({ name: 'endDate', required: false })
  @ApiResponse({ status: 200, description: 'Automation statistics retrieved' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.READ)
  async getAutomationStatistics(@Query() query: GetAutomationStatisticsQueryDto, @Req() req: any): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.getAutomationStatistics(
      tenantId,
      hotelId,
      query.startDate,
      query.endDate,
    );
    return handleNatsResponse(response, 'Failed to get automation statistics', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  // Test endpoint - now controlled by Casbin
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
  @Get('tasks')
  @ApiOperation({ summary: 'Get housekeeping tasks with detailed information' })
  @ApiQuery({ name: 'hotelId', required: true, description: 'Hotel ID' })
  @ApiQuery({ name: 'date', required: true, description: 'Date in YYYY-MM-DD format' })
  @ApiResponse({ status: 200, description: 'Detailed housekeeping tasks' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.READ)
  async getHousekeepingTasks(@Query() query: GetHousekeepingTasksQueryDto, @Req() req: any): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await firstValueFrom(this.housekeepingService.getHousekeepingTasks(hotelId, query.date || ''));
    return handleNatsResponse(response, 'Failed to get housekeeping tasks', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Patch('tasks/:taskId/status')
  @ApiOperation({ summary: 'Update task status' })
  @ApiParam({ name: 'taskId', description: 'Task ID' })
  @ApiResponse({ status: 200, description: 'Task status updated' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.UPDATE)
  async updateTaskStatus(
    @Param('taskId') taskId: string,
    @Body() updateData: { status: string; notes?: string; tenantId?: string; hotelId?: string },
    @Req() req: any,
  ): Promise<any> {
    const response = await this.housekeepingService.updateTaskStatus(taskId, updateData.status, updateData.notes);
    return handleNatsResponse(response, 'Failed to update task status', HttpStatus.BAD_REQUEST);
  }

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
    const response = await this.housekeepingService.assignTask(taskId, assignData.staffId);
    return handleNatsResponse(response, 'Failed to assign task', HttpStatus.BAD_REQUEST);
  }

  @Post('tasks/:taskId/photos')
  @ApiOperation({ summary: 'Upload task completion photos' })
  @ApiParam({ name: 'taskId', description: 'Task ID' })
  @ApiResponse({ status: 200, description: 'Photos uploaded successfully' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.UPDATE)
  async uploadTaskPhotos(
    @Param('taskId') taskId: string,
    @Body() photoData: UploadTaskPhotosDto,
    @Req() req: any,
  ): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, photoData);
    const response = await this.housekeepingService.uploadTaskPhotos(taskId, photoData.photos, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to upload task photos', HttpStatus.BAD_REQUEST);
  }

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

  @Get('performance')
  @ApiOperation({ summary: 'Get staff performance metrics' })
  @ApiQuery({ name: 'hotelId', required: true, description: 'Hotel ID' })
  @ApiQuery({ name: 'date', required: true, description: 'Date in YYYY-MM-DD format' })
  @ApiResponse({ status: 200, description: 'Performance metrics' })
  @Resource(CasbinResource.HOUSEKEEPING_STAFF)
  @Action(CasbinAction.READ)
  async getPerformanceMetrics(@Query() query: GetPerformanceMetricsQueryDto, @Req() req: any): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.getPerformanceMetrics(hotelId, query.startDate || '');
    return handleNatsResponse(response, 'Failed to get performance metrics', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Post('automation/schedule')
  @ApiOperation({ summary: 'Auto-schedule housekeeping tasks' })
  @ApiResponse({ status: 200, description: 'Tasks auto-scheduled' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.CREATE)
  async autoScheduleTasks(@Body() data: AutoScheduleTasksDto, @Req() req: any): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, data);
    const response = await this.housekeepingService.autoScheduleTasks(hotelId, data.date);
    return handleNatsResponse(response, 'Failed to auto-schedule tasks', HttpStatus.BAD_REQUEST);
  }

  // --- Quality Standards Endpoints ---
  @Post('quality-standards')
  @ApiOperation({ summary: 'Create a new quality standard' })
  @ApiResponse({ status: 201, description: 'Quality standard created successfully' })
  @ApiResponse({ status: 400, description: 'Bad request - validation failed' })
  @ApiResponse({ status: 409, description: 'Active standard already exists for room type' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.CREATE)
  async createQualityStandard(@Body() createData: CreateQualityStandardDto, @Req() req: any): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, createData);
    // Map controller DTO to service DTO
    const mappedData = {
      name: createData.name,
      description: createData.description,
      roomType: createData.roomType,
      version: 1, // Default version
      isActive: true, // Default to active
      items: [], // Default empty items, should be derived from requirements
      createdBy: req.user?.id || 'system', // Get from request
      tenantId,
      hotelId,
    };
    const response = await this.housekeepingService.createQualityStandard(mappedData, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to create quality standard', HttpStatus.BAD_REQUEST);
  }

  @Get('quality-standards')
  @ApiOperation({ summary: 'Get all quality standards with optional filtering' })
  @ApiResponse({ status: 200, description: 'Quality standards retrieved successfully' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiQuery({ name: 'roomType', required: false, description: 'Filter by room type' })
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
    const response = await this.housekeepingService.getAllQualityStandards(tenantId, hotelId, query);
    return handleNatsResponse(response, 'Failed to get quality standards', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('quality-standards/statistics')
  @ApiOperation({ summary: 'Get quality standards statistics' })
  @ApiResponse({ status: 200, description: 'Statistics retrieved successfully' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiQuery({ name: 'startDate', required: false, type: Date, description: 'Start date for statistics (ISO format)' })
  @ApiQuery({ name: 'endDate', required: false, type: Date, description: 'End date for statistics (ISO format)' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.READ)
  async getQualityStandardsStatistics(
    @Query() query: GetQualityStandardsStatisticsQueryDto,
    @Req() req: any,
  ): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.getQualityStandardsStatistics(tenantId, hotelId, query);
    return handleNatsResponse(response, 'Failed to get quality standards statistics', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('quality-standards/room-type/:roomType/active')
  @ApiOperation({ summary: 'Get active quality standard for specific room type' })
  @ApiResponse({ status: 200, description: 'Active quality standard retrieved successfully' })
  @ApiResponse({ status: 404, description: 'No active standard found for room type' })
  @ApiParam({ name: 'roomType', description: 'Room type' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.READ)
  async getActiveQualityStandardByRoomType(
    @Param('roomType') roomType: string,
    @Query() query: GetActiveQualityStandardByRoomTypeQueryDto,
    @Req() req: any,
  ): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.getActiveQualityStandardByRoomType(roomType, tenantId, hotelId);
    return handleNatsResponse(response, 'No active quality standard found for room type', HttpStatus.NOT_FOUND);
  }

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

  @Patch('quality-standards/:id')
  @ApiOperation({ summary: 'Update quality standard' })
  @ApiResponse({ status: 200, description: 'Quality standard updated successfully' })
  @ApiResponse({ status: 400, description: 'Bad request - validation failed' })
  @ApiResponse({ status: 404, description: 'Quality standard not found' })
  @ApiParam({ name: 'id', description: 'Quality standard ID' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.UPDATE)
  async updateQualityStandard(
    @Param('id') id: string,
    @Body() updateData: UpdateQualityStandardDto,
    @Req() req: any,
  ): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, updateData);
    // Map controller DTO to service DTO
    const mappedUpdateData = {
      ...updateData,
      updatedBy: req.user?.id || 'system',
    };
    const response = await this.housekeepingService.updateQualityStandard(id, mappedUpdateData, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to update quality standard', HttpStatus.BAD_REQUEST);
  }

  @Patch('quality-standards/:id/deactivate')
  @ApiOperation({ summary: 'Deactivate quality standard' })
  @ApiResponse({ status: 200, description: 'Quality standard deactivated successfully' })
  @ApiResponse({ status: 404, description: 'Quality standard not found' })
  @ApiParam({ name: 'id', description: 'Quality standard ID' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.UPDATE)
  async deactivateQualityStandard(
    @Param('id') id: string,
    @Query() query: GetQualityStandardByIdQueryDto,
    @Req() req: any,
  ): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.deactivateQualityStandard(id, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to deactivate quality standard', HttpStatus.BAD_REQUEST);
  }

  @Delete('quality-standards/:id')
  @ApiOperation({ summary: 'Delete quality standard' })
  @ApiResponse({ status: 204, description: 'Quality standard deleted successfully' })
  @ApiResponse({ status: 404, description: 'Quality standard not found' })
  @ApiParam({ name: 'id', description: 'Quality standard ID' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.DELETE)
  async deleteQualityStandard(
    @Param('id') id: string,
    @Query() query: GetQualityStandardByIdQueryDto,
    @Req() req: any,
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.deleteQualityStandard(id, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to delete quality standard', HttpStatus.BAD_REQUEST);
  }

  // --- Timer Endpoints ---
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

  @Get('timers/report')
  @ApiOperation({ summary: 'Get comprehensive timer report with analytics' })
  @ApiResponse({ status: 200, description: 'Timer report generated successfully' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiQuery({ name: 'staffId', required: false, description: 'Filter by staff ID' })
  @ApiQuery({ name: 'taskId', required: false, description: 'Filter by task ID' })
  @ApiQuery({ name: 'startDate', required: false, type: Date, description: 'Filter by start date (ISO format)' })
  @ApiQuery({ name: 'endDate', required: false, type: Date, description: 'Filter by end date (ISO format)' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.READ)
  async getTimerReport(@Query() query: GetTimerReportQueryDto, @Req() req: any): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.getTimerReport(tenantId, hotelId, query);
    return handleNatsResponse(response, 'Failed to generate timer report', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  // --- Notification Endpoints ---
  @Post('notifications')
  @ApiOperation({ summary: 'Create a new notification' })
  @ApiResponse({ status: 201, description: 'Notification created successfully' })
  @ApiResponse({ status: 400, description: 'Bad request - validation failed' })
  @Resource(CasbinResource.HOUSEKEEPING_STAFF)
  @Action(CasbinAction.CREATE)
  async createNotification(@Body() createData: CreateNotificationDto, @Req() req: any): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, createData);
    // Map controller DTO to service DTO with proper type constraint
    const data = createData as NotificationRequestDto;
    const mappedCreateData = {
      recipientId: data.recipientId,
      title: data.title,
      message: data.message,
      type: data.type || 'INFO',
      priority: data.priority || 'MEDIUM',
      tenantId,
      hotelId,
    };
    const response = await this.housekeepingService.createNotification(mappedCreateData, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to create notification', HttpStatus.BAD_REQUEST);
  }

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
      recipientIds: data.recipientIds,
      title: data.title,
      message: data.message,
      type: data.type || 'INFO',
      priority: data.priority || 'MEDIUM',
      tenantId,
      hotelId,
    };
    const response = await this.housekeepingService.sendBulkNotifications(mappedBulkData, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to send bulk notifications', HttpStatus.BAD_REQUEST);
  }

  @Get('notifications/recipient/:recipientId')
  @ApiOperation({ summary: 'Get notifications for a specific recipient' })
  @ApiResponse({ status: 200, description: 'Notifications retrieved successfully' })
  @ApiParam({ name: 'recipientId', description: 'Recipient User ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiQuery({ name: 'type', required: false, description: 'Filter by notification type' })
  @ApiQuery({ name: 'isRead', required: false, type: Boolean, description: 'Filter by read status' })
  @ApiQuery({ name: 'priority', required: false, description: 'Filter by priority' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of results to return' })
  @ApiQuery({ name: 'offset', required: false, type: Number, description: 'Number of results to skip' })
  @Resource(CasbinResource.HOUSEKEEPING_STAFF)
  @Action(CasbinAction.READ)
  async getNotifications(
    @Param('recipientId') recipientId: string,
    @Query() query: GetNotificationsQueryDto,
    @Req() req: any,
  ): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.getNotifications(recipientId, tenantId, hotelId, query);
    return handleNatsResponse(response, 'Failed to get notifications', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('notifications/recipient/:recipientId/unread-count')
  @ApiOperation({ summary: 'Get unread notification count for a recipient' })
  @ApiResponse({ status: 200, description: 'Unread count retrieved successfully' })
  @ApiParam({ name: 'recipientId', description: 'Recipient User ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @Resource(CasbinResource.HOUSEKEEPING_STAFF)
  @Action(CasbinAction.READ)
  async getUnreadNotificationCount(
    @Param('recipientId') recipientId: string,
    @Query() query: GetUnreadNotificationCountQueryDto,
    @Req() req: any,
  ): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.getUnreadNotificationCount(recipientId, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to get unread notification count', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('notifications/recipient/:recipientId/stats')
  @ApiOperation({ summary: 'Get notification statistics for a recipient' })
  @ApiResponse({ status: 200, description: 'Statistics retrieved successfully' })
  @ApiParam({ name: 'recipientId', description: 'Recipient User ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiQuery({ name: 'startDate', required: false, type: Date, description: 'Statistics from date' })
  @ApiQuery({ name: 'endDate', required: false, type: Date, description: 'Statistics to date' })
  @Resource(CasbinResource.HOUSEKEEPING_STAFF)
  @Action(CasbinAction.READ)
  async getNotificationStats(
    @Param('recipientId') recipientId: string,
    @Query() query: GetNotificationStatsQueryDto,
    @Req() req: any,
  ): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    // Map query to expected service parameter
    const data = query as StatsQueryDto;
    const mappedQuery = {
      dateRange:
        data.startDate && data.endDate
          ? {
              startDate: data.startDate,
              endDate: data.endDate,
            }
          : undefined,
    };
    const response = await this.housekeepingService.getNotificationStats(recipientId, tenantId, hotelId, mappedQuery);
    return handleNatsResponse(response, 'Failed to get notification statistics', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Patch('notifications/:id/read')
  @ApiOperation({ summary: 'Mark notification as read/unread' })
  @ApiResponse({ status: 200, description: 'Notification read status updated successfully' })
  @ApiResponse({ status: 404, description: 'Notification not found' })
  @ApiParam({ name: 'id', description: 'Notification ID' })
  @Resource(CasbinResource.HOUSEKEEPING_STAFF)
  @Action(CasbinAction.UPDATE)
  async markNotificationAsRead(
    @Param('id') id: string,
    @Body() readData: { isRead: boolean; tenantId?: string; hotelId?: string },
    @Req() req: any,
  ): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, readData);
    const response = await this.housekeepingService.markNotificationAsRead(id, readData, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to mark notification as read', HttpStatus.BAD_REQUEST);
  }

  @Patch('notifications/recipient/:recipientId/mark-all-read')
  @ApiOperation({ summary: 'Mark all notifications as read for a recipient' })
  @ApiResponse({ status: 200, description: 'All notifications marked as read' })
  @ApiParam({ name: 'recipientId', description: 'Recipient User ID' })
  @Resource(CasbinResource.HOUSEKEEPING_STAFF)
  @Action(CasbinAction.UPDATE)
  async markAllNotificationsAsRead(
    @Param('recipientId') recipientId: string,
    @Query() query: MarkAllNotificationsAsReadQueryDto,
    @Req() req: any,
  ): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    // Map query to expected service parameter
    const data = query as ReadNotificationsQueryDto;
    const mappedQuery = {
      type: data.type,
      priority: data.priority,
      olderThan: data.olderThan,
    };
    const response = await this.housekeepingService.markAllNotificationsAsRead(
      recipientId,
      tenantId,
      hotelId,
      mappedQuery,
    );
    return handleNatsResponse(response, 'Failed to mark all notifications as read', HttpStatus.BAD_REQUEST);
  }

  @Delete('notifications/:id')
  @ApiOperation({ summary: 'Delete a notification' })
  @ApiResponse({ status: 204, description: 'Notification deleted successfully' })
  @ApiResponse({ status: 404, description: 'Notification not found' })
  @ApiParam({ name: 'id', description: 'Notification ID' })
  @Resource(CasbinResource.HOUSEKEEPING_STAFF)
  @Action(CasbinAction.DELETE)
  async deleteNotification(@Param('id') id: string, @Query() query: DeleteNotificationQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.housekeepingService.deleteNotification(id, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to delete notification', HttpStatus.BAD_REQUEST);
  }

  // --- Analytics Endpoints ---
  @Post('analytics/metrics/calculate')
  @ApiOperation({ summary: 'Calculate a specific performance metric' })
  @ApiResponse({ status: 201, description: 'Metric calculated successfully' })
  @ApiResponse({ status: 400, description: 'Bad request - validation failed' })
  @Resource(CasbinResource.HOUSEKEEPING_MANAGER)
  @Action(CasbinAction.CREATE)
  async calculateMetric(@Body() calculateData: CalculateMetricDto, @Req() req: any): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, calculateData);
    // Map controller DTO to service DTO
    const data = calculateData as CalculateMetricRequestDto;
    const mappedCalculateData = {
      metricType: data.metricType,
      dateRange: {
        startDate: data.startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
        endDate: data.endDate || new Date().toISOString(),
      },
      filters: data.filters,
      tenantId,
      hotelId,
    };
    const response = await this.housekeepingService.calculateMetric(mappedCalculateData, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to calculate metric', HttpStatus.BAD_REQUEST);
  }

  @Post('analytics/metrics/query')
  @ApiOperation({ summary: 'Query performance metrics with filtering and analysis' })
  @ApiResponse({ status: 200, description: 'Metrics retrieved successfully' })
  @Resource(CasbinResource.HOUSEKEEPING_MANAGER)
  @Action(CasbinAction.READ)
  async queryMetrics(@Body() queryData: QueryMetricsDto, @Req() req: any): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, queryData);

    const mappedQueryData = {
      metricTypes: [queryData.query],
      dateRange: {
        startDate: queryData.startTime,
        endDate: queryData.endTime,
      },
      groupBy: queryData.step,
      filters: {},
      tenantId,
      hotelId,
    };

    const response = await this.housekeepingService.queryMetrics(mappedQueryData, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to query metrics', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('analytics/dashboard/summary')
  @ApiOperation({ summary: 'Get dashboard summary with key metrics' })
  @ApiResponse({ status: 200, description: 'Dashboard summary retrieved successfully' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiQuery({ name: 'period', required: false, description: 'Time period for metrics' })
  @ApiQuery({ name: 'date', required: false, description: 'Specific date (YYYY-MM-DD)' })
  @Resource(CasbinResource.HOUSEKEEPING_MANAGER)
  @Action(CasbinAction.READ)
  async getAnalyticsDashboardSummary(
    @Query() query: GetAnalyticsDashboardSummaryQueryDto,
    @Req() req: any,
  ): Promise<any> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);

    const filters = {
      dateRange: query.period
        ? {
            startDate: this.getDateRangeStart(query.period),
            endDate: new Date().toISOString().split('T')[0],
          }
        : undefined,
      departments: [],
      staffIds: [],
    };

    const response = await this.housekeepingService.getAnalyticsDashboardSummary(tenantId, hotelId, filters);
    return handleNatsResponse(response, 'Failed to get analytics dashboard summary', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('analytics/kpis')
  @ApiOperation({ summary: 'Get key performance indicators for a specific period' })
  @ApiResponse({ status: 200, description: 'KPIs retrieved successfully' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiQuery({ name: 'startDate', required: true, description: 'Start date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'endDate', required: true, description: 'End date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'period', required: false, description: 'Aggregation period' })
  @Resource(CasbinResource.HOUSEKEEPING_MANAGER)
  @Action(CasbinAction.READ)
  async getAnalyticsKPIs(@Query() query: GetAnalyticsKPIsQueryDto, @Req() req: any): Promise<any> {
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
  @Resource(CasbinResource.HOUSEKEEPING_MANAGER)
  @Action(CasbinAction.READ)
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

  @Get('analytics/trends/:metricType')
  @ApiOperation({ summary: 'Get trend analysis for a specific metric type' })
  @ApiResponse({ status: 200, description: 'Trend analysis retrieved successfully' })
  @ApiParam({ name: 'metricType', description: 'Type of metric to analyze' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiQuery({ name: 'startDate', required: true, description: 'Analysis start date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'endDate', required: true, description: 'Analysis end date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'period', required: false, description: 'Time period granularity' })
  @ApiQuery({ name: 'staffId', required: false, description: 'Filter by specific staff member' })
  @ApiQuery({ name: 'roomType', required: false, description: 'Filter by room type' })
  @Resource(CasbinResource.HOUSEKEEPING_MANAGER)
  @Action(CasbinAction.READ)
  async getAnalyticsTrends(
    @Param('metricType') metricType: string,
    @Query() query: GetAnalyticsTrendsQueryDto,
    @Req() req: any,
  ): Promise<any> {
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

  @Get('analytics/comparison')
  @ApiOperation({ summary: 'Compare metrics across different dimensions' })
  @ApiResponse({ status: 200, description: 'Comparison analysis retrieved successfully' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiQuery({ name: 'metricType', required: true, description: 'Metric to compare' })
  @ApiQuery({ name: 'startDate', required: true, description: 'Comparison start date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'endDate', required: true, description: 'Comparison end date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'compareBy', required: true, description: 'Dimension to compare by (staff, roomType, taskType)' })
  @ApiQuery({ name: 'period', required: false, description: 'Time period granularity' })
  @Resource(CasbinResource.HOUSEKEEPING_MANAGER)
  @Action(CasbinAction.READ)
  async getAnalyticsComparison(@Query() query: GetAnalyticsComparisonQueryDto, @Req() req: any): Promise<any> {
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
      period1: query.period1Start && query.period1End ? { start: query.period1Start, end: query.period1End } : undefined,
      period2: query.period2Start && query.period2End ? { start: query.period2Start, end: query.period2End } : undefined,
      metrics: query.metrics,
    };

    const response = await this.housekeepingService.getAnalyticsComparison(tenantId, hotelId, filters);
    return handleNatsResponse(response, 'Failed to get analytics comparison', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  private getDateRangeStart(period: string): string {
    const now = new Date();

    switch (period?.toUpperCase()) {
      case 'TODAY':
        return now.toISOString().split('T')[0];
      case 'WEEK':
        const weekStart = new Date(now);
        weekStart.setDate(now.getDate() - 7);
        return weekStart.toISOString().split('T')[0];
      case 'MONTH':
        const monthStart = new Date(now);
        monthStart.setDate(now.getDate() - 30);
        return monthStart.toISOString().split('T')[0];
      case 'YEAR':
        const yearStart = new Date(now);
        yearStart.setFullYear(now.getFullYear() - 1);
        return yearStart.toISOString().split('T')[0];
      default:
        return now.toISOString().split('T')[0];
    }
  }
}
