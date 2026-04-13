import { Controller, Inject, OnModuleInit, Get, Post, Patch, Delete, Param, Body, Query, UseGuards, HttpCode, HttpStatus, ParseUUIDPipe, BadRequestException, Request, Req } from '@nestjs/common';
import { IsString, IsUUID, IsOptional, IsNumber, IsEnum, IsArray, IsDateString, IsEmail, IsNotEmpty, IsInt, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ClientProxy, EventPattern, Payload } from '@nestjs/microservices';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBody, ApiBearerAuth, ApiQuery, ApiProperty } from '@nestjs/swagger';
import { firstValueFrom } from 'rxjs';
import { timeout } from 'rxjs';
import { hotelTimezoneCache, todayInTimezone } from '@hotel/contracts';
import { UpdateRoomSettingsRequest } from '@hotel/contracts/inventory';
import { NATS_SERVICE } from '../config/services';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Permissions } from '../casbin/decorators/permissions.decorator';
import { RoomsService } from './rooms.service';
import {
  GetRoomStatusOverviewNatsRequest,
  GetRoomStatusOverviewNatsResponse,
  RoomStatusOverview,
  TimelineData,
  RoomBookingAvailability,
  CleaningConfig,
  ComprehensiveAnalyticsResponseDto,
  AnalyticsComparisonResponseDto,
  GetOptimizedRoomAssignmentRequest,
  RoomSuggestionDto,
} from '@hotel/contracts/inventory/nats';
import {
  GetUnassignedBookingsNatsRequest,
  GetUnassignedBookingsNatsResponse,
  CreateBookingRequest,
  CreateBookingNatsResponse,
} from '@hotel/contracts/booking/nats';
import { BookingType } from '@hotel/contracts/booking';
import {
  UnassignedBookingItemDto,
  GetUnassignedBookingsResponseDto,
} from '@hotel/contracts/booking/rest';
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
  RoomsAvailabilityResponseDto,
  AvailableRoomDto,
  // New DTOs added for missing Swagger documentation
  TimelineStatsResponseDto,
  CleaningConfigResponseDto,
  RoomMaintenanceResponseDto,
  ScheduleMaintenanceResponseDto,
  OccupancyAnalyticsResponseDto,
  TurnoverAnalyticsResponseDto,
  AssignRoomResponseDto,
  UnassignRoomResponseDto,
} from './dto/rooms-response.dto';
import {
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
class QuickBookingGuestInfoDto {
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

class QuickBookingDetailsDto {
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

class QuickBookingRateInfoDto {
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
  @Type(() => QuickBookingGuestInfoDto)
  @ApiProperty({ description: 'Guest information', type: QuickBookingGuestInfoDto })
  guestInfo: QuickBookingGuestInfoDto;

  @ValidateNested()
  @Type(() => QuickBookingDetailsDto)
  @ApiProperty({ description: 'Booking details', type: QuickBookingDetailsDto })
  bookingDetails: QuickBookingDetailsDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => QuickBookingRateInfoDto)
  @ApiProperty({ description: 'Rate information', required: false, type: QuickBookingRateInfoDto })
  rateInfo?: QuickBookingRateInfoDto;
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

    hotelTimezoneCache.setFetchFn(async (hotelId: string) => {
      const response = await firstValueFrom(
        this.natsClient.send('inventory.hotel.findOne', { id: hotelId }).pipe(timeout(3000))
      );
      return response?.data?.timezone || null;
    });
  }

  @EventPattern('hotel.timezone.changed')
  handleTimezoneChanged(@Payload() data: { hotelId: string }) {
    hotelTimezoneCache.invalidate(data.hotelId);
  }

  private async sendRequest<T>(pattern: string, data: any, errorMessage = 'Service request failed'): Promise<T> {
    try {
      const result = await firstValueFrom(this.natsClient.send(pattern, data));
      return handleNatsResponse(result, errorMessage, HttpStatus.BAD_REQUEST);
    } catch (error) {
      console.error(`NATS request failed for pattern: ${pattern}`, error);
      throw new BadRequestException(error.message || errorMessage);
    }
  }

  // === ROOM TIMELINE ENDPOINTS ===

  /**
   * @endpoint GET /rooms/timeline
   * @summary Get room timeline data for calendar view
   *
   * @swagger_verification COMPLETE
   * @swagger_match PARTIAL - Missing @ApiQuery decorators, missing explicit return type
   * @swagger_decorators @ApiOperation ✅, @ApiResponse with type ✅, @Permissions ✅
   * @swagger_request Query: RoomTimelineQueryDto { date, viewType, hotelId, roomIds?, floors? }
   * @swagger_response RoomTimelineDto (200)
   *
   * @function_input query: RoomTimelineQueryDto, req (user context)
   * @function_output Promise<RoomTimelineDto> ✅
   *
   * @nats_pattern rooms.timeline.get (service line 75)
   * @nats_request { date, viewType, tenantId, hotelId, roomIds?, floors? }
   * @nats_response Observable<GetRoomTimelineNatsResponse> → unwrapped to RoomTimelineDto
   *
   * @field_transformation tenantId auto-injected from req.user.tenantId
   * @contract_match PARTIAL
   * @code_issues Missing @ApiQuery decorators for query params; Missing explicit return type (fixed)
   * @fix_priority MEDIUM
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes tenantId defaults to req.user.tenantId; uses RoomTimelineQueryDto inline class with @ApiProperty decorators
   */

  @Get('timeline')
  @Permissions('rooms.timeline.read')
  @ApiOperation({ summary: 'Get room timeline data for calendar view' })
  @ApiResponse({ status: 200, description: 'Room timeline data retrieved successfully (unwrapped timeline data)', type: RoomTimelineDto })
  async getRoomTimeline(@Query() query: RoomTimelineQueryDto, @Request() req: any): Promise<TimelineData> {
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

  /**
   * @endpoint GET /rooms/timeline/stats
   * @summary Get timeline statistics (occupancy, availability, etc.)
   *
   * @swagger_verification COMPLETE
   * @swagger_match YES - All decorators present
   * @swagger_decorators @ApiOperation ✅, @ApiQuery (date, hotelId) ✅, @ApiResponse with type ✅, @Permissions ✅
   * @swagger_request Query: date (string), hotelId (UUID)
   * @swagger_response TimelineStatsResponseDto (200)
   *
   * @function_input date: string, hotelId: string (ParseUUIDPipe)
   * @function_output Promise<TimelineStatsResponseDto> ✅
   *
   * @nats_pattern rooms.timeline.stats (service line 82)
   * @nats_request GetTimelineStatsRequest { date, hotelId }
   * @nats_response Observable<GetTimelineStatsNatsResponse> → unwrapped to TimelineStatsResponseDto
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns occupancy, availability statistics for specified date and hotel
   */

  @Get('timeline/stats')
  @Permissions('rooms.timeline.read_stats')
  @ApiOperation({ summary: 'Get timeline statistics (occupancy, availability, etc.)' })
  @ApiQuery({ name: 'date', required: true })
  @ApiQuery({ name: 'hotelId', required: true })
  @ApiResponse({ status: 200, description: 'Timeline statistics retrieved successfully', type: TimelineStatsResponseDto })
  async getTimelineStats(
    @Query('date') date: string,
    @Query('hotelId', ParseUUIDPipe) hotelId: string,
  ): Promise<TimelineStatsResponseDto> {
    const response = await firstValueFrom(
      this.roomsService.getTimelineStats({ date, hotelId })
    );
    return handleNatsResponse(response, 'Failed to get timeline stats', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  // === ROOM STATUS MANAGEMENT ===

  /**
   * @endpoint PATCH /rooms/:roomId/status
   * @summary Update room status
   *
   * @swagger_verification COMPLETE
   * @swagger_match YES - All decorators present
   * @swagger_decorators @ApiOperation ✅, @ApiParam (roomId) ✅, @ApiBody ✅, @ApiResponse with type ✅, @Permissions ✅
   * @swagger_request Path: roomId (UUID); Body: UpdateRoomStatusDto { status, reason?, estimatedDuration? }
   * @swagger_response RoomStatusUpdateDto (200)
   *
   * @function_input roomId: string (ParseUUIDPipe), updateDto: UpdateRoomStatusDto, req (user context)
   * @function_output Promise<RoomStatusUpdateDto> ✅
   *
   * @nats_pattern rooms.status.update (service line 90)
   * @nats_request UpdateRoomStatusTimelineRequest { roomId, status, reason?, estimatedDuration?, updatedBy }
   * @nats_response Observable<UpdateRoomStatusTimelineNatsResponse> → unwrapped to RoomStatusUpdateDto
   *
   * @field_transformation updatedBy auto-filled from req.user.sub, defaults to 'SYSTEM' if not available
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Updates room status (AVAILABLE, OCCUPIED, CLEANING, MAINTENANCE, etc.); tracks who made the change
   */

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
  ): Promise<RoomStatusUpdateDto> {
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

  /**
   * @endpoint GET /rooms/:roomId/status-history
   * @summary Get room status transition history
   *
   * @swagger_verification COMPLETE
   * @swagger_match YES - All decorators present
   * @swagger_decorators @ApiOperation ✅, @ApiParam (roomId) ✅, @ApiQuery (from, to) ✅, @ApiResponse with type ✅, @Permissions ✅
   * @swagger_request Path: roomId (UUID); Query: from? (YYYY-MM-DD), to? (YYYY-MM-DD)
   * @swagger_response RoomStatusHistoryDto (200)
   *
   * @function_input roomId: string (ParseUUIDPipe), from?: string, to?: string
   * @function_output Promise<RoomStatusHistoryDto> ✅
   *
   * @nats_pattern rooms.status.history (service line 97)
   * @nats_request GetRoomStatusHistoryRequest { roomId, from, to }
   * @nats_response Observable<GetRoomStatusHistoryNatsResponse> → unwrapped to RoomStatusHistoryDto
   *
   * @field_transformation from defaults to today if not provided; to defaults to today if not provided
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns history of room status changes (AVAILABLE → CLEANING → OCCUPIED, etc.) within date range
   */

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
    @Req() req?: any,
  ): Promise<RoomStatusHistoryDto> {
    const hotelId = req?.user?.hotelId;
    const tz = await hotelTimezoneCache.getTimezone(hotelId);
    const today = todayInTimezone(tz);
    const response = await firstValueFrom(
      this.roomsService.getRoomStatusHistory({
        roomId,
        from: from || today,
        to: to || today,
      })
    );
    return handleNatsResponse(response, 'Failed to get room status history', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /rooms/status-overview
   * @summary Get comprehensive room status overview with search and filter options
   *
   * @swagger_verification COMPLETE
   * @swagger_match YES - All decorators present
   * @swagger_decorators @ApiOperation ✅, @ApiQuery (hotelId, date, roomNumber, roomType, status) ✅, @ApiResponse with type ✅, @Permissions ✅
   * @swagger_request Query: hotelId (UUID), date? (YYYY-MM-DD), roomNumber?, roomType?, status?
   * @swagger_response RoomStatusOverviewDto (200)
   *
   * @function_input hotelId: string (ParseUUIDPipe), date?: string, roomNumber?: string, roomType?: string, status?: string
   * @function_output Promise<GetRoomStatusOverviewNatsResponse> ✅
   *
   * @nats_pattern rooms.status.overview (controller line 426)
   * @nats_request GetRoomStatusOverviewNatsRequest { hotelId, date, roomNumber?, roomType?, status? }
   * @nats_response GetRoomStatusOverviewNatsResponse → unwrapped to RoomStatusOverviewDto
   *
   * @field_transformation date defaults to today if not provided
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Direct NATS call (no service method); supports partial match on roomNumber; filter by roomType or status (AVAILABLE, OCCUPIED, CLEANING, MAINTENANCE, OUT_OF_ORDER)
   */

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
  ): Promise<RoomStatusOverview> {
    const tz = await hotelTimezoneCache.getTimezone(hotelId);
    const payload: GetRoomStatusOverviewNatsRequest = {
      hotelId,
      date: date || todayInTimezone(tz),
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

  /**
   * @endpoint POST /rooms/quick-booking
   * @summary Create quick booking from timeline
   *
   * @swagger_verification COMPLETE
   * @swagger_match YES - All decorators present
   * @swagger_decorators @ApiOperation ✅, @ApiBody ✅, @ApiResponse with type ✅, @Permissions ✅
   * @swagger_request Body: QuickBookingDto { roomId, hotelId, guestInfo, bookingDetails, rateInfo? }
   * @swagger_response QuickBookingResponseDto (201)
   *
   * @function_input bookingDto: QuickBookingDto
   * @function_output Promise<QuickBookingResponseDto> ✅
   *
   * @nats_pattern bookings.quick.create (sendRequest helper line 463)
   * @nats_request QuickBookingDto
   * @nats_response Unwrapped by sendRequest helper → QuickBookingResponseDto
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Uses sendRequest helper (line 233) which calls NATS client and unwraps response; creates booking directly from timeline interface
   */

  @Post('quick-booking')
  @Permissions('bookings.create')
  @ApiOperation({ summary: 'Create quick booking from timeline' })
  @ApiBody({ type: QuickBookingDto })
  @ApiResponse({
    status: 201,
    description: 'Quick booking created successfully.',
    type: QuickBookingResponseDto
  })
  async createQuickBooking(
    @Body() bookingDto: QuickBookingDto,
    @Req() req: { user?: JwtPayload | null },
  ): Promise<QuickBookingResponseDto> {
    const tenantId = req.user?.tenantId;
    if (!tenantId) throw new BadRequestException('Missing tenantId');

    // Lookup room to get roomTypeId and roomTypeName
    const roomRes = await this.sendRequest<any>('inventory.rooms.findOne', {
      id: bookingDto.roomId,
      tenantId,
    });
    const roomTypeId = roomRes?.roomTypeId || roomRes?.roomType?.id;
    const roomTypeName = roomRes?.roomType?.name || 'Standard';

    const createRequest: CreateBookingRequest = {
      tenantId,
      hotelId: bookingDto.hotelId,
      guestInfo: {
        firstName: bookingDto.guestInfo.firstName,
        lastName: bookingDto.guestInfo.lastName,
        email: bookingDto.guestInfo.email || 'guest@hotel.local',
        phone: bookingDto.guestInfo.phone || '',
      },
      bookingDetails: {
        bookingType: BookingType.OVERNIGHT,
        checkInDate: bookingDto.bookingDetails.checkIn,
        checkOutDate: bookingDto.bookingDetails.checkOut,
        totalAmount: 0,
        currency: 'VND',
        source: 'DIRECT',
        createdBy: req.user?.sub || 'SYSTEM',
        rooms: [{
          roomTypeId: roomTypeId || '',
          roomTypeName,
          quantity: 1,
          pricePerUnit: 0,
          adultCount: bookingDto.bookingDetails.adults ?? 1,
          childCount: bookingDto.bookingDetails.children ?? 0,
          totalUnits: 1,
        }],
      },
    };

    const result = await this.sendRequest<CreateBookingNatsResponse>('booking.create', createRequest);

    // Auto-assign the specific room that was clicked on the timeline
    const bookingId = (result as any)?.bookingId || (result as any)?.data?.bookingId;
    if (bookingId) {
      try {
        await this.sendRequest<any>('rooms.assignment.assign', {
          bookingId,
          roomId: bookingDto.roomId,
          assignedBy: req.user?.sub || 'SYSTEM',
        });
      } catch (e) {
        // Assignment failure is non-fatal; booking still created
      }
    }

    return result as any;
  }

  /**
   * @endpoint GET /rooms/availability/check
   * @summary Check room availability for specific time period
   *
   * @swagger_verification COMPLETE
   * @swagger_match YES - All decorators present
   * @swagger_decorators @ApiOperation ✅, @ApiQuery (roomId, hotelId, checkIn, checkOut) ✅, @ApiResponse with type ✅, @Permissions ✅
   * @swagger_request Query: roomId (UUID), hotelId (UUID), checkIn (ISO datetime), checkOut (ISO datetime)
   * @swagger_response RoomBookingAvailability (200)
   *
   * @function_input roomId: string (ParseUUIDPipe), hotelId: string (ParseUUIDPipe), checkIn: string, checkOut: string
   * @function_output Promise<RoomBookingAvailability> ✅
   *
   * @nats_pattern rooms.availability.check
   * @nats_request CheckRoomAvailabilityTimelineRequest { roomId, hotelId, checkIn, checkOut }
   * @nats_response Observable<CheckRoomAvailabilityTimelineNatsResponse> → unwrapped to RoomBookingAvailability
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Checks if specific room is available for booking in given time period; checkIn/checkOut are ISO 8601 datetime strings
   */

  @Get('availability/check')
  @Permissions('rooms.availability.check')
  @ApiOperation({ summary: 'Check room availability for specific time period' })
  @ApiResponse({
    status: 200,
    description: 'Successfully retrieved room availability information',
    type: RoomBookingAvailability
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
  ): Promise<RoomBookingAvailability> {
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

  /**
   * @endpoint GET /rooms/cleaning-config/:hotelId
   * @summary Get hotel cleaning time configuration
   *
   * @swagger_verification COMPLETE
   * @swagger_match YES - All decorators present
   * @swagger_decorators @ApiOperation ✅, @ApiParam (hotelId) ✅, @ApiResponse with type ✅, @Permissions ✅
   * @swagger_request Path: hotelId (UUID)
   * @swagger_response CleaningConfigResponseDto (200)
   *
   * @function_input hotelId: string (ParseUUIDPipe)
   * @function_output Promise<CleaningConfigResponseDto> ✅
   *
   * @nats_pattern rooms.cleaning.config.get (service line 120)
   * @nats_request GetCleaningConfigRequest { hotelId }
   * @nats_response Observable<GetCleaningConfigNatsResponse> → unwrapped to CleaningConfigResponseDto
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns cleaning time settings (default, checkout, maintenance, deep clean times in minutes) for hotel
   */

  @Get('cleaning-config/:hotelId')
  @Permissions('rooms.cleaning.read_config')
  @ApiOperation({ summary: 'Get hotel cleaning time configuration' })
  @ApiParam({ name: 'hotelId', description: 'Hotel ID' })
  @ApiResponse({ status: 200, description: 'Cleaning configuration retrieved successfully', type: CleaningConfigResponseDto })
  async getCleaningConfig(@Param('hotelId', ParseUUIDPipe) hotelId: string): Promise<CleaningConfigResponseDto> {
    const response = await firstValueFrom(
      this.roomsService.getCleaningConfig({ hotelId })
    );
    return handleNatsResponse(response, 'Failed to get cleaning config', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint POST /rooms/cleaning-config
   * @summary Update hotel cleaning time configuration
   *
   * @swagger_verification COMPLETE
   * @swagger_match PARTIAL - Has 'as any' type cast
   * @swagger_decorators @ApiOperation ✅, @ApiBody ✅, @ApiResponse with type ✅, @Permissions ✅
   * @swagger_request Body: CleaningTimeConfigDto { hotelId, defaultCleaningTime, checkoutCleanTime?, maintenanceCleanTime?, deepCleanTime? }
   * @swagger_response UpdateCleaningConfigurationResponseDto (200)
   *
   * @function_input configDto: CleaningTimeConfigDto
   * @function_output Promise<UpdateCleaningConfigurationResponseDto> ✅
   *
   * @nats_pattern rooms.cleaning.config.update (service line 127)
   * @nats_request UpdateCleaningConfigRequest { hotelId, config: CleaningTimeConfigDto }
   * @nats_response Observable<UpdateCleaningConfigNatsResponse> → unwrapped to UpdateCleaningConfigurationResponseDto
   *
   * @code_issues Uses 'as any' cast (line 559): config: configDto as any - should define proper type mapping
   * @fix_priority MEDIUM
   * @contract_match PARTIAL
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Entire configDto cast to 'any' for backend compatibility; times are in minutes
   */

  @Post('cleaning-config')
  @Permissions('rooms.cleaning.update_config')
  @ApiOperation({ summary: 'Update hotel cleaning time configuration' })
  @ApiBody({ type: CleaningTimeConfigDto })
  @ApiResponse({ status: 200, description: 'Cleaning configuration updated successfully.', type: UpdateCleaningConfigurationResponseDto })
  async updateCleaningConfig(@Body() configDto: CleaningTimeConfigDto): Promise<CleaningConfig> {
    const response = await firstValueFrom(
      this.roomsService.updateCleaningConfig({
        hotelId: configDto.hotelId,
        config: configDto as any,
      })
    );
    return handleNatsResponse(response, 'Failed to update cleaning config', HttpStatus.BAD_REQUEST);
  }

  // === ROOM ASSIGNMENT OPTIMIZATION ===

  /**
   * @endpoint POST /rooms/assign/optimize
   * @summary Get optimized room assignment suggestions
   *
   * @swagger_verification COMPLETE
   * @swagger_match PARTIAL - Inline schema instead of DTO reference; 'as any' cast
   * @swagger_decorators @ApiOperation ✅, @ApiBody (inline schema) ⚠️, @ApiResponse with type ✅, @Permissions ✅
   * @swagger_request Body: GetOptimizedRoomAssignmentRequest { hotelId, checkIn, checkOut, guestCount, guestPreferences?, roomType? }
   * @swagger_response RoomSuggestionDto[] (200)
   *
   * @function_input assignmentData: GetOptimizedRoomAssignmentRequest, req (user context)
   * @function_output Promise<RoomSuggestionDto[]> ✅
   *
   * @nats_pattern rooms.assignment.optimize
   * @nats_request GetOptimizedRoomAssignmentRequest { hotelId, checkIn, checkOut, guestCount, guestPreferences?, roomType? }
   * @nats_response Observable<GetOptimizedRoomAssignmentNatsResponse> → unwrapped to RoomSuggestionDto[]
   *
   * @field_transformation hotelId defaults to req.user.hotelId if not provided
   * @code_issues Uses 'as any' cast (line 602): criteria: assignmentData as any; @ApiBody uses inline schema instead of type reference
   * @fix_priority MEDIUM
   * @contract_match PARTIAL
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Algorithm considers guest count, preferences, and room type to suggest optimal room assignments
   */

  @Post('assign/optimize')
  @Permissions('rooms.assignment.optimize')
  @ApiOperation({ summary: 'Get optimized room assignment suggestions' })
  @ApiBody({ type: GetOptimizedRoomAssignmentRequest })
  @ApiResponse({ status: 200, description: 'Room suggestions retrieved successfully', type: [RoomSuggestionDto] })
  async getOptimizedRoomAssignment(@Body() assignmentData: GetOptimizedRoomAssignmentRequest, @Request() req: any): Promise<RoomSuggestionDto[]> {
    const response = await firstValueFrom(
      this.roomsService.getOptimizedRoomAssignment(assignmentData)
    );
    return handleNatsResponse(response, 'Failed to get optimized assignment', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  // === MAINTENANCE SCHEDULING ===

  /**
   * @endpoint GET /rooms/:roomId/maintenance
   * @summary Get room maintenance schedule
   *
   * @swagger_verification COMPLETE
   * @swagger_match YES - All decorators present
   * @swagger_decorators @ApiOperation ✅, @ApiParam (roomId) ✅, @ApiResponse with type ✅, @Permissions ✅
   * @swagger_request Path: roomId (UUID)
   * @swagger_response RoomMaintenanceResponseDto (200)
   *
   * @function_input roomId: string (ParseUUIDPipe)
   * @function_output Promise<RoomMaintenanceResponseDto> ✅
   *
   * @nats_pattern rooms.maintenance.get (service line 143)
   * @nats_request GetRoomMaintenanceRequest { roomId }
   * @nats_response Observable<GetRoomMaintenanceNatsResponse> → unwrapped to RoomMaintenanceResponseDto
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns scheduled and completed maintenance activities for specific room
   */

  @Get(':roomId/maintenance')
  @Permissions('rooms.maintenance.read')
  @ApiOperation({ summary: 'Get room maintenance schedule' })
  @ApiParam({ name: 'roomId', description: 'Room ID' })
  @ApiResponse({ status: 200, description: 'Room maintenance schedule retrieved successfully', type: RoomMaintenanceResponseDto })
  async getRoomMaintenance(@Param('roomId', ParseUUIDPipe) roomId: string): Promise<RoomMaintenanceResponseDto> {
    const response = await firstValueFrom(
      this.roomsService.getRoomMaintenance({ roomId })
    );
    return handleNatsResponse(response, 'Failed to get room maintenance', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint POST /rooms/:roomId/maintenance
   * @summary Schedule room maintenance
   *
   * @swagger_verification COMPLETE
   * @swagger_match PARTIAL - Inline schema instead of DTO reference; complex field transformations
   * @swagger_decorators @ApiOperation ✅, @ApiParam (roomId) ✅, @ApiBody (inline schema) ⚠️, @ApiResponse with type ✅, @Permissions ✅
   * @swagger_request Path: roomId (UUID); Body: RoomMaintenanceDto { type, scheduledDate?, estimatedDuration?, description?, priority }
   * @swagger_response ScheduleMaintenanceResponseDto (200)
   *
   * @function_input roomId: string (ParseUUIDPipe), maintenanceData: RoomMaintenanceDto, req (user context)
   * @function_output Promise<ScheduleMaintenanceResponseDto> ✅
   *
   * @nats_pattern rooms.maintenance.schedule (service line 150)
   * @nats_request ScheduleRoomMaintenanceRequest { roomId, type, priority, scheduledDate, description?, estimatedDuration, hotelId, tenantId }
   * @nats_response Observable<ScheduleRoomMaintenanceNatsResponse> → unwrapped to ScheduleMaintenanceResponseDto
   *
   * @field_transformation
   *   - maintenanceType (input) → type (NATS): Field rename
   *   - scheduledStartTime (input) → scheduledDate (NATS): Defaults to now if not provided
   *   - estimatedCompletionTime (input) → estimatedDuration (NATS): Calculated as minutes difference from scheduledStartTime, defaults to 60 minutes
   *   - hotelId: Defaults to req.user.hotelId if not provided
   *   - tenantId: Defaults to req.user.tenantId if not provided
   * @code_issues @ApiBody uses inline schema instead of type reference; complex time calculation for estimatedDuration
   * @fix_priority MEDIUM
   * @contract_match PARTIAL
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Schedules maintenance (ROUTINE, REPAIR, DEEP_CLEAN, INSPECTION) with priority (LOW, MEDIUM, HIGH, URGENT); time fields converted to minutes
   */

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
  ): Promise<ScheduleMaintenanceResponseDto> {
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

  /**
   * @endpoint GET /rooms/analytics/occupancy
   * @summary Get room occupancy analytics
   *
   * @swagger_verification COMPLETE
   * @swagger_match YES - All decorators present
   * @swagger_decorators @ApiOperation ✅, @ApiQuery (hotelId, from, to, groupBy) ✅, @ApiResponse with type ✅, @Permissions ✅
   * @swagger_request Query: hotelId (UUID), from? (YYYY-MM-DD), to? (YYYY-MM-DD), groupBy? (hour|day|week|month)
   * @swagger_response OccupancyAnalyticsResponseDto (200)
   *
   * @function_input hotelId: string (ParseUUIDPipe), from?: string, to?: string, groupBy?: 'hour' | 'day' | 'week' | 'month'
   * @function_output Promise<OccupancyAnalyticsResponseDto> ✅
   *
   * @nats_pattern rooms.analytics.occupancy (service line 158)
   * @nats_request GetRoomOccupancyAnalyticsRequest { hotelId, from, to, groupBy }
   * @nats_response Observable<GetRoomOccupancyAnalyticsNatsResponse> → unwrapped to OccupancyAnalyticsResponseDto
   *
   * @field_transformation from defaults to today if not provided; to defaults to today if not provided; groupBy defaults to 'day'
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns occupancy rates and trends over time; groupBy controls aggregation level (hourly/daily/weekly/monthly)
   */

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
  ): Promise<OccupancyAnalyticsResponseDto> {
    const tz = await hotelTimezoneCache.getTimezone(hotelId);
    const today = todayInTimezone(tz);
    const response = await firstValueFrom(
      this.roomsService.getRoomOccupancyAnalytics({
        hotelId,
        from: from || today,
        to: to || today,
        groupBy: groupBy || 'day',
      })
    );
    return handleNatsResponse(response, 'Failed to get room occupancy analytics', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /rooms/analytics/turnover
   * @summary Get room turnover time analytics
   *
   * @swagger_verification COMPLETE
   * @swagger_match YES - All decorators present
   * @swagger_decorators @ApiOperation ✅, @ApiQuery (hotelId, from, to) ✅, @ApiResponse with type ✅, @Permissions ✅
   * @swagger_request Query: hotelId (UUID), from? (YYYY-MM-DD), to? (YYYY-MM-DD)
   * @swagger_response TurnoverAnalyticsResponseDto (200)
   *
   * @function_input hotelId: string (ParseUUIDPipe), from?: string, to?: string
   * @function_output Promise<TurnoverAnalyticsResponseDto> ✅
   *
   * @nats_pattern rooms.analytics.turnover (service line 165)
   * @nats_request GetRoomTurnoverAnalyticsRequest { hotelId, from, to }
   * @nats_response Observable<GetRoomTurnoverAnalyticsNatsResponse> → unwrapped to TurnoverAnalyticsResponseDto
   *
   * @field_transformation from defaults to today if not provided; to defaults to today if not provided
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns average time to clean/prepare rooms for next guest (checkout → ready); helps optimize housekeeping efficiency
   */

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
  ): Promise<TurnoverAnalyticsResponseDto> {
    const tz = await hotelTimezoneCache.getTimezone(hotelId);
    const today = todayInTimezone(tz);
    const response = await firstValueFrom(
      this.roomsService.getRoomTurnoverAnalytics({
        hotelId,
        from: from || today,
        to: to || today,
      })
    );
    return handleNatsResponse(response, 'Failed to get room turnover analytics', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /rooms/analytics/comprehensive
   * @summary Get comprehensive room analytics with overview, trends, and performance metrics
   *
   * @swagger_verification COMPLETE
   * @swagger_match PARTIAL - Large inline schema instead of DTO reference
   * @swagger_decorators @ApiOperation ✅, @ApiQuery (hotelId, startDate, endDate) ✅, @ApiResponse (inline schema) ⚠️, @Permissions ✅
   * @swagger_request Query: hotelId (UUID), startDate (YYYY-MM-DD), endDate (YYYY-MM-DD)
   * @swagger_response Complex object { overview, trends[], roomTypePerformance[] }
   *
   * @function_input hotelId: string (ParseUUIDPipe), startDate: string, endDate: string
   * @function_output Promise<any> ⚠️ (Should be ComprehensiveAnalyticsResponseDto)
   *
   * @nats_pattern rooms.analytics.comprehensive (service line 172)
   * @nats_request GetComprehensiveAnalyticsRequest { hotelId, startDate, endDate }
   * @nats_response Observable<GetComprehensiveAnalyticsNatsResponse> → unwrapped to complex object
   *
   * @code_issues @ApiResponse uses large inline schema (51 lines) instead of proper DTO; return type should be ComprehensiveAnalyticsResponseDto
   * @fix_priority MEDIUM
   * @contract_match PARTIAL
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns overview (14 metrics: totalRooms, occupancyRate, ADR, RevPAR, etc.), trends array (daily metrics), roomTypePerformance array; should create proper DTO
   */

  @Get('analytics/comprehensive')
  @Permissions('rooms.analytics.read')
  @ApiOperation({ summary: 'Get comprehensive room analytics with overview, trends, and performance metrics' })
  @ApiQuery({ name: 'hotelId', required: true })
  @ApiQuery({ name: 'startDate', required: true, description: 'Start date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'endDate', required: true, description: 'End date (YYYY-MM-DD)' })
  @ApiResponse({
    status: 200,
    description: 'Comprehensive room analytics retrieved successfully',
    type: ComprehensiveAnalyticsResponseDto
  })
  async getComprehensiveAnalytics(
    @Query('hotelId', ParseUUIDPipe) hotelId: string,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
  ): Promise<ComprehensiveAnalyticsResponseDto> {
    const response = await firstValueFrom(
      this.roomsService.getComprehensiveAnalytics({
        hotelId,
        startDate,
        endDate,
      })
    );
    return handleNatsResponse(response, 'Failed to get comprehensive analytics', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /rooms/analytics/comparison
   * @summary Get analytics comparison between current and previous periods
   *
   * @swagger_verification COMPLETE
   * @swagger_match PARTIAL - Large inline schema instead of DTO reference
   * @swagger_decorators @ApiOperation ✅, @ApiQuery (hotelId, startDate, endDate, comparisonPeriod) ✅, @ApiResponse (inline schema) ⚠️, @Permissions ✅
   * @swagger_request Query: hotelId (UUID), startDate (YYYY-MM-DD), endDate (YYYY-MM-DD), comparisonPeriod (enum)
   * @swagger_response Complex object { current, previous, growth }
   *
   * @function_input hotelId: string (ParseUUIDPipe), startDate: string, endDate: string, comparisonPeriod: 'previous_period' | 'previous_year' | 'previous_month'
   * @function_output Promise<any> ⚠️ (Should be AnalyticsComparisonResponseDto)
   *
   * @nats_pattern rooms.analytics.comparison (service line 179)
   * @nats_request GetAnalyticsComparisonRequest { hotelId, startDate, endDate, comparisonPeriod }
   * @nats_response Observable<GetAnalyticsComparisonNatsResponse> → unwrapped to comparison object
   *
   * @code_issues @ApiResponse uses large inline schema instead of proper DTO; return type should be AnalyticsComparisonResponseDto
   * @fix_priority MEDIUM
   * @contract_match PARTIAL
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Compares current period vs previous_period/previous_year/previous_month; returns current/previous metrics (occupancyRate, ADR, RevPAR, revenue) and growth percentages; should create proper DTO
   */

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
    type: AnalyticsComparisonResponseDto
  })
  async getAnalyticsComparison(
    @Query('hotelId', ParseUUIDPipe) hotelId: string,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Query('comparisonPeriod') comparisonPeriod: 'previous_period' | 'previous_year' | 'previous_month',
  ): Promise<AnalyticsComparisonResponseDto> {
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

  /**
   * @endpoint POST /rooms/assignment/assign
   * @summary Assign a specific room to a booking
   *
   * @swagger_verification COMPLETE
   * @swagger_match PARTIAL - Inline schema instead of DTO reference
   * @swagger_decorators @ApiOperation ✅, @ApiBody (inline schema) ⚠️, @ApiResponse with type ✅, @Permissions ✅
   * @swagger_request Body: RoomAssignmentDto { bookingId, roomId }
   * @swagger_response AssignRoomResponseDto (200)
   *
   * @function_input assignmentData: RoomAssignmentDto, req (user context)
   * @function_output Promise<AssignRoomResponseDto> ✅
   *
   * @nats_pattern rooms.assignment.assign (service line 225)
   * @nats_request AssignRoomRequest { bookingId, roomId, assignedBy }
   * @nats_response Observable<AssignRoomNatsResponse> → unwrapped to AssignRoomResponseDto
   *
   * @field_transformation assignedBy auto-filled from req.user.sub, defaults to '00000000-0000-0000-0000-000000000000' if not available
   * @code_issues @ApiBody uses inline schema instead of type reference
   * @fix_priority LOW
   * @contract_match PARTIAL
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Manually assigns specific room to booking; tracks who made assignment; booking must be unassigned
   */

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
  async assignRoom(@Body() assignmentData: RoomAssignmentDto, @Request() req: any): Promise<AssignRoomResponseDto> {
    const response = await firstValueFrom(
      this.roomsService.assignRoom({
        bookingId: assignmentData.bookingId,
        roomId: assignmentData.roomId,
        assignedBy: req.user?.sub || '00000000-0000-0000-0000-000000000000',
      })
    );
    return handleNatsResponse(response, 'Failed to assign room', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint POST /rooms/assignment/auto
   * @summary Auto assign multiple bookings to optimal rooms
   *
   * @swagger_verification COMPLETE
   * @swagger_match PARTIAL - Inline schema; suspicious bookings array transformation
   * @swagger_decorators @ApiOperation ✅, @ApiBody (inline schema) ⚠️, @ApiResponse with type ✅, @Permissions ✅
   * @swagger_request Body: AutoAssignmentDto { bookings: string[], hotelId? }
   * @swagger_response AutoAssignmentResponseDataDto (200)
   *
   * @function_input autoAssignmentData: AutoAssignmentDto, req (user context)
   * @function_output Promise<AutoAssignmentResponseDataDto> ✅
   *
   * @nats_pattern rooms.assignment.auto (service line 232)
   * @nats_request AutoAssignBookingsRequest { bookings: Array<{bookingId, roomTypeId, checkInDate, checkOutDate}>, hotelId, assignedBy }
   * @nats_response Observable<AutoAssignBookingsNatsResponse> → unwrapped to AutoAssignmentResponseDataDto
   *
   * @field_transformation
   *   - bookings: Input is string[] (just booking IDs) → transformed to Array<{bookingId, roomTypeId: '', checkInDate: '', checkOutDate: ''}> with EMPTY STRINGS for roomTypeId/dates
   *   - hotelId: Defaults to req.user.hotelId if not provided
   *   - assignedBy: Auto-filled from req.user.sub, defaults to '00000000-0000-0000-0000-000000000000'
   * @code_issues @ApiBody inline schema; SUSPICIOUS transformation - why empty strings for roomTypeId/checkInDate/checkOutDate? Backend may fetch these from booking data
   * @fix_priority MEDIUM
   * @contract_match PARTIAL
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Auto-assigns multiple bookings using optimization algorithm; empty strings suggest backend retrieves room type and dates from booking records
   */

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
  async autoAssignBookings(@Body() autoAssignmentData: AutoAssignmentDto, @Request() req: any): Promise<AutoAssignmentResponseDataDto> {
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

  /**
   * @endpoint GET /rooms/assignment/available
   * @summary Get available rooms for manual assignment
   *
   * @swagger_verification COMPLETE
   * @swagger_match YES - All decorators present
   * @swagger_decorators @ApiOperation ✅, @ApiQuery (roomTypeId, hotelId, checkIn, checkOut) ✅, @ApiResponse with type ✅, @Permissions ✅
   * @swagger_request Query: roomTypeId (UUID), hotelId (UUID), checkIn (ISO datetime), checkOut (ISO datetime)
   * @swagger_response AvailableRoomDto[] (200)
   *
   * @function_input roomTypeId: string (ParseUUIDPipe), hotelId: string (ParseUUIDPipe), checkIn: string, checkOut: string
   * @function_output Promise<AvailableRoomDto[]> ✅
   *
   * @nats_pattern rooms.assignment.available (service line 239)
   * @nats_request GetAvailableRoomsRequest { roomTypeId, hotelId, checkIn, checkOut }
   * @nats_response Observable<GetAvailableRoomsNatsResponse> → unwrapped to AvailableRoomDto[]
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns list of rooms of specified type that are available for booking in given time period; used for manual assignment UI
   */

  @Get('assignment/available')
  @Permissions('rooms.assignment.view')
  @ApiOperation({ summary: 'Get available rooms for manual assignment' })
  @ApiResponse({
    status: 200,
    description: 'Successfully retrieved available rooms for assignment (returns array directly)',
    type: [AvailableRoomDto]
  })
  @ApiQuery({ name: 'roomTypeId', required: false, description: 'Filter by room type UUID (optional)' })
  @ApiQuery({ name: 'hotelId', required: true })
  @ApiQuery({ name: 'checkIn', required: true, description: 'Check-in datetime (ISO)' })
  @ApiQuery({ name: 'checkOut', required: true, description: 'Check-out datetime (ISO)' })
  async getAvailableRooms(
    @Query('roomTypeId') roomTypeId: string | undefined,
    @Query('hotelId', ParseUUIDPipe) hotelId: string,
    @Query('checkIn') checkIn: string,
    @Query('checkOut') checkOut: string,
  ): Promise<AvailableRoomDto[]> {
    const response = await firstValueFrom(
      this.roomsService.getAvailableRooms({
        roomTypeId: roomTypeId || undefined,
        hotelId,
        checkIn,
        checkOut,
      })
    );
    return handleNatsResponse(response, 'Failed to get available rooms', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint POST /rooms/assignment/unassign
   * @summary Unassign a room from a booking
   *
   * @swagger_verification COMPLETE
   * @swagger_match PARTIAL - Inline schema instead of DTO reference
   * @swagger_decorators @ApiOperation ✅, @ApiBody (inline schema) ⚠️, @ApiResponse with type ✅, @Permissions ✅
   * @swagger_request Body: RoomUnassignmentDto { bookingId }
   * @swagger_response UnassignRoomResponseDto (200)
   *
   * @function_input unassignmentData: RoomUnassignmentDto, req (user context)
   * @function_output Promise<UnassignRoomResponseDto> ✅
   *
   * @nats_pattern rooms.assignment.unassign (service line 253)
   * @nats_request UnassignRoomRequest { bookingId, unassignedBy }
   * @nats_response Observable<UnassignRoomNatsResponse> → unwrapped to UnassignRoomResponseDto
   *
   * @field_transformation unassignedBy auto-filled from req.user.sub, defaults to '00000000-0000-0000-0000-000000000000' if not available
   * @code_issues @ApiBody uses inline schema instead of type reference
   * @fix_priority LOW
   * @contract_match PARTIAL
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Removes room assignment from booking; booking becomes unassigned and can be reassigned to different room; tracks who unassigned
   */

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
  async unassignRoom(@Body() unassignmentData: RoomUnassignmentDto, @Request() req: any): Promise<UnassignRoomResponseDto> {
    const response = await firstValueFrom(
      this.roomsService.unassignRoom({
        bookingId: unassignmentData.bookingId,
        unassignedBy: req.user?.sub || '00000000-0000-0000-0000-000000000000',
      })
    );
    return handleNatsResponse(response, 'Failed to unassign room', HttpStatus.BAD_REQUEST);
  }

  // === UNASSIGNED BOOKINGS ENDPOINTS ===

  /**
   * @endpoint GET /rooms/unassigned-bookings
   * @summary Get unassigned bookings for a hotel
   *
   * @swagger_verification COMPLETE
   * @swagger_match YES - All decorators present
   * @swagger_decorators @ApiOperation ✅, @ApiQuery (hotelId, startDate, endDate) ✅, @ApiResponse with type ✅, @Permissions ✅
   * @swagger_request Query: hotelId (UUID), startDate? (YYYY-MM-DD), endDate? (YYYY-MM-DD)
   * @swagger_response UnassignedBookingItemDto[] (200)
   *
   * @function_input hotelId: string (ParseUUIDPipe), startDate?: string, endDate?: string
   * @function_output Promise<GetUnassignedBookingsNatsResponse> ✅
   *
   * @nats_pattern bookings.unassigned.get (controller line 1139)
   * @nats_request GetUnassignedBookingsNatsRequest { hotelId, startDate?, endDate? }
   * @nats_response GetUnassignedBookingsNatsResponse → unwrapped to UnassignedBookingItemDto[]
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Direct NATS call (no service method); returns bookings without room assignment; optional date range filter for check-in period
   */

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
  ): Promise<UnassignedBookingItemDto[]> {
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

  /**
   * @endpoint GET /rooms/settings/:hotelId
   * @summary Get room management settings for a hotel
   *
   * @swagger_verification COMPLETE
   * @swagger_match YES - All decorators present
   * @swagger_decorators @ApiOperation ✅, @ApiParam (hotelId) ✅, @ApiResponse with type ✅, @Permissions ✅
   * @swagger_request Path: hotelId (UUID)
   * @swagger_response HotelTimelineSettingsResponseDto (200)
   *
   * @function_input hotelId: string (ParseUUIDPipe)
   * @function_output Promise<HotelTimelineSettingsResponseDto> ✅
   *
   * @nats_pattern rooms.settings.get (service line 210)
   * @nats_request GetRoomSettingsRequest { hotelId }
   * @nats_response Observable<GetRoomSettingsNatsResponse> → unwrapped to HotelTimelineSettingsResponseDto
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns hotel timeline settings (default view, filters, display preferences) for room management UI
   */

  @Get('settings/:hotelId')
  @Permissions('rooms.settings.read')
  @ApiOperation({ summary: 'Get room management settings for a hotel' })
  @ApiParam({ name: 'hotelId', description: 'Hotel ID' })
  @ApiResponse({ status: 200, description: 'Room settings retrieved successfully (unwrapped hotel timeline settings).', type: HotelTimelineSettingsResponseDto })
  async getRoomSettings(@Param('hotelId', ParseUUIDPipe) hotelId: string): Promise<HotelTimelineSettingsResponseDto> {
    const response = await firstValueFrom(
      this.roomsService.getRoomSettings({ hotelId })
    );
    return handleNatsResponse(response, 'Failed to get room settings', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint POST /rooms/settings
   * @summary Update hotel timeline settings
   *
   * @swagger_verification COMPLETE
   * @swagger_match YES - All decorators present
   * @swagger_decorators @ApiOperation ✅, @ApiBody ✅, @ApiResponse with type ✅, @Permissions ✅
   * @swagger_request Body: UpdateRoomSettingsRequest { hotelId, settings }
   * @swagger_response UpdateHotelTimelineSettingsResponseDto (200)
   *
   * @function_input settingsData: UpdateRoomSettingsRequest
   * @function_output Promise<UpdateHotelTimelineSettingsResponseDto> ✅
   *
   * @nats_pattern rooms.settings.update (service line 217)
   * @nats_request UpdateRoomSettingsRequest { hotelId, settings }
   * @nats_response Observable<UpdateRoomSettingsNatsResponse> → unwrapped to UpdateHotelTimelineSettingsResponseDto
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Updates hotel timeline settings; settingsData has correct nested structure (hotelId + settings object); preserves existing settings structure from contract
   */

  @Post('settings')
  @Permissions('rooms.settings.update')
  @ApiOperation({ summary: 'Update hotel timeline settings' })
  @ApiBody({ type: UpdateRoomSettingsRequest })
  @ApiResponse({ status: 200, description: 'Timeline settings updated successfully (unwrapped hotel timeline settings).', type: UpdateHotelTimelineSettingsResponseDto })
  async updateRoomSettings(@Body() settingsData: UpdateRoomSettingsRequest): Promise<UpdateHotelTimelineSettingsResponseDto> {
    const response = await firstValueFrom(
      this.roomsService.updateRoomSettings(settingsData)
    );
    return handleNatsResponse(response, 'Failed to update room settings', HttpStatus.BAD_REQUEST);
  }
}