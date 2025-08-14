import { Controller, Get, Post, Body, Param, Put, Delete, Query, UseGuards, Req, Patch } from '@nestjs/common';
import { BookingService } from './booking.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApiTags, ApiOperation, ApiQuery, ApiBody, ApiResponse, ApiParam } from '@nestjs/swagger';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource } from '../casbin/interfaces/casbin.constants';
import { CasbinAction } from '../casbin/interfaces/casbin.constants';

@ApiTags('bookings')
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('bookings')
export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new booking' })
  @ApiBody({ description: 'Booking creation data' })
  @ApiResponse({ status: 201, description: 'Booking created successfully' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.CREATE)
  async createBooking(
    @Body() bookingData: any,
    @Req() req: any,
  ) {
    // Auto-inject tenantId from token if not provided
    if (!bookingData.tenantId && req.user?.tenantId) {
      bookingData.tenantId = req.user.tenantId;
    }
    
    if (!bookingData.createdBy && req.user?.id) {
      bookingData.createdBy = req.user.id;
    }
    
    return this.bookingService.createBooking(bookingData);
  }

  @Get()
  @ApiOperation({ summary: 'Find bookings with filters' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID' })
  @ApiQuery({ name: 'status', required: false, description: 'Booking status' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number' })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page' })
  @ApiResponse({ status: 200, description: 'Returns filtered bookings' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async findBookings(
    @Query() query: any,
    @Req() req: any,
  ) {
    // Auto-inject tenantId from token if not provided
    if (!query.tenantId && req.user?.tenantId) {
      query.tenantId = req.user.tenantId;
    }
    
    return this.bookingService.findBookings(query);
  }

  @Get('stats/summary')
  @ApiOperation({ summary: 'Get booking statistics summary' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID' })
  @ApiQuery({ name: 'startDate', required: false, description: 'Start date for stats' })
  @ApiQuery({ name: 'endDate', required: false, description: 'End date for stats' })
  @ApiResponse({ status: 200, description: 'Returns booking statistics' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async getBookingStats(
    @Query() query: any,
    @Req() req: any,
  ) {
    // Auto-inject tenantId from token if not provided
    if (!query.tenantId && req.user?.tenantId) {
      query.tenantId = req.user.tenantId;
    }
    
    return this.bookingService.getBookingStats(query);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get booking statistics' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID' })
  @ApiQuery({ name: 'startDate', required: false, description: 'Start date for stats' })
  @ApiQuery({ name: 'endDate', required: false, description: 'End date for stats' })
  @ApiResponse({ status: 200, description: 'Returns booking statistics' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async getBookingStatsShort(
    @Query() query: any,
    @Req() req: any,
  ) {
    // Auto-inject tenantId from token if not provided
    if (!query.tenantId && req.user?.tenantId) {
      query.tenantId = req.user.tenantId;
    }
    
    return this.bookingService.getBookingStats(query);
  }

  @Get('pending-checkins')
  @ApiOperation({ summary: 'Get bookings pending check-in' })
  @ApiQuery({ name: 'hotelId', required: true, description: 'Hotel ID' })
  @ApiQuery({ name: 'date', required: false, description: 'Check-in date (YYYY-MM-DD), defaults to today' })
  @ApiResponse({ status: 200, description: 'Returns bookings pending check-in' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async getPendingCheckins(
    @Query() query: any,
    @Req() req: any,
  ) {
    // Auto-inject tenantId from token if not provided
    if (!query.tenantId && req.user?.tenantId) {
      query.tenantId = req.user.tenantId;
    }
    
    return this.bookingService.getPendingCheckins(query);
  }

  @Get('conflicts')
  @ApiOperation({ summary: 'Get booking conflicts' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiQuery({ name: 'status', required: false, description: 'Conflict status filter' })
  @ApiResponse({ status: 200, description: 'List of booking conflicts' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async getBookingConflicts(@Query() query: any, @Req() req: any) {
    const tenantId = query.tenantId || req.user?.tenantId;
    const hotelId = query.hotelId || req.user?.hotelId;
    return this.bookingService.getBookingConflicts({ ...query, tenantId, hotelId });
  }

  @Get('calendar-data')
  @ApiOperation({ summary: 'Get booking calendar data' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiQuery({ name: 'startDate', required: true, description: 'Start date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'endDate', required: true, description: 'End date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'roomId', required: false, description: 'Filter by room ID' })
  @ApiResponse({ status: 200, description: 'Calendar booking data' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async getCalendarData(@Query() query: any, @Req() req: any) {
    const tenantId = query.tenantId || req.user?.tenantId;
    const hotelId = query.hotelId || req.user?.hotelId;
    return this.bookingService.getCalendarData({ ...query, tenantId, hotelId });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get booking by ID' })
  @ApiParam({ name: 'id', description: 'Booking ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID' })
  @ApiResponse({ status: 200, description: 'Returns booking details' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async getBookingById(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Req() req: any,
  ) {
    // Auto-inject tenantId from token if not provided
    const actualTenantId = tenantId || req.user?.tenantId;
    const actualHotelId = hotelId || req.user?.hotelId;
    
    return this.bookingService.getBookingById(id, actualTenantId, actualHotelId);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update booking' })
  @ApiParam({ name: 'id', description: 'Booking ID' })
  @ApiBody({ description: 'Booking update data' })
  @ApiResponse({ status: 200, description: 'Booking updated successfully' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.UPDATE)
  async updateBooking(
    @Param('id') id: string,
    @Body() updateData: any,
    @Req() req: any,
  ) {
    // Auto-inject metadata from token
    if (!updateData.tenantId && req.user?.tenantId) {
      updateData.tenantId = req.user.tenantId;
    }
    
    if (!updateData.updatedBy && req.user?.id) {
      updateData.updatedBy = req.user.id;
    }
    
    return this.bookingService.updateBooking(id, updateData);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Cancel booking' })
  @ApiParam({ name: 'id', description: 'Booking ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID' })
  @ApiQuery({ name: 'reason', required: false, description: 'Cancellation reason' })
  @ApiResponse({ status: 200, description: 'Booking cancelled successfully' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.CANCEL)
  async cancelBooking(
    @Param('id') id: string,
    @Query() query: any,
    @Req() req: any,
  ) {
    // Auto-inject metadata from token
    if (!query.tenantId && req.user?.tenantId) {
      query.tenantId = req.user.tenantId;
    }
    
    if (!query.cancelledBy && req.user?.id) {
      query.cancelledBy = req.user.id;
    }
    
    return this.bookingService.cancelBooking(id, query);
  }

  @Post(':id/check-in')
  @ApiOperation({ summary: 'Check in a booking' })
  @ApiParam({ name: 'id', description: 'Booking ID' })
  @ApiBody({ description: 'Check-in data' })
  @ApiResponse({ status: 200, description: 'Booking checked in successfully' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.CHECK_IN)
  async checkInBooking(
    @Param('id') id: string,
    @Body() checkInData: any,
    @Req() req: any,
  ) {
    // Auto-inject metadata from token
    if (!checkInData.tenantId && req.user?.tenantId) {
      checkInData.tenantId = req.user.tenantId;
    }
    
    if (!checkInData.checkedInBy && req.user?.id) {
      checkInData.checkedInBy = req.user.id;
    }
    
    return this.bookingService.checkInBooking(id, checkInData);
  }

  @Post(':id/check-out')
  @ApiOperation({ summary: 'Check out a booking' })
  @ApiParam({ name: 'id', description: 'Booking ID' })
  @ApiBody({ description: 'Check-out data' })
  @ApiResponse({ status: 200, description: 'Booking checked out successfully' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.CHECK_OUT)
  async checkOutBooking(
    @Param('id') id: string,
    @Body() checkOutData: any,
    @Req() req: any,
  ) {
    // Auto-inject metadata from token
    if (!checkOutData.tenantId && req.user?.tenantId) {
      checkOutData.tenantId = req.user.tenantId;
    }
    
    if (!checkOutData.checkedOutBy && req.user?.id) {
      checkOutData.checkedOutBy = req.user.id;
    }
    
    return this.bookingService.checkOutBooking(id, checkOutData);
  }

  @Get(':id/room-assignment-history')
  @ApiOperation({ summary: 'Get room assignment history for a booking' })
  @ApiParam({ name: 'id', description: 'Booking ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID' })
  @ApiResponse({ status: 200, description: 'Returns room assignment history for the booking' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async getRoomAssignmentHistory(
    @Param('id') id: string,
    @Query() query: any,
    @Req() req: any,
  ) {
    // Auto-inject tenantId from token if not provided
    if (!query.tenantId && req.user?.tenantId) {
      query.tenantId = req.user.tenantId;
    }
    
    if (!query.hotelId && req.user?.hotelId) {
      query.hotelId = req.user.hotelId;
    }
    
    return this.bookingService.getRoomAssignmentHistory(id, query);
  }

  @Post('room/reassign')
  @ApiOperation({ summary: 'Reassign booking to a different room' })
  @ApiBody({ 
    description: 'Room reassignment data',
    schema: {
      type: 'object',
      required: ['bookingId', 'newRoomId', 'assignedBy'],
      properties: {
        bookingId: { type: 'string', format: 'uuid' },
        newRoomId: { type: 'string', format: 'uuid' },
        assignedBy: { type: 'string', format: 'uuid' },
        reason: { type: 'string' },
        tenantId: { type: 'string', format: 'uuid' },
        hotelId: { type: 'string', format: 'uuid' }
      }
    }
  })
  @ApiResponse({ status: 200, description: 'Room reassigned successfully' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.UPDATE)
  async reassignRoom(
    @Body() reassignData: any,
    @Req() req: any,
  ) {
    // Auto-inject metadata from token if not provided
    if (!reassignData.tenantId && req.user?.tenantId) {
      reassignData.tenantId = req.user.tenantId;
    }
    
    if (!reassignData.hotelId && req.user?.hotelId) {
      reassignData.hotelId = req.user.hotelId;
    }
    
    if (!reassignData.assignedBy && req.user?.id) {
      reassignData.assignedBy = req.user.id;
    }
    
    return this.bookingService.reassignRoom(reassignData);
  }

  @Post(':id/services')
  @ApiOperation({ summary: 'Add service to booking' })
  @ApiParam({ name: 'id', description: 'Booking ID' })
  @ApiBody({ description: 'Service data' })
  @ApiResponse({ status: 200, description: 'Service added to booking successfully' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.UPDATE)
  async addBookingService(
    @Param('id') id: string,
    @Body() serviceData: any,
    @Req() req: any,
  ) {
    // Auto-inject metadata from token
    if (!serviceData.tenantId && req.user?.tenantId) {
      serviceData.tenantId = req.user.tenantId;
    }
    
    if (!serviceData.addedBy && req.user?.id) {
      serviceData.addedBy = req.user.id;
    }
    
    return this.bookingService.addBookingService(id, serviceData);
  }

  @Post(':id/payments')
  @ApiOperation({ summary: 'Add payment to booking' })
  @ApiParam({ name: 'id', description: 'Booking ID' })
  @ApiBody({ description: 'Payment data' })
  @ApiResponse({ status: 200, description: 'Payment added to booking successfully' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.UPDATE)
  async addBookingPayment(
    @Param('id') id: string,
    @Body() paymentData: any,
    @Req() req: any,
  ) {
    // Auto-inject metadata from token
    if (!paymentData.tenantId && req.user?.tenantId) {
      paymentData.tenantId = req.user.tenantId;
    }
    
    if (!paymentData.addedBy && req.user?.id) {
      paymentData.addedBy = req.user.id;
    }
    
    return this.bookingService.addBookingPayment(id, paymentData);
  }

  @Get('recent-activities')
  @ApiOperation({ summary: 'Get recent booking activities' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID' })
  @ApiQuery({ name: 'limit', required: false, description: 'Number of activities to return (default: 10)' })
  @ApiResponse({ status: 200, description: 'Returns recent booking activities' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async getRecentActivities(
    @Query() query: any,
    @Req() req: any,
  ) {
    // Auto-inject tenant info from token if not provided
    const tenantId = query.tenantId || req.user?.tenantId;
    const hotelId = query.hotelId || req.user?.hotelId;
    const limit = query.limit ? parseInt(query.limit, 10) : 10;

    return this.bookingService.getRecentActivities(tenantId, hotelId, limit);
  }

  // Advanced Booking Features

  @Post('quick-create')
  @ApiOperation({ summary: 'Create quick booking' })
  @ApiBody({ description: 'Quick booking data' })
  @ApiResponse({ status: 201, description: 'Quick booking created successfully' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.CREATE)
  async createQuickBooking(@Body() bookingData: any, @Req() req: any) {
    if (!bookingData.tenantId && req.user?.tenantId) {
      bookingData.tenantId = req.user.tenantId;
    }
    if (!bookingData.hotelId && req.user?.hotelId) {
      bookingData.hotelId = req.user.hotelId;
    }
    if (!bookingData.createdBy && req.user?.id) {
      bookingData.createdBy = req.user.id;
    }
    return this.bookingService.createQuickBooking(bookingData);
  }

  @Patch(':id/move')
  @ApiOperation({ summary: 'Move booking to different dates or room' })
  @ApiParam({ name: 'id', description: 'Booking ID' })
  @ApiBody({ description: 'Move booking data' })
  @ApiResponse({ status: 200, description: 'Booking moved successfully' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.UPDATE)
  async moveBooking(
    @Param('id') id: string,
    @Body() moveData: any,
    @Req() req: any
  ) {
    if (!moveData.tenantId && req.user?.tenantId) {
      moveData.tenantId = req.user.tenantId;
    }
    if (!moveData.updatedBy && req.user?.id) {
      moveData.updatedBy = req.user.id;
    }
    return this.bookingService.moveBooking(id, moveData);
  }

  // Booking Conflicts Management

  @Post('conflicts/:id/auto-resolve')
  @ApiOperation({ summary: 'Auto-resolve booking conflict' })
  @ApiParam({ name: 'id', description: 'Conflict ID' })
  @ApiResponse({ status: 200, description: 'Conflict auto-resolved' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.UPDATE)
  async autoResolveConflict(@Param('id') id: string, @Req() req: any) {
    const tenantId = req.user?.tenantId;
    const resolvedBy = req.user?.id;
    return this.bookingService.autoResolveConflict(id, { tenantId, resolvedBy });
  }

  @Post('conflicts/:id/resolve')
  @ApiOperation({ summary: 'Manually resolve booking conflict' })
  @ApiParam({ name: 'id', description: 'Conflict ID' })
  @ApiBody({ description: 'Resolution data' })
  @ApiResponse({ status: 200, description: 'Conflict resolved' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.UPDATE)
  async resolveConflict(
    @Param('id') id: string,
    @Body() resolutionData: any,
    @Req() req: any
  ) {
    if (!resolutionData.tenantId && req.user?.tenantId) {
      resolutionData.tenantId = req.user.tenantId;
    }
    if (!resolutionData.resolvedBy && req.user?.id) {
      resolutionData.resolvedBy = req.user.id;
    }
    return this.bookingService.resolveConflict(id, resolutionData, { tenantId: req.user?.tenantId });
  }

  @Patch('conflicts/:id/ignore')
  @ApiOperation({ summary: 'Ignore booking conflict' })
  @ApiParam({ name: 'id', description: 'Conflict ID' })
  @ApiResponse({ status: 200, description: 'Conflict ignored' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.UPDATE)
  async ignoreConflict(@Param('id') id: string, @Req() req: any) {
    const tenantId = req.user?.tenantId;
    const ignoredBy = req.user?.id;
    return this.bookingService.ignoreConflict(id, { tenantId, ignoredBy });
  }

  // Smart Booking Features

  @Post('smart-search')
  @ApiOperation({ summary: 'Smart booking search with AI recommendations' })
  @ApiBody({ description: 'Smart search criteria' })
  @ApiResponse({ status: 200, description: 'Smart booking recommendations' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async smartBookingSearch(@Body() searchData: any, @Req() req: any) {
    if (!searchData.tenantId && req.user?.tenantId) {
      searchData.tenantId = req.user.tenantId;
    }
    if (!searchData.hotelId && req.user?.hotelId) {
      searchData.hotelId = req.user.hotelId;
    }
    return this.bookingService.smartBookingSearch(searchData);
  }

  @Post('smart-create')
  @ApiOperation({ summary: 'Create smart booking with AI optimization' })
  @ApiBody({ description: 'Smart booking data' })
  @ApiResponse({ status: 201, description: 'Smart booking created successfully' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.CREATE)
  async createSmartBooking(@Body() bookingData: any, @Req() req: any) {
    if (!bookingData.tenantId && req.user?.tenantId) {
      bookingData.tenantId = req.user.tenantId;
    }
    if (!bookingData.hotelId && req.user?.hotelId) {
      bookingData.hotelId = req.user.hotelId;
    }
    if (!bookingData.createdBy && req.user?.id) {
      bookingData.createdBy = req.user.id;
    }
    return this.bookingService.createSmartBooking(bookingData);
  }

  @Get('guests/search')
  @ApiOperation({ summary: 'Search guests by phone number' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: true, description: 'Hotel ID' })
  @ApiQuery({ name: 'phone', required: true, description: 'Phone number to search' })
  @ApiResponse({ status: 200, description: 'Guest search results' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async searchGuests(
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Query('phone') phone: string,
  ) {
    if (!tenantId || !hotelId || !phone) {
      throw new Error('tenantId, hotelId, and phone are required parameters');
    }
    
    const guest = await this.bookingService.findGuestByPhone(tenantId, hotelId, phone);
    return { data: guest ? [guest] : [] };
  }
}