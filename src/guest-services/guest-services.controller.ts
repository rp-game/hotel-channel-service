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
  HttpException,
} from '@nestjs/common';
import { firstValueFrom } from 'rxjs';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { ApiTags, ApiOperation, ApiResponse, ApiBody, ApiParam, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { GuestServicesService } from './guest-services.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TenantGuard } from '../auth/guards/tenant.guard';
import {
  GetAmenityRequestsQueryDto,
  GetServicesQueryDto,
  GetServiceBookingsQueryDto,
  GetServiceStatsQueryDto,
  GetServiceByIdParamsDto,
  GetServiceByIdQueryDto,
  UpdateServiceParamsDto,
  UpdateServiceQueryDto,
  DeleteServiceParamsDto,
  DeleteServiceQueryDto,
  GetServiceBookingStatsQueryDto,
  GetServiceBookingByIdParamsDto,
  GetServiceBookingByIdQueryDto,
  BaseGuestServicesQueryDto
} from './dto/guest-services-query.dto';
import {
  GetSingleAmenityRequestParamsDto,
  GetSingleAmenityRequestQueryDto
} from './dto/get-single-amenity-request.dto';
import {
  StartAmenityRequestParamsDto,
  StartAmenityRequestQueryDto
} from './dto/start-amenity-request.dto';
import {
  GetSpecialRequestCategoriesQueryDto
} from './dto/get-special-request-categories.dto';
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
  CreateGuestServiceBookingDto,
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
  GetAmenityRequestStatsResponseDto,
  CreateBookingServiceResponseDto,
  BookingServiceListResponseDto,
  UpdateBookingServiceResponseDto,
  CreateGuestServiceBookingResponseDto,
  GuestServiceBookingListResponseDto,
  UpdateServiceBookingResponseDto,
  CreateGuestServiceResponseDto,
  GuestServiceListResponseDto,
  UpdateGuestServiceResponseDto,
  GuestServiceStatsResponseDto,
  GetServiceByIdResponseDto,
  UpdateServiceResponseDto,
  DeleteServiceResponseDto,
  ServiceBookingStatsResponseDto,
  ServiceBookingByIdResponseDto,
  AmenityRequestDto,
  SpecialRequestCategoriesResponseDto,
  UpdateServiceBookingStatusResponseDto,
  CancelServiceBookingResponseDto,
  DeleteServiceBookingResponseDto,
  DeleteGuestServiceResponseDto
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
  @ApiOperation({ summary: 'Get amenity request statistics' })
  @ApiResponse({ status: 200, description: 'Amenity request statistics retrieved successfully', type: GetAmenityRequestStatsResponseDto })
  async getAmenityRequestStats(
    @Query() query: BaseGuestServicesQueryDto,
  ): Promise<GetAmenityRequestStatsResponseDto> {
    this.logger.log(`Getting amenity request stats for tenant: ${query.tenantId}, hotel: ${query.hotelId}`);
    const response = await firstValueFrom(this.guestServicesService.getAmenityRequestStats(query.tenantId!, query.hotelId!));
    const rawData = handleNatsResponse(response, 'Failed to get amenity request stats', HttpStatus.INTERNAL_SERVER_ERROR) as any;
    
    // Ensure data has all required properties with defaults
    const data = {
      total: rawData?.total || 0,
      byStatus: rawData?.byStatus || {
        PENDING: 0,
        ASSIGNED: 0,
        IN_PROGRESS: 0,
        COMPLETED: 0,
        CANCELLED: 0
      },
      byPriority: rawData?.byPriority || {
        LOW: 0,
        MEDIUM: 0,
        HIGH: 0,
        URGENT: 0
      },
      byAmenityType: rawData?.byAmenityType || {},
      ...rawData
    };
    
    return { data };
  }

  @Get('amenity-requests/:id')
  @ApiOperation({ summary: 'Get a single amenity request by ID' })
  @ApiParam({ name: 'id', description: 'Amenity request ID', type: 'string' })
  @ApiResponse({ status: 200, description: 'Successfully retrieved amenity request', type: AmenityRequestDto })
  @ApiResponse({ status: 404, description: 'Amenity request not found' })
  @ApiResponse({ status: 400, description: 'Invalid request parameters' })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  async getAmenityRequestById(
    @Param() params: GetSingleAmenityRequestParamsDto,
    @Query() query: GetSingleAmenityRequestQueryDto,
  ): Promise<AmenityRequestDto> {
    this.logger.log(`Getting amenity request ${params.id} for tenant: ${query.tenantId}, hotel: ${query.hotelId}`);
    const response = await firstValueFrom(this.guestServicesService.getAmenityRequestById(params.id, query.tenantId, query.hotelId));
    const rawData = handleNatsResponse(response, 'Amenity request not found', HttpStatus.NOT_FOUND);
    
    // Convert Date objects to strings for proper serialization
    const data = rawData as any;
    return {
      ...data,
      createdAt: data.createdAt instanceof Date ? data.createdAt.toISOString() : data.createdAt,
      updatedAt: data.updatedAt instanceof Date ? data.updatedAt.toISOString() : data.updatedAt,
      completedAt: data.completedAt instanceof Date ? data.completedAt.toISOString() : data.completedAt,
    };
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
  @ApiOperation({ summary: 'Start working on an amenity request (change status from ASSIGNED to IN_PROGRESS)' })
  @ApiParam({ name: 'id', description: 'Amenity request ID', type: 'string' })
  @ApiResponse({ status: 200, description: 'Successfully started amenity request workflow', type: AmenityRequestDto })
  @ApiResponse({ status: 400, description: 'Bad request - Invalid parameters or request not in ASSIGNED status' })
  @ApiResponse({ status: 404, description: 'Amenity request not found' })
  @ApiResponse({ status: 422, description: 'Unprocessable Entity - Request cannot be started (wrong status)' })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  async startAmenityRequest(
    @Param() params: StartAmenityRequestParamsDto,
    @Query() query: StartAmenityRequestQueryDto,
  ): Promise<AmenityRequestDto> {
    this.logger.log(`Starting amenity request ${params.id} for tenant: ${query.tenantId}, hotel: ${query.hotelId}`);
    const response = await this.guestServicesService.startAmenityRequest(params.id, query.tenantId, query.hotelId);
    const rawData = handleNatsResponse(response, 'Failed to start amenity request - please check request status', HttpStatus.UNPROCESSABLE_ENTITY);
    
    // Convert Date objects to strings for proper serialization
    const data = rawData as any;
    return {
      ...data,
      createdAt: data.createdAt instanceof Date ? data.createdAt.toISOString() : data.createdAt,
      updatedAt: data.updatedAt instanceof Date ? data.updatedAt.toISOString() : data.updatedAt,
      completedAt: data.completedAt instanceof Date ? data.completedAt.toISOString() : data.completedAt,
    };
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
  @ApiOperation({
    summary: 'Get special request categories',
    description: 'Retrieve available special request categories with detailed information including sub-types, required departments, and guest approval requirements. Categories include room preferences, accessibility needs, dietary requirements, celebration services, and business needs.',
    tags: ['Special Request Categories']
  })
  @ApiQuery({
    name: 'tenantId',
    description: 'Tenant ID for filtering categories by tenant-specific configurations',
    required: true,
    type: String,
    example: '550e8400-e29b-41d4-a716-446655440001'
  })
  @ApiQuery({
    name: 'hotelId',
    description: 'Optional hotel ID for hotel-specific category configurations',
    required: false,
    type: String,
    example: '550e8400-e29b-41d4-a716-446655440002'
  })
  @ApiResponse({
    status: 200,
    description: 'Special request categories retrieved successfully',
    type: SpecialRequestCategoriesResponseDto,
    schema: {
      example: {
        success: true,
        message: 'Special request categories retrieved successfully',
        data: {
          categories: {
            ROOM_PREFERENCE: {
              displayName: 'Room Preferences',
              description: 'Guest room and location preferences',
              subTypes: ['HIGH_FLOOR', 'LOW_FLOOR', 'QUIET_ROOM', 'CITY_VIEW', 'OCEAN_VIEW'],
              requiredDepartments: ['HOUSEKEEPING', 'FRONT_DESK'],
              guestApprovalRequired: false
            }
          }
        }
      }
    }
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid request parameters',
    schema: {
      example: {
        success: false,
        message: 'Validation failed',
        errors: ['tenantId must be a valid UUID']
      }
    }
  })
  @ApiResponse({
    status: 500,
    description: 'Internal server error',
    schema: {
      example: {
        success: false,
        message: 'Failed to get special request categories'
      }
    }
  })
  async getSpecialRequestCategories(
    @Query() queryDto: GetSpecialRequestCategoriesQueryDto
  ): Promise<SpecialRequestCategoriesResponseDto> {
    this.logger.log(`Getting special request categories for tenant: ${queryDto.tenantId}${queryDto.hotelId ? `, hotel: ${queryDto.hotelId}` : ''}`);
    const response = await this.guestServicesService.getSpecialRequestCategories(queryDto.tenantId, queryDto.hotelId);
    const rawData = handleNatsResponse(response, 'Failed to get special request categories', HttpStatus.INTERNAL_SERVER_ERROR) as any;
    
    return {
      success: true,
      message: 'Special request categories retrieved successfully',
      data: {
        categories: rawData.categories || rawData
      }
    };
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
  @ApiOperation({
    summary: 'Get booking services',
    description: 'Retrieve a paginated list of booking services with comprehensive filtering options. Services include SPA, restaurant, transportation, entertainment, business facilities and other hotel amenities. Supports filtering by category, availability, price range, and location with rich metadata including scheduling, capacity, and cancellation policies.',
    tags: ['Booking Services']
  })
  @ApiQuery({
    name: 'tenantId',
    description: 'Tenant ID for service filtering',
    required: true,
    type: String,
    example: '550e8400-e29b-41d4-a716-446655440001'
  })
  @ApiQuery({
    name: 'hotelId',
    description: 'Hotel ID for location-specific services',
    required: true,
    type: String,
    example: '550e8400-e29b-41d4-a716-446655440002'
  })
  @ApiQuery({
    name: 'category',
    description: 'Service category filter',
    required: false,
    type: String,
    example: 'SPA',
    enum: ['SPA', 'RESTAURANT', 'TRANSPORTATION', 'ENTERTAINMENT', 'BUSINESS', 'OTHER']
  })
  @ApiQuery({
    name: 'available',
    description: 'Filter by availability status',
    required: false,
    type: Boolean,
    example: true
  })
  @ApiQuery({
    name: 'page',
    description: 'Page number for pagination',
    required: false,
    type: Number,
    example: 1
  })
  @ApiQuery({
    name: 'limit',
    description: 'Items per page (1-100)',
    required: false,
    type: Number,
    example: 10
  })
  @ApiResponse({
    status: 200,
    description: 'Booking services retrieved successfully',
    type: BookingServiceListResponseDto,
    schema: {
      example: {
        success: true,
        data: [
          {
            id: '550e8400-e29b-41d4-a716-446655440003',
            tenantId: '550e8400-e29b-41d4-a716-446655440001',
            hotelId: '550e8400-e29b-41d4-a716-446655440002',
            serviceName: 'Premium Spa Treatment',
            description: 'Full body massage with aromatherapy',
            category: 'SPA',
            basePrice: 150.00,
            duration: 90,
            maxCapacity: 2,
            isActive: true,
            operatingHours: '09:00-18:00',
            createdAt: '2024-01-15T10:00:00Z',
            updatedAt: '2024-01-15T10:00:00Z'
          }
        ],
        totalCount: 25
      }
    }
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid request parameters',
    schema: {
      example: {
        success: false,
        message: 'Validation failed',
        errors: ['tenantId must be a valid UUID', 'page must be a positive number']
      }
    }
  })
  @ApiResponse({
    status: 500,
    description: 'Internal server error',
    schema: {
      example: {
        success: false,
        message: 'Failed to get services'
      }
    }
  })
  async getServices(@Query() query: GetServicesQueryDto): Promise<BookingServiceListResponseDto> {
    this.logger.log(`Getting services with filters: ${JSON.stringify(query)}`);
    const response = await this.guestServicesService.getServices(query);
    const data = handleNatsResponse(response, 'Failed to get services', HttpStatus.INTERNAL_SERVER_ERROR);
    
    return {
      success: true,
      message: 'Services retrieved successfully',
      data: data
    } as BookingServiceListResponseDto;
  }

  @Get('booking-services/stats')
  @ApiOperation({
    summary: 'Get booking services statistics',
    description: 'Retrieve comprehensive business intelligence and analytics for booking services including service performance, booking counts, revenue metrics, and top performing services. Provides insights into service utilization, financial performance, and category-based analytics.',
    tags: ['Service Analytics']
  })
  @ApiQuery({
    name: 'tenantId',
    description: 'Tenant ID for service statistics filtering',
    required: true,
    type: String,
    example: '550e8400-e29b-41d4-a716-446655440001'
  })
  @ApiQuery({
    name: 'hotelId',
    description: 'Hotel ID for location-specific service statistics',
    required: true,
    type: String,
    example: '550e8400-e29b-41d4-a716-446655440002'
  })
  @ApiResponse({
    status: 200,
    description: 'Service statistics retrieved successfully',
    type: GuestServiceStatsResponseDto,
    schema: {
      example: {
        success: true,
        message: 'Service statistics retrieved successfully',
        data: {
          totalServices: 25,
          activeServices: 22,
          inactiveServices: 3,
          servicesByCategory: {
            'SPA': 8,
            'RESTAURANT': 6,
            'TRANSPORTATION': 4,
            'ENTERTAINMENT': 3,
            'BUSINESS': 2,
            'OTHER': 2
          },
          totalBookings: 1250,
          totalRevenue: 187500.00,
          averageBookingValue: 150.00,
          topServices: [
            {
              serviceId: '550e8400-e29b-41d4-a716-446655440003',
              serviceName: 'Premium Spa Treatment',
              bookingCount: 180,
              revenue: 27000.00
            },
            {
              serviceId: '550e8400-e29b-41d4-a716-446655440004',
              serviceName: 'Airport Transfer',
              bookingCount: 165,
              revenue: 12375.00
            }
          ]
        }
      }
    }
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid request parameters',
    schema: {
      example: {
        success: false,
        message: 'Validation failed',
        errors: ['tenantId must be a valid UUID', 'hotelId must be a valid UUID']
      }
    }
  })
  @ApiResponse({
    status: 500,
    description: 'Internal server error',
    schema: {
      example: {
        success: false,
        message: 'Failed to get service stats'
      }
    }
  })
  async getServiceStats(
    @Query() queryDto: GetServiceStatsQueryDto
  ): Promise<GuestServiceStatsResponseDto> {
    this.logger.log(`Getting service stats for tenant: ${queryDto.tenantId}, hotel: ${queryDto.hotelId}`);
    const response = await this.guestServicesService.getServiceStats(queryDto.tenantId, queryDto.hotelId);
    const data = handleNatsResponse(response, 'Failed to get service stats', HttpStatus.INTERNAL_SERVER_ERROR);
    
    return {
      success: true,
      message: 'Service statistics retrieved successfully',
      data: data
    } as GuestServiceStatsResponseDto;
  }

  @Get('booking-services/:id')
  @ApiOperation({
    summary: 'Get booking service by ID',
    description: 'Retrieve detailed information about a specific booking service by its unique identifier. Returns comprehensive service details including name, description, category, pricing, availability schedule, capacity, and operational information. Validates tenant access and hotel association.',
    tags: ['Service Management']
  })
  @ApiParam({
    name: 'id',
    description: 'Unique service identifier',
    type: String,
    example: '550e8400-e29b-41d4-a716-446655440003'
  })
  @ApiQuery({
    name: 'tenantId',
    description: 'Tenant ID for service access validation',
    required: true,
    type: String,
    example: '550e8400-e29b-41d4-a716-446655440001'
  })
  @ApiQuery({
    name: 'hotelId',
    description: 'Hotel ID for location-specific service retrieval',
    required: true,
    type: String,
    example: '550e8400-e29b-41d4-a716-446655440002'
  })
  @ApiResponse({
    status: 200,
    description: 'Service details retrieved successfully',
    type: GetServiceByIdResponseDto,
    schema: {
      example: {
        success: true,
        message: 'Service retrieved successfully',
        data: {
          id: '550e8400-e29b-41d4-a716-446655440003',
          tenantId: '550e8400-e29b-41d4-a716-446655440001',
          hotelId: '550e8400-e29b-41d4-a716-446655440002',
          serviceName: 'Premium Spa Treatment',
          description: 'Full body massage with aromatherapy and relaxation therapy',
          category: 'SPA',
          basePrice: 150.00,
          duration: 90,
          maxCapacity: 2,
          availableSlots: ['09:00', '11:00', '14:00', '16:00'],
          requiredEquipment: ['massage_table', 'aromatherapy_oils', 'towels'],
          isActive: true,
          operatingHours: '09:00-18:00',
          createdAt: '2024-01-15T10:00:00Z',
          updatedAt: '2024-01-15T10:00:00Z'
        }
      }
    }
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid request parameters',
    schema: {
      example: {
        success: false,
        message: 'Validation failed',
        errors: ['id must be a valid UUID', 'tenantId is required']
      }
    }
  })
  @ApiResponse({
    status: 404,
    description: 'Service not found',
    schema: {
      example: {
        success: false,
        message: 'Service not found'
      }
    }
  })
  @ApiResponse({
    status: 500,
    description: 'Internal server error',
    schema: {
      example: {
        success: false,
        message: 'Failed to retrieve service details'
      }
    }
  })
  async getServiceById(
    @Param() paramsDto: GetServiceByIdParamsDto,
    @Query() queryDto: GetServiceByIdQueryDto
  ): Promise<GetServiceByIdResponseDto> {
    this.logger.log(`Getting service ${paramsDto.id} for tenant: ${queryDto.tenantId}, hotel: ${queryDto.hotelId}`);
    const response = await this.guestServicesService.getServiceById(paramsDto.id, queryDto.tenantId, queryDto.hotelId);
    const rawData = handleNatsResponse(response, 'Service not found', HttpStatus.NOT_FOUND);
    
    // Convert Date objects to strings for proper serialization
    const data = {
      ...rawData,
      createdAt: rawData.createdAt instanceof Date ? rawData.createdAt.toISOString() : rawData.createdAt,
      updatedAt: rawData.updatedAt instanceof Date ? rawData.updatedAt.toISOString() : rawData.updatedAt,
    };
    
    return {
      success: true,
      message: 'Service retrieved successfully',
      data: data
    };
  }

  @Post('booking-services')
  async createBookingService(@Body() createDto: CreateBookingServiceDto) {
    this.logger.log(`Creating service for tenant: ${createDto.tenantId}`);
    const response = await firstValueFrom(this.guestServicesService.createService(createDto));
    return handleNatsResponse(response, 'Failed to create service', HttpStatus.BAD_REQUEST);
  }

  @Patch('booking-services/:id')
  @ApiOperation({
    summary: 'Update booking service',
    description: 'Update an existing booking service with new information. Allows partial updates of service properties including name, description, category, pricing, availability schedule, capacity, and operational settings. Validates tenant access and hotel association before performing updates.',
    tags: ['Service Management']
  })
  @ApiParam({
    name: 'id',
    description: 'Unique service identifier to update',
    type: String,
    example: '550e8400-e29b-41d4-a716-446655440003'
  })
  @ApiQuery({
    name: 'tenantId',
    description: 'Tenant ID for service access validation',
    required: true,
    type: String,
    example: '550e8400-e29b-41d4-a716-446655440001'
  })
  @ApiQuery({
    name: 'hotelId',
    description: 'Hotel ID for location-specific service updates',
    required: true,
    type: String,
    example: '550e8400-e29b-41d4-a716-446655440002'
  })
  @ApiBody({
    type: UpdateBookingServiceDto,
    description: 'Service update data (partial update supported)',
    examples: {
      priceUpdate: {
        summary: 'Update service pricing',
        value: {
          basePrice: 175.00,
          isActive: true
        }
      },
      scheduleUpdate: {
        summary: 'Update availability schedule',
        value: {
          serviceName: 'Premium Spa Treatment - Extended',
          duration: 120,
          availableSlots: ['09:00', '11:00', '13:00', '15:00', '17:00'],
          operatingHours: '09:00-19:00'
        }
      },
      fullUpdate: {
        summary: 'Comprehensive service update',
        value: {
          serviceName: 'Luxury Spa Experience',
          description: 'Premium full body massage with aromatherapy, hot stones, and relaxation therapy',
          basePrice: 200.00,
          duration: 150,
          maxCapacity: 1,
          isActive: true,
          operatingHours: '10:00-20:00'
        }
      }
    }
  })
  @ApiResponse({
    status: 200,
    description: 'Service updated successfully',
    type: UpdateServiceResponseDto,
    schema: {
      example: {
        success: true,
        message: 'Service updated successfully',
        data: {
          id: '550e8400-e29b-41d4-a716-446655440003',
          tenantId: '550e8400-e29b-41d4-a716-446655440001',
          hotelId: '550e8400-e29b-41d4-a716-446655440002',
          serviceName: 'Premium Spa Treatment - Extended',
          description: 'Full body massage with aromatherapy and relaxation therapy',
          category: 'SPA',
          basePrice: 175.00,
          duration: 120,
          maxCapacity: 2,
          availableSlots: ['09:00', '11:00', '13:00', '15:00', '17:00'],
          requiredEquipment: ['massage_table', 'aromatherapy_oils', 'towels'],
          isActive: true,
          operatingHours: '09:00-19:00',
          createdAt: '2024-01-15T10:00:00Z',
          updatedAt: '2024-01-20T14:30:00Z'
        }
      }
    }
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid request parameters or update data',
    schema: {
      example: {
        success: false,
        message: 'Validation failed',
        errors: ['id must be a valid UUID', 'basePrice must be a positive number']
      }
    }
  })
  @ApiResponse({
    status: 404,
    description: 'Service not found',
    schema: {
      example: {
        success: false,
        message: 'Service not found'
      }
    }
  })
  @ApiResponse({
    status: 500,
    description: 'Internal server error',
    schema: {
      example: {
        success: false,
        message: 'Failed to update service'
      }
    }
  })
  async updateBookingService(
    @Param() paramsDto: UpdateServiceParamsDto,
    @Query() queryDto: UpdateServiceQueryDto,
    @Body() updateData: UpdateBookingServiceDto,
  ): Promise<UpdateServiceResponseDto> {
    this.logger.log(`Updating service ${paramsDto.id} for tenant: ${queryDto.tenantId}, hotel: ${queryDto.hotelId}`);
    const response = await this.guestServicesService.updateService(paramsDto.id, queryDto.tenantId, queryDto.hotelId, updateData);
    const rawData = handleNatsResponse(response, 'Failed to update service', HttpStatus.BAD_REQUEST);
    
    // Convert Date objects to strings for proper serialization
    const data = {
      ...rawData,
      createdAt: rawData.createdAt instanceof Date ? rawData.createdAt.toISOString() : rawData.createdAt,
      updatedAt: rawData.updatedAt instanceof Date ? rawData.updatedAt.toISOString() : rawData.updatedAt,
    };
    
    return {
      success: true,
      message: 'Service updated successfully',
      data: data
    };
  }

  @Delete('booking-services/:id')
  @ApiOperation({
    summary: 'Delete booking service',
    description: 'Permanently delete a booking service from the system. This action removes the service and all associated configurations. Use with caution as this operation cannot be undone. Validates tenant access and hotel association before performing deletion. Existing bookings referencing this service should be handled separately.',
    tags: ['Service Management']
  })
  @ApiParam({
    name: 'id',
    description: 'Unique service identifier to delete',
    type: String,
    example: '550e8400-e29b-41d4-a716-446655440003'
  })
  @ApiQuery({
    name: 'tenantId',
    description: 'Tenant ID for service access validation',
    required: true,
    type: String,
    example: '550e8400-e29b-41d4-a716-446655440001'
  })
  @ApiQuery({
    name: 'hotelId',
    description: 'Hotel ID for location-specific service deletion',
    required: true,
    type: String,
    example: '550e8400-e29b-41d4-a716-446655440002'
  })
  @ApiResponse({
    status: 200,
    description: 'Service deleted successfully',
    type: DeleteServiceResponseDto,
    schema: {
      example: {
        success: true,
        message: 'Service deleted successfully'
      }
    }
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid request parameters',
    schema: {
      example: {
        success: false,
        message: 'Validation failed',
        errors: ['id must be a valid UUID', 'tenantId is required']
      }
    }
  })
  @ApiResponse({
    status: 404,
    description: 'Service not found',
    schema: {
      example: {
        success: false,
        message: 'Service not found'
      }
    }
  })
  @ApiResponse({
    status: 409,
    description: 'Conflict - Service has active bookings',
    schema: {
      example: {
        success: false,
        message: 'Cannot delete service with active bookings. Please cancel or complete existing bookings first.'
      }
    }
  })
  @ApiResponse({
    status: 500,
    description: 'Internal server error',
    schema: {
      example: {
        success: false,
        message: 'Failed to delete service'
      }
    }
  })
  async deleteBookingService(
    @Param() paramsDto: DeleteServiceParamsDto,
    @Query() queryDto: DeleteServiceQueryDto,
  ): Promise<DeleteServiceResponseDto> {
    this.logger.log(`Deleting service ${paramsDto.id} for tenant: ${queryDto.tenantId}, hotel: ${queryDto.hotelId}`);
    const response = await this.guestServicesService.deleteService(paramsDto.id, queryDto.tenantId, queryDto.hotelId);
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
  @ApiOperation({
    summary: 'Get service bookings',
    description: 'Retrieve a comprehensive list of service bookings with advanced filtering capabilities. Supports filtering by tenant, hotel, booking status, service type, guest information, and date ranges. Returns detailed booking information including customer details, service information, payment status, and booking lifecycle data.',
    tags: ['Service Bookings']
  })
  @ApiQuery({
    name: 'tenantId',
    description: 'Tenant ID for booking filtering',
    required: false,
    type: String,
    example: '550e8400-e29b-41d4-a716-446655440001'
  })
  @ApiQuery({
    name: 'hotelId',
    description: 'Hotel ID for location-specific booking retrieval',
    required: false,
    type: String,
    example: '550e8400-e29b-41d4-a716-446655440002'
  })
  @ApiQuery({
    name: 'status',
    description: 'Filter by booking status',
    required: false,
    type: String,
    enum: ['PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'],
    example: 'CONFIRMED'
  })
  @ApiQuery({
    name: 'serviceType',
    description: 'Filter by service type or category',
    required: false,
    type: String,
    example: 'SPA'
  })
  @ApiQuery({
    name: 'guestId',
    description: 'Filter by specific guest/customer ID',
    required: false,
    type: String,
    example: '550e8400-e29b-41d4-a716-446655440005'
  })
  @ApiQuery({
    name: 'page',
    description: 'Page number for pagination',
    required: false,
    type: Number,
    example: 1
  })
  @ApiQuery({
    name: 'limit',
    description: 'Items per page (1-100)',
    required: false,
    type: Number,
    example: 10
  })
  @ApiResponse({
    status: 200,
    description: 'Service bookings retrieved successfully',
    type: GuestServiceBookingListResponseDto,
    schema: {
      example: {
        success: true,
        data: [
          {
            id: '550e8400-e29b-41d4-a716-446655440010',
            tenantId: '550e8400-e29b-41d4-a716-446655440001',
            hotelId: '550e8400-e29b-41d4-a716-446655440002',
            serviceId: '550e8400-e29b-41d4-a716-446655440003',
            serviceName: 'Premium Spa Treatment',
            guestId: '550e8400-e29b-41d4-a716-446655440005',
            guestName: 'John Doe',
            roomId: '550e8400-e29b-41d4-a716-446655440006',
            roomNumber: '101',
            bookingId: '550e8400-e29b-41d4-a716-446655440007',
            bookingDateTime: '2024-01-25T14:00:00Z',
            numberOfGuests: 2,
            status: 'CONFIRMED',
            totalPrice: 150.00,
            specialRequests: 'Couples massage preferred',
            createdAt: '2024-01-20T10:00:00Z',
            updatedAt: '2024-01-20T10:00:00Z'
          }
        ],
        total: 25,
        page: 1,
        limit: 10,
        totalPages: 3
      }
    }
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid request parameters',
    schema: {
      example: {
        success: false,
        message: 'Validation failed',
        errors: ['tenantId must be a valid UUID', 'page must be a positive number']
      }
    }
  })
  @ApiResponse({
    status: 500,
    description: 'Internal server error',
    schema: {
      example: {
        success: false,
        message: 'Failed to get service bookings'
      }
    }
  })
  async getServiceBookings(@Query() query: GetServiceBookingsQueryDto): Promise<GuestServiceBookingListResponseDto> {
    this.logger.log(`Getting service bookings with filters: ${JSON.stringify(query)}`);
    const response = await this.guestServicesService.getServiceBookings(query);
    const result = handleNatsResponse(response, 'Failed to get service bookings', HttpStatus.INTERNAL_SERVER_ERROR);
    // Convert Date objects to strings for proper serialization
    const serializedData = Array.isArray(result) ? result.map(booking => ({
      ...booking,
      createdAt: booking.createdAt instanceof Date ? booking.createdAt.toISOString() : booking.createdAt,
      updatedAt: booking.updatedAt instanceof Date ? booking.updatedAt.toISOString() : booking.updatedAt,
    })) : [];
    return {
      success: true,
      data: serializedData,
      total: serializedData?.length || 0,
      page: query.page || 1,
      limit: query.limit || 100,
      totalPages: Math.ceil((result?.length || 0) / (query.limit || 100))
    };
  }

  @Get('bookings/stats')
  @ApiOperation({
    summary: 'Get service booking statistics',
    description: 'Retrieve comprehensive booking analytics and business intelligence metrics. Provides detailed insights into booking performance, revenue trends, cancellation rates, popular services, and customer behavior patterns. Supports date range filtering for period-specific analysis and business reporting.',
    tags: ['Booking Analytics']
  })
  @ApiQuery({
    name: 'tenantId',
    description: 'Tenant ID for booking statistics filtering',
    required: true,
    type: String,
    example: '550e8400-e29b-41d4-a716-446655440001'
  })
  @ApiQuery({
    name: 'hotelId',
    description: 'Hotel ID for location-specific booking statistics (optional for cross-hotel stats)',
    required: false,
    type: String,
    example: '550e8400-e29b-41d4-a716-446655440002'
  })
  @ApiQuery({
    name: 'startDate',
    description: 'Start date for statistics period (YYYY-MM-DD format)',
    required: false,
    type: String,
    example: '2024-01-01'
  })
  @ApiQuery({
    name: 'endDate',
    description: 'End date for statistics period (YYYY-MM-DD format)',
    required: false,
    type: String,
    example: '2024-01-31'
  })
  @ApiResponse({
    status: 200,
    description: 'Booking statistics retrieved successfully',
    type: ServiceBookingStatsResponseDto,
    schema: {
      example: {
        success: true,
        message: 'Booking statistics retrieved successfully',
        data: {
          totalBookings: 150,
          confirmedBookings: 120,
          cancelledBookings: 20,
          completedBookings: 100,
          noShowBookings: 10,
          totalRevenue: 22500.00,
          averageBookingValue: 150.00,
          cancellationRate: 13.3,
          noShowRate: 6.7,
          popularServices: {
            'SPA': 45,
            'RESTAURANT': 35,
            'TRANSPORTATION': 25,
            'ENTERTAINMENT': 20,
            'BUSINESS': 15,
            'OTHER': 10
          },
          dailyTrends: [
            {
              date: '2024-01-01',
              bookings: 8,
              revenue: 1200.00
            },
            {
              date: '2024-01-02',
              bookings: 12,
              revenue: 1800.00
            }
          ],
          peakHours: {
            '09:00': 15,
            '14:00': 25,
            '16:00': 20,
            '19:00': 18
          }
        }
      }
    }
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid request parameters',
    schema: {
      example: {
        success: false,
        message: 'Validation failed',
        errors: ['tenantId must be a valid UUID', 'startDate must be a valid date']
      }
    }
  })
  @ApiResponse({
    status: 500,
    description: 'Internal server error',
    schema: {
      example: {
        success: false,
        message: 'Failed to get service booking stats'
      }
    }
  })
  async getServiceBookingStats(
    @Query() query: GetServiceBookingStatsQueryDto,
  ): Promise<ServiceBookingStatsResponseDto> {
    this.logger.log(`Getting service booking stats for tenant: ${query.tenantId}, hotel: ${query.hotelId}${query.startDate ? `, from: ${query.startDate}` : ''}${query.endDate ? `, to: ${query.endDate}` : ''}`);
    const response = await this.guestServicesService.getServiceBookingStats(query.tenantId, query.hotelId, query.startDate, query.endDate);
    const data = handleNatsResponse(response, 'Failed to get service booking stats', HttpStatus.INTERNAL_SERVER_ERROR);
    
    return {
      success: true,
      message: 'Service booking statistics retrieved successfully',
      data: data
    } as ServiceBookingStatsResponseDto;
  }

  async getServiceBookingById(
    @Param() paramsDto: GetServiceBookingByIdParamsDto,
    @Query() queryDto: GetServiceBookingByIdQueryDto,
  ): Promise<ServiceBookingByIdResponseDto> {
    this.logger.log(`Getting service booking ${paramsDto.id} for tenant: ${queryDto.tenantId}, hotel: ${queryDto.hotelId}`);
    const response = await this.guestServicesService.getServiceBookingById(paramsDto.id, queryDto.tenantId, queryDto.hotelId);
    const rawData = handleNatsResponse(response, 'Service booking not found', HttpStatus.NOT_FOUND);
    
    // Convert Date objects to strings for proper serialization
    const data = {
      ...rawData,
      createdAt: rawData.createdAt instanceof Date ? rawData.createdAt.toISOString() : rawData.createdAt,
      updatedAt: rawData.updatedAt instanceof Date ? rawData.updatedAt.toISOString() : rawData.updatedAt,
    };
    
    return {
      success: true,
      message: 'Service booking retrieved successfully',
      data: data
    };
  }

  @Post('bookings')
  @ApiOperation({
    summary: 'Create a new service booking',
    description: 'Creates a new service booking for hotel guests with comprehensive validation and NATS messaging integration'
  })
  @ApiBody({
    type: CreateGuestServiceBookingDto,
    description: 'Service booking creation data with guest information, service details, and scheduling preferences'
  })
  @ApiResponse({
    status: 201,
    description: 'Service booking created successfully',
    type: CreateGuestServiceBookingResponseDto
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid input data or booking validation failed',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        message: { type: 'string', example: 'Validation failed' },
        errors: { type: 'array', items: { type: 'string' } }
      }
    }
  })
  @ApiResponse({
    status: 409,
    description: 'Service booking conflict (unavailable slot, capacity exceeded)',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        message: { type: 'string', example: 'Service booking slot unavailable' }
      }
    }
  })
  @ApiResponse({
    status: 500,
    description: 'Internal server error during booking creation',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        message: { type: 'string', example: 'Service booking creation failed' }
      }
    }
  })
  async createServiceBooking(
    @Body() createDto: CreateGuestServiceBookingDto
  ): Promise<CreateGuestServiceBookingResponseDto> {
    try {
      this.logger.log(`Creating service booking for tenant: ${createDto.tenantId}, hotel: ${createDto.hotelId}, service: ${createDto.serviceId}`);
      
      // Enhanced logging for better traceability
      this.logger.debug(`Service booking details: ${JSON.stringify({
        serviceId: createDto.serviceId,
        guestId: createDto.guestId,
        bookingDateTime: createDto.bookingDateTime,
        numberOfGuests: createDto.numberOfGuests
      })}`);

      const response = await this.guestServicesService.createServiceBooking(createDto);
      const result = handleNatsResponse(response, 'Failed to create service booking', HttpStatus.BAD_REQUEST);
      
      this.logger.log(`Service booking created successfully with ID: ${result.id}`);
      
      // Convert Date objects to strings for proper serialization
      const serializedResult = {
        ...result,
        createdAt: result.createdAt instanceof Date ? result.createdAt.toISOString() : result.createdAt,
        updatedAt: result.updatedAt instanceof Date ? result.updatedAt.toISOString() : result.updatedAt,
      };
      return {
        success: true,
        message: 'Service booking created successfully',
        data: serializedResult
      };
    } catch (error) {
      this.logger.error(`Service booking creation failed: ${error.message}`, error.stack);
      
      // Handle specific error types
      if (error.message.includes('unavailable') || error.message.includes('conflict')) {
        throw new HttpException(
          {
            success: false,
            message: 'Service booking slot unavailable or conflicts with existing booking'
          },
          HttpStatus.CONFLICT
        );
      }
      
      if (error.message.includes('validation') || error.message.includes('invalid')) {
        throw new HttpException(
          {
            success: false,
            message: 'Invalid booking data provided',
            errors: [error.message]
          },
          HttpStatus.BAD_REQUEST
        );
      }
      
      throw new HttpException(
        {
          success: false,
          message: 'Service booking creation failed'
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Patch('bookings/:id')
  @ApiOperation({
    summary: 'Update an existing service booking',
    description: 'Updates service booking details including scheduling, guest count, and special requests with availability validation and NATS messaging integration'
  })
  @ApiParam({
    name: 'id',
    description: 'Service booking ID to update',
    example: '550e8400-e29b-41d4-a716-446655440000'
  })
  @ApiQuery({
    name: 'tenantId',
    description: 'Tenant ID for booking access validation',
    example: '550e8400-e29b-41d4-a716-446655440001'
  })
  @ApiQuery({
    name: 'hotelId',
    description: 'Hotel ID for location-specific booking updates',
    example: '550e8400-e29b-41d4-a716-446655440002'
  })
  @ApiBody({
    type: UpdateBookingServiceDto,
    description: 'Partial booking update data - only include fields to be updated'
  })
  @ApiResponse({
    status: 200,
    description: 'Service booking updated successfully',
    type: UpdateServiceBookingResponseDto
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid input data or booking validation failed',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        message: { type: 'string', example: 'Invalid update data provided' },
        errors: { type: 'array', items: { type: 'string' } }
      }
    }
  })
  @ApiResponse({
    status: 404,
    description: 'Service booking not found',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        message: { type: 'string', example: 'Service booking not found' }
      }
    }
  })
  @ApiResponse({
    status: 409,
    description: 'Booking update conflict (unavailable slot, capacity exceeded)',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        message: { type: 'string', example: 'Booking update conflicts with availability' }
      }
    }
  })
  @ApiResponse({
    status: 500,
    description: 'Internal server error during booking update',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        message: { type: 'string', example: 'Service booking update failed' }
      }
    }
  })
  async updateServiceBooking(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Body() updateData: UpdateBookingServiceDto,
  ): Promise<UpdateServiceBookingResponseDto> {
    try {
      // Input validation
      if (!id || !tenantId || !hotelId) {
        this.logger.warn(`Missing required parameters for booking update: ${JSON.stringify({ id: !!id, tenantId: !!tenantId, hotelId: !!hotelId })}`);
        throw new HttpException(
          {
            success: false,
            message: 'Missing required parameters: id, tenantId, and hotelId are required',
            errors: ['Invalid request parameters']
          },
          HttpStatus.BAD_REQUEST
        );
      }

      // Validate update data has at least one field
      const updateFields = Object.keys(updateData).filter(key => updateData[key] !== undefined);
      if (updateFields.length === 0) {
        this.logger.warn(`No update fields provided for booking ${id}`);
        throw new HttpException(
          {
            success: false,
            message: 'No update fields provided',
            errors: ['At least one field must be provided for update']
          },
          HttpStatus.BAD_REQUEST
        );
      }

      this.logger.log(`Updating service booking ${id} for tenant: ${tenantId}, hotel: ${hotelId}`);
      this.logger.debug(`Update fields: ${JSON.stringify(updateFields)} for booking ${id}`);
      
      const response = await this.guestServicesService.updateServiceBooking(id, tenantId, hotelId, updateData);
      const result = handleNatsResponse(response, 'Failed to update service booking', HttpStatus.BAD_REQUEST);
      
      this.logger.log(`Service booking ${id} updated successfully`);
      
      // Convert Date objects to strings for proper serialization
      const serializedResult = {
        ...result,
        createdAt: result.createdAt instanceof Date ? result.createdAt.toISOString() : result.createdAt,
        updatedAt: result.updatedAt instanceof Date ? result.updatedAt.toISOString() : result.updatedAt,
      };
      return {
        success: true,
        message: 'Service booking updated successfully',
        data: serializedResult
      };
    } catch (error) {
      this.logger.error(`Service booking update failed for ID ${id}: ${error.message}`, error.stack);
      
      // Handle specific error types
      if (error.message.includes('not found') || error.message.includes('does not exist')) {
        throw new HttpException(
          {
            success: false,
            message: 'Service booking not found'
          },
          HttpStatus.NOT_FOUND
        );
      }
      
      if (error.message.includes('unavailable') || error.message.includes('conflict')) {
        throw new HttpException(
          {
            success: false,
            message: 'Booking update conflicts with availability or existing bookings'
          },
          HttpStatus.CONFLICT
        );
      }
      
      if (error.message.includes('validation') || error.message.includes('invalid')) {
        throw new HttpException(
          {
            success: false,
            message: 'Invalid update data provided',
            errors: [error.message]
          },
          HttpStatus.BAD_REQUEST
        );
      }
      
      // Re-throw HttpExceptions
      if (error instanceof HttpException) {
        throw error;
      }
      
      throw new HttpException(
        {
          success: false,
          message: 'Service booking update failed'
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Patch('bookings/:id/status')
  @ApiOperation({
    summary: 'Update service booking status',
    description: 'Updates the status of a service booking with workflow validation and NATS messaging integration'
  })
  @ApiParam({
    name: 'id',
    description: 'Service booking ID to update status for',
    example: '550e8400-e29b-41d4-a716-446655440000'
  })
  @ApiQuery({
    name: 'tenantId',
    description: 'Tenant ID for booking access validation',
    example: '550e8400-e29b-41d4-a716-446655440001'
  })
  @ApiQuery({
    name: 'hotelId',
    description: 'Hotel ID for location-specific booking updates',
    example: '550e8400-e29b-41d4-a716-446655440002'
  })
  @ApiBody({
    description: 'Status update request body',
    schema: {
      type: 'object',
      required: ['status'],
      properties: {
        status: {
          type: 'string',
          enum: ['PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'],
          description: 'New booking status - must be a valid status transition'
        }
      }
    }
  })
  @ApiResponse({
    status: 200,
    description: 'Service booking status updated successfully',
    type: UpdateServiceBookingStatusResponseDto
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid status value or invalid status transition',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        message: { type: 'string', example: 'Invalid status transition' },
        errors: { type: 'array', items: { type: 'string' } }
      }
    }
  })
  @ApiResponse({
    status: 404,
    description: 'Service booking not found',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        message: { type: 'string', example: 'Service booking not found' }
      }
    }
  })
  @ApiResponse({
    status: 409,
    description: 'Status update conflict or invalid workflow transition',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        message: { type: 'string', example: 'Cannot transition from COMPLETED to PENDING' }
      }
    }
  })
  @ApiResponse({
    status: 500,
    description: 'Internal server error during status update',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        message: { type: 'string', example: 'Service booking status update failed' }
      }
    }
  })
  async updateServiceBookingStatus(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Body() body: { status: string },
  ): Promise<UpdateServiceBookingStatusResponseDto> {
    try {
      // Input validation
      if (!id || !tenantId || !hotelId) {
        this.logger.warn(`Missing required parameters for status update: ${JSON.stringify({ id: !!id, tenantId: !!tenantId, hotelId: !!hotelId })}`);
        throw new HttpException(
          {
            success: false,
            message: 'Missing required parameters: id, tenantId, and hotelId are required',
            errors: ['Invalid request parameters']
          },
          HttpStatus.BAD_REQUEST
        );
      }

      // Validate status value
      const validStatuses = ['PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'];
      if (!body.status || !validStatuses.includes(body.status)) {
        this.logger.warn(`Invalid status value: ${body.status}`);
        throw new HttpException(
          {
            success: false,
            message: 'Invalid status value',
            errors: [`Status must be one of: ${validStatuses.join(', ')}`]
          },
          HttpStatus.BAD_REQUEST
        );
      }

      this.logger.log(`Updating service booking ${id} status to ${body.status} for tenant: ${tenantId}, hotel: ${hotelId}`);
      
      const response = await this.guestServicesService.updateServiceBookingStatus(id, tenantId, hotelId, body.status);
      const rawResult = handleNatsResponse(response, 'Failed to update service booking status', HttpStatus.BAD_REQUEST);
      
      this.logger.log(`Service booking ${id} status updated successfully to ${body.status}`);
      
      // Convert Date objects to strings for proper serialization
      const result = {
        ...rawResult,
        createdAt: rawResult.createdAt instanceof Date ? rawResult.createdAt.toISOString() : rawResult.createdAt,
        updatedAt: rawResult.updatedAt instanceof Date ? rawResult.updatedAt.toISOString() : rawResult.updatedAt,
      };
      
      return {
        success: true,
        message: `Service booking status updated to ${body.status}`,
        data: result
      };
    } catch (error) {
      this.logger.error(`Service booking status update failed for ID ${id}: ${error.message}`, error.stack);
      
      // Handle specific error types
      if (error.message.includes('not found') || error.message.includes('does not exist')) {
        throw new HttpException(
          {
            success: false,
            message: 'Service booking not found'
          },
          HttpStatus.NOT_FOUND
        );
      }
      
      if (error.message.includes('transition') || error.message.includes('workflow') || error.message.includes('invalid status change')) {
        throw new HttpException(
          {
            success: false,
            message: 'Invalid status transition - workflow validation failed'
          },
          HttpStatus.CONFLICT
        );
      }
      
      if (error.message.includes('validation') || error.message.includes('invalid')) {
        throw new HttpException(
          {
            success: false,
            message: 'Invalid status update data',
            errors: [error.message]
          },
          HttpStatus.BAD_REQUEST
        );
      }
      
      // Re-throw HttpExceptions
      if (error instanceof HttpException) {
        throw error;
      }
      
      throw new HttpException(
        {
          success: false,
          message: 'Service booking status update failed'
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Post('bookings/:id/cancel')
  @ApiOperation({
    summary: 'Cancel a service booking',
    description: 'Cancels a service booking with optional reason tracking, refund processing integration, and NATS messaging'
  })
  @ApiParam({
    name: 'id',
    description: 'Service booking ID to cancel',
    example: '550e8400-e29b-41d4-a716-446655440000'
  })
  @ApiQuery({
    name: 'tenantId',
    description: 'Tenant ID for booking access validation',
    example: '550e8400-e29b-41d4-a716-446655440001'
  })
  @ApiQuery({
    name: 'hotelId',
    description: 'Hotel ID for location-specific booking cancellation',
    example: '550e8400-e29b-41d4-a716-446655440002'
  })
  @ApiBody({
    description: 'Cancellation request body with optional reason',
    required: false,
    schema: {
      type: 'object',
      properties: {
        reason: {
          type: 'string',
          description: 'Optional cancellation reason for analytics and audit trail',
          example: 'Guest requested cancellation due to schedule change'
        }
      }
    }
  })
  @ApiResponse({
    status: 200,
    description: 'Service booking cancelled successfully',
    type: CancelServiceBookingResponseDto
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid cancellation request or cancellation policy violation',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        message: { type: 'string', example: 'Cancellation not allowed within 24 hours of booking' },
        errors: { type: 'array', items: { type: 'string' } }
      }
    }
  })
  @ApiResponse({
    status: 404,
    description: 'Service booking not found',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        message: { type: 'string', example: 'Service booking not found' }
      }
    }
  })
  @ApiResponse({
    status: 409,
    description: 'Cancellation conflict (already cancelled, completed, or in progress)',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        message: { type: 'string', example: 'Cannot cancel booking that is already completed' }
      }
    }
  })
  @ApiResponse({
    status: 500,
    description: 'Internal server error during cancellation',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        message: { type: 'string', example: 'Service booking cancellation failed' }
      }
    }
  })
  async cancelServiceBooking(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Body() body: { reason?: string },
  ): Promise<CancelServiceBookingResponseDto> {
    try {
      // Input validation
      if (!id || !tenantId || !hotelId) {
        this.logger.warn(`Missing required parameters for cancellation: ${JSON.stringify({ id: !!id, tenantId: !!tenantId, hotelId: !!hotelId })}`);
        throw new HttpException(
          {
            success: false,
            message: 'Missing required parameters: id, tenantId, and hotelId are required',
            errors: ['Invalid request parameters']
          },
          HttpStatus.BAD_REQUEST
        );
      }

      // Validate reason length if provided
      if (body.reason && body.reason.length > 500) {
        this.logger.warn(`Cancellation reason too long: ${body.reason.length} characters`);
        throw new HttpException(
          {
            success: false,
            message: 'Cancellation reason must be 500 characters or less',
            errors: ['Reason too long']
          },
          HttpStatus.BAD_REQUEST
        );
      }

      this.logger.log(`Cancelling service booking ${id} for tenant: ${tenantId}, hotel: ${hotelId}${body.reason ? `, reason: ${body.reason}` : ''}`);
      
      const response = await this.guestServicesService.cancelServiceBooking(id, tenantId, hotelId, body.reason);
      const rawResult = handleNatsResponse(response, 'Failed to cancel service booking', HttpStatus.BAD_REQUEST);
      
      this.logger.log(`Service booking ${id} cancelled successfully`);
      
      // Convert Date objects to strings for proper serialization
      const result = {
        ...rawResult,
        createdAt: rawResult.createdAt instanceof Date ? rawResult.createdAt.toISOString() : rawResult.createdAt,
        updatedAt: rawResult.updatedAt instanceof Date ? rawResult.updatedAt.toISOString() : rawResult.updatedAt,
      };
      
      return {
        success: true,
        message: 'Service booking cancelled successfully',
        data: result
      };
    } catch (error) {
      this.logger.error(`Service booking cancellation failed for ID ${id}: ${error.message}`, error.stack);
      
      // Handle specific error types
      if (error.message.includes('not found') || error.message.includes('does not exist')) {
        throw new HttpException(
          {
            success: false,
            message: 'Service booking not found'
          },
          HttpStatus.NOT_FOUND
        );
      }
      
      if (error.message.includes('already cancelled') || error.message.includes('cannot cancel') || error.message.includes('completed')) {
        throw new HttpException(
          {
            success: false,
            message: 'Cannot cancel booking in its current state'
          },
          HttpStatus.CONFLICT
        );
      }
      
      if (error.message.includes('policy') || error.message.includes('deadline') || error.message.includes('not allowed')) {
        throw new HttpException(
          {
            success: false,
            message: 'Cancellation not allowed due to policy restrictions',
            errors: [error.message]
          },
          HttpStatus.BAD_REQUEST
        );
      }
      
      if (error.message.includes('validation') || error.message.includes('invalid')) {
        throw new HttpException(
          {
            success: false,
            message: 'Invalid cancellation request',
            errors: [error.message]
          },
          HttpStatus.BAD_REQUEST
        );
      }
      
      // Re-throw HttpExceptions
      if (error instanceof HttpException) {
        throw error;
      }
      
      throw new HttpException(
        {
          success: false,
          message: 'Service booking cancellation failed'
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Delete('bookings/:id')
  @ApiOperation({
    summary: 'Delete a service booking (soft delete)',
    description: 'Performs a soft delete of a service booking by cancelling it, preserving data integrity and audit trails through NATS messaging'
  })
  @ApiParam({
    name: 'id',
    description: 'Service booking ID to delete',
    example: '550e8400-e29b-41d4-a716-446655440000'
  })
  @ApiQuery({
    name: 'tenantId',
    description: 'Tenant ID for booking access validation',
    example: '550e8400-e29b-41d4-a716-446655440001'
  })
  @ApiQuery({
    name: 'hotelId',
    description: 'Hotel ID for location-specific booking deletion',
    example: '550e8400-e29b-41d4-a716-446655440002'
  })
  @ApiResponse({
    status: 200,
    description: 'Service booking deleted (cancelled) successfully',
    type: DeleteServiceBookingResponseDto
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid deletion request or policy violation',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        message: { type: 'string', example: 'Cannot delete booking due to policy restrictions' }
      }
    }
  })
  @ApiResponse({
    status: 404,
    description: 'Service booking not found',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        message: { type: 'string', example: 'Service booking not found' }
      }
    }
  })
  @ApiResponse({
    status: 409,
    description: 'Deletion conflict (already deleted, completed, or in progress)',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        message: { type: 'string', example: 'Cannot delete booking in its current state' }
      }
    }
  })
  @ApiResponse({
    status: 500,
    description: 'Internal server error during deletion',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        message: { type: 'string', example: 'Service booking deletion failed' }
      }
    }
  })
  async deleteServiceBooking(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ): Promise<DeleteServiceBookingResponseDto> {
    try {
      // Input validation
      if (!id || !tenantId || !hotelId) {
        this.logger.warn(`Missing required parameters for deletion: ${JSON.stringify({ id: !!id, tenantId: !!tenantId, hotelId: !!hotelId })}`);
        throw new HttpException(
          {
            success: false,
            message: 'Missing required parameters: id, tenantId, and hotelId are required'
          },
          HttpStatus.BAD_REQUEST
        );
      }

      this.logger.log(`Deleting (soft delete via cancel) service booking ${id} for tenant: ${tenantId}, hotel: ${hotelId}`);
      
      // Note: This performs a soft delete by using the cancel NATS pattern
      // This preserves data integrity and maintains audit trails
      const response = await this.guestServicesService.deleteServiceBooking(id, tenantId, hotelId);
      const result = handleNatsResponse(response, 'Failed to delete service booking', HttpStatus.BAD_REQUEST);
      
      this.logger.log(`Service booking ${id} deleted (cancelled) successfully`);
      
      return {
        success: true,
        message: 'Service booking deleted successfully'
      };
    } catch (error) {
      this.logger.error(`Service booking deletion failed for ID ${id}: ${error.message}`, error.stack);
      
      // Handle specific error types
      if (error.message.includes('not found') || error.message.includes('does not exist')) {
        throw new HttpException(
          {
            success: false,
            message: 'Service booking not found'
          },
          HttpStatus.NOT_FOUND
        );
      }
      
      if (error.message.includes('already cancelled') || error.message.includes('cannot cancel') || error.message.includes('completed')) {
        throw new HttpException(
          {
            success: false,
            message: 'Cannot delete booking in its current state'
          },
          HttpStatus.CONFLICT
        );
      }
      
      if (error.message.includes('policy') || error.message.includes('not allowed')) {
        throw new HttpException(
          {
            success: false,
            message: 'Cannot delete booking due to policy restrictions'
          },
          HttpStatus.BAD_REQUEST
        );
      }
      
      if (error.message.includes('validation') || error.message.includes('invalid')) {
        throw new HttpException(
          {
            success: false,
            message: 'Invalid deletion request'
          },
          HttpStatus.BAD_REQUEST
        );
      }
      
      // Re-throw HttpExceptions
      if (error instanceof HttpException) {
        throw error;
      }
      
      throw new HttpException(
        {
          success: false,
          message: 'Service booking deletion failed'
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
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
  @ApiOperation({
    summary: 'Delete a guest service',
    description: 'Deletes a guest service with cascade handling for related bookings and NATS messaging integration'
  })
  @ApiParam({
    name: 'id',
    description: 'Guest service ID to delete',
    example: '550e8400-e29b-41d4-a716-446655440000'
  })
  @ApiResponse({
    status: 200,
    description: 'Guest service deleted successfully',
    type: DeleteGuestServiceResponseDto
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid deletion request or cascade constraint violation',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        message: { type: 'string', example: 'Cannot delete service with active bookings' }
      }
    }
  })
  @ApiResponse({
    status: 404,
    description: 'Guest service not found',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        message: { type: 'string', example: 'Guest service not found' }
      }
    }
  })
  @ApiResponse({
    status: 409,
    description: 'Deletion conflict (service has active bookings or dependencies)',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        message: { type: 'string', example: 'Service cannot be deleted due to active bookings' }
      }
    }
  })
  @ApiResponse({
    status: 500,
    description: 'Internal server error during deletion',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        message: { type: 'string', example: 'Guest service deletion failed' }
      }
    }
  })
  async deleteGuestService(
    @Req() req: any,
    @Param('id') serviceId: string
  ): Promise<DeleteGuestServiceResponseDto> {
    try {
      const tenantId = req.user?.tenantId;
      
      // Input validation
      if (!serviceId || !tenantId) {
        this.logger.warn(`Missing required parameters for service deletion: ${JSON.stringify({ serviceId: !!serviceId, tenantId: !!tenantId })}`);
        throw new HttpException(
          {
            success: false,
            message: 'Missing required parameters: serviceId and tenantId are required'
          },
          HttpStatus.BAD_REQUEST
        );
      }

      this.logger.log(`Deleting guest service ${serviceId} for tenant: ${tenantId}`);
      
      const response = await this.guestServicesService.deleteGuestService(tenantId, serviceId);
      const result = handleNatsResponse(response, 'Failed to delete guest service', HttpStatus.BAD_REQUEST);
      
      this.logger.log(`Guest service ${serviceId} deleted successfully for tenant: ${tenantId}`);
      
      return {
        success: true,
        message: 'Guest service deleted successfully'
      };
    } catch (error) {
      this.logger.error(`Guest service deletion failed for ID ${serviceId}: ${error.message}`, error.stack);
      
      // Handle specific error types
      if (error.message.includes('not found') || error.message.includes('does not exist')) {
        throw new HttpException(
          {
            success: false,
            message: 'Guest service not found'
          },
          HttpStatus.NOT_FOUND
        );
      }
      
      if (error.message.includes('active bookings') || error.message.includes('dependencies') || error.message.includes('cascade')) {
        throw new HttpException(
          {
            success: false,
            message: 'Service cannot be deleted due to active bookings or dependencies'
          },
          HttpStatus.CONFLICT
        );
      }
      
      if (error.message.includes('constraint') || error.message.includes('violation')) {
        throw new HttpException(
          {
            success: false,
            message: 'Cannot delete service due to data constraints'
          },
          HttpStatus.BAD_REQUEST
        );
      }
      
      if (error.message.includes('validation') || error.message.includes('invalid')) {
        throw new HttpException(
          {
            success: false,
            message: 'Invalid deletion request'
          },
          HttpStatus.BAD_REQUEST
        );
      }
      
      // Re-throw HttpExceptions
      if (error instanceof HttpException) {
        throw error;
      }
      
      throw new HttpException(
        {
          success: false,
          message: 'Guest service deletion failed'
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }
}