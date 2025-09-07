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
  HttpStatus,
} from '@nestjs/common';
import { firstValueFrom } from 'rxjs';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { ApiTags, ApiOperation, ApiResponse, ApiBody, ApiParam, ApiBearerAuth } from '@nestjs/swagger';
import { GuestServicesService } from './guest-services.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TenantGuard } from '../auth/guards/tenant.guard';
import {
  GetAmenityRequestsQueryDto,
  GetServicesQueryDto,
  GetServiceBookingsQueryDto
} from './dto/guest-services-query.dto';
import {
  CreateAmenityRequestDto,
  UpdateAmenityRequestDto,
  AssignAmenityRequestDto,
  CompleteAmenityRequestDto,
  CancelAmenityRequestDto,
  AssessFeasibilityDto,
  PerformQualityCheckDto,
  RequestGuestApprovalDto,
  CoordinateDepartmentsDto,
  CreateBookingServiceDto,
  UpdateBookingServiceDto,
  CreateServiceBookingDto,
  UpdateServiceBookingDto,
  CreateGuestServiceDto,
  UpdateGuestServiceDto
} from './dto/guest-services-request.dto';
import {
  CreateAmenityRequestResponseDto,
  AmenityRequestListResponseDto,
  UpdateAmenityRequestResponseDto,
  AssignAmenityRequestResponseDto,
  CompleteAmenityRequestResponseDto,
  CancelAmenityRequestResponseDto,
  FeasibilityAssessmentResponseDto,
  QualityCheckResponseDto,
  GuestApprovalResponseDto,
  DepartmentCoordinationResponseDto,
  CreateBookingServiceResponseDto,
  BookingServiceListResponseDto,
  UpdateBookingServiceResponseDto,
  CreateServiceBookingResponseDto,
  ServiceBookingListResponseDto,
  UpdateServiceBookingResponseDto,
  CreateGuestServiceResponseDto,
  GuestServiceListResponseDto,
  UpdateGuestServiceResponseDto
} from './dto/guest-services-response.dto';

@ApiTags('Guest Services')
@ApiBearerAuth()
@Controller('guest-services')
@UseGuards(JwtAuthGuard, TenantGuard)
export class GuestServicesController {
  private readonly logger = new Logger(GuestServicesController.name);

  constructor(private readonly guestServicesService: GuestServicesService) {}

  // Amenity Requests endpoints
  @Get('amenity-requests')
  @ApiOperation({ summary: 'Get amenity requests with filtering' })
  @ApiResponse({ status: 200, description: 'List of amenity requests retrieved successfully', type: AmenityRequestListResponseDto })
  async getAmenityRequests(@Query() query: GetAmenityRequestsQueryDto) {
    this.logger.log(`Getting amenity requests with filters: ${JSON.stringify(query)}`);
    const response = await firstValueFrom(this.guestServicesService.getAmenityRequests(query));
    return handleNatsResponse(response, 'Failed to get amenity requests', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('amenity-requests/stats')
  async getAmenityRequestStats(
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ) {
    this.logger.log(`Getting amenity request stats for tenant: ${tenantId}, hotel: ${hotelId}`);
    const response = await firstValueFrom(this.guestServicesService.getAmenityRequestStats(tenantId, hotelId));
    return handleNatsResponse(response, 'Failed to get amenity request stats', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('amenity-requests/:id')
  async getAmenityRequestById(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ) {
    this.logger.log(`Getting amenity request ${id} for tenant: ${tenantId}`);
    const response = await firstValueFrom(this.guestServicesService.getAmenityRequestById(id, tenantId, hotelId));
    return handleNatsResponse(response, 'Amenity request not found', HttpStatus.NOT_FOUND);
  }

  @Post('amenity-requests')
  @ApiOperation({ summary: 'Create a new amenity request' })
  @ApiResponse({ status: 201, description: 'Amenity request created successfully', type: CreateAmenityRequestResponseDto })
  @ApiBody({ type: CreateAmenityRequestDto })
  async createAmenityRequest(@Body() createDto: CreateAmenityRequestDto) {
    this.logger.log(`Creating amenity request for tenant: ${createDto.tenantId}`);
    const response = await firstValueFrom(this.guestServicesService.createAmenityRequest(createDto));
    return handleNatsResponse(response, 'Failed to create amenity request', HttpStatus.BAD_REQUEST);
  }

  @Patch('amenity-requests/:id')
  @ApiOperation({ summary: 'Update an amenity request' })
  @ApiResponse({ status: 200, description: 'Amenity request updated successfully', type: UpdateAmenityRequestResponseDto })
  @ApiParam({ name: 'id', description: 'Amenity request ID' })
  @ApiBody({ type: UpdateAmenityRequestDto })
  async updateAmenityRequest(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Body() updateDto: UpdateAmenityRequestDto,
  ) {
    this.logger.log(`Updating amenity request ${id} for tenant: ${tenantId}`);
    const response = await firstValueFrom(this.guestServicesService.updateAmenityRequest(id, tenantId, hotelId, updateDto));
    return handleNatsResponse(response, 'Failed to update amenity request', HttpStatus.BAD_REQUEST);
  }

  @Delete('amenity-requests/:id')
  async deleteAmenityRequest(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ) {
    this.logger.log(`Deleting amenity request ${id} for tenant: ${tenantId}`);
    const response = await firstValueFrom(this.guestServicesService.deleteAmenityRequest(id, tenantId, hotelId));
    return handleNatsResponse(response, 'Failed to delete amenity request', HttpStatus.BAD_REQUEST);
  }

  @Post('amenity-requests/:id/assign')
  async assignAmenityRequest(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Body() assignDto: AssignAmenityRequestDto,
  ) {
    this.logger.log(`Assigning amenity request ${id} to: ${assignDto.assignedTo}`);
    const response = await firstValueFrom(this.guestServicesService.assignAmenityRequest(id, tenantId, hotelId, assignDto));
    return handleNatsResponse(response, 'Failed to assign amenity request', HttpStatus.BAD_REQUEST);
  }

  @Post('amenity-requests/:id/start')
  async startAmenityRequest(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ) {
    this.logger.log(`Starting amenity request ${id}`);
    const response = await this.guestServicesService.startAmenityRequest(id, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to start amenity request', HttpStatus.BAD_REQUEST);
  }

  @Post('amenity-requests/:id/complete')
  async completeAmenityRequest(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Body() completeDto: CompleteAmenityRequestDto,
  ) {
    this.logger.log(`Completing amenity request ${id}`);
    const response = await this.guestServicesService.completeAmenityRequest(id, tenantId, hotelId, completeDto);
    return handleNatsResponse(response, 'Failed to complete amenity request', HttpStatus.BAD_REQUEST);
  }

  @Post('amenity-requests/:id/cancel')
  async cancelAmenityRequest(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Body() cancelDto: CancelAmenityRequestDto,
  ) {
    this.logger.log(`Cancelling amenity request ${id}`);
    const response = await this.guestServicesService.cancelAmenityRequest(id, tenantId, hotelId, cancelDto);
    return handleNatsResponse(response, 'Failed to cancel amenity request', HttpStatus.BAD_REQUEST);
  }

  // TH4.2 Special Request Processing APIs
  @Get('special-request-categories')
  async getSpecialRequestCategories(@Query('tenantId') tenantId: string) {
    this.logger.log(`Getting special request categories for tenant: ${tenantId}`);
    const response = await this.guestServicesService.getSpecialRequestCategories();
    return handleNatsResponse(response, 'Failed to get special request categories', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Post('amenity-requests/:id/feasibility-assessment')
  async assessFeasibility(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Body() assessmentDto: AssessFeasibilityDto,
  ) {
    this.logger.log(`Assessing feasibility for amenity request ${id}`);
    const response = await this.guestServicesService.assessRequestFeasibility(id, tenantId, hotelId, assessmentDto);
    return handleNatsResponse(response, 'Failed to assess request feasibility', HttpStatus.BAD_REQUEST);
  }

  @Post('amenity-requests/:id/quality-check')
  async performQualityCheck(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Body() qualityCheckDto: PerformQualityCheckDto,
  ) {
    this.logger.log(`Performing quality check for amenity request ${id}`);
    const response = await this.guestServicesService.performQualityCheck(id, tenantId, hotelId, qualityCheckDto);
    return handleNatsResponse(response, 'Failed to perform quality check', HttpStatus.BAD_REQUEST);
  }

  @Post('amenity-requests/:id/guest-approval')
  async requestGuestApproval(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Body() approvalDto: RequestGuestApprovalDto,
  ) {
    this.logger.log(`Requesting guest approval for amenity request ${id}`);
    const response = await this.guestServicesService.requestGuestApproval(id, tenantId, hotelId, approvalDto);
    return handleNatsResponse(response, 'Failed to request guest approval', HttpStatus.BAD_REQUEST);
  }

  @Post('amenity-requests/:id/coordinate-departments')
  async coordinateDepartments(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Body() coordinationDto: CoordinateDepartmentsDto,
  ) {
    this.logger.log(`Coordinating departments for amenity request ${id}`);
    const response = await this.guestServicesService.coordinateDepartments(id, tenantId, hotelId, coordinationDto);
    return handleNatsResponse(response, 'Failed to coordinate departments', HttpStatus.BAD_REQUEST);
  }

  @Get('amenity-requests/:id/preferences-suggestions')
  async getPreferencesSuggestions(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Query('customerId') customerId?: string,
  ) {
    this.logger.log(`Getting preferences suggestions for amenity request ${id}`);
    const response = await this.guestServicesService.getPreferencesSuggestions(id, tenantId, hotelId, customerId);
    return handleNatsResponse(response, 'Failed to get preferences suggestions', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  // Booking Service endpoints (prefixed with booking-)
  @Get('booking-services')
  async getServices(@Query() query: GetServicesQueryDto) {
    this.logger.log(`Getting services with filters: ${JSON.stringify(query)}`);
    const response = await this.guestServicesService.getServices(query);
    return handleNatsResponse(response, 'Failed to get services', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('booking-services/stats')
  async getServiceStats(
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ) {
    this.logger.log(`Getting service stats for tenant: ${tenantId}, hotel: ${hotelId}`);
    const response = await this.guestServicesService.getServiceStats(tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to get service stats', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('booking-services/:id')
  async getServiceById(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ) {
    this.logger.log(`Getting service ${id} for tenant: ${tenantId}`);
    const response = await this.guestServicesService.getServiceById(id, tenantId, hotelId);
    return handleNatsResponse(response, 'Service not found', HttpStatus.NOT_FOUND);
  }

  @Post('booking-services')
  async createBookingService(@Body() createDto: CreateBookingServiceDto) {
    this.logger.log(`Creating service for tenant: ${createDto.tenantId}`);
    const response = await firstValueFrom(this.guestServicesService.createService(createDto));
    return handleNatsResponse(response, 'Failed to create service', HttpStatus.BAD_REQUEST);
  }

  @Patch('booking-services/:id')
  async updateBookingService(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Body() updateData: UpdateBookingServiceDto,
  ) {
    this.logger.log(`Updating service ${id} for tenant: ${tenantId}`);
    const response = await this.guestServicesService.updateService(id, tenantId, hotelId, updateData);
    return handleNatsResponse(response, 'Failed to update service', HttpStatus.BAD_REQUEST);
  }

  @Delete('booking-services/:id')
  async deleteBookingService(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ) {
    this.logger.log(`Deleting service ${id} for tenant: ${tenantId}`);
    const response = await this.guestServicesService.deleteService(id, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to delete service', HttpStatus.BAD_REQUEST);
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
    const response = await this.guestServicesService.checkServiceAvailability(id, tenantId, hotelId, date, time, Number(duration));
    return handleNatsResponse(response, 'Failed to check service availability', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  // Service Booking endpoints
  @Get('bookings')
  async getServiceBookings(@Query() query: GetServiceBookingsQueryDto) {
    this.logger.log(`Getting service bookings with filters: ${JSON.stringify(query)}`);
    const response = await this.guestServicesService.getServiceBookings(query);
    const result = handleNatsResponse(response, 'Failed to get service bookings', HttpStatus.INTERNAL_SERVER_ERROR);
    return {
      success: true,
      data: result,
      total: result?.length || 0,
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
    const response = await this.guestServicesService.getServiceBookingStats(tenantId, hotelId, startDate, endDate);
    return handleNatsResponse(response, 'Failed to get service booking stats', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('bookings/:id')
  async getServiceBookingById(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ) {
    this.logger.log(`Getting service booking ${id} for tenant: ${tenantId}`);
    const response = await this.guestServicesService.getServiceBookingById(id, tenantId, hotelId);
    return handleNatsResponse(response, 'Service booking not found', HttpStatus.NOT_FOUND);
  }

  @Post('bookings')
  async createServiceBooking(@Body() createDto: CreateServiceBookingDto) {
    this.logger.log(`Creating service booking for tenant: ${createDto.tenantId}`);
    const response = await this.guestServicesService.createServiceBooking(createDto);
    const result = handleNatsResponse(response, 'Failed to create service booking', HttpStatus.BAD_REQUEST);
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
    @Body() updateData: UpdateBookingServiceDto,
  ) {
    this.logger.log(`Updating service booking ${id} for tenant: ${tenantId}`);
    const response = await this.guestServicesService.updateServiceBooking(id, tenantId, hotelId, updateData);
    return handleNatsResponse(response, 'Failed to update service booking', HttpStatus.BAD_REQUEST);
  }

  @Patch('bookings/:id/status')
  async updateServiceBookingStatus(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Body() body: { status: string },
  ) {
    this.logger.log(`Updating service booking ${id} status to ${body.status}`);
    const response = await this.guestServicesService.updateServiceBookingStatus(id, tenantId, hotelId, body.status);
    const result = handleNatsResponse(response, 'Failed to update service booking status', HttpStatus.BAD_REQUEST);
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
    const response = await this.guestServicesService.cancelServiceBooking(id, tenantId, hotelId, body.reason);
    const result = handleNatsResponse(response, 'Failed to cancel service booking', HttpStatus.BAD_REQUEST);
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
    const response = await this.guestServicesService.deleteServiceBooking(id, tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to delete service booking', HttpStatus.BAD_REQUEST);
  }

  // Guest Services Management endpoints - delegate to CRM service
  @Post('services')
  async createGuestService(@Req() req: any, @Body() createDto: CreateGuestServiceDto) {
    const tenantId = req.user?.tenantId;
    this.logger.log(`Creating guest service for tenant: ${tenantId}`);
    const response = await this.guestServicesService.createGuestService(tenantId, createDto);
    const result = handleNatsResponse(response, 'Failed to create guest service', HttpStatus.BAD_REQUEST);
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
    const response = await this.guestServicesService.getAllGuestServices(tenantId, hotelId);
    const result = handleNatsResponse(response, 'Failed to get guest services', HttpStatus.INTERNAL_SERVER_ERROR);
    return {
      success: true,
      data: result,
      total: result?.length || 0,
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
    const response = await this.guestServicesService.getGuestServiceStats(tenantId, hotelId);
    const result = handleNatsResponse(response, 'Failed to get guest service stats', HttpStatus.INTERNAL_SERVER_ERROR);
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
    const response = await this.guestServicesService.getGuestServiceById(tenantId, serviceId);
    const result = handleNatsResponse(response, 'Guest service not found', HttpStatus.NOT_FOUND);
    return {
      success: true,
      data: result
    };
  }

  @Patch('services/:id')
  async updateGuestService(
    @Req() req: any,
    @Param('id') serviceId: string,
    @Body() updateDto: UpdateGuestServiceDto
  ) {
    const tenantId = req.user?.tenantId;
    this.logger.log(`Updating guest service ${serviceId} for tenant: ${tenantId}`);
    const response = await this.guestServicesService.updateGuestService(tenantId, serviceId, updateDto);
    const result = handleNatsResponse(response, 'Failed to update guest service', HttpStatus.BAD_REQUEST);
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
    const response = await this.guestServicesService.deleteGuestService(tenantId, serviceId);
    handleNatsResponse(response, 'Failed to delete guest service', HttpStatus.BAD_REQUEST);
    return {
      success: true,
      message: 'Guest service deleted successfully'
    };
  }
}