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
    return this.housekeepingService.createStaff({ ...createStaffDto, tenantId, hotelId });
  }

  @Get('staff')
  @ApiOperation({ summary: 'Get all staff members for a hotel' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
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
    return this.housekeepingService.findAllStaff(tenantId, hotelId, { page, limit });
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

  // Test endpoint without authentication
  @Public()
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

  // Mock staff endpoint for testing
  @Public()
  @Get('mock/staff')
  @ApiOperation({ summary: 'Mock staff data for testing' })
  @ApiResponse({ status: 200, description: 'Mock staff data' })
  async getMockStaff() {
    return {
      statusCode: 200,
      data: [
        {
          id: '1',
          fullName: 'Maria Garcia',
          email: 'maria@hotel.com',
          phone: '+1234567890',
          position: 'Housekeeper',
          status: 'AVAILABLE',
          shiftStart: '08:00',
          shiftEnd: '16:00',
          skills: ['Deep Cleaning', 'Guest Services'],
          rating: 4.8,
          totalTasksCompleted: 125,
          currentTasksCount: 2
        },
        {
          id: '2',
          fullName: 'John Smith',
          email: 'john@hotel.com',
          phone: '+1234567891',
          position: 'Maintenance Staff',
          status: 'BUSY',
          shiftStart: '07:00',
          shiftEnd: '15:00',
          skills: ['Maintenance', 'Electrical', 'Plumbing'],
          rating: 4.6,
          totalTasksCompleted: 89,
          currentTasksCount: 4
        },
        {
          id: '3',
          fullName: 'Sarah Johnson',
          email: 'sarah@hotel.com',
          phone: '+1234567892',
          position: 'Supervisor',
          status: 'AVAILABLE',
          shiftStart: '09:00',
          shiftEnd: '17:00',
          skills: ['Management', 'Quality Control', 'Training'],
          rating: 4.9,
          totalTasksCompleted: 67,
          currentTasksCount: 1
        }
      ]
    };
  }

  // Mock automation status endpoint for testing
  @Public()
  @Get('mock/automation-status')
  @ApiOperation({ summary: 'Mock automation status for testing' })
  @ApiResponse({ status: 200, description: 'Mock automation status' })
  async getMockAutomationStatus() {
    return {
      tenantId: '550e8400-e29b-41d4-a716-446655440000',
      hotelId: '550e8400-e29b-41d4-a716-446655440001',
      automationEnabled: true,
      lastRunTimes: {
        autoAssignment: new Date(Date.now() - 5 * 60 * 1000).toISOString(), // 5 minutes ago
        taskCreation: new Date(Date.now() - 8 * 60 * 1000).toISOString(), // 8 minutes ago
        overdueProcessing: new Date(Date.now() - 12 * 60 * 1000).toISOString(), // 12 minutes ago
      },
      activeRules: {
        checkoutAutomation: true,
        checkinAutomation: true,
        autoAssignment: true,
        overdueMonitoring: true,
      },
      stats: {
        tasksAutoAssigned: 45,
        tasksAutoCreated: 32,
        overdueTasksProcessed: 8,
        automationSuccessRate: 92.5,
      }
    };
  }

  // Mock cleaning tasks endpoint for testing
  @Public()
  @Get('mock/cleaning-tasks')
  @ApiOperation({ summary: 'Mock cleaning tasks for testing' })
  @ApiResponse({ status: 200, description: 'Mock cleaning tasks' })
  async getMockCleaningTasks() {
    return {
      statusCode: 200,
      data: [
        {
          id: '1',
          roomId: 'room-101',
          roomNumber: '101',
          taskType: 'CHECKOUT_CLEANING',
          status: 'IN_PROGRESS',
          priority: 'HIGH',
          assignedTo: {
            id: '1',
            fullName: 'Maria Garcia'
          },
          estimatedDuration: 45,
          description: 'Standard checkout cleaning for room 101',
          scheduledFor: new Date(Date.now() + 1 * 60 * 60 * 1000).toISOString(), // 1 hour from now
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        },
        {
          id: '2',
          roomId: 'room-205',
          roomNumber: '205',
          taskType: 'MAINTENANCE',
          status: 'PENDING',
          priority: 'MEDIUM',
          estimatedDuration: 30,
          description: 'Fix bathroom faucet in room 205',
          scheduledFor: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(), // 2 hours from now
          createdAt: new Date(Date.now() - 10 * 60 * 1000).toISOString(), // 10 minutes ago
          updatedAt: new Date(Date.now() - 10 * 60 * 1000).toISOString()
        },
        {
          id: '3',
          roomId: 'room-312',
          roomNumber: '312',
          taskType: 'DEEP_CLEANING',
          status: 'COMPLETED',
          priority: 'LOW',
          assignedTo: {
            id: '3',
            fullName: 'Sarah Johnson'
          },
          estimatedDuration: 60,
          description: 'Monthly deep cleaning for room 312',
          scheduledFor: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(), // 1 hour ago
          completedAt: new Date(Date.now() - 10 * 60 * 1000).toISOString(), // 10 minutes ago
          createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
          updatedAt: new Date(Date.now() - 10 * 60 * 1000).toISOString()
        }
      ]
    };
  }
}
