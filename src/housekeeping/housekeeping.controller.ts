import { Controller, Get, Post, Body, Patch, Param, Delete, Query, UseGuards, Req, Put } from '@nestjs/common';
import { HousekeepingService } from './housekeeping.service';
import { CreateAmenityDto } from './dtos/create-amenity.dto';
import { UpdateAmenityDto } from './dtos/update-amenity.dto';
import { CreateCleaningTaskDto } from './dtos/create-cleaning-task.dto';
import { UpdateCleaningTaskDto } from './dtos/update-cleaning-task.dto';
import { CreateStaffDto } from './dtos/create-staff.dto';
import { UpdateStaffDto } from './dtos/update-staff.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { CasbinResource, CasbinAction } from '../casbin/interfaces/casbin.constants';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery, ApiParam } from '@nestjs/swagger';
import { CleaningTaskStatus } from './enums/cleaning-task-status.enum';
import { CleaningTaskType } from './enums/cleaning-task-type.enum';
import { Priority } from './enums/priority.enum';

@ApiTags('Housekeeping')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('housekeeping')
export class HousekeepingController {
  constructor(private readonly housekeepingService: HousekeepingService) {}

  private getTenantAndHotelId(req: any, queryOrBody: any): { tenantId: string, hotelId: string } {
    const tenantId = queryOrBody.tenantId || req.user?.tenantId;
    const hotelId = queryOrBody.hotelId || req.user?.hotelId; // Assuming hotelId might also be in req.user
    return { tenantId, hotelId };
  }

  // --- Amenities Endpoints ---
  @Post('amenities')
  @ApiOperation({ summary: 'Create a new amenity definition' })
  @ApiResponse({ status: 201, description: 'Amenity definition created' })
  @Resource(CasbinResource.AMENITY_DEFINITION)
  @Action(CasbinAction.CREATE)
  createAmenity(@Body() createAmenityDto: CreateAmenityDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, createAmenityDto);
    return this.housekeepingService.createAmenity({ ...createAmenityDto, tenantId, hotelId });
  }

  @Get('amenities')
  @ApiOperation({ summary: 'Get all amenity definitions for a hotel' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiQuery({ name: 'category', required: false, description: 'Filter by amenity category' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number for pagination' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of items per page' })
  @ApiResponse({ status: 200, description: 'List of amenity definitions' })
  @Resource(CasbinResource.AMENITY_DEFINITION)
  @Action(CasbinAction.READ)
  findAllAmenities(
    @Query('category') category: string, 
    @Query() query: any, 
    @Req() req: any,
    @Query('page') page?: number,
    @Query('limit') limit?: number
    ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.housekeepingService.findAllAmenities(tenantId, hotelId, category, { page, limit });
  }

  @Get('amenities/:id')
  @ApiOperation({ summary: 'Get an amenity definition by ID' })
  @ApiParam({ name: 'id', description: 'Amenity Definition ID' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiResponse({ status: 200, description: 'Amenity definition details' })
  @Resource(CasbinResource.AMENITY_DEFINITION)
  @Action(CasbinAction.READ)
  findOneAmenity(@Param('id') id: string, @Query() query: any, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.housekeepingService.findOneAmenity(id, tenantId, hotelId);
  }

  @Patch('amenities/:id')
  @ApiOperation({ summary: 'Update an amenity definition' })
  @ApiParam({ name: 'id', description: 'Amenity Definition ID' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiResponse({ status: 200, description: 'Amenity definition updated' })
  @Resource(CasbinResource.AMENITY_DEFINITION)
  @Action(CasbinAction.UPDATE)
  updateAmenity(@Param('id') id: string, @Body() updateAmenityDto: UpdateAmenityDto, @Query() query: any, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.housekeepingService.updateAmenity(id, updateAmenityDto, tenantId, hotelId);
  }

  @Delete('amenities/:id')
  @ApiOperation({ summary: 'Delete an amenity definition' })
  @ApiParam({ name: 'id', description: 'Amenity Definition ID' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiResponse({ status: 204, description: 'Amenity definition deleted' })
  @Resource(CasbinResource.AMENITY_DEFINITION)
  @Action(CasbinAction.DELETE)
  removeAmenity(@Param('id') id: string, @Query() query: any, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.housekeepingService.removeAmenity(id, tenantId, hotelId);
  }

  // --- Cleaning Tasks Endpoints ---
  @Post('cleaning-tasks')
  @ApiOperation({ summary: 'Create a new cleaning task' })
  @ApiResponse({ status: 201, description: 'Cleaning task created' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.CREATE)
  createCleaningTask(@Body() createCleaningTaskDto: CreateCleaningTaskDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, createCleaningTaskDto);
    return this.housekeepingService.createCleaningTask({ ...createCleaningTaskDto, tenantId, hotelId });
  }

  @Get('cleaning-tasks')
  @ApiOperation({ summary: 'Get all cleaning tasks for a hotel' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiQuery({ name: 'roomId', required: false })
  @ApiQuery({ name: 'assignedToId', required: false })
  @ApiQuery({ name: 'status', required: false, enum: CleaningTaskStatus })
  @ApiQuery({ name: 'taskType', required: false, enum: CleaningTaskType })
  @ApiQuery({ name: 'priority', required: false, enum: Priority })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number for pagination' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of items per page' })
  @ApiResponse({ status: 200, description: 'List of cleaning tasks' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.READ) // Or LIST if you have a separate LIST action
  findAllCleaningTasks(
    @Query() query: any, 
    @Req() req: any,
    @Query('page') page?: number,
    @Query('limit') limit?: number
    ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const { roomId, assignedToId, status, taskType, priority } = query;
    return this.housekeepingService.findAllCleaningTasks(tenantId, hotelId, { roomId, assignedToId, status, taskType, priority, page, limit });
  }

  @Get('cleaning-tasks/stats')
  @ApiOperation({ summary: 'Get cleaning task statistics' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiResponse({ status: 200, description: 'Task statistics' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.READ)
  getCleaningTaskStats(@Query() query: any, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.housekeepingService.getCleaningTaskStats(tenantId, hotelId);
  }

  @Get('cleaning-tasks/:id')
  @ApiOperation({ summary: 'Get a cleaning task by ID' })
  @ApiParam({ name: 'id', description: 'Cleaning Task ID' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiResponse({ status: 200, description: 'Cleaning task details' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.READ)
  findOneCleaningTask(@Param('id') id: string, @Query() query: any, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.housekeepingService.findOneCleaningTask(id, tenantId, hotelId);
  }

  @Patch('cleaning-tasks/:id')
  @ApiOperation({ summary: 'Update a cleaning task' })
  @ApiParam({ name: 'id', description: 'Cleaning Task ID' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiResponse({ status: 200, description: 'Cleaning task updated' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.UPDATE)
  updateCleaningTask(@Param('id') id: string, @Body() updateCleaningTaskDto: UpdateCleaningTaskDto, @Query() query: any, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.housekeepingService.updateCleaningTask(id, updateCleaningTaskDto, tenantId, hotelId);
  }

  @Delete('cleaning-tasks/:id')
  @ApiOperation({ summary: 'Delete a cleaning task' })
  @ApiParam({ name: 'id', description: 'Cleaning Task ID' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiResponse({ status: 204, description: 'Cleaning task deleted' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.DELETE)
  removeCleaningTask(@Param('id') id: string, @Query() query: any, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.housekeepingService.removeCleaningTask(id, tenantId, hotelId);
  }

  // --- Staff Endpoints ---
  @Post('staff')
  @ApiOperation({ summary: 'Create a new staff member' })
  @ApiResponse({ status: 201, description: 'Staff member created' })
  @Resource(CasbinResource.HOUSEKEEPING_STAFF)
  @Action(CasbinAction.CREATE)
  createStaff(@Body() createStaffDto: CreateStaffDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, createStaffDto);
    return this.housekeepingService.createStaffViaUserService({ ...createStaffDto, tenantId, hotelId });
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
  findAllStaff(
    @Query() query: any, 
    @Req() req: any,
    @Query('page') page?: number,
    @Query('limit') limit?: number
    ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    // Extract roles from JWT token for filtering
    const userRoles = req.user?.roles;
    return this.housekeepingService.findAllStaffFromUserService(hotelId, userRoles);
  }

  @Get('staff/:id')
  @ApiOperation({ summary: 'Get a staff member by ID' })
  @ApiParam({ name: 'id', description: 'Staff ID' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiResponse({ status: 200, description: 'Staff member details' })
  @Resource(CasbinResource.HOUSEKEEPING_STAFF)
  @Action(CasbinAction.READ)
  findOneStaff(@Param('id') id: string, @Query() query: any, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.housekeepingService.findOneStaff(id, tenantId, hotelId);
  }

  @Patch('staff/:id')
  @ApiOperation({ summary: 'Update a staff member' })
  @ApiParam({ name: 'id', description: 'Staff ID' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiResponse({ status: 200, description: 'Staff member updated' })
  @Resource(CasbinResource.HOUSEKEEPING_STAFF)
  @Action(CasbinAction.UPDATE)
  updateStaff(@Param('id') id: string, @Body() updateStaffDto: UpdateStaffDto, @Query() query: any, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.housekeepingService.updateStaff(id, updateStaffDto, tenantId, hotelId);
  }

  @Delete('staff/:id')
  @ApiOperation({ summary: 'Delete a staff member' })
  @ApiParam({ name: 'id', description: 'Staff ID' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiResponse({ status: 204, description: 'Staff member deleted' })
  @Resource(CasbinResource.HOUSEKEEPING_STAFF)
  @Action(CasbinAction.DELETE)
  removeStaff(@Param('id') id: string, @Query() query: any, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.housekeepingService.removeStaff(id, tenantId, hotelId);
  }

  // --- Automation Endpoints ---
  @Post('automation/checkout/:roomId')
  @ApiOperation({ summary: 'Handle checkout automation for a room' })
  @ApiParam({ name: 'roomId', description: 'Room ID' })
  @ApiResponse({ status: 201, description: 'Checkout automation processed' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.CREATE)
  handleCheckoutAutomation(
    @Param('roomId') roomId: string,
    @Body() checkoutData: { checkoutTime: string; config?: any },
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, checkoutData);
    return this.housekeepingService.handleCheckoutAutomation(roomId, tenantId, hotelId, checkoutData.checkoutTime, checkoutData.config);
  }

  @Post('automation/checkin/:roomId')
  @ApiOperation({ summary: 'Handle checkin automation for a room' })
  @ApiParam({ name: 'roomId', description: 'Room ID' })
  @ApiResponse({ status: 201, description: 'Checkin automation processed' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.CREATE)
  handleCheckinAutomation(
    @Param('roomId') roomId: string,
    @Body() checkinData: { checkinTime: string; config?: any },
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, checkinData);
    return this.housekeepingService.handleCheckinAutomation(roomId, tenantId, hotelId, checkinData.checkinTime, checkinData.config);
  }

  @Post('automation/assign-task/:taskId')
  @ApiOperation({ summary: 'Auto-assign a cleaning task to available staff' })
  @ApiParam({ name: 'taskId', description: 'Cleaning Task ID' })
  @ApiResponse({ status: 200, description: 'Task assignment processed' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.UPDATE)
  autoAssignTask(
    @Param('taskId') taskId: string,
    @Body() assignmentData: { strategy?: 'best-match' | 'round-robin' | 'least-busy' },
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, assignmentData);
    return this.housekeepingService.autoAssignTask(taskId, tenantId, hotelId, assignmentData.strategy);
  }

  @Post('automation/trigger-assignment')
  @ApiOperation({ summary: 'Manually trigger auto-assignment process' })
  @ApiResponse({ status: 200, description: 'Auto-assignment triggered' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.UPDATE)
  triggerAutoAssignment(@Body() data: any, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, data);
    return this.housekeepingService.triggerAutoAssignment(tenantId, hotelId);
  }

  @Post('automation/trigger-task-creation')
  @ApiOperation({ summary: 'Manually trigger auto-task creation process' })
  @ApiResponse({ status: 200, description: 'Auto-task creation triggered' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.CREATE)
  triggerAutoTaskCreation(@Body() data: any, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, data);
    return this.housekeepingService.triggerAutoTaskCreation(tenantId, hotelId);
  }

  @Get('automation/status')
  @ApiOperation({ summary: 'Get automation system status' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiResponse({ status: 200, description: 'Automation status retrieved' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.READ)
  getAutomationStatus(@Query() query: any, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.housekeepingService.getAutomationStatus(tenantId, hotelId);
  }

  @Get('automation/settings')
  @ApiOperation({ summary: 'Get automation settings' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiResponse({ status: 200, description: 'Automation settings retrieved' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.READ)
  getAutomationSettings(@Query() query: any, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.housekeepingService.getAutomationSettings(tenantId, hotelId);
  }

  @Post('automation/settings')
  @ApiOperation({ summary: 'Update automation settings' })
  @ApiResponse({ status: 200, description: 'Automation settings updated' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.UPDATE)
  updateAutomationSettings(@Body() data: any, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, data);
    return this.housekeepingService.updateAutomationSettings(tenantId, hotelId, data.settings);
  }

  @Post('automation/settings/toggle')
  @ApiOperation({ summary: 'Enable/disable automation globally' })
  @ApiResponse({ status: 200, description: 'Automation toggled' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.UPDATE)
  toggleAutomation(@Body() data: any, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, data);
    return this.housekeepingService.toggleAutomation(tenantId, hotelId, data.enabled);
  }

  @Post('automation/settings/rule-toggle')
  @ApiOperation({ summary: 'Enable/disable individual automation rule' })
  @ApiResponse({ status: 200, description: 'Automation rule toggled' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.UPDATE)
  toggleAutomationRule(@Body() data: any, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, data);
    return this.housekeepingService.toggleAutomationRule(tenantId, hotelId, data.ruleKey, data.enabled);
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
  getAutomationStatistics(@Query() query: any, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.housekeepingService.getAutomationStatistics(tenantId, hotelId, query.startDate, query.endDate);
  }


  // Test endpoint - now controlled by Casbin
  @Get('test')
  @ApiOperation({ summary: 'Test housekeeping endpoint' })
  @ApiResponse({ status: 200, description: 'Test response' })
  async testEndpoint() {
    return {
      message: 'Housekeeping API is working!',
      timestamp: new Date().toISOString(),
      endpoints: [
        '/api/housekeeping/staff',
        '/api/housekeeping/cleaning-tasks',
        '/api/housekeeping/automation/status'
      ]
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
  async getHousekeepingTasks(@Query() query: any, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.housekeepingService.getHousekeepingTasks(hotelId, query.date);
  }

  @Patch('tasks/:taskId/status')
  @ApiOperation({ summary: 'Update task status' })
  @ApiParam({ name: 'taskId', description: 'Task ID' })
  @ApiResponse({ status: 200, description: 'Task status updated' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.UPDATE)
  async updateTaskStatus(
    @Param('taskId') taskId: string,
    @Body() updateData: { status: string; notes?: string },
    @Req() req: any
  ) {
    return this.housekeepingService.updateTaskStatus(taskId, updateData.status, updateData.notes);
  }

  @Patch('tasks/:taskId/assign')
  @ApiOperation({ summary: 'Assign task to staff member' })
  @ApiParam({ name: 'taskId', description: 'Task ID' })
  @ApiResponse({ status: 200, description: 'Task assigned successfully' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.UPDATE)
  async assignTask(
    @Param('taskId') taskId: string,
    @Body() assignData: { staffId: string },
    @Req() req: any
  ) {
    return this.housekeepingService.assignTask(taskId, assignData.staffId);
  }

  @Post('tasks/:taskId/photos')
  @ApiOperation({ summary: 'Upload task completion photos' })
  @ApiParam({ name: 'taskId', description: 'Task ID' })
  @ApiResponse({ status: 200, description: 'Photos uploaded successfully' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.UPDATE)
  async uploadTaskPhotos(
    @Param('taskId') taskId: string,
    @Body() photoData: { photos: any[] },
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, photoData);
    return this.housekeepingService.uploadTaskPhotos(taskId, photoData.photos, tenantId, hotelId);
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
    @Query('category') category?: string
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, {});
    return this.housekeepingService.getTaskPhotos(taskId, tenantId, hotelId, category);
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
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, {});
    return this.housekeepingService.getPhotoById(photoId, tenantId, hotelId);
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
    @Body() updateData: { description?: string; metadata?: any },
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, updateData);
    return this.housekeepingService.updatePhoto(photoId, updateData, tenantId, hotelId);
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
    @Body() reviewData: { reviewedBy: string; reviewComments?: string },
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, reviewData);
    return this.housekeepingService.reviewPhoto(photoId, reviewData, tenantId, hotelId);
  }

  @Delete('tasks/:taskId/photos/:photoId')
  @ApiOperation({ summary: 'Delete a photo' })
  @ApiParam({ name: 'taskId', description: 'Task ID' })
  @ApiParam({ name: 'photoId', description: 'Photo ID' })
  @ApiResponse({ status: 204, description: 'Photo deleted successfully' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.DELETE)
  async deletePhoto(
    @Param('taskId') taskId: string,
    @Param('photoId') photoId: string,
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, {});
    return this.housekeepingService.deletePhoto(photoId, tenantId, hotelId);
  }

  @Get('performance')
  @ApiOperation({ summary: 'Get staff performance metrics' })
  @ApiQuery({ name: 'hotelId', required: true, description: 'Hotel ID' })
  @ApiQuery({ name: 'date', required: true, description: 'Date in YYYY-MM-DD format' })
  @ApiResponse({ status: 200, description: 'Performance metrics' })
  @Resource(CasbinResource.HOUSEKEEPING_STAFF)
  @Action(CasbinAction.READ)
  async getPerformanceMetrics(@Query() query: any, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.housekeepingService.getPerformanceMetrics(hotelId, query.date);
  }

  @Post('automation/schedule')
  @ApiOperation({ summary: 'Auto-schedule housekeeping tasks' })
  @ApiResponse({ status: 200, description: 'Tasks auto-scheduled' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.CREATE)
  async autoScheduleTasks(@Body() data: { hotelId: string; date: string }, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, data);
    return this.housekeepingService.autoScheduleTasks(hotelId, data.date);
  }

  // --- Quality Standards Endpoints ---
  @Post('quality-standards')
  @ApiOperation({ summary: 'Create a new quality standard' })
  @ApiResponse({ status: 201, description: 'Quality standard created successfully' })
  @ApiResponse({ status: 400, description: 'Bad request - validation failed' })
  @ApiResponse({ status: 409, description: 'Active standard already exists for room type' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.CREATE)
  async createQualityStandard(@Body() createData: any, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, createData);
    return this.housekeepingService.createQualityStandard(createData, tenantId, hotelId);
  }

  @Get('quality-standards')
  @ApiOperation({ summary: 'Get all quality standards with optional filtering' })
  @ApiResponse({ status: 200, description: 'Quality standards retrieved successfully' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiQuery({ name: 'roomType', required: false, description: 'Filter by room type' })
  @ApiQuery({ name: 'isActive', required: false, type: Boolean, description: 'Filter by active status' })
  @ApiQuery({ name: 'effectiveDate', required: false, type: Date, description: 'Filter by effective date (ISO format)' })
  @Resource(CasbinResource.CLEANING_TASK)
  @Action(CasbinAction.READ)
  async getAllQualityStandards(@Query() query: any, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.housekeepingService.getAllQualityStandards(tenantId, hotelId, query);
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
  async getQualityStandardsStatistics(@Query() query: any, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.housekeepingService.getQualityStandardsStatistics(tenantId, hotelId, query);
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
    @Query() query: any,
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.housekeepingService.getActiveQualityStandardByRoomType(roomType, tenantId, hotelId);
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
    @Query() query: any,
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.housekeepingService.getQualityStandardById(id, tenantId, hotelId);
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
    @Body() updateData: any,
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, updateData);
    return this.housekeepingService.updateQualityStandard(id, updateData, tenantId, hotelId);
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
    @Query() query: any,
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.housekeepingService.deactivateQualityStandard(id, tenantId, hotelId);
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
    @Query() query: any,
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.housekeepingService.deleteQualityStandard(id, tenantId, hotelId);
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
    @Body() startData: { staffId: string; notes?: string },
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, startData);
    return this.housekeepingService.startTaskTimer(taskId, startData, tenantId, hotelId);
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
    @Body() pauseData: { staffId: string; reason?: string; notes?: string },
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, pauseData);
    return this.housekeepingService.pauseTaskTimer(taskId, pauseData, tenantId, hotelId);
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
    @Body() resumeData: { staffId: string; notes?: string },
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, resumeData);
    return this.housekeepingService.resumeTaskTimer(taskId, resumeData, tenantId, hotelId);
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
    @Body() stopData: { staffId: string; notes?: string; completionData?: any },
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, stopData);
    return this.housekeepingService.stopTaskTimer(taskId, stopData, tenantId, hotelId);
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
    @Query() query: any,
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.housekeepingService.getTaskTimerStats(taskId, query.staffId, tenantId, hotelId);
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
    @Query() query: any,
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.housekeepingService.getTaskTimers(taskId, tenantId, hotelId, query);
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
    @Body() reviewData: { reviewedBy: string; reviewNotes: string; reviewData?: any },
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, reviewData);
    return this.housekeepingService.reviewTimer(timerId, reviewData, tenantId, hotelId);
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
  async getTimerReport(
    @Query() query: any,
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.housekeepingService.getTimerReport(tenantId, hotelId, query);
  }

  // --- Notification Endpoints ---
  @Post('notifications')
  @ApiOperation({ summary: 'Create a new notification' })
  @ApiResponse({ status: 201, description: 'Notification created successfully' })
  @ApiResponse({ status: 400, description: 'Bad request - validation failed' })
  @Resource(CasbinResource.HOUSEKEEPING_STAFF)
  @Action(CasbinAction.CREATE)
  async createNotification(
    @Body() createData: any,
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, createData);
    return this.housekeepingService.createNotification(createData, tenantId, hotelId);
  }

  @Post('notifications/send-from-template')
  @ApiOperation({ summary: 'Send notification using a template' })
  @ApiResponse({ status: 201, description: 'Notification sent successfully using template' })
  @ApiResponse({ status: 400, description: 'Bad request - validation failed' })
  @ApiResponse({ status: 404, description: 'Template not found' })
  @Resource(CasbinResource.HOUSEKEEPING_STAFF)
  @Action(CasbinAction.CREATE)
  async sendNotificationFromTemplate(
    @Body() sendData: any,
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, sendData);
    return this.housekeepingService.sendNotificationFromTemplate(sendData, tenantId, hotelId);
  }

  @Post('notifications/bulk')
  @ApiOperation({ summary: 'Send bulk notifications to multiple recipients' })
  @ApiResponse({ status: 201, description: 'Bulk notifications sent successfully' })
  @ApiResponse({ status: 400, description: 'Bad request - validation failed' })
  @Resource(CasbinResource.HOUSEKEEPING_STAFF)
  @Action(CasbinAction.CREATE)
  async sendBulkNotifications(
    @Body() bulkData: any,
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, bulkData);
    return this.housekeepingService.sendBulkNotifications(bulkData, tenantId, hotelId);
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
    @Query() query: any,
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.housekeepingService.getNotifications(recipientId, tenantId, hotelId, query);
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
    @Query() query: any,
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.housekeepingService.getUnreadNotificationCount(recipientId, tenantId, hotelId);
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
    @Query() query: any,
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.housekeepingService.getNotificationStats(recipientId, tenantId, hotelId, query);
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
    @Body() readData: { isRead: boolean },
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, readData);
    return this.housekeepingService.markNotificationAsRead(id, readData, tenantId, hotelId);
  }

  @Patch('notifications/recipient/:recipientId/mark-all-read')
  @ApiOperation({ summary: 'Mark all notifications as read for a recipient' })
  @ApiResponse({ status: 200, description: 'All notifications marked as read' })
  @ApiParam({ name: 'recipientId', description: 'Recipient User ID' })
  @Resource(CasbinResource.HOUSEKEEPING_STAFF)
  @Action(CasbinAction.UPDATE)
  async markAllNotificationsAsRead(
    @Param('recipientId') recipientId: string,
    @Query() query: any,
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.housekeepingService.markAllNotificationsAsRead(recipientId, tenantId, hotelId, query);
  }

  @Delete('notifications/:id')
  @ApiOperation({ summary: 'Delete a notification' })
  @ApiResponse({ status: 204, description: 'Notification deleted successfully' })
  @ApiResponse({ status: 404, description: 'Notification not found' })
  @ApiParam({ name: 'id', description: 'Notification ID' })
  @Resource(CasbinResource.HOUSEKEEPING_STAFF)
  @Action(CasbinAction.DELETE)
  async deleteNotification(
    @Param('id') id: string,
    @Query() query: any,
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.housekeepingService.deleteNotification(id, tenantId, hotelId);
  }

  // --- Analytics Endpoints ---
  @Post('analytics/metrics/calculate')
  @ApiOperation({ summary: 'Calculate a specific performance metric' })
  @ApiResponse({ status: 201, description: 'Metric calculated successfully' })
  @ApiResponse({ status: 400, description: 'Bad request - validation failed' })
  @Resource(CasbinResource.HOUSEKEEPING_MANAGER)
  @Action(CasbinAction.CREATE)
  async calculateMetric(
    @Body() calculateData: any,
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, calculateData);
    return this.housekeepingService.calculateMetric(calculateData, tenantId, hotelId);
  }

  @Post('analytics/metrics/query')
  @ApiOperation({ summary: 'Query performance metrics with filtering and analysis' })
  @ApiResponse({ status: 200, description: 'Metrics retrieved successfully' })
  @Resource(CasbinResource.HOUSEKEEPING_MANAGER)
  @Action(CasbinAction.READ)
  async queryMetrics(
    @Body() queryData: any,
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, queryData);
    return this.housekeepingService.queryMetrics(queryData, tenantId, hotelId);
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
    @Query() query: any,
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.housekeepingService.getAnalyticsDashboardSummary(tenantId, hotelId, query);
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
  async getAnalyticsKPIs(
    @Query() query: any,
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.housekeepingService.getAnalyticsKPIs(tenantId, hotelId, query);
  }

  @Get('analytics/reports/performance')
  @ApiOperation({ summary: 'Generate comprehensive performance report' })
  @ApiResponse({ status: 200, description: 'Performance report generated successfully' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiQuery({ name: 'startDate', required: true, description: 'Report start date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'endDate', required: true, description: 'Report end date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'includeStaffBreakdown', required: false, type: Boolean, description: 'Include staff performance breakdown' })
  @ApiQuery({ name: 'includeRoomTypeAnalysis', required: false, type: Boolean, description: 'Include room type analysis' })
  @ApiQuery({ name: 'includeEfficiencyMetrics', required: false, type: Boolean, description: 'Include efficiency metrics' })
  @Resource(CasbinResource.HOUSEKEEPING_MANAGER)
  @Action(CasbinAction.READ)
  async generatePerformanceReport(
    @Query() query: any,
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.housekeepingService.generatePerformanceReport(tenantId, hotelId, query);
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
    @Query() query: any,
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.housekeepingService.getAnalyticsTrends(metricType, tenantId, hotelId, query);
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
  async getAnalyticsComparison(
    @Query() query: any,
    @Req() req: any
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.housekeepingService.getAnalyticsComparison(tenantId, hotelId, query);
  }
}
