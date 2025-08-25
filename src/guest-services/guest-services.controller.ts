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
  Logger,
  Req,
} from '@nestjs/common';
import { GuestServicesService } from './guest-services.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TenantGuard } from '../auth/guards/tenant.guard';

@Controller('guest-services')
@UseGuards(JwtAuthGuard, TenantGuard)
export class GuestServicesController {
  private readonly logger = new Logger(GuestServicesController.name);

  constructor(private readonly guestServicesService: GuestServicesService) {}

  // Amenity Requests endpoints
  @Get('amenity-requests')
  async getAmenityRequests(@Query() query: any) {
    this.logger.log(`Getting amenity requests with filters: ${JSON.stringify(query)}`);
    return this.guestServicesService.getAmenityRequests(query);
  }

  @Get('amenity-requests/stats')
  async getAmenityRequestStats(
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ) {
    this.logger.log(`Getting amenity request stats for tenant: ${tenantId}, hotel: ${hotelId}`);
    return this.guestServicesService.getAmenityRequestStats(tenantId, hotelId);
  }

  @Get('amenity-requests/:id')
  async getAmenityRequestById(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ) {
    this.logger.log(`Getting amenity request ${id} for tenant: ${tenantId}`);
    return this.guestServicesService.getAmenityRequestById(id, tenantId, hotelId);
  }

  @Post('amenity-requests')
  async createAmenityRequest(@Body() createDto: any) {
    this.logger.log(`Creating amenity request for tenant: ${createDto.tenantId}`);
    return this.guestServicesService.createAmenityRequest(createDto);
  }

  @Patch('amenity-requests/:id')
  async updateAmenityRequest(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Body() updateDto: any,
  ) {
    this.logger.log(`Updating amenity request ${id} for tenant: ${tenantId}`);
    return this.guestServicesService.updateAmenityRequest(id, tenantId, hotelId, updateDto);
  }

  @Delete('amenity-requests/:id')
  async deleteAmenityRequest(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ) {
    this.logger.log(`Deleting amenity request ${id} for tenant: ${tenantId}`);
    return this.guestServicesService.deleteAmenityRequest(id, tenantId, hotelId);
  }

  @Post('amenity-requests/:id/assign')
  async assignAmenityRequest(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Body() assignDto: any,
  ) {
    this.logger.log(`Assigning amenity request ${id} to: ${assignDto.assignedTo}`);
    return this.guestServicesService.assignAmenityRequest(id, tenantId, hotelId, assignDto);
  }

  @Post('amenity-requests/:id/start')
  async startAmenityRequest(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ) {
    this.logger.log(`Starting amenity request ${id}`);
    return this.guestServicesService.startAmenityRequest(id, tenantId, hotelId);
  }

  @Post('amenity-requests/:id/complete')
  async completeAmenityRequest(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Body() completeDto: any,
  ) {
    this.logger.log(`Completing amenity request ${id}`);
    return this.guestServicesService.completeAmenityRequest(id, tenantId, hotelId, completeDto);
  }

  @Post('amenity-requests/:id/cancel')
  async cancelAmenityRequest(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Body() cancelDto: any,
  ) {
    this.logger.log(`Cancelling amenity request ${id}`);
    return this.guestServicesService.cancelAmenityRequest(id, tenantId, hotelId, cancelDto);
  }

  // TH4.2 Special Request Processing APIs
  @Get('special-request-categories')
  async getSpecialRequestCategories(@Query('tenantId') tenantId: string) {
    this.logger.log(`Getting special request categories for tenant: ${tenantId}`);
    return this.guestServicesService.getSpecialRequestCategories();
  }

  @Post('amenity-requests/:id/feasibility-assessment')
  async assessFeasibility(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Body() assessmentDto: any,
  ) {
    this.logger.log(`Assessing feasibility for amenity request ${id}`);
    return this.guestServicesService.assessRequestFeasibility(id, tenantId, hotelId, assessmentDto);
  }

  @Post('amenity-requests/:id/quality-check')
  async performQualityCheck(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Body() qualityCheckDto: any,
  ) {
    this.logger.log(`Performing quality check for amenity request ${id}`);
    return this.guestServicesService.performQualityCheck(id, tenantId, hotelId, qualityCheckDto);
  }

  @Post('amenity-requests/:id/guest-approval')
  async requestGuestApproval(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Body() approvalDto: any,
  ) {
    this.logger.log(`Requesting guest approval for amenity request ${id}`);
    return this.guestServicesService.requestGuestApproval(id, tenantId, hotelId, approvalDto);
  }

  @Post('amenity-requests/:id/coordinate-departments')
  async coordinateDepartments(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Body() coordinationDto: any,
  ) {
    this.logger.log(`Coordinating departments for amenity request ${id}`);
    return this.guestServicesService.coordinateDepartments(id, tenantId, hotelId, coordinationDto);
  }

  @Get('amenity-requests/:id/preferences-suggestions')
  async getPreferencesSuggestions(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Query('customerId') customerId?: string,
  ) {
    this.logger.log(`Getting preferences suggestions for amenity request ${id}`);
    return this.guestServicesService.getPreferencesSuggestions(id, tenantId, hotelId, customerId);
  }

  // Booking Service endpoints (prefixed with booking-)
  @Get('booking-services')
  async getServices(@Query() query: any) {
    this.logger.log(`Getting services with filters: ${JSON.stringify(query)}`);
    return this.guestServicesService.getServices(query);
  }

  @Get('booking-services/stats')
  async getServiceStats(
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ) {
    this.logger.log(`Getting service stats for tenant: ${tenantId}, hotel: ${hotelId}`);
    return this.guestServicesService.getServiceStats(tenantId, hotelId);
  }

  @Get('booking-services/:id')
  async getServiceById(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ) {
    this.logger.log(`Getting service ${id} for tenant: ${tenantId}`);
    return this.guestServicesService.getServiceById(id, tenantId, hotelId);
  }

  @Post('booking-services')
  async createBookingService(@Body() createDto: any) {
    this.logger.log(`Creating service for tenant: ${createDto.tenantId}`);
    return this.guestServicesService.createService(createDto);
  }

  @Patch('booking-services/:id')
  async updateBookingService(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Body() updateData: any,
  ) {
    this.logger.log(`Updating service ${id} for tenant: ${tenantId}`);
    return this.guestServicesService.updateService(id, tenantId, hotelId, updateData);
  }

  @Delete('booking-services/:id')
  async deleteBookingService(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ) {
    this.logger.log(`Deleting service ${id} for tenant: ${tenantId}`);
    return this.guestServicesService.deleteService(id, tenantId, hotelId);
  }

  @Get('booking-services/:id/availability')
  async checkServiceAvailability(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Query('date') date: string,
    @Query('time') time: string,
    @Query('duration') duration: number,
  ) {
    this.logger.log(`Checking availability for service ${id} on ${date} at ${time}`);
    return this.guestServicesService.checkServiceAvailability(id, tenantId, hotelId, date, time, Number(duration));
  }

  // Service Booking endpoints
  @Get('bookings')
  async getServiceBookings(@Query() query: any) {
    this.logger.log(`Getting service bookings with filters: ${JSON.stringify(query)}`);
    const result = await this.guestServicesService.getServiceBookings(query);
    return {
      success: true,
      data: result,
      total: result?.data?.length || 0,
      page: 1,
      limit: 100,
      totalPages: 1
    };
  }

  @Get('bookings/stats')
  async getServiceBookingStats(
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    this.logger.log(`Getting service booking stats for tenant: ${tenantId}, hotel: ${hotelId}`);
    return this.guestServicesService.getServiceBookingStats(tenantId, hotelId, startDate, endDate);
  }

  @Get('bookings/:id')
  async getServiceBookingById(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ) {
    this.logger.log(`Getting service booking ${id} for tenant: ${tenantId}`);
    return this.guestServicesService.getServiceBookingById(id, tenantId, hotelId);
  }

  @Post('bookings')
  async createServiceBooking(@Body() createDto: any) {
    this.logger.log(`Creating service booking for tenant: ${createDto.tenantId}`);
    const result = await this.guestServicesService.createServiceBooking(createDto);
    return {
      success: true,
      data: result
    };
  }

  @Patch('bookings/:id')
  async updateServiceBooking(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Body() updateData: any,
  ) {
    this.logger.log(`Updating service booking ${id} for tenant: ${tenantId}`);
    return this.guestServicesService.updateServiceBooking(id, tenantId, hotelId, updateData);
  }

  @Patch('bookings/:id/status')
  async updateServiceBookingStatus(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Body() body: { status: string },
  ) {
    this.logger.log(`Updating service booking ${id} status to ${body.status}`);
    const result = await this.guestServicesService.updateServiceBookingStatus(id, tenantId, hotelId, body.status);
    return {
      success: true,
      data: result
    };
  }

  @Post('bookings/:id/cancel')
  async cancelServiceBooking(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Body() body: { reason?: string },
  ) {
    this.logger.log(`Cancelling service booking ${id}`);
    const result = await this.guestServicesService.cancelServiceBooking(id, tenantId, hotelId, body.reason);
    return {
      success: true,
      data: result
    };
  }

  @Delete('bookings/:id')
  async deleteServiceBooking(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ) {
    this.logger.log(`Deleting service booking ${id} for tenant: ${tenantId}`);
    return this.guestServicesService.deleteServiceBooking(id, tenantId, hotelId);
  }

  // Guest Services Management endpoints - delegate to CRM service
  @Post('services')
  async createGuestService(@Req() req: any, @Body() createDto: any) {
    const tenantId = req.user?.tenantId;
    this.logger.log(`Creating guest service for tenant: ${tenantId}`);
    const result = await this.guestServicesService.createGuestService(tenantId, createDto);
    return {
      success: true,
      data: result
    };
  }

  @Get('services')
  async getAllGuestServices(
    @Req() req: any,
    @Query('hotelId') hotelId?: string
  ) {
    const tenantId = req.user?.tenantId;
    this.logger.log(`Getting guest services for tenant: ${tenantId}, hotel: ${hotelId}`);
    const result = await this.guestServicesService.getAllGuestServices(tenantId, hotelId);
    return {
      success: true,
      data: result,
      total: result?.data?.length || 0,
      page: 1,
      limit: 100,
      totalPages: 1
    };
  }

  @Get('services/stats')
  async getGuestServiceStats(
    @Req() req: any,
    @Query('hotelId') hotelId?: string
  ) {
    const tenantId = req.user?.tenantId;
    this.logger.log(`Getting guest service stats for tenant: ${tenantId}, hotel: ${hotelId}`);
    const result = await this.guestServicesService.getGuestServiceStats(tenantId, hotelId);
    return {
      success: true,
      data: result
    };
  }

  @Get('services/:id')
  async getGuestServiceById(
    @Req() req: any,
    @Param('id') serviceId: string
  ) {
    const tenantId = req.user?.tenantId;
    this.logger.log(`[DEBUG] services/:id route hit with serviceId: ${serviceId} for tenant: ${tenantId}`);
    if (serviceId === 'stats') {
      this.logger.error(`[DEBUG] ERROR: services/:id route incorrectly matched 'stats' - this should go to services/stats route!`);
      throw new Error('Route conflict: stats should not be handled by services/:id');
    }
    this.logger.log(`Getting guest service by ID: ${serviceId} for tenant: ${tenantId}`);
    const result = await this.guestServicesService.getGuestServiceById(tenantId, serviceId);
    return {
      success: true,
      data: result
    };
  }

  @Patch('services/:id')
  async updateGuestService(
    @Req() req: any,
    @Param('id') serviceId: string,
    @Body() updateDto: any
  ) {
    const tenantId = req.user?.tenantId;
    this.logger.log(`Updating guest service ${serviceId} for tenant: ${tenantId}`);
    const result = await this.guestServicesService.updateGuestService(tenantId, serviceId, updateDto);
    return {
      success: true,
      data: result
    };
  }

  @Delete('services/:id')
  async deleteGuestService(
    @Req() req: any,
    @Param('id') serviceId: string
  ) {
    const tenantId = req.user?.tenantId;
    this.logger.log(`Deleting guest service ${serviceId} for tenant: ${tenantId}`);
    await this.guestServicesService.deleteGuestService(tenantId, serviceId);
    return {
      success: true,
      message: 'Guest service deleted successfully'
    };
  }
}