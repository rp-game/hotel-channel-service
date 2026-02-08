import { 
  Controller, 
  Post, 
  Get, 
  Put, 
  Delete,
  Body, 
  Param, 
  Query, 
  Headers,
  Req,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  UploadedFiles,
  HttpCode,
  HttpStatus
} from '@nestjs/common';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { 
  ApiTags, 
  ApiOperation, 
  ApiResponse, 
  ApiBearerAuth, 
  ApiQuery, 
  ApiParam,
  ApiBody,
  ApiConsumes
} from '@nestjs/swagger';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource } from '../casbin/interfaces/casbin.constants';
import { CasbinAction } from '../casbin/interfaces/casbin.constants';

import { StaffMobileService } from './staff-mobile.service';

// DTOs
import { ZaloAuthDto, LinkZaloAccountDto, SelectHotelDto, MobileAuthResponse, StaffHotelInfo } from './dto/mobile-auth.dto';
import { MobileTaskDto, QuickCompleteTaskDto, MobileTaskUpdateDto, MobileTaskListResponse } from './dto/mobile-task.dto';
import { MobileCheckoutDto, QRCheckoutDto, CheckoutInfoDto, MobileCheckoutResponse, CompleteCheckoutDto } from './dto/mobile-checkout.dto';
import { RegisterDeviceDto, SendNotificationDto, MarkNotificationReadDto, NotificationListResponse, DeviceRegistrationResponse, NotificationSettingsDto } from './dto/mobile-notification.dto';
import { MobileDashboardDto, QuickActionExecuteDto, QuickActionResponse, ClockInOutDto, QuickActionParametersDto } from './dto/mobile-dashboard.dto';
import { StaffProfileDto, PublicUserDto, PublicUserListResponse, UpdateProfileDto } from './dto/mobile-user.dto';

// Extended DTOs for new endpoints
import { 
  ChangePasswordDto, 
  ChangePasswordResponseDto,
  AvatarUploadResponseDto,
  StaffScheduleRequestDto,
  StaffScheduleResponseDto,
  PerformanceDataDto,
  FeedbackDto,
  FeedbackResponseDto,
  MarkAllNotificationsReadDto,
  MarkAllNotificationsResponseDto,
  UnregisterDeviceDto,
  UnregisterDeviceResponseDto,
  QuickCompleteTaskResponseDto
} from './dto/mobile-staff-extensions.dto';

@ApiTags('staff-mobile')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('staff')
export class StaffMobileController {
  constructor(private readonly staffMobileService: StaffMobileService) {}

  // ==================== AUTHENTICATION ENDPOINTS ====================


  @Post('auth/zalo')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Authenticate staff with Zalo OAuth' })
  @ApiResponse({ status: 200, description: 'Zalo authentication successful', type: MobileAuthResponse })
  @ApiResponse({ status: 401, description: 'Zalo authentication failed' })
  @Resource(CasbinResource.AUTH)
  @Action(CasbinAction.LOGIN)
  async authenticateWithZalo(@Body() zaloAuthDto: ZaloAuthDto): Promise<MobileAuthResponse> {
    const response = await this.staffMobileService.authenticateWithZalo(zaloAuthDto);
    return handleNatsResponse(response, 'Zalo authentication failed', HttpStatus.UNAUTHORIZED);
  }

  @Post('link-zalo-account')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Link Zalo account to existing staff account' })
  @ApiResponse({ status: 201, description: 'Account linking successful' })
  @ApiResponse({ status: 400, description: 'Invalid linking code or staff not found' })
  @Resource(CasbinResource.USER)
  @Action(CasbinAction.UPDATE)
  async linkZaloAccount(@Body() linkZaloAccountDto: LinkZaloAccountDto): Promise<{ message: string }> {
    const response = await this.staffMobileService.linkZaloAccount(linkZaloAccountDto);
    return handleNatsResponse(response, 'Failed to link Zalo account', HttpStatus.BAD_REQUEST);
  }

  @Get('hotels')
  @ApiOperation({ summary: 'Get accessible hotels for staff member' })
  @ApiResponse({ status: 200, description: 'Staff hotels retrieved successfully', type: [StaffHotelInfo] })
  @Resource(CasbinResource.USER)
  @Action(CasbinAction.READ)
  async getStaffHotels(
    @Req() req: any,
    @Headers('X-Tenant-ID') tenantId: string
  ) {
    const staffId = req.user?.sub || req.user?.id;
    const response = await this.staffMobileService.getStaffHotels(staffId, tenantId);
    return handleNatsResponse(response, 'Failed to get staff hotels', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Post('select-hotel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Select working hotel for current session' })
  @ApiResponse({ status: 200, description: 'Hotel selection successful' })
  @Resource(CasbinResource.USER)
  @Action(CasbinAction.UPDATE)
  async selectHotel(
    @Req() req: any,
    @Body() selectHotelDto: SelectHotelDto
  ) {
    const staffId = req.user?.sub || req.user?.id;
    const response = await this.staffMobileService.selectHotel(staffId, selectHotelDto);
    return handleNatsResponse(response, 'Failed to select hotel', HttpStatus.BAD_REQUEST);
  }

  @Get('user/:userId/public-info')
  @ApiOperation({ summary: 'Get public info of a user (name, email only)' })
  @ApiParam({ name: 'userId', description: 'User ID to get public info' })
  @ApiResponse({ status: 200, description: 'Public user info retrieved successfully' })
  @Resource(CasbinResource.USER)
  @Action(CasbinAction.PUBLIC_READ)
  async getUserPublicInfo(
    @Param('userId') userId: string,
    @Headers('X-Tenant-ID') tenantId: string
  ) {
    const response = await this.staffMobileService.getUserPublicInfo(userId, tenantId);
    return handleNatsResponse(response, 'User not found', HttpStatus.NOT_FOUND);
  }

  @Get('users/public-list')
  @ApiOperation({ summary: 'List public info of all users (name, email only)' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Items per page' })
  @ApiQuery({ name: 'search', required: false, type: String, description: 'Search by name or email' })
  @ApiResponse({ status: 200, description: 'Public user list retrieved successfully', type: PublicUserListResponse })
  @Resource(CasbinResource.USER)
  @Action(CasbinAction.PUBLIC_READ)
  async getUsersPublicList(
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string,
    @Query('page') page = 1,
    @Query('limit') limit = 20,
    @Query('search') search?: string
  ) {
    const response = await this.staffMobileService.getUsersPublicList(tenantId, hotelId, page, limit, search);
    return handleNatsResponse(response, 'Failed to get users list', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('profile')
  @ApiOperation({ summary: 'Get current user profile' })
  @ApiResponse({ status: 200, description: 'User profile retrieved successfully', type: StaffProfileDto })
  @Resource(CasbinResource.USER)
  @Action(CasbinAction.PROFILE)
  async getCurrentUserProfile(
    @Req() req: any,
    @Headers('X-Tenant-ID') tenantId: string
  ) {
    const staffId = req.user?.sub || req.user?.id;
    const response = await this.staffMobileService.getCurrentUserProfile(staffId, tenantId);
    return handleNatsResponse(response, 'Failed to get user profile', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Put('profile')
  @ApiOperation({ summary: 'Update current user profile' })
  @ApiResponse({ status: 200, description: 'User profile updated successfully', type: StaffProfileDto })
  @Resource(CasbinResource.USER)
  @Action(CasbinAction.PROFILE)
  async updateCurrentUserProfile(
    @Req() req: any,
    @Headers('X-Tenant-ID') tenantId: string,
    @Body() updateProfileDto: UpdateProfileDto
  ) {
    const staffId = req.user?.sub || req.user?.id;
    const response = await this.staffMobileService.updateCurrentUserProfile(staffId, tenantId, updateProfileDto);
    return handleNatsResponse(response, 'Failed to update user profile', HttpStatus.BAD_REQUEST);
  }

  @Post('change-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Change user password' })
  @ApiResponse({ status: 200, description: 'Password changed successfully', type: ChangePasswordResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid current password or weak new password' })
  @Resource(CasbinResource.USER)
  @Action(CasbinAction.UPDATE)
  async changePassword(
    @Req() req: any,
    @Headers('X-Tenant-ID') tenantId: string,
    @Body() changePasswordDto: ChangePasswordDto
  ) {
    const staffId = req.user?.sub || req.user?.id;
    const response = await this.staffMobileService.changePassword(staffId, tenantId, changePasswordDto);
    return handleNatsResponse(response, 'Failed to change password', HttpStatus.BAD_REQUEST);
  }

  @Post('avatar')
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(FileInterceptor('avatar'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload user avatar' })
  @ApiBody({
    description: 'Avatar image file',
    schema: {
      type: 'object',
      properties: {
        avatar: { type: 'string', format: 'binary' }
      }
    }
  })
  @ApiResponse({ status: 201, description: 'Avatar uploaded successfully', type: AvatarUploadResponseDto })
  @Resource(CasbinResource.USER)
  @Action(CasbinAction.UPDATE)
  async uploadAvatar(
    @UploadedFile() file: any,
    @Req() req: any,
    @Headers('X-Tenant-ID') tenantId: string
  ) {
    const staffId = req.user?.sub || req.user?.id;
    const response = await this.staffMobileService.uploadAvatar(staffId, tenantId, file);
    return handleNatsResponse(response, 'Failed to upload avatar', HttpStatus.BAD_REQUEST);
  }

  @Get('schedule')
  @ApiOperation({ summary: 'Get staff work schedule' })
  @ApiQuery({ name: 'startDate', required: true, description: 'Start date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'endDate', required: true, description: 'End date (YYYY-MM-DD)' })
  @ApiResponse({ status: 200, description: 'Work schedule retrieved successfully', type: StaffScheduleResponseDto })
  @Resource(CasbinResource.USER)
  @Action(CasbinAction.READ)
  async getStaffSchedule(
    @Req() req: any,
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string
  ) {
    const staffId = req.user?.sub || req.user?.id;
    const response = await this.staffMobileService.getStaffSchedule(staffId, tenantId, hotelId, startDate, endDate);
    return handleNatsResponse(response, 'Failed to get staff schedule', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('performance')
  @ApiOperation({ summary: 'Get staff performance metrics' })
  @ApiResponse({ status: 200, description: 'Performance data retrieved successfully', type: PerformanceDataDto })
  @Resource(CasbinResource.USER)
  @Action(CasbinAction.READ)
  async getStaffPerformance(
    @Req() req: any,
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string
  ) {
    const staffId = req.user?.sub || req.user?.id;
    const response = await this.staffMobileService.getStaffPerformance(staffId, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to get staff performance', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Post('feedback')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Submit feedback' })
  @ApiResponse({ status: 201, description: 'Feedback submitted successfully', type: FeedbackResponseDto })
  @Resource(CasbinResource.USER)
  @Action(CasbinAction.CREATE)
  async submitFeedback(
    @Req() req: any,
    @Headers('X-Tenant-ID') tenantId: string,
    @Body() feedbackDto: FeedbackDto
  ) {
    const staffId = req.user?.sub || req.user?.id;
    const response = await this.staffMobileService.submitFeedback(staffId, tenantId, feedbackDto);
    return handleNatsResponse(response, 'Failed to submit feedback', HttpStatus.BAD_REQUEST);
  }

  // ==================== TASK MANAGEMENT ENDPOINTS ====================

  @Get('tasks/mobile')
  @ApiOperation({ summary: 'Get mobile-optimized task list for staff' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Items per page' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter by task status' })
  @ApiQuery({ name: 'priority', required: false, description: 'Filter by task priority' })
  @ApiQuery({ name: 'type', required: false, description: 'Filter by task type' })
  @ApiResponse({ status: 200, description: 'Mobile tasks retrieved successfully', type: MobileTaskListResponse })
  @Resource(CasbinResource.HOUSEKEEPING)
  @Action(CasbinAction.READ)
  async getMobileTasks(
    @Req() req: any,
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string,
    @Query('page') page = 1,
    @Query('limit') limit = 20,
    @Query('status') status?: string,
    @Query('priority') priority?: string,
    @Query('type') type?: string
  ) {
    const staffId = req.user?.sub || req.user?.id;
    const filters = { status, priority, type };
    const response = await this.staffMobileService.getMobileTasks(staffId, tenantId, hotelId, page, limit, filters);
    return handleNatsResponse(response, 'Failed to get mobile tasks', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('tasks/recent')
  @ApiOperation({ summary: 'Get recent tasks for staff' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of recent tasks' })
  @ApiResponse({ status: 200, description: 'Recent tasks retrieved successfully' })
  @Resource(CasbinResource.HOUSEKEEPING)
  @Action(CasbinAction.READ)
  async getRecentTasks(
    @Req() req: any,
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string,
    @Query('limit') limit = 10
  ) {
    const staffId = req.user?.sub || req.user?.id;
    const response = await this.staffMobileService.getRecentTasks(staffId, tenantId, hotelId, limit);
    return handleNatsResponse(response, 'Failed to get recent tasks', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('tasks/:taskId')
  @ApiOperation({ summary: 'Get task details by ID' })
  @ApiParam({ name: 'taskId', description: 'Task ID to retrieve' })
  @ApiResponse({ status: 200, description: 'Task details retrieved successfully', type: MobileTaskDto })
  @Resource(CasbinResource.HOUSEKEEPING)
  @Action(CasbinAction.READ)
  async getTaskById(
    @Param('taskId') taskId: string,
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string
  ) {
    const response = await this.staffMobileService.getTaskById(taskId, tenantId, hotelId);
    return handleNatsResponse(response, 'Task not found', HttpStatus.NOT_FOUND);
  }

  @Get('tasks/stats')
  @ApiOperation({ summary: 'Get task statistics for staff' })
  @ApiResponse({ status: 200, description: 'Task statistics retrieved successfully' })
  @Resource(CasbinResource.HOUSEKEEPING)
  @Action(CasbinAction.READ)
  async getTaskStats(
    @Req() req: any,
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string
  ) {
    const staffId = req.user?.sub || req.user?.id;
    const response = await this.staffMobileService.getTaskStats(staffId, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to get task statistics', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('tasks/search')
  @ApiOperation({ summary: 'Search tasks' })
  @ApiQuery({ name: 'q', required: true, description: 'Search query' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter by status' })
  @ApiQuery({ name: 'type', required: false, description: 'Filter by type' })
  @ApiResponse({ status: 200, description: 'Search results retrieved successfully' })
  @Resource(CasbinResource.HOUSEKEEPING)
  @Action(CasbinAction.READ)
  async searchTasks(
    @Req() req: any,
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string,
    @Query('q') query: string,
    @Query('status') status?: string,
    @Query('type') type?: string
  ) {
    const staffId = req.user?.sub || req.user?.id;
    const response = await this.staffMobileService.searchTasks(staffId, tenantId, hotelId, query, { status, type });
    return handleNatsResponse(response, 'Failed to search tasks', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('tasks/room/:roomNumber')
  @ApiOperation({ summary: 'Get tasks for specific room' })
  @ApiParam({ name: 'roomNumber', description: 'Room number to get tasks for' })
  @ApiResponse({ status: 200, description: 'Room tasks retrieved successfully' })
  @Resource(CasbinResource.HOUSEKEEPING)
  @Action(CasbinAction.READ)
  async getRoomTasks(
    @Param('roomNumber') roomNumber: string,
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string
  ) {
    const response = await this.staffMobileService.getRoomTasks(roomNumber, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to get room tasks', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Post('tasks/:taskId/start')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Start a task' })
  @ApiParam({ name: 'taskId', description: 'Task ID to start' })
  @ApiResponse({ status: 200, description: 'Task started successfully' })
  @Resource(CasbinResource.HOUSEKEEPING)
  @Action(CasbinAction.UPDATE)
  async startTask(
    @Param('taskId') taskId: string,
    @Req() req: any,
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string
  ) {
    const staffId = req.user?.sub || req.user?.id;
    const response = await this.staffMobileService.startTask(taskId, staffId, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to start task', HttpStatus.BAD_REQUEST);
  }

  @Post('tasks/:taskId/pause')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Pause a task' })
  @ApiParam({ name: 'taskId', description: 'Task ID to pause' })
  @ApiResponse({ status: 200, description: 'Task paused successfully' })
  @Resource(CasbinResource.HOUSEKEEPING)
  @Action(CasbinAction.UPDATE)
  async pauseTask(
    @Param('taskId') taskId: string,
    @Req() req: any,
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string
  ) {
    const staffId = req.user?.sub || req.user?.id;
    const response = await this.staffMobileService.pauseTask(taskId, staffId, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to pause task', HttpStatus.BAD_REQUEST);
  }

  @Post('tasks/:taskId/resume')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Resume a task' })
  @ApiParam({ name: 'taskId', description: 'Task ID to resume' })
  @ApiResponse({ status: 200, description: 'Task resumed successfully' })
  @Resource(CasbinResource.HOUSEKEEPING)
  @Action(CasbinAction.UPDATE)
  async resumeTask(
    @Param('taskId') taskId: string,
    @Req() req: any,
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string
  ) {
    const staffId = req.user?.sub || req.user?.id;
    const response = await this.staffMobileService.resumeTask(taskId, staffId, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to resume task', HttpStatus.BAD_REQUEST);
  }

  @Post('tasks/:taskId/notes')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Add notes to a task' })
  @ApiParam({ name: 'taskId', description: 'Task ID to add notes to' })
  @ApiResponse({ status: 200, description: 'Notes added successfully' })
  @Resource(CasbinResource.HOUSEKEEPING)
  @Action(CasbinAction.UPDATE)
  async addTaskNotes(
    @Param('taskId') taskId: string,
    @Req() req: any,
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string,
    @Body() notesDto: { notes: string }
  ) {
    const staffId = req.user?.sub || req.user?.id;
    const response = await this.staffMobileService.addTaskNotes(taskId, staffId, tenantId, hotelId, notesDto.notes);
    return handleNatsResponse(response, 'Failed to add task notes', HttpStatus.BAD_REQUEST);
  }

  @Post('tasks/:taskId/quick-complete')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Quick complete a task with one tap' })
  @ApiParam({ name: 'taskId', description: 'Task ID to complete' })
  @ApiResponse({ status: 200, description: 'Task completed successfully', type: QuickCompleteTaskResponseDto })
  @Resource(CasbinResource.HOUSEKEEPING)
  @Action(CasbinAction.UPDATE)
  async quickCompleteTask(
    @Param('taskId') taskId: string,
    @Req() req: any,
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string,
    @Body() quickCompleteDto: QuickCompleteTaskDto
  ) {
    const staffId = req.user?.sub || req.user?.id;
    const response = await this.staffMobileService.quickCompleteTask(taskId, staffId, tenantId, hotelId, quickCompleteDto);
    return handleNatsResponse(response, 'Failed to quick complete task', HttpStatus.BAD_REQUEST);
  }

  @Put('tasks/:taskId/mobile-update')
  @ApiOperation({ summary: 'Update task with mobile-specific data' })
  @ApiParam({ name: 'taskId', description: 'Task ID to update' })
  @ApiResponse({ status: 200, description: 'Task updated successfully' })
  @Resource(CasbinResource.HOUSEKEEPING)
  @Action(CasbinAction.UPDATE)
  async updateMobileTask(
    @Param('taskId') taskId: string,
    @Req() req: any,
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string,
    @Body() updateDto: MobileTaskUpdateDto
  ) {
    const staffId = req.user?.sub || req.user?.id;
    const response = await this.staffMobileService.updateMobileTask(taskId, staffId, tenantId, hotelId, updateDto);
    return handleNatsResponse(response, 'Failed to update mobile task', HttpStatus.BAD_REQUEST);
  }

  // ==================== CHECKOUT ENDPOINTS ====================

  @Get('rooms/:roomNumber/checkout-info')
  @ApiOperation({ summary: 'Get checkout information for a room' })
  @ApiParam({ name: 'roomNumber', description: 'Room number to get checkout info for' })
  @ApiQuery({ name: 'bookingId', description: 'Booking ID (optional, if provided will be used instead of room lookup)', required: false })
  @ApiResponse({ status: 200, description: 'Checkout info retrieved successfully', type: CheckoutInfoDto })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async getCheckoutInfo(
    @Param('roomNumber') roomNumber: string,
    @Query('bookingId') bookingId: string,
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string
  ) {
    const response = await this.staffMobileService.getCheckoutInfo(bookingId || roomNumber, tenantId, hotelId, !!bookingId);
    return handleNatsResponse(response, 'Failed to get checkout info', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('rooms/:roomNumber/checkout-detail')
  @ApiOperation({ summary: 'Get detailed checkout information for a room' })
  @ApiParam({ name: 'roomNumber', description: 'Room number to get checkout detail for' })
  @ApiResponse({ status: 200, description: 'Checkout detail retrieved successfully' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async getCheckoutDetail(
    @Param('roomNumber') roomNumber: string,
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string
  ) {
    const response = await this.staffMobileService.getCheckoutDetail(roomNumber, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to get checkout detail', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Post('rooms/:roomNumber/mobile-checkout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Perform mobile checkout for a room' })
  @ApiParam({ name: 'roomNumber', description: 'Room number to checkout' })
  @ApiQuery({ name: 'bookingId', description: 'Booking ID (required for NATS operation)', required: false })
  @ApiResponse({ status: 200, description: 'Mobile checkout successful', type: MobileCheckoutResponse })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.UPDATE)
  async performMobileCheckout(
    @Param('roomNumber') roomNumber: string,
    @Query('bookingId') bookingId: string,
    @Req() req: any,
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string,
    @Body() checkoutDto: MobileCheckoutDto
  ) {
    const staffId = req.user?.sub || req.user?.id;
    const response = await this.staffMobileService.performMobileCheckout(bookingId || roomNumber, staffId, tenantId, hotelId, checkoutDto);
    return handleNatsResponse(response, 'Failed to perform mobile checkout', HttpStatus.BAD_REQUEST);
  }

  @Post('checkout/qr-scan')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Perform checkout by scanning QR code' })
  @ApiResponse({ status: 200, description: 'QR checkout successful', type: MobileCheckoutResponse })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.UPDATE)
  async performQRCheckout(
    @Req() req: any,
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string,
    @Body() qrCheckoutDto: QRCheckoutDto
  ) {
    const staffId = req.user?.sub || req.user?.id;
    const response = await this.staffMobileService.performQRCheckout(staffId, tenantId, hotelId, qrCheckoutDto);
    return handleNatsResponse(response, 'Failed to perform QR checkout', HttpStatus.BAD_REQUEST);
  }

  @Get('checkout/stats/today')
  @ApiOperation({ summary: 'Get today\'s checkout statistics' })
  @ApiResponse({ status: 200, description: 'Today\'s checkout stats retrieved successfully', type: () => require('./dto/mobile-checkout-response.dto').CheckoutStatsDto })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async getTodayCheckoutStats(
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string
  ) {
    const response = await this.staffMobileService.getTodayCheckoutStats(tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to get today checkout stats', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('checkout/history')
  @ApiOperation({ summary: 'Get checkout history' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Items per page' })
  @ApiResponse({ status: 200, description: 'Checkout history retrieved successfully', type: () => require('./dto/mobile-checkout-response.dto').CheckoutHistoryResponseDto })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async getCheckoutHistory(
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string,
    @Query('page') page = 1,
    @Query('limit') limit = 20
  ) {
    const response = await this.staffMobileService.getCheckoutHistory('', tenantId, hotelId, page, limit);
    return handleNatsResponse(response, 'Failed to get checkout history', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('checkout/search')
  @ApiOperation({ summary: 'Search checkouts' })
  @ApiQuery({ name: 'q', required: true, description: 'Search query' })
  @ApiResponse({ status: 200, description: 'Checkout search results retrieved successfully', type: () => require('./dto/mobile-checkout-response.dto').SearchCheckoutsResponseDto })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async searchCheckouts(
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string,
    @Query('q') query: string
  ) {
    const response = await this.staffMobileService.searchCheckouts(tenantId, hotelId, query);
    return handleNatsResponse(response, 'Failed to search checkouts', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Post('checkout/validate-qr')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Validate QR code for checkout' })
  @ApiBody({ type: () => require('./dto/mobile-checkout-request.dto').ValidateQRCodeDto })
  @ApiResponse({ status: 200, description: 'QR code validation result', type: () => require('./dto/mobile-checkout-response.dto').QRValidationResultDto })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async validateQRCode(
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string,
    @Body() qrDto: any
  ) {
    const response = await this.staffMobileService.validateQRCode(tenantId, hotelId, qrDto.qrCode);
    return handleNatsResponse(response, 'Invalid QR code', HttpStatus.BAD_REQUEST);
  }

  @Get('rooms/ready-for-checkout')
  @ApiOperation({ summary: 'Get rooms ready for checkout' })
  @ApiResponse({ status: 200, description: 'Rooms ready for checkout retrieved successfully', type: () => require('./dto/mobile-checkout-response.dto').ReadyRoomsResponseDto })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async getRoomsReadyForCheckout(
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string
  ) {
    const response = await this.staffMobileService.getRoomsReadyForCheckout(tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to get rooms ready for checkout', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('checkout/items/:bookingId')
  @ApiOperation({ summary: 'Get checkout items and charges for a booking' })
  @ApiParam({ name: 'bookingId', description: 'Booking ID' })
  @ApiResponse({ status: 200, description: 'Checkout items retrieved successfully', type: () => require('./dto/mobile-checkout-response.dto').CheckoutItemsResponseDto })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async getCheckoutItems(
    @Param('bookingId') bookingId: string,
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string
  ) {
    const response = await this.staffMobileService.getCheckoutItems(bookingId, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to get checkout items', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Post('checkout/start')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Start checkout process for a booking' })
  @ApiBody({ type: () => require('./dto/mobile-checkout-request.dto').StartCheckoutRequestDto })
  @ApiResponse({ status: 200, description: 'Checkout process started successfully', type: () => require('./dto/mobile-checkout-response.dto').StartCheckoutResponseDto })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.UPDATE)
  async startCheckout(
    @Body() body: any,
    @Req() req: any,
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string
  ) {
    const staffId = req.user?.sub || req.user?.id;
    const response = await this.staffMobileService.startCheckout(body.bookingId, staffId, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to start checkout', HttpStatus.BAD_REQUEST);
  }

  @Post('checkout/complete')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Complete checkout process for a booking' })
  @ApiBody({ type: () => require('./dto/mobile-checkout-request.dto').CompleteCheckoutDto })
  @ApiResponse({ status: 200, description: 'Checkout process completed successfully', type: () => require('./dto/mobile-checkout-response.dto').CompleteCheckoutResponseDto })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.UPDATE)
  async completeCheckout(
    @Body() checkoutData: any,
    @Req() req: any,
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string
  ) {
    const staffId = req.user?.sub || req.user?.id;
    const response = await this.staffMobileService.completeCheckout(checkoutData.bookingId, staffId, tenantId, hotelId, checkoutData);
    return handleNatsResponse(response, 'Failed to complete checkout', HttpStatus.BAD_REQUEST);
  }

  // ==================== NOTIFICATION ENDPOINTS ====================

  @Post('notifications/register-device')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Register device for push notifications' })
  @ApiResponse({ status: 201, description: 'Device registered successfully', type: DeviceRegistrationResponse })
  @Resource(CasbinResource.USER)
  @Action(CasbinAction.UPDATE)
  async registerDevice(
    @Req() req: any,
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string,
    @Body() registerDeviceDto: RegisterDeviceDto
  ) {
    const staffId = req.user?.sub || req.user?.id;
    const response = await this.staffMobileService.registerDevice(staffId, tenantId, hotelId, registerDeviceDto);
    return handleNatsResponse(response, 'Failed to register device', HttpStatus.BAD_REQUEST);
  }

  @Get('notifications/mobile')
  @ApiOperation({ summary: 'Get mobile notification feed' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Items per page' })
  @ApiResponse({ status: 200, description: 'Notifications retrieved successfully', type: NotificationListResponse })
  @Resource(CasbinResource.NOTIFICATION)
  @Action(CasbinAction.READ)
  async getMobileNotifications(
    @Req() req: any,
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string,
    @Query('page') page = 1,
    @Query('limit') limit = 20
  ) {
    const staffId = req.user?.sub || req.user?.id;
    const response = await this.staffMobileService.getMobileNotifications(staffId, tenantId, hotelId, page, limit);
    return handleNatsResponse(response, 'Failed to get mobile notifications', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  // Alias endpoint for mobile app compatibility
  @Get('notifications')
  @ApiOperation({ summary: 'Get notifications (alias for notifications/mobile)' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Items per page' })
  @ApiResponse({ status: 200, description: 'Notifications retrieved successfully', type: NotificationListResponse })
  @Resource(CasbinResource.NOTIFICATION)
  @Action(CasbinAction.READ)
  async getNotifications(
    @Req() req: any,
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string,
    @Query('page') page = 1,
    @Query('limit') limit = 20
  ) {
    const staffId = req.user?.sub || req.user?.id;
    const response = await this.staffMobileService.getMobileNotifications(staffId, tenantId, hotelId, page, limit);
    return handleNatsResponse(response, 'Failed to get mobile notifications', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Post('notifications/mark-read')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark notifications as read' })
  @ApiResponse({ status: 200, description: 'Notifications marked as read successfully' })
  @Resource(CasbinResource.NOTIFICATION)
  @Action(CasbinAction.UPDATE)
  async markNotificationsRead(
    @Req() req: any,
    @Headers('X-Tenant-ID') tenantId: string,
    @Body() markReadDto: MarkNotificationReadDto
  ) {
    const staffId = req.user?.sub || req.user?.id;
    const response = await this.staffMobileService.markNotificationsRead(staffId, tenantId, markReadDto);
    return handleNatsResponse(response, 'Failed to mark notifications as read', HttpStatus.BAD_REQUEST);
  }

  @Post('notifications/mark-all-read')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark all notifications as read' })
  @ApiResponse({ status: 200, description: 'All notifications marked as read successfully', type: MarkAllNotificationsResponseDto })
  @Resource(CasbinResource.NOTIFICATION)
  @Action(CasbinAction.UPDATE)
  async markAllNotificationsRead(
    @Req() req: any,
    @Headers('X-Tenant-ID') tenantId: string,
    @Body() markAllReadDto?: MarkAllNotificationsReadDto
  ) {
    const staffId = req.user?.sub || req.user?.id;
    const response = await this.staffMobileService.markAllNotificationsRead(staffId, tenantId, markAllReadDto);
    return handleNatsResponse(response, 'Failed to mark all notifications as read', HttpStatus.BAD_REQUEST);
  }

  @Delete('notifications/device')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Unregister device from push notifications' })
  @ApiResponse({ status: 200, description: 'Device unregistered successfully', type: UnregisterDeviceResponseDto })
  @Resource(CasbinResource.USER)
  @Action(CasbinAction.DELETE)
  async unregisterDevice(
    @Req() req: any,
    @Headers('X-Tenant-ID') tenantId: string,
    @Body() unregisterDto: UnregisterDeviceDto
  ) {
    const staffId = req.user?.sub || req.user?.id;
    const response = await this.staffMobileService.unregisterDevice(staffId, tenantId, unregisterDto);
    return handleNatsResponse(response, 'Failed to unregister device', HttpStatus.BAD_REQUEST);
  }

  @Get('notifications/unread-count')
  @ApiOperation({ summary: 'Get unread notification count' })
  @ApiResponse({ status: 200, description: 'Unread count retrieved successfully' })
  @Resource(CasbinResource.NOTIFICATION)
  @Action(CasbinAction.READ)
  async getUnreadNotificationCount(
    @Req() req: any,
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string
  ) {
    const staffId = req.user?.sub || req.user?.id;
    const response = await this.staffMobileService.getUnreadNotificationCount(staffId, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to get unread notification count', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Delete('notifications/:notificationId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a specific notification' })
  @ApiParam({ name: 'notificationId', description: 'Notification ID to delete' })
  @ApiResponse({ status: 200, description: 'Notification deleted successfully' })
  @Resource(CasbinResource.NOTIFICATION)
  @Action(CasbinAction.DELETE)
  async deleteNotification(
    @Param('notificationId') notificationId: string,
    @Req() req: any,
    @Headers('X-Tenant-ID') tenantId: string
  ) {
    const staffId = req.user?.sub || req.user?.id;
    const response = await this.staffMobileService.deleteNotification(notificationId, staffId, tenantId);
    return handleNatsResponse(response, 'Failed to delete notification', HttpStatus.BAD_REQUEST);
  }

  @Post('notifications/settings')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update notification settings' })
  @ApiResponse({ status: 200, description: 'Notification settings updated successfully' })
  @Resource(CasbinResource.NOTIFICATION)
  @Action(CasbinAction.UPDATE)
  async updateNotificationSettings(
    @Req() req: any,
    @Headers('X-Tenant-ID') tenantId: string,
    @Body() settings: NotificationSettingsDto
  ) {
    const staffId = req.user?.sub || req.user?.id;
    const response = await this.staffMobileService.updateNotificationSettings(staffId, tenantId, settings);
    return handleNatsResponse(response, 'Failed to update notification settings', HttpStatus.BAD_REQUEST);
  }

  @Get('notifications/settings')
  @ApiOperation({ summary: 'Get notification settings' })
  @ApiResponse({ status: 200, description: 'Notification settings retrieved successfully' })
  @Resource(CasbinResource.NOTIFICATION)
  @Action(CasbinAction.READ)
  async getNotificationSettings(
    @Req() req: any,
    @Headers('X-Tenant-ID') tenantId: string
  ) {
    const staffId = req.user?.sub || req.user?.id;
    const response = await this.staffMobileService.getNotificationSettings(staffId, tenantId);
    return handleNatsResponse(response, 'Failed to get notification settings', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  // ==================== DASHBOARD ENDPOINTS ====================

  @Get('dashboard/mobile')
  @ApiOperation({ summary: 'Get mobile staff dashboard' })
  @ApiResponse({ status: 200, description: 'Mobile dashboard retrieved successfully', type: MobileDashboardDto })
  @Resource(CasbinResource.HOUSEKEEPING)
  @Action(CasbinAction.READ)
  async getMobileDashboard(
    @Req() req: any,
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string
  ) {
    const staffId = req.user?.sub || req.user?.id;
    const response = await this.staffMobileService.getMobileDashboard(staffId, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to get mobile dashboard', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('dashboard/quick-stats')
  @ApiOperation({ summary: 'Get quick dashboard statistics' })
  @ApiResponse({ status: 200, description: 'Quick stats retrieved successfully' })
  @Resource(CasbinResource.USER)
  @Action(CasbinAction.READ)
  async getQuickStats(
    @Req() req: any,
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string
  ) {
    const staffId = req.user?.sub || req.user?.id;
    const response = await this.staffMobileService.getQuickStats(staffId, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to get quick stats', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('shift/current')
  @ApiOperation({ summary: 'Get current shift information' })
  @ApiResponse({ status: 200, description: 'Current shift info retrieved successfully' })
  @Resource(CasbinResource.USER)
  @Action(CasbinAction.READ)
  async getCurrentShift(
    @Req() req: any,
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string
  ) {
    const staffId = req.user?.sub || req.user?.id;
    const response = await this.staffMobileService.getCurrentShift(staffId, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to get current shift', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Post('shift/clock-in')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Clock in for current shift' })
  @ApiResponse({ status: 200, description: 'Clock in successful' })
  @Resource(CasbinResource.USER)
  @Action(CasbinAction.UPDATE)
  async clockIn(
    @Req() req: any,
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string,
    @Body() clockData?: ClockInOutDto
  ) {
    const staffId = req.user?.sub || req.user?.id;
    const response = await this.staffMobileService.clockIn(staffId, tenantId, hotelId, clockData);
    return handleNatsResponse(response, 'Failed to clock in', HttpStatus.BAD_REQUEST);
  }

  @Post('shift/clock-out')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Clock out for current shift' })
  @ApiResponse({ status: 200, description: 'Clock out successful' })
  @Resource(CasbinResource.USER)
  @Action(CasbinAction.UPDATE)
  async clockOut(
    @Req() req: any,
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string,
    @Body() clockData?: ClockInOutDto
  ) {
    const staffId = req.user?.sub || req.user?.id;
    const response = await this.staffMobileService.clockOut(staffId, tenantId, hotelId, clockData);
    return handleNatsResponse(response, 'Failed to clock out', HttpStatus.BAD_REQUEST);
  }

  @Post('quick-actions/:actionId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Execute a quick action' })
  @ApiParam({ name: 'actionId', description: 'Quick action ID to execute' })
  @ApiResponse({ status: 200, description: 'Quick action executed successfully', type: QuickActionResponse })
  @Resource(CasbinResource.USER)
  @Action(CasbinAction.UPDATE)
  async executeQuickAction(
    @Param('actionId') actionId: string,
    @Req() req: any,
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string,
    @Body() body: QuickActionParametersDto
  ) {
    const staffId = req.user?.sub || req.user?.id;
    const actionDto: QuickActionExecuteDto = {
      actionId,
      parameters: body
    };
    const response = await this.staffMobileService.executeQuickAction(staffId, tenantId, hotelId, actionDto);
    return handleNatsResponse(response, 'Failed to execute quick action', HttpStatus.BAD_REQUEST);
  }

  // ==================== PHOTO UPLOAD ENDPOINTS ====================

  @Post('photos/quick-upload')
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Quick upload a single photo' })
  @ApiBody({
    description: 'Photo file with optional context',
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
        taskId: { type: 'string' },
        roomNumber: { type: 'string' },
        type: { type: 'string' }
      }
    }
  })
  @ApiResponse({ status: 201, description: 'Photo uploaded successfully' })
  @Resource(CasbinResource.USER)
  @Action(CasbinAction.CREATE)
  async quickUploadPhoto(
    @UploadedFile() file: any,
    @Req() req: any,
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string,
    @Body() context?: { taskId?: string; roomNumber?: string; type?: string }
  ) {
    const staffId = req.user?.sub || req.user?.id;
    const response = await this.staffMobileService.quickUploadPhoto(staffId, tenantId, hotelId, file, context);
    return handleNatsResponse(response, 'Failed to upload photo', HttpStatus.BAD_REQUEST);
  }

  @Post('photos/batch-upload')
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(FilesInterceptor('files', 10))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload multiple photos at once' })
  @ApiBody({
    description: 'Multiple photo files with optional context',
    schema: {
      type: 'object',
      properties: {
        files: { 
          type: 'array', 
          items: { type: 'string', format: 'binary' }
        },
        taskId: { type: 'string' },
        roomNumber: { type: 'string' },
        type: { type: 'string' }
      }
    }
  })
  @ApiResponse({ status: 201, description: 'Photos uploaded successfully' })
  @Resource(CasbinResource.USER)
  @Action(CasbinAction.CREATE)
  async batchUploadPhotos(
    @UploadedFiles() files: any[],
    @Req() req: any,
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string,
    @Body() context?: { taskId?: string; roomNumber?: string; type?: string }
  ) {
    const staffId = req.user?.sub || req.user?.id;
    const response = await this.staffMobileService.batchUploadPhotos(staffId, tenantId, hotelId, files, context);
    return handleNatsResponse(response, 'Failed to batch upload photos', HttpStatus.BAD_REQUEST);
  }
}