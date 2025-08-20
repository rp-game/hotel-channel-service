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
import { MobileCheckoutDto, QRCheckoutDto, CheckoutInfoDto, MobileCheckoutResponse } from './dto/mobile-checkout.dto';
import { RegisterDeviceDto, SendNotificationDto, MarkNotificationReadDto, NotificationListResponse, DeviceRegistrationResponse } from './dto/mobile-notification.dto';
import { MobileDashboardDto, QuickActionExecuteDto, QuickActionResponse } from './dto/mobile-dashboard.dto';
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
  async authenticateWithZalo(@Body() zaloAuthDto: ZaloAuthDto) {
    return this.staffMobileService.authenticateWithZalo(zaloAuthDto);
  }

  @Post('link-zalo-account')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Link Zalo account to existing staff account' })
  @ApiResponse({ status: 201, description: 'Account linking successful' })
  @ApiResponse({ status: 400, description: 'Invalid linking code or staff not found' })
  @Resource(CasbinResource.USER)
  @Action(CasbinAction.UPDATE)
  async linkZaloAccount(@Body() linkZaloAccountDto: LinkZaloAccountDto) {
    return this.staffMobileService.linkZaloAccount(linkZaloAccountDto);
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
    return this.staffMobileService.getStaffHotels(staffId, tenantId);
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
    return this.staffMobileService.selectHotel(staffId, selectHotelDto);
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
    return this.staffMobileService.getUserPublicInfo(userId, tenantId);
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
    return this.staffMobileService.getUsersPublicList(tenantId, hotelId, page, limit, search);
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
    return this.staffMobileService.getCurrentUserProfile(staffId, tenantId);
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
    return this.staffMobileService.updateCurrentUserProfile(staffId, tenantId, updateProfileDto);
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
    return this.staffMobileService.changePassword(staffId, tenantId, changePasswordDto);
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
    return this.staffMobileService.uploadAvatar(staffId, tenantId, file);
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
    return this.staffMobileService.getStaffSchedule(staffId, tenantId, hotelId, startDate, endDate);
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
    return this.staffMobileService.getStaffPerformance(staffId, tenantId, hotelId);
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
    return this.staffMobileService.submitFeedback(staffId, tenantId, feedbackDto);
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
    return this.staffMobileService.getMobileTasks(staffId, tenantId, hotelId, page, limit, filters);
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
    return this.staffMobileService.getRecentTasks(staffId, tenantId, hotelId, limit);
  }

  @Get('tasks/:taskId')
  @ApiOperation({ summary: 'Get task details by ID' })
  @ApiParam({ name: 'taskId', description: 'Task ID to retrieve' })
  @ApiResponse({ status: 200, description: 'Task details retrieved successfully' })
  @Resource(CasbinResource.HOUSEKEEPING)
  @Action(CasbinAction.READ)
  async getTaskById(
    @Param('taskId') taskId: string,
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string
  ) {
    return this.staffMobileService.getTaskById(taskId, tenantId, hotelId);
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
    return this.staffMobileService.getTaskStats(staffId, tenantId, hotelId);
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
    return this.staffMobileService.searchTasks(staffId, tenantId, hotelId, query, { status, type });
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
    return this.staffMobileService.getRoomTasks(roomNumber, tenantId, hotelId);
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
    return this.staffMobileService.startTask(taskId, staffId, tenantId, hotelId);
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
    return this.staffMobileService.pauseTask(taskId, staffId, tenantId, hotelId);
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
    return this.staffMobileService.resumeTask(taskId, staffId, tenantId, hotelId);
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
    return this.staffMobileService.addTaskNotes(taskId, staffId, tenantId, hotelId, notesDto.notes);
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
    return this.staffMobileService.quickCompleteTask(taskId, staffId, tenantId, hotelId, quickCompleteDto);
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
    return this.staffMobileService.updateMobileTask(taskId, staffId, tenantId, hotelId, updateDto);
  }

  // ==================== CHECKOUT ENDPOINTS ====================

  @Get('rooms/:roomNumber/checkout-info')
  @ApiOperation({ summary: 'Get checkout information for a room' })
  @ApiParam({ name: 'roomNumber', description: 'Room number to get checkout info for' })
  @ApiResponse({ status: 200, description: 'Checkout info retrieved successfully', type: CheckoutInfoDto })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async getCheckoutInfo(
    @Param('roomNumber') roomNumber: string,
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string
  ) {
    return this.staffMobileService.getCheckoutInfo(roomNumber, tenantId, hotelId);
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
    return this.staffMobileService.getCheckoutDetail(roomNumber, tenantId, hotelId);
  }

  @Post('rooms/:roomNumber/mobile-checkout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Perform mobile checkout for a room' })
  @ApiParam({ name: 'roomNumber', description: 'Room number to checkout' })
  @ApiResponse({ status: 200, description: 'Mobile checkout successful', type: MobileCheckoutResponse })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.UPDATE)
  async performMobileCheckout(
    @Param('roomNumber') roomNumber: string,
    @Req() req: any,
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string,
    @Body() checkoutDto: MobileCheckoutDto
  ) {
    const staffId = req.user?.sub || req.user?.id;
    return this.staffMobileService.performMobileCheckout(roomNumber, staffId, tenantId, hotelId, checkoutDto);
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
    return this.staffMobileService.performQRCheckout(staffId, tenantId, hotelId, qrCheckoutDto);
  }

  @Get('checkout/stats/today')
  @ApiOperation({ summary: 'Get today\'s checkout statistics' })
  @ApiResponse({ status: 200, description: 'Today\'s checkout stats retrieved successfully' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async getTodayCheckoutStats(
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string
  ) {
    return this.staffMobileService.getTodayCheckoutStats(tenantId, hotelId);
  }

  @Get('checkout/history')
  @ApiOperation({ summary: 'Get checkout history' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Items per page' })
  @ApiResponse({ status: 200, description: 'Checkout history retrieved successfully' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async getCheckoutHistory(
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string,
    @Query('page') page = 1,
    @Query('limit') limit = 20
  ) {
    return this.staffMobileService.getCheckoutHistory(tenantId, hotelId, page, limit);
  }

  @Get('checkout/search')
  @ApiOperation({ summary: 'Search checkouts' })
  @ApiQuery({ name: 'q', required: true, description: 'Search query' })
  @ApiResponse({ status: 200, description: 'Checkout search results retrieved successfully' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async searchCheckouts(
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string,
    @Query('q') query: string
  ) {
    return this.staffMobileService.searchCheckouts(tenantId, hotelId, query);
  }

  @Post('checkout/validate-qr')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Validate QR code for checkout' })
  @ApiResponse({ status: 200, description: 'QR code validation result' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async validateQRCode(
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string,
    @Body() qrDto: { qrCode: string }
  ) {
    return this.staffMobileService.validateQRCode(tenantId, hotelId, qrDto.qrCode);
  }

  @Get('rooms/ready-for-checkout')
  @ApiOperation({ summary: 'Get rooms ready for checkout' })
  @ApiResponse({ status: 200, description: 'Rooms ready for checkout retrieved successfully' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async getRoomsReadyForCheckout(
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string
  ) {
    return this.staffMobileService.getRoomsReadyForCheckout(tenantId, hotelId);
  }

  @Get('checkout/items')
  @ApiOperation({ summary: 'Get checkout items for today' })
  @ApiResponse({ status: 200, description: 'Checkout items retrieved successfully' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async getCheckoutItems(
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string
  ) {
    return this.staffMobileService.getCheckoutItems(tenantId, hotelId);
  }

  @Post('rooms/:roomNumber/start-checkout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Start checkout process for a room' })
  @ApiParam({ name: 'roomNumber', description: 'Room number to start checkout for' })
  @ApiResponse({ status: 200, description: 'Checkout process started successfully' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.UPDATE)
  async startCheckout(
    @Param('roomNumber') roomNumber: string,
    @Req() req: any,
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string
  ) {
    const staffId = req.user?.sub || req.user?.id;
    return this.staffMobileService.startCheckout(roomNumber, staffId, tenantId, hotelId);
  }

  @Post('rooms/:roomNumber/complete-checkout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Complete checkout process for a room' })
  @ApiParam({ name: 'roomNumber', description: 'Room number to complete checkout for' })
  @ApiResponse({ status: 200, description: 'Checkout process completed successfully' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.UPDATE)
  async completeCheckout(
    @Param('roomNumber') roomNumber: string,
    @Req() req: any,
    @Headers('X-Tenant-ID') tenantId: string,
    @Headers('X-Hotel-ID') hotelId: string,
    @Body() checkoutData: any
  ) {
    const staffId = req.user?.sub || req.user?.id;
    return this.staffMobileService.completeCheckout(roomNumber, staffId, tenantId, hotelId, checkoutData);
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
    return this.staffMobileService.registerDevice(staffId, tenantId, hotelId, registerDeviceDto);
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
    return this.staffMobileService.getMobileNotifications(staffId, tenantId, hotelId, page, limit);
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
    return this.staffMobileService.getMobileNotifications(staffId, tenantId, hotelId, page, limit);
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
    return this.staffMobileService.markNotificationsRead(staffId, tenantId, markReadDto);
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
    return this.staffMobileService.markAllNotificationsRead(staffId, tenantId, markAllReadDto);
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
    return this.staffMobileService.unregisterDevice(staffId, tenantId, unregisterDto);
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
    return this.staffMobileService.getUnreadNotificationCount(staffId, tenantId, hotelId);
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
    return this.staffMobileService.deleteNotification(notificationId, staffId, tenantId);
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
    @Body() settings: any
  ) {
    const staffId = req.user?.sub || req.user?.id;
    return this.staffMobileService.updateNotificationSettings(staffId, tenantId, settings);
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
    return this.staffMobileService.getNotificationSettings(staffId, tenantId);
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
    return this.staffMobileService.getMobileDashboard(staffId, tenantId, hotelId);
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
    return this.staffMobileService.getQuickStats(staffId, tenantId, hotelId);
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
    return this.staffMobileService.getCurrentShift(staffId, tenantId, hotelId);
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
    @Body() clockData?: any
  ) {
    const staffId = req.user?.sub || req.user?.id;
    return this.staffMobileService.clockIn(staffId, tenantId, hotelId, clockData);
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
    @Body() clockData?: any
  ) {
    const staffId = req.user?.sub || req.user?.id;
    return this.staffMobileService.clockOut(staffId, tenantId, hotelId, clockData);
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
    @Body() body: any
  ) {
    const staffId = req.user?.sub || req.user?.id;
    const actionDto: QuickActionExecuteDto = {
      actionId,
      parameters: body
    };
    return this.staffMobileService.executeQuickAction(staffId, tenantId, hotelId, actionDto);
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
    return this.staffMobileService.quickUploadPhoto(staffId, tenantId, hotelId, file, context);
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
    return this.staffMobileService.batchUploadPhotos(staffId, tenantId, hotelId, files, context);
  }
}