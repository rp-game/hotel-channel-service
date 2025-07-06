import { Controller, Get, Post, Body, Param, Put, Delete, Query, UseGuards, Req } from '@nestjs/common';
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
}