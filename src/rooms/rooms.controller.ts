import { Controller, Inject, OnModuleInit, Get, Post, Patch, Delete, Param, Body, Query, UseGuards, HttpCode, HttpStatus, ParseUUIDPipe, BadRequestException, Request, Req } from '@nestjs/common';
import { IsString, IsUUID, IsOptional, IsNumber, IsEnum, IsArray, IsDateString, IsEmail, IsNotEmpty, IsInt, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ClientProxy } from '@nestjs/microservices';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBody, ApiBearerAuth, ApiQuery, ApiProperty } from '@nestjs/swagger';
import { firstValueFrom } from 'rxjs';
import { NATS_SERVICE } from '../config/services';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Permissions } from '../casbin/decorators/permissions.decorator';
import { RoomsService } from './rooms.service';
import {
  GetRoomStatusOverviewNatsRequest,
  GetRoomStatusOverviewNatsResponse
} from '@hotel/contracts/inventory/nats';
import {
  GetUnassignedBookingsNatsRequest,
  GetUnassignedBookingsNatsResponse
} from '@hotel/contracts/booking/nats';
import {
  RoomTimelineResponseDto,
  RoomTimelineDto,
  RoomStatusUpdateResponseDto,
  RoomStatusUpdateDto,
  RoomStatusHistoryDto,
  StatusHistoryItemDto,
  RoomStatusOverviewResponseDto,
  RoomStatusOverviewDto,
  QuickBookingResponseDto,
  OptimizedRoomAssignmentResponseDto,
  MaintenanceResponseDto,
  RoomAssignmentResponseDto,
  AutoAssignmentResponseDto,
  AutoAssignmentResponseDataDto,
  RoomUnassignmentResponseDto,
  UpdateCleaningConfigurationResponseDto,
  RoomSettingsResponseDto,
  UpdateRoomSettingsResponseDto,
  HotelTimelineSettingsResponseDto,
  UpdateHotelTimelineSettingsResponseDto,
  UpdateRoomSettingsDto,
  RoomsAvailabilityResponseDto,
  AvailableRoomDto,
  UnassignedBookingItemDto,
  // New DTOs added for missing Swagger documentation
  TimelineStatsResponseDto,
  CleaningConfigResponseDto,
  OptimizedAssignmentResponseDto,
  RoomMaintenanceResponseDto,
  ScheduleMaintenanceResponseDto,
  OccupancyAnalyticsResponseDto,
  TurnoverAnalyticsResponseDto,
  AssignRoomResponseDto,
  UnassignRoomResponseDto,
} from './dto/rooms-response.dto';
import {
  RoomAssignmentOptimizationDto,
  RoomMaintenanceDto,
  RoomAssignmentDto,
  AutoAssignmentDto,
  RoomUnassignmentDto,
  RoomSettingsDto,
  HotelTimelineSettingsDto
} from './dto/rooms-request.dto';

// DTOs for room timeline
class RoomTimelineQueryDto {
  @IsDateString()
  @ApiProperty({ description: 'Date for timeline (YYYY-MM-DD)', example: '2024-01-15' })
  date: string;

  @IsEnum(['day', 'week', 'month'])
  @ApiProperty({ description: 'Timeline view type', enum: ['day', 'week', 'month'] })
  viewType: 'day' | 'week' | 'month';

  @IsUUID()
  @ApiProperty({ description: 'Hotel ID (UUID format)' })
  hotelId: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @ApiProperty({ description: 'Optional: Filter specific rooms', required: false, type: [String] })
  roomIds?: string[];

  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  @ApiProperty({ description: 'Optional: Filter by floor numbers', required: false, type: [Number] })
  floors?: number[];
}

// DTO classes moved here to fix circular dependency issues
class GuestInfoDto {
  @IsString()
  @IsNotEmpty()
  @ApiProperty({ description: 'Guest first name' })
  firstName: string;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({ description: 'Guest last name' })
  lastName: string;

  @IsEmail()
  @ApiProperty({ description: 'Guest email address' })
  email: string;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({ description: 'Guest phone number' })
  phone: string;
}

class BookingDetailsDto {
  @IsDateString()
  @ApiProperty({ description: 'Check-in date and time', format: 'date-time' })
  checkIn: string;

  @IsDateString()
  @ApiProperty({ description: 'Check-out date and time', format: 'date-time' })
  checkOut: string;

  @IsInt()
  @Min(1)
  @ApiProperty({ description: 'Number of adults' })
  adults: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @ApiProperty({ description: 'Number of children', required: false })
  children?: number;

  @IsOptional()
  @IsString()
  @ApiProperty({ description: 'Special requests', required: false })
  specialRequests?: string;
}

class RateInfoDto {
  @IsNumber()
  @Min(0)
  @ApiProperty({ description: 'Rate per night' })
  ratePerNight: number;

  @IsNumber()
  @Min(0)
  @ApiProperty({ description: 'Total booking amount' })
  totalAmount: number;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({ description: 'Currency code', example: 'VND' })
  currency: string;
}

class QuickBookingDto {
  @IsUUID()
  @ApiProperty({ description: 'Room ID', format: 'uuid' })
  roomId: string;

  @IsUUID()
  @ApiProperty({ description: 'Hotel ID', format: 'uuid' })
  hotelId: string;

  @ValidateNested()
  @Type(() => GuestInfoDto)
  @ApiProperty({ description: 'Guest information' })
  guestInfo: GuestInfoDto;

  @ValidateNested()
  @Type(() => BookingDetailsDto)
  @ApiProperty({ description: 'Booking details' })
  bookingDetails: BookingDetailsDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => RateInfoDto)
  @ApiProperty({ description: 'Rate information', required: false })
  rateInfo?: RateInfoDto;
}

class UpdateRoomStatusDto {
  @IsEnum(['AVAILABLE', 'OCCUPIED', 'CHECKOUT_PENDING', 'CLEANING', 'CLEANING_REQUIRED', 'INSPECTION', 'MAINTENANCE', 'OUT_OF_ORDER'])
  status: string;

  @IsOptional()
  @IsString()
  reason?: string;

  @IsOptional()
  @IsNumber()
  estimatedDuration?: number; // minutes
}

class CleaningTimeConfigDto {
  @IsUUID()
  hotelId: string;

  @IsNumber()
  defaultCleaningTime: number; // minutes

  @IsOptional()
  @IsNumber()
  checkoutCleanTime?: number;

  @IsOptional()
  @IsNumber()
  maintenanceCleanTime?: number;

  @IsOptional()
  @IsNumber()
  deepCleanTime?: number;
}

@ApiTags('Rooms')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('rooms')
export class RoomsController implements OnModuleInit {
  constructor(
    @Inject(NATS_SERVICE) private readonly natsClient: ClientProxy,
    private readonly roomsService: RoomsService,
  ) {}

  onModuleInit() {
    this.natsClient.connect();
  }

  private async sendRequest(pattern: string, data: any, errorMessage = 'Service request failed') {
    try {
      const result = await firstValueFrom(this.natsClient.send(pattern, data));
      return handleNatsResponse(result, errorMessage, HttpStatus.BAD_REQUEST);
    } catch (error) {
      console.error(`NATS request failed for pattern: ${pattern}`, error);
      throw new BadRequestException(error.message || errorMessage);
    }
  }

  // === ROOM TIMELINE ENDPOINTS ===

  @Get('timeline')
  @Permissions('rooms.timeline.read')
  @ApiOperation({ summary: 'Get room timeline data for calendar view' })
  @ApiResponse({ status: 200, description: 'Room timeline data retrieved successfully (unwrapped timeline data)', type: RoomTimelineDto })
  async getRoomTimeline(@Query() query: RoomTimelineQueryDto, @Request() req: any) {
    const response = await firstValueFrom(
      this.roomsService.getRoomTimeline({
        date: query.date,
        viewType: query.viewType,
        tenantId: req.user?.tenantId,
        hotelId: query.hotelId,
        roomIds: query.roomIds,
        floors: query.floors,
      })
    );
    return handleNatsResponse(response, 'Failed to get room timeline', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('timeline/stats')
  @Permissions('rooms.timeline.read_stats')
  @ApiOperation({ summary: 'Get timeline statistics (occupancy, availability, etc.)' })
  @ApiQuery({ name: 'date', required: true })
  @ApiQuery({ name: 'hotelId', required: true })
  @ApiResponse({ status: 200, description: 'Timeline statistics retrieved successfully', type: TimelineStatsResponseDto })
  async getTimelineStats(
    @Query('date') date: string,
    @Query('hotelId', ParseUUIDPipe) hotelId: string,
  ) {
    const response = await firstValueFrom(
      this.roomsService.getTimelineStats({ date, hotelId })
    );
    return handleNatsResponse(response, 'Failed to get timeline stats', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  // === ROOM STATUS MANAGEMENT ===

  @Patch(':roomId/status')
  @Permissions('rooms.status.update')
  @ApiOperation({ summary: 'Update room status' })
  @ApiParam({ name: 'roomId', description: 'Room ID' })
  @ApiBody({ type: UpdateRoomStatusDto })
  @ApiResponse({ status: 200, description: 'Room status updated successfully', type: RoomStatusUpdateDto })
  async updateRoomStatus(
    @Param('roomId', ParseUUIDPipe) roomId: string,
    @Body() updateDto: UpdateRoomStatusDto,
    @Req() req: { user?: JwtPayload | null },
  ) {
    const response = await firstValueFrom(
      this.roomsService.updateRoomStatus({
        roomId,
        status: updateDto.status,
        reason: updateDto.reason,
        estimatedDuration: updateDto.estimatedDuration,
        updatedBy: req.user?.sub || 'SYSTEM',
      })
    );
    return handleNatsResponse(response, 'Failed to update room status', HttpStatus.BAD_REQUEST);
  }

  @Get(':roomId/status-history')
  @Permissions('rooms.status.read_history')
  @ApiOperation({ summary: 'Get room status transition history' })
  @ApiParam({ name: 'roomId', description: 'Room ID' })
  @ApiQuery({ name: 'from', required: false, description: 'Start date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'to', required: false, description: 'End date (YYYY-MM-DD)' })
  @ApiResponse({ status: 200, description: 'Room status history retrieved successfully', type: RoomStatusHistoryDto })
  async getRoomStatusHistory(
    @Param('roomId', ParseUUIDPipe) roomId: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    const response = await firstValueFrom(
      this.roomsService.getRoomStatusHistory({
        roomId,
        from: from || new Date().toISOString().split('T')[0],
        to: to || new Date().toISOString().split('T')[0],
      })
    );
    return handleNatsResponse(response, 'Failed to get room status history', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('status-overview')
  @Permissions('rooms.status.read')
  @ApiOperation({ summary: 'Get comprehensive room status overview for hotel with search and filter options' })
  @ApiQuery({ name: 'hotelId', required: true, description: 'Hotel ID' })
  @ApiQuery({ name: 'date', required: false, description: 'Date for status overview (YYYY-MM-DD), defaults to today' })
  @ApiQuery({ name: 'roomNumber', required: false, description: 'Search by room number (partial match)' })
  @ApiQuery({ name: 'roomType', required: false, description: 'Filter by room type name or ID' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter by room status (AVAILABLE, OCCUPIED, CLEANING, MAINTENANCE, OUT_OF_ORDER)' })
  @ApiResponse({
    status: 200,
    description: 'Room status overview retrieved successfully',
    type: RoomStatusOverviewDto,
  })
  async getRoomStatusOverview(
    @Query('hotelId', ParseUUIDPipe) hotelId: string,
    @Query('date') date?: string,
    @Query('roomNumber') roomNumber?: string,
    @Query('roomType') roomType?: string,
    @Query('status') status?: string,
  ) {
    const payload: GetRoomStatusOverviewNatsRequest = {
      hotelId,
      date: date || new Date().toISOString().split('T')[0],
      roomNumber,
      roomType,
      status,
    };

    try {
      const result = await firstValueFrom(
        this.natsClient.send<GetRoomStatusOverviewNatsResponse, GetRoomStatusOverviewNatsRequest>(
          'rooms.status.overview',
          payload
        )
      );
      return handleNatsResponse(result, 'Failed to get room status overview', HttpStatus.BAD_REQUEST);
    } catch (error) {
      console.error('NATS request failed for pattern: rooms.status.overview', error);
      throw new BadRequestException(error.message || 'Failed to get room status overview');
    }
  }

  // === QUICK BOOKING ENDPOINTS ===

  @Post('quick-booking')
  @Permissions('bookings.create')
  @ApiOperation({ summary: 'Create quick booking from timeline' })
  @ApiBody({ type: QuickBookingDto })
  @ApiResponse({ 
    status: 201, 
    description: 'Quick booking created successfully.', 
    type: QuickBookingResponseDto 
  })
  async createQuickBooking(@Body() bookingDto: QuickBookingDto) {
    return this.sendRequest('bookings.quick.create', bookingDto);
  }

  @Get('availability/check')
  @Permissions('rooms.availability.check')
  @ApiOperation({ summary: 'Check room availability for specific time period' })
  @ApiResponse({
    status: 200,
    description: 'Successfully retrieved room availability information',
    type: RoomsAvailabilityResponseDto
  })
  @ApiQuery({ name: 'roomId', required: true })
  @ApiQuery({ name: 'hotelId', required: true })
  @ApiQuery({ name: 'checkIn', required: true, description: 'Check-in datetime (ISO)' })
  @ApiQuery({ name: 'checkOut', required: true, description: 'Check-out datetime (ISO)' })
  async checkRoomAvailability(
    @Query('roomId', ParseUUIDPipe) roomId: string,
    @Query('hotelId', ParseUUIDPipe) hotelId: string,
    @Query('checkIn') checkIn: string,
    @Query('checkOut') checkOut: string,
  ) {
    const response = await firstValueFrom(
      this.roomsService.checkRoomAvailability({
        roomId,
        hotelId,
        checkIn,
        checkOut,
      })
    );
    return handleNatsResponse(response, 'Failed to check room availability', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  // === CLEANING TIME CONFIGURATION ===

  @Get('cleaning-config/:hotelId')
  @Permissions('rooms.cleaning.read_config')
  @ApiOperation({ summary: 'Get hotel cleaning time configuration' })
  @ApiParam({ name: 'hotelId', description: 'Hotel ID' })
  @ApiResponse({ status: 200, description: 'Cleaning configuration retrieved successfully', type: CleaningConfigResponseDto })
  async getCleaningConfig(@Param('hotelId', ParseUUIDPipe) hotelId: string) {
    const response = await firstValueFrom(
      this.roomsService.getCleaningConfig({ hotelId })
    );
    return handleNatsResponse(response, 'Failed to get cleaning config', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Post('cleaning-config')
  @Permissions('rooms.cleaning.update_config')
  @ApiOperation({ summary: 'Update hotel cleaning time configuration' })
  @ApiBody({ type: CleaningTimeConfigDto })
  @ApiResponse({ status: 200, description: 'Cleaning configuration updated successfully.', type: UpdateCleaningConfigurationResponseDto })
  async updateCleaningConfig(@Body() configDto: CleaningTimeConfigDto) {
    const response = await firstValueFrom(
      this.roomsService.updateCleaningConfig({
        hotelId: configDto.hotelId,
        config: configDto as any,
      })
    );
    return handleNatsResponse(response, 'Failed to update cleaning config', HttpStatus.BAD_REQUEST);
  }

  // === ROOM ASSIGNMENT OPTIMIZATION ===

  @Post('assign/optimize')
  @Permissions('rooms.assignment.optimize')
  @ApiOperation({ summary: 'Get optimized room assignment suggestions' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        hotelId: { type: 'string', format: 'uuid' },
        checkIn: { type: 'string', format: 'date-time' },
        checkOut: { type: 'string', format: 'date-time' },
        guestCount: { type: 'number' },
        guestPreferences: { type: 'array', items: { type: 'string' } },
        roomType: { type: 'string' },
      },
    },
  })
  @ApiResponse({ status: 200, description: 'Optimized room assignments retrieved successfully', type: OptimizedAssignmentResponseDto })
  async getOptimizedRoomAssignment(@Body() assignmentData: RoomAssignmentOptimizationDto, @Request() req: any) {
    const response = await firstValueFrom(
      this.roomsService.getOptimizedRoomAssignment({
        hotelId: assignmentData.hotelId || req.user?.hotelId,
        criteria: assignmentData as any,
      })
    );
    return handleNatsResponse(response, 'Failed to get optimized assignment', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  // === MAINTENANCE SCHEDULING ===

  @Get(':roomId/maintenance')
  @Permissions('rooms.maintenance.read')
  @ApiOperation({ summary: 'Get room maintenance schedule' })
  @ApiParam({ name: 'roomId', description: 'Room ID' })
  @ApiResponse({ status: 200, description: 'Room maintenance schedule retrieved successfully', type: RoomMaintenanceResponseDto })
  async getRoomMaintenance(@Param('roomId', ParseUUIDPipe) roomId: string) {
    const response = await firstValueFrom(
      this.roomsService.getRoomMaintenance({ roomId })
    );
    return handleNatsResponse(response, 'Failed to get room maintenance', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Post(':roomId/maintenance')
  @Permissions('rooms.maintenance.schedule')
  @ApiOperation({ summary: 'Schedule room maintenance' })
  @ApiParam({ name: 'roomId', description: 'Room ID' })
  @ApiResponse({ status: 200, description: 'Room maintenance scheduled successfully', type: ScheduleMaintenanceResponseDto })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        type: { type: 'string', enum: ['ROUTINE', 'REPAIR', 'DEEP_CLEAN', 'INSPECTION'] },
        scheduledDate: { type: 'string', format: 'date-time' },
        estimatedDuration: { type: 'number' },
        description: { type: 'string' },
        priority: { type: 'string', enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] },
      },
    },
  })
  async scheduleRoomMaintenance(
    @Param('roomId', ParseUUIDPipe) roomId: string,
    @Body() maintenanceData: RoomMaintenanceDto,
    @Request() req: any,
  ) {
    const response = await firstValueFrom(
      this.roomsService.scheduleRoomMaintenance({
        roomId,
        type: maintenanceData.maintenanceType as 'ROUTINE' | 'REPAIR' | 'DEEP_CLEAN' | 'INSPECTION',
        priority: maintenanceData.priority as 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT',
        scheduledDate: maintenanceData.scheduledStartTime || new Date().toISOString(),
        description: maintenanceData.description,
        estimatedDuration: maintenanceData.estimatedCompletionTime ?
          Math.floor((new Date(maintenanceData.estimatedCompletionTime).getTime() - new Date(maintenanceData.scheduledStartTime || '').getTime()) / 60000)
          : 60,
        hotelId: maintenanceData.hotelId || req.user?.hotelId,
        tenantId: maintenanceData.tenantId || req.user?.tenantId,
      })
    );
    return handleNatsResponse(response, 'Failed to schedule room maintenance', HttpStatus.BAD_REQUEST);
  }

  // === ROOM ANALYTICS ===

  @Get('analytics/occupancy')
  @Permissions('rooms.analytics.read')
  @ApiOperation({ summary: 'Get room occupancy analytics' })
  @ApiResponse({ status: 200, description: 'Room occupancy analytics retrieved successfully', type: OccupancyAnalyticsResponseDto })
  @ApiQuery({ name: 'hotelId', required: true })
  @ApiQuery({ name: 'from', required: false, description: 'Start date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'to', required: false, description: 'End date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'groupBy', required: false, enum: ['hour', 'day', 'week', 'month'] })
  async getRoomOccupancyAnalytics(
    @Query('hotelId', ParseUUIDPipe) hotelId: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('groupBy') groupBy?: 'hour' | 'day' | 'week' | 'month',
  ) {
    const response = await firstValueFrom(
      this.roomsService.getRoomOccupancyAnalytics({
        hotelId,
        from: from || new Date().toISOString().split('T')[0],
        to: to || new Date().toISOString().split('T')[0],
        groupBy: groupBy || 'day',
      })
    );
    return handleNatsResponse(response, 'Failed to get room occupancy analytics', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('analytics/turnover')
  @Permissions('rooms.analytics.read')
  @ApiOperation({ summary: 'Get room turnover time analytics' })
  @ApiResponse({ status: 200, description: 'Room turnover analytics retrieved successfully', type: TurnoverAnalyticsResponseDto })
  @ApiQuery({ name: 'hotelId', required: true })
  @ApiQuery({ name: 'from', required: false })
  @ApiQuery({ name: 'to', required: false })
  async getRoomTurnoverAnalytics(
    @Query('hotelId', ParseUUIDPipe) hotelId: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    const response = await firstValueFrom(
      this.roomsService.getRoomTurnoverAnalytics({
        hotelId,
        from: from || new Date().toISOString().split('T')[0],
        to: to || new Date().toISOString().split('T')[0],
      })
    );
    return handleNatsResponse(response, 'Failed to get room turnover analytics', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('analytics/comprehensive')
  @Permissions('rooms.analytics.read')
  @ApiOperation({ summary: 'Get comprehensive room analytics with overview, trends, and performance metrics' })
  @ApiQuery({ name: 'hotelId', required: true })
  @ApiQuery({ name: 'startDate', required: true, description: 'Start date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'endDate', required: true, description: 'End date (YYYY-MM-DD)' })
  @ApiResponse({
    status: 200,
    description: 'Comprehensive room analytics retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        overview: {
          type: 'object',
          properties: {
            totalRooms: { type: 'number' },
            availableRooms: { type: 'number' },
            occupiedRooms: { type: 'number' },
            outOfOrderRooms: { type: 'number' },
            occupancyRate: { type: 'number' },
            adr: { type: 'number', description: 'Average Daily Rate' },
            revpar: { type: 'number', description: 'Revenue Per Available Room' },
            totalRevenue: { type: 'number' },
            avgLengthOfStay: { type: 'number' },
            checkoutOnTime: { type: 'number' },
            cleaningEfficiency: { type: 'number' }
          }
        },
        trends: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              date: { type: 'string' },
              occupancyRate: { type: 'number' },
              adr: { type: 'number' },
              revpar: { type: 'number' },
              revenue: { type: 'number' },
              availableRooms: { type: 'number' },
              occupiedRooms: { type: 'number' }
            }
          }
        },
        roomTypePerformance: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              roomType: { type: 'object' },
              totalRooms: { type: 'number' },
              occupancyRate: { type: 'number' },
              adr: { type: 'number' },
              revpar: { type: 'number' },
              revenue: { type: 'number' },
              avgBookingValue: { type: 'number' }
            }
          }
        }
      }
    }
  })
  async getComprehensiveAnalytics(
    @Query('hotelId', ParseUUIDPipe) hotelId: string,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
  ) {
    const response = await firstValueFrom(
      this.roomsService.getComprehensiveAnalytics({
        hotelId,
        startDate,
        endDate,
      })
    );
    return handleNatsResponse(response, 'Failed to get comprehensive analytics', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('analytics/comparison')
  @Permissions('rooms.analytics.read')
  @ApiOperation({ summary: 'Get analytics comparison between current and previous periods' })
  @ApiQuery({ name: 'hotelId', required: true })
  @ApiQuery({ name: 'startDate', required: true, description: 'Current period start date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'endDate', required: true, description: 'Current period end date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'comparisonPeriod', required: true, enum: ['previous_period', 'previous_year', 'previous_month'] })
  @ApiResponse({
    status: 200,
    description: 'Analytics comparison retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        current: {
          type: 'object',
          properties: {
            occupancyRate: { type: 'number' },
            adr: { type: 'number' },
            revpar: { type: 'number' },
            revenue: { type: 'number' }
          }
        },
        previous: {
          type: 'object',
          properties: {
            occupancyRate: { type: 'number' },
            adr: { type: 'number' },
            revpar: { type: 'number' },
            revenue: { type: 'number' }
          }
        },
        growth: {
          type: 'object',
          properties: {
            occupancyRate: { type: 'number' },
            adr: { type: 'number' },
            revpar: { type: 'number' },
            revenue: { type: 'number' }
          }
        }
      }
    }
  })
  async getAnalyticsComparison(
    @Query('hotelId', ParseUUIDPipe) hotelId: string,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Query('comparisonPeriod') comparisonPeriod: 'previous_period' | 'previous_year' | 'previous_month',
  ) {
    const response = await firstValueFrom(
      this.roomsService.getAnalyticsComparison({
        hotelId,
        startDate,
        endDate,
        comparisonPeriod,
      })
    );
    return handleNatsResponse(response, 'Failed to get analytics comparison', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  // === ROOM ASSIGNMENT ENDPOINTS ===

  @Post('assignment/assign')
  @Permissions('rooms.assignment.manual')
  @ApiOperation({ summary: 'Assign a specific room to a booking' })
  @ApiResponse({ status: 200, description: 'Room assigned successfully', type: AssignRoomResponseDto })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        bookingId: { type: 'string', format: 'uuid' },
        roomId: { type: 'string', format: 'uuid' },
      },
      required: ['bookingId', 'roomId']
    }
  })
  async assignRoom(@Body() assignmentData: RoomAssignmentDto, @Request() req: any) {
    const response = await firstValueFrom(
      this.roomsService.assignRoom({
        bookingId: assignmentData.bookingId,
        roomId: assignmentData.roomId,
        assignedBy: req.user?.sub || '00000000-0000-0000-0000-000000000000',
      })
    );
    return handleNatsResponse(response, 'Failed to assign room', HttpStatus.BAD_REQUEST);
  }

  @Post('assignment/auto')
  @Permissions('rooms.assignment.auto')
  @ApiOperation({ summary: 'Auto assign multiple bookings to optimal rooms' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        bookings: { type: 'array', items: { type: 'string', format: 'uuid' } },
        hotelId: { type: 'string', format: 'uuid' },
      },
      required: ['bookings', 'hotelId']
    }
  })
  @ApiResponse({
    status: 200,
    description: 'Bookings auto assigned successfully (unwrapped auto assignment response)',
    type: AutoAssignmentResponseDataDto
  })
  async autoAssignBookings(@Body() autoAssignmentData: AutoAssignmentDto, @Request() req: any) {
    const response = await firstValueFrom(
      this.roomsService.autoAssignBookings({
        bookings: autoAssignmentData.bookings.map(bookingId => ({
          bookingId,
          roomTypeId: '',
          checkInDate: '',
          checkOutDate: '',
        })),
        hotelId: autoAssignmentData.hotelId || req.user?.hotelId,
        assignedBy: req.user?.sub || '00000000-0000-0000-0000-000000000000',
      })
    );
    return handleNatsResponse(response, 'Failed to auto assign bookings', HttpStatus.BAD_REQUEST);
  }

  @Get('assignment/available')
  @Permissions('rooms.assignment.view')
  @ApiOperation({ summary: 'Get available rooms for manual assignment' })
  @ApiResponse({
    status: 200,
    description: 'Successfully retrieved available rooms for assignment (returns array directly)',
    type: [AvailableRoomDto]
  })
  @ApiQuery({ name: 'roomTypeId', required: true })
  @ApiQuery({ name: 'hotelId', required: true })
  @ApiQuery({ name: 'checkIn', required: true, description: 'Check-in datetime (ISO)' })
  @ApiQuery({ name: 'checkOut', required: true, description: 'Check-out datetime (ISO)' })
  async getAvailableRooms(
    @Query('roomTypeId', ParseUUIDPipe) roomTypeId: string,
    @Query('hotelId', ParseUUIDPipe) hotelId: string,
    @Query('checkIn') checkIn: string,
    @Query('checkOut') checkOut: string,
  ) {
    const response = await firstValueFrom(
      this.roomsService.getAvailableRooms({
        roomTypeId,
        hotelId,
        checkIn,
        checkOut,
      })
    );
    return handleNatsResponse(response, 'Failed to get available rooms', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Post('assignment/unassign')
  @Permissions('rooms.assignment.manual')
  @ApiOperation({ summary: 'Unassign a room from a booking' })
  @ApiResponse({ status: 200, description: 'Room unassigned successfully', type: UnassignRoomResponseDto })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        bookingId: { type: 'string', format: 'uuid' },
      },
      required: ['bookingId']
    }
  })
  async unassignRoom(@Body() unassignmentData: RoomUnassignmentDto, @Request() req: any) {
    const response = await firstValueFrom(
      this.roomsService.unassignRoom({
        bookingId: unassignmentData.bookingId,
        unassignedBy: req.user?.sub || '00000000-0000-0000-0000-000000000000',
      })
    );
    return handleNatsResponse(response, 'Failed to unassign room', HttpStatus.BAD_REQUEST);
  }

  // === UNASSIGNED BOOKINGS ENDPOINTS ===

  @Get('unassigned-bookings')
  @Permissions('rooms.assignment.view')
  @ApiOperation({ summary: 'Get unassigned bookings for a hotel' })
  @ApiQuery({ name: 'hotelId', required: true })
  @ApiQuery({ name: 'startDate', required: false, description: 'Start date filter (YYYY-MM-DD)' })
  @ApiQuery({ name: 'endDate', required: false, description: 'End date filter (YYYY-MM-DD)' })
  @ApiResponse({
    status: 200,
    description: 'Unassigned bookings retrieved successfully (unwrapped array of unassigned booking items)',
    type: [UnassignedBookingItemDto]
  })
  async getUnassignedBookings(
    @Query('hotelId', ParseUUIDPipe) hotelId: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const payload: GetUnassignedBookingsNatsRequest = {
      hotelId,
      startDate,
      endDate,
    };

    try {
      const result = await firstValueFrom(
        this.natsClient.send<GetUnassignedBookingsNatsResponse, GetUnassignedBookingsNatsRequest>(
          'bookings.unassigned.get',
          payload
        )
      );
      return handleNatsResponse(result, 'Failed to get unassigned bookings', HttpStatus.BAD_REQUEST);
    } catch (error) {
      console.error('NATS request failed for pattern: bookings.unassigned.get', error);
      throw new BadRequestException(error.message || 'Failed to get unassigned bookings');
    }
  }

  // === ROOM SETTINGS ENDPOINTS ===

  @Get('settings/:hotelId')
  @Permissions('rooms.settings.read')
  @ApiOperation({ summary: 'Get room management settings for a hotel' })
  @ApiParam({ name: 'hotelId', description: 'Hotel ID' })
  @ApiResponse({ status: 200, description: 'Room settings retrieved successfully (unwrapped hotel timeline settings).', type: HotelTimelineSettingsResponseDto })
  async getRoomSettings(@Param('hotelId', ParseUUIDPipe) hotelId: string) {
    const response = await firstValueFrom(
      this.roomsService.getRoomSettings({ hotelId })
    );
    return handleNatsResponse(response, 'Failed to get room settings', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Post('settings')
  @Permissions('rooms.settings.update')
  @ApiOperation({ summary: 'Update hotel timeline settings' })
  @ApiBody({ type: UpdateRoomSettingsDto })
  @ApiResponse({ status: 200, description: 'Timeline settings updated successfully (unwrapped hotel timeline settings).', type: UpdateHotelTimelineSettingsResponseDto })
  async updateRoomSettings(@Body() settingsData: UpdateRoomSettingsDto) {
    // settingsData already has the correct nested structure from contract
    const response = await firstValueFrom(
      this.roomsService.updateRoomSettings({
        hotelId: settingsData.hotelId,
        settings: settingsData.settings,
      })
    );
    return handleNatsResponse(response, 'Failed to update room settings', HttpStatus.BAD_REQUEST);
  }
}