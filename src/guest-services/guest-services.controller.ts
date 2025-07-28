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

  // Service endpoints
  @Get('services')
  async getServices(@Query() query: any) {
    this.logger.log(`Getting services with filters: ${JSON.stringify(query)}`);
    return this.guestServicesService.getServices(query);
  }

  @Get('services/stats')
  async getServiceStats(
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ) {
    this.logger.log(`Getting service stats for tenant: ${tenantId}, hotel: ${hotelId}`);
    return this.guestServicesService.getServiceStats(tenantId, hotelId);
  }

  @Get('services/:id')
  async getServiceById(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ) {
    this.logger.log(`Getting service ${id} for tenant: ${tenantId}`);
    return this.guestServicesService.getServiceById(id, tenantId, hotelId);
  }

  @Post('services')
  async createService(@Body() createDto: any) {
    this.logger.log(`Creating service for tenant: ${createDto.tenantId}`);
    return this.guestServicesService.createService(createDto);
  }

  @Patch('services/:id')
  async updateService(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Body() updateData: any,
  ) {
    this.logger.log(`Updating service ${id} for tenant: ${tenantId}`);
    return this.guestServicesService.updateService(id, tenantId, hotelId, updateData);
  }

  @Delete('services/:id')
  async deleteService(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ) {
    this.logger.log(`Deleting service ${id} for tenant: ${tenantId}`);
    return this.guestServicesService.deleteService(id, tenantId, hotelId);
  }

  @Get('services/:id/availability')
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
    return this.guestServicesService.getServiceBookings(query);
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
    return this.guestServicesService.createServiceBooking(createDto);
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
    return this.guestServicesService.updateServiceBookingStatus(id, tenantId, hotelId, body.status);
  }

  @Post('bookings/:id/cancel')
  async cancelServiceBooking(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Body() body: { reason?: string },
  ) {
    this.logger.log(`Cancelling service booking ${id}`);
    return this.guestServicesService.cancelServiceBooking(id, tenantId, hotelId, body.reason);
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
}