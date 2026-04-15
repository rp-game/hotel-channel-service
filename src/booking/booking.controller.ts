import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Put,
  Delete,
  Query,
  UseGuards,
  Req,
  Patch,
  HttpStatus,
  BadRequestException,
  HttpException,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { BookingService, Booking, BookingConflict } from './booking.service';
import {
  CreateBookingRequest,
  CreateBookingResponse,
  CreateBookingNatsResponse,
  GetCalendarDataRequest,
  GetCalendarDataResponse,
  GetBookingByIdRequest,
  GetBookingByIdResponse,
  UpdateBookingRequest,
  UpdateBookingDto,
  UpdateBookingResponse,
  MoveBookingRequest,
  MoveBookingResponse,
  SmartSearchRequest,
  SmartSearchResponseDto,
  PendingCheckinsListData,
  PendingCheckinBooking,
  BookingResponseDto,
  BookingListResponseDto,
  CheckOutBookingNatsResponse,
  CheckOutBookingNatsRequest,
  CheckInBookingData,
  CheckInBookingNatsRequest,
  CheckInBookingDto,
  RoomAssignmentHistoryData,
  GetRoomAssignmentHistoryNatsRequest,
  RoomAssignmentData,
  ReassignRoomNatsRequest,
  AddServiceResponseData,
  AddServiceNatsRequest,
  AddPaymentResponseData,
  AddPaymentNatsRequest,
} from '@hotel/contracts/booking';
import { PricingService } from '../pricing/pricing.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApiTags, ApiOperation, ApiQuery, ApiBody, ApiResponse, ApiParam } from '@nestjs/swagger';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource } from '../casbin/interfaces/casbin.constants';
import { CasbinAction } from '../casbin/interfaces/casbin.constants';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { firstValueFrom } from 'rxjs';
import { GetBookingStatsQueryDto, BookingStatsResponseDto } from './dto/booking-stats.dto';
import {
  FindBookingsQueryDto,
  PendingCheckinsQueryDto,
  BookingConflictsQueryDto,
  CalendarDataQueryDto,
  BookingByIdQueryDto,
  RoomAssignmentHistoryQueryDto,
  RecentActivitiesQueryDto,
  CancelBookingQueryDto,
  GuestEmailQueryDto,
} from './dto/booking-query.dto';
import {
  CreateBookingDto,
  AddServiceDto,
  AddPaymentDto,
  RoomReassignDto,
  BookingMoveDto,
  SmartSearchDto,
} from './dto/booking-request.dto';
import { CheckOutBookingDto } from '@hotel/contracts/booking';
import {
  BookingConflictsResponseDto,
  CalendarDataResponseDto,
  BookingOperationResponseDto,
  BookingDto,
} from './dto/booking-response.dto';
import { BookingWindowResponseDto } from '@hotel/contracts/booking';

// Import all response DTOs for proper ApiResponse types
import * as BookingResponseTypes from './dto/booking-response.dto';

@ApiTags('bookings')
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('bookings')
export class BookingController {
  constructor(
    private readonly bookingService: BookingService,
    private readonly pricingService: PricingService,
  ) {}

  /**
   * @endpoint POST /bookings
   * @summary Create a new booking
   *
   * @swagger_request CreateBookingDto
   * @swagger_response CreateBookingResponseDto (201)
   *
   * @function_input bookingData: CreateBookingDto (from @Body), req: any
   * @function_output Promise<CreateBookingResponse>
   *
   * @nats_pattern booking.create
   * @nats_request CreateBookingDto
   * @nats_response NatsResponse<CreateBookingResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-05
   */
  @Post()
  @ApiOperation({ summary: 'Create a new booking' })
  @ApiBody({
    type: CreateBookingDto,
    description: 'Booking creation data with guest info and booking details',
  })
  @ApiResponse({
    status: 201,
    description: 'Booking created successfully',
    type: BookingResponseTypes.CreateBookingResponseDto,
  })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.CREATE)
  async createBooking(@Body() bookingData: CreateBookingDto, @Req() req: any): Promise<CreateBookingResponse> {
    // Auto-inject tenantId from token if not provided
    if (!bookingData.tenantId && req.user?.tenantId) {
      bookingData.tenantId = req.user.tenantId;
    }

    if (!bookingData.hotelId && req.user?.hotelId) {
      bookingData.hotelId = req.user.hotelId;
    }

    if (!bookingData.bookingDetails.createdBy && req.user?.id) {
      bookingData.bookingDetails.createdBy = req.user.id;
    }

    // Validate hourly booking requirements
    if (bookingData.bookingDetails.bookingType === 'HOURLY') {
      if (!bookingData.bookingDetails.startTime || !bookingData.bookingDetails.endTime) {
        throw new BadRequestException('Start time and end time are required for hourly bookings');
      }

      const [startHour] = bookingData.bookingDetails.startTime.split(':').map(Number);
      const [endHour] = bookingData.bookingDetails.endTime.split(':').map(Number);

      // Reject if start and end time are the same (0 hours)
      if (endHour === startHour) {
        throw new BadRequestException('End time must be different from start time for hourly bookings');
      }

      // Calculate duration: support both same-day and overnight bookings
      const durationHours = endHour > startHour 
        ? (endHour - startHour)
        : ((24 - startHour) + endHour); // Overnight: e.g., 22:00 to 01:00 = (24-22) + 1 = 3 hours

      if (durationHours < 1) {
        throw new BadRequestException('Hourly bookings must be at least 1 hour');
      }
    }

    // Auto-calculate pricePerUnit for rooms that don't have pricing
    for (const room of bookingData.bookingDetails.rooms) {
      if (room.pricePerUnit == null || room.pricePerUnit === undefined) {
        try {
          // Calculate rate using pricing service
          const calculateRateDto = {
            hotelId: bookingData.hotelId,
            roomTypeId: room.roomTypeId,
            checkIn: bookingData.bookingDetails.checkInDate,
            checkOut: bookingData.bookingDetails.checkOutDate,
            guests: room.adultCount + room.childCount,
            bookingType: bookingData.bookingDetails.bookingType,
            startTime: bookingData.bookingDetails.startTime,
            endTime: bookingData.bookingDetails.endTime,
          };

          const calculatedRate = await this.pricingService.calculateRate(
            bookingData.tenantId,
            calculateRateDto
          );

          // Use calculated rate or fallback to a default base rate
          room.pricePerUnit = calculatedRate?.baseRate || calculatedRate?.totalRate || 100000; // Default 100k VND if pricing fails
        } catch (error) {
          // If pricing calculation fails, use a default rate based on room type
          console.warn(`Failed to calculate price for room type ${room.roomTypeId}:`, error.message);
          room.pricePerUnit = this.getDefaultRateByRoomType(room.roomTypeName);
        }
      }
    }

    // Pass booking data directly to service (type matches contract)
    const response = await firstValueFrom(
      this.bookingService.createBooking(bookingData)
    );
    return handleNatsResponse(response, 'Failed to create booking', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint GET /bookings
   * @summary Get all bookings with filters
   *
   * @swagger_request none
   * @swagger_response BookingListResponseDto (200)
   *
   * @function_input query: FindBookingsQueryDto (from @Query), req: any
   * @function_output Promise<BookingListResponseDto>
   *
   * @nats_pattern booking.find_all
   * @nats_request FindBookingsNatsRequest (with transformations: customerId→guestId, status→uppercase)
   * @nats_response NatsResponse<BookingListResponseDto>
   *
   * @response_dto BookingListResponseDto (consolidated DTO from contracts)
   *   - bookings: BookingSummary[] (array of booking summaries)
   *   - total: number (total count matching filters)
   *   - page: number (current page 1-indexed)
   *   - limit: number (items per page)
   *   - totalPages: number (total number of pages)
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-07
   * @consolidation_status Consolidated with BookingSummary - single source of truth in contracts
   * @notes Field transformations: customerId → guestId, status → uppercase
   */
  @Get()
  @ApiOperation({ summary: 'Get all bookings with filters' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID' })
  @ApiQuery({ name: 'status', required: false, description: 'Booking status filter' })
  @ApiResponse({ status: 200, description: 'Returns list of bookings', type: BookingListResponseDto })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)

  async findBookings(
    @Query() query: FindBookingsQueryDto,
    @Req() req: any,
  ): Promise<BookingListResponseDto> {
    // Auto-inject tenantId from token if not provided
    if (!query.tenantId && req.user?.tenantId) {
      query.tenantId = req.user.tenantId;
    }

    // Auto-inject hotelId from token if not provided
    if (!query.hotelId && req.user?.hotelId) {
      query.hotelId = req.user.hotelId;
    }

    // Map customerId or guestId for booking service
    const serviceParams: any = { ...query };
    // If customerId is provided, map it to guestId
    if (query.customerId && !query.guestId) {
      serviceParams.guestId = query.customerId;
    }
    // Remove customerId as booking service doesn't use it
    delete serviceParams.customerId;

    // Convert status to uppercase if provided (query parameters come as lowercase)
    if (serviceParams.status && typeof serviceParams.status === 'string') {
      serviceParams.status = serviceParams.status.toUpperCase();
    }

    const response = await firstValueFrom(this.bookingService.findBookings(serviceParams));
    return handleNatsResponse(response, 'Failed to find bookings', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /bookings/stats
   * @summary Get booking statistics
   *
   * @swagger_request Query params: tenantId?, hotelId?, period?, startDate?, endDate?
   * @swagger_response BookingStatsResponseDto (200)
   *
   * @function_input query: GetBookingStatsQueryDto (from @Query), req: any
   * @function_output Promise<any> (returns handleNatsResponse result, not explicitly typed)
   *
   * @nats_pattern booking.stats.get
   * @nats_request GetBookingStatsNatsRequest
   * @nats_response NatsResponse<GetBookingStatsNatsResponse>
   *
   * @contract_match NO
   * @mismatch_details CRITICAL: Function return type is Promise<any> instead of specific DTO. Controller @ApiQuery decorators incomplete (only show tenantId, hotelId; missing period, startDate, endDate). OpenAPI spec is correct (auto-generated from DTO).
   * @fix_required Change function signature to: Promise<BookingStatsResponseDto>
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Get('stats')
  @ApiOperation({ summary: 'Get booking statistics' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID' })
  @ApiResponse({ status: 200, description: 'Returns booking statistics', type: BookingStatsResponseDto })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)

  async getBookingStats(@Query() query: GetBookingStatsQueryDto, @Req() req: any) {
    // Auto-inject tenantId from token if not provided
    if (!query.tenantId && req.user?.tenantId) {
      query.tenantId = req.user.tenantId;
    }

    // Auto-inject hotelId from token if not provided
    if (!query.hotelId && req.user?.hotelId) {
      query.hotelId = req.user.hotelId;
    }

    const response = await firstValueFrom(this.bookingService.getBookingStats(query));
    return handleNatsResponse(response, 'Failed to get booking statistics', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /bookings/stats/summary
   * @summary Get brief booking statistics
   *
   * @swagger_request Query params: tenantId?, hotelId?, period?, startDate?, endDate?
   * @swagger_response BookingStatsResponseDto (200)
   *
   * @function_input query: GetBookingStatsQueryDto (from @Query), req: any
   * @function_output Promise<BookingStatsResponseDto>
   *
   * @nats_pattern booking.stats.get
   * @nats_request GetBookingStatsNatsRequest
   * @nats_response NatsResponse<GetBookingStatsNatsResponse>
   *
   * @contract_match PARTIAL
   * @mismatch_details Controller @ApiQuery decorators incomplete (only show tenantId, hotelId; missing period, startDate, endDate). OpenAPI spec is correct (auto-generated from DTO).
   * @fix_required Add @ApiQuery decorators for period, startDate, endDate
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Get('analytics/booking-window')
  @ApiOperation({ summary: 'Get booking window analytics — advance booking days distribution by source' })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiQuery({ name: 'startDate', required: false, description: 'YYYY-MM-DD' })
  @ApiQuery({ name: 'endDate', required: false, description: 'YYYY-MM-DD' })
  @ApiResponse({ status: 200, description: 'Booking window buckets with source breakdown', type: BookingWindowResponseDto })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async getBookingWindowAnalytics(
    @Query('hotelId') hotelId: string,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Req() req: any,
  ) {
    const tenantId = req.user?.tenantId;
    const resolvedHotelId = hotelId || req.user?.hotelId;
    const response = await firstValueFrom(
      this.bookingService.getBookingWindowAnalytics({ tenantId, hotelId: resolvedHotelId, startDate, endDate }),
    );
    return handleNatsResponse(response, 'Failed to get booking window analytics', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('stats/summary')
  @ApiOperation({ summary: 'Get brief booking statistics' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID' })
  @ApiResponse({ status: 200, description: 'Returns brief booking statistics', type: BookingStatsResponseDto })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)

  async getBookingStatsShort(
    @Query() query: GetBookingStatsQueryDto,
    @Req() req: any,
  ): Promise<BookingStatsResponseDto> {
    // Auto-inject tenantId from token if not provided
    if (!query.tenantId && req.user?.tenantId) {
      query.tenantId = req.user.tenantId;
    }

    // Auto-inject hotelId from token if not provided
    if (!query.hotelId && req.user?.hotelId) {
      query.hotelId = req.user.hotelId;
    }

    const response = await firstValueFrom(this.bookingService.getBookingStats(query));
    return handleNatsResponse(response, 'Failed to get booking statistics', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /bookings/pending-checkins
   * @summary Get pending check-ins
   *
   * @swagger_request Query params: tenantId?, hotelId?, date?, page?, limit?
   * @swagger_response PendingCheckinsResponseDto (200)
   *
   * @function_input query: PendingCheckinsQueryDto (from @Query), req: any
   * @function_output Promise<PendingCheckinsResponseDto>
   *
   * @nats_pattern booking.checkins.pending
   * @nats_request GetPendingCheckinsNatsRequest
   * @nats_response NatsResponse<GetPendingCheckinsNatsResponse>
   *
   * @contract_match PARTIAL
   * @mismatch_details Controller @ApiQuery decorators incomplete (only show tenantId, hotelId; missing date, page, limit). Controller uses 'as any' cast at line 378.
   * @fix_required Add @ApiQuery decorators for date, page, limit; Remove 'as any' cast
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Get('pending-checkins')
  @ApiOperation({ summary: 'Get pending check-ins' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID' })
  @ApiResponse({ status: 200, description: 'Returns pending check-ins', type: PendingCheckinsListData })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)

  async getPendingCheckins(
    @Query() query: PendingCheckinsQueryDto,
    @Req() req: any,
  ): Promise<PendingCheckinsListData> {
    // Auto-inject tenantId from token if not provided
    if (!query.tenantId && req.user?.tenantId) {
      query.tenantId = req.user.tenantId;
    }

    // Auto-inject hotelId from token if not provided
    if (!query.hotelId && req.user?.hotelId) {
      query.hotelId = req.user.hotelId;
    }

    const response = await firstValueFrom(this.bookingService.getPendingCheckIns(query));
    return handleNatsResponse(response, 'Failed to get pending check-ins', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  // Moved to ConflictsController - see /bookings/conflicts endpoints

  /**
   * @endpoint GET /bookings/calendar-data
   * @summary Get booking calendar data
   *
   * @swagger_request Query params: startDate (required), endDate (required), tenantId?, hotelId?, roomTypeId?, roomId?, status?
   * @swagger_response CalendarDataResponseDto (200)
   *
   * @function_input query: CalendarDataQueryDto (from @Query), req: any
   * @function_output Promise<CalendarDataResponseDto>
   *
   * @nats_pattern booking.calendar.get
   * @nats_request GetCalendarDataRequest
   * @nats_response GetCalendarDataNatsResponse
   *
   * @contract_match PARTIAL
   * @mismatch_details Controller has no @ApiQuery decorators. OpenAPI spec is correct (auto-generated from DTO with 7 params).
   * @fix_required Add @ApiQuery decorators for all 7 parameters
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Get('calendar-data')
  @ApiOperation({ summary: 'Get booking calendar data' })
  @ApiResponse({
    status: 200,
    description: 'Calendar booking data',
    type: CalendarDataResponseDto,
  })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async getCalendarData(
    @Query() query: CalendarDataQueryDto,
    @Req() req: any,
  ): Promise<CalendarDataResponseDto> {
    const tenantId = query.tenantId || req.user?.tenantId;
    const hotelId = query.hotelId || req.user?.hotelId;
    const response = await firstValueFrom(this.bookingService.getCalendarData({ ...query, tenantId, hotelId }));
    return handleNatsResponse(response, 'Failed to get calendar data', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /bookings/guest-email
   * @summary Get guest email by booking details
   *
   * @swagger_request Query params: tenantId?, hotelId?, guestName (required), roomNumber (required), checkInDate (required)
   * @swagger_response GuestEmailResponseDto (200), 404, 400
   *
   * @function_input query: GuestEmailQueryDto (from @Query)
   * @function_output Promise<BookingResponseTypes.GuestEmailResponseDto>
   *
   * @nats_pattern booking.get_by_room_and_guest
   * @nats_request { tenantId, hotelId, roomNumber, guestName, checkInDate }
   * @nats_response NatsResponse<any>
   *
   * @contract_match PARTIAL
   * @mismatch_details Service uses NatsResponse<any> instead of strongly typed response. Controller manually constructs response { email, guestName, bookingId } from booking.guests array.
   * @fix_required Change service return type from NatsResponse<any> to NatsResponse<Booking>
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Get('guest-email')
  @ApiOperation({ summary: 'Get guest email by booking details' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID' })
  @ApiQuery({ name: 'guestName', required: true, description: 'Guest name' })
  @ApiQuery({ name: 'roomNumber', required: true, description: 'Room number' })
  @ApiQuery({ name: 'checkInDate', required: true, description: 'Check-in date' })
  @ApiResponse({
    status: 200,
    description: 'Guest email retrieved successfully',
    type: BookingResponseTypes.GuestEmailResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Guest or booking not found' })
  @ApiResponse({ status: 400, description: 'Bad request - missing required parameters' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  @UsePipes(new ValidationPipe({
    whitelist: false,
    forbidNonWhitelisted: false,
    transform: true,
  }))
  async getGuestEmail(
    @Query() query: GuestEmailQueryDto,
  ): Promise<BookingResponseTypes.GuestEmailResponseDto> {
    const response = await firstValueFrom(
      this.bookingService.findBookingByRoomAndGuest({
        tenantId: query.tenantId || '',
        hotelId: query.hotelId || '',
        roomNumber: query.roomNumber || '',
        guestName: query.guestName || '',
        checkInDate: query.checkInDate || '',
      }),
    );

    const booking: any = handleNatsResponse(response, 'Failed to get booking', HttpStatus.NOT_FOUND);

    // Extract email from the main guest
    const mainGuest = booking.guests?.find(guest => guest.isMainGuest);
    if (!mainGuest || !mainGuest.email) {
      throw new HttpException('Guest email not found', HttpStatus.NOT_FOUND);
    }

    return {
      email: mainGuest.email,
      guestName: mainGuest.fullName,
      bookingId: booking.id,
    };
  }

  /**
   * @endpoint GET /bookings/:id
   * @summary Get booking by ID
   *
   * @swagger_request Path param: id (required); Query params: tenantId?, hotelId?
   * @swagger_response GetBookingByIdResponseDto (200)
   *
   * @function_input id: string (from @Param), query: BookingByIdQueryDto (from @Query), req: any
   * @function_output Promise<BookingResponseTypes.GetBookingByIdResponseDto>
   *
   * @nats_pattern booking.find_one
   * @nats_request GetBookingByIdRequest { bookingId: id, tenantId, hotelId }
   * @nats_response GetBookingByIdNatsResponse (includes notes field)
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Get(':id')
  @ApiOperation({ summary: 'Get booking by ID' })
  @ApiParam({ name: 'id', description: 'Booking ID' })
  @ApiResponse({
    status: 200,
    description: 'Returns booking details',
    type: GetBookingByIdResponse,
  })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async getBookingById(
    @Param('id') id: string,
    @Query() query: BookingByIdQueryDto,
    @Req() req: any,
  ): Promise<GetBookingByIdResponse> {
    // Auto-inject tenantId from token if not provided
    const actualTenantId = query.tenantId || req.user?.tenantId;
    const actualHotelId = query.hotelId || req.user?.hotelId;

    const response = await firstValueFrom(this.bookingService.findBookingById(id, actualTenantId, actualHotelId));
    return handleNatsResponse(response, 'Booking not found', HttpStatus.NOT_FOUND);
  }


  @Get(':id/pricing-breakdown')
  @ApiOperation({ summary: 'Get pricing breakdown for a booking' })
  @ApiParam({ name: 'id', description: 'Booking ID' })
  @ApiResponse({
    status: 200,
    description: 'Returns pricing breakdown details',
    schema: {
      type: 'object',
      properties: {
        bookingId: { type: 'string' },
        roomTypeId: { type: 'string' },
        checkInDate: { type: 'string' },
        checkOutDate: { type: 'string' },
        nights: { type: 'number' },
        breakdown: { type: 'object' },
        finalPrice: { type: 'number' },
        priceValidatedAt: { type: 'string', format: 'date-time' },
        priceValidated: { type: 'boolean' },
      },
    },
  })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async getPricingBreakdown(
    @Param('id') id: string,
    @Req() req: any,
  ): Promise<any> {
    const response = await firstValueFrom(this.bookingService.getPricingBreakdown(id));
    return handleNatsResponse(response, 'Pricing breakdown not found', HttpStatus.NOT_FOUND);
  }

  /**
   * @endpoint PUT /bookings/:id
   * @summary Update booking
   *
   * @swagger_request Path param: id (required); Body: UpdateBookingDto
   * @swagger_response BookingSimpleDto (200)
   *
   * @function_input id: string (from @Param), updateData: UpdateBookingDto (from @Body), req: any
   * @function_output Promise<BookingResponseTypes.BookingSimpleDto>
   *
   * @nats_pattern booking.update
   * @nats_request UpdateBookingRequest { bookingId: id, ...updateData, tenantId, hotelId, updatedBy }
   * @nats_response UpdateBookingNatsResponse
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Status validation ensures only valid enum values (PENDING, CONFIRMED, CHECKED_IN, CHECKED_OUT, COMPLETED, CANCELLED, NO_SHOW). Auto-injects tenantId, hotelId, updatedBy from req.user.
   */
  @Put(':id')
  @ApiOperation({ summary: 'Update booking' })
  @ApiParam({ name: 'id', description: 'Booking ID' })
  @ApiResponse({
    status: 200,
    description: 'Booking updated successfully',
    type: BookingResponseTypes.BookingSimpleDto,
  })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.UPDATE)
  async updateBooking(
    @Param('id') id: string,
    @Body() updateData: UpdateBookingDto = {} as UpdateBookingDto,
    @Req() req: any,
  ): Promise<BookingResponseTypes.BookingSimpleDto> {
    // Auto-inject metadata from token
    if (!updateData.tenantId && req.user?.tenantId) {
      updateData.tenantId = req.user.tenantId;
    }

    if (!updateData.hotelId) {
      updateData.hotelId = req.user?.hotelId || undefined;
    }

    if (!updateData.updatedBy && (req.user?.id || req.user?.sub)) {
      updateData.updatedBy = req.user.id || req.user.sub;
    }


    // Frontend status is already in correct uppercase format for database enum
    const mappedUpdateData: any = { ...updateData };
    console.log('[booking.controller] updateData.notes:', updateData.notes);
    console.log('[booking.controller] mappedUpdateData.notes:', mappedUpdateData.notes);
    if (updateData.status) {
      // Database enum expects: PENDING, CONFIRMED, CHECKED_IN, CHECKED_OUT, COMPLETED, CANCELLED, NO_SHOW
      const validStatuses = ['PENDING', 'CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT', 'COMPLETED', 'CANCELLED', 'NO_SHOW'];
      if (validStatuses.includes(updateData.status)) {
        mappedUpdateData.status = updateData.status; // Keep uppercase
      } else {
        throw new BadRequestException(`Invalid status: ${updateData.status}. Valid values: ${validStatuses.join(', ')}`);
      }
    }

    const response = await firstValueFrom(this.bookingService.updateBooking(id, mappedUpdateData));
    return handleNatsResponse(response, 'Failed to update booking', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint DELETE /bookings/:id
   * @summary Cancel booking
   *
   * @swagger_request Path param: id (required); Query params: tenantId?, hotelId?, reason?, cancelledBy?
   * @swagger_response BookingSimpleDto (200)
   *
   * @function_input id: string (from @Param), query: CancelBookingQueryDto (from @Query), req: any
   * @function_output Promise<BookingResponseTypes.BookingSimpleDto>
   *
   * @nats_pattern booking.update
   * @nats_request UpdateBookingRequest { bookingId: id, tenantId, hotelId, status: 'CANCELLED', updatedBy: cancelledBy || 'system' }
   * @nats_response UpdateBookingNatsResponse
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Cancellation is implemented as an update operation setting status to 'CANCELLED'. Auto-injects tenantId, hotelId, cancelledBy from req.user.
   */
  @Delete(':id')
  @ApiOperation({ summary: 'Cancel booking' })
  @ApiParam({ name: 'id', description: 'Booking ID' })
  @ApiResponse({
    status: 200,
    description: 'Booking cancelled successfully',
    type: BookingResponseTypes.BookingSimpleDto,
  })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.CANCEL)
  async cancelBooking(
    @Param('id') id: string,
    @Query() query: CancelBookingQueryDto,
    @Req() req: any,
  ): Promise<BookingResponseTypes.BookingSimpleDto> {
    // Auto-inject metadata from token
    if (!query.tenantId && req.user?.tenantId) {
      query.tenantId = req.user.tenantId;
    }

    if (!query.hotelId && req.user?.hotelId) {
      query.hotelId = req.user.hotelId;
    }

    const userId = req.user?.sub || req.user?.id;
    if (!query.cancelledBy && userId) {
      query.cancelledBy = userId;
    }

    const response = await firstValueFrom(
      this.bookingService.updateBooking(id, {
        tenantId: query.tenantId!,
        hotelId: query.hotelId!,
        status: 'CANCELLED',
        updatedBy: query.cancelledBy || userId
      }),
    );
    return handleNatsResponse(response, 'Failed to cancel booking', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint POST /bookings/:id/check-in
   * @summary Check in a booking
   *
   * @swagger_request Path param: id (required); Body: CheckInBookingDto
   * @swagger_response No specific DTO (200), 400, 403
   *
   * @function_input id: string (from @Param), checkInData: CheckInBookingDto (from @Body), req: any
   * @function_output Promise<Booking> (generic Booking interface)
   *
   * @nats_pattern booking.check_in
   * @nats_request CheckInBookingNatsRequest { id, ...checkInData, tenantId, hotelId, checkedInBy }
   * @nats_response CheckInBookingNatsResponse
   *
   * @contract_match PARTIAL
   * @mismatch_details OpenAPI doesn't specify response DTO for 200 status. Function return type uses generic Booking interface instead of specific DTO. Controller uses 'as any' casts at lines 717-718.
   * @fix_required Add @ApiResponse type for 200; Change return type to specific DTO; Remove 'as any' casts
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Post(':id/check-in')
  @ApiOperation({ summary: 'Check in a booking' })
  @ApiParam({ name: 'id', description: 'Booking ID' })
  @ApiBody({
    description: 'Check-in data',
    type: CheckInBookingDto,
    examples: {
      example1: {
        summary: 'Full check-in example',
        value: {
          primaryGuest: {
            fullName: 'John Doe',
            email: 'john@example.com',
            phone: '+1234567890',
            nationality: 'US',
            idType: 'PASSPORT',
            idNumber: 'P1234567'
          },
          additionalGuests: [],
          actualCheckInTime: '2025-09-02T14:00:00.000Z',
          keyCardNumbers: '101,102',
          depositAmount: 100,
          notes: 'Early check-in requested'
        }
      }
    }
  })
  @ApiResponse({
    status: 200,
    description: 'Booking checked in successfully',
    type: BookingDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid check-in data or booking not found' })
  @ApiResponse({ status: 403, description: 'Insufficient permissions to check in booking' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.CHECK_IN)
  async checkInBooking(@Param('id') id: string, @Body() checkInData: CheckInBookingDto, @Req() req: any): Promise<CheckInBookingData> {
    // Auto-inject metadata from token
    if (!checkInData.tenantId && req.user?.tenantId) {
      checkInData.tenantId = req.user.tenantId;
    }

    if (!checkInData.hotelId && req.user?.hotelId) {
      checkInData.hotelId = req.user.hotelId;
    }

    if (!checkInData.checkedInBy && req.user?.id) {
      checkInData.checkedInBy = req.user.id;
    }

    // Ensure required fields are present
    if (!checkInData.tenantId || !checkInData.hotelId || !checkInData.checkedInBy) {
      throw new BadRequestException('tenantId, hotelId, and checkedInBy are required');
    }

    const response = await firstValueFrom(this.bookingService.checkInBooking(id, checkInData as Omit<CheckInBookingNatsRequest, 'id'>));
    return handleNatsResponse(response, 'Failed to check in booking', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint POST /bookings/:id/check-out
   * @summary Check out a booking
   *
   * @swagger_request Path param: id (required); Body: CheckOutBookingDto
   * @swagger_response BookingResponseDto (200) - consolidated from contracts
   *
   * @function_input id: string (from @Param), checkOutData: CheckOutBookingDto (from @Body), req: any
   * @function_output Promise<BookingResponseDto> - single source of truth from contracts
   *
   * @nats_pattern booking.check_out
   * @nats_request CheckOutBookingNatsRequest { bookingId: id, ...checkOutData, tenantId, hotelId, checkedOutBy }
   * @nats_response CheckOutBookingNatsResponse (NatsResponse<BookingResponseDto>)
   *
   * @contract_match YES
   * @consolidation_status Consolidated - using BookingResponseDto from contracts as single source of truth
   * @deep_verify yes
   * @verified_date 2026-02-08
   * @updated_date 2026-02-08
   * @recent_improvements Exported BillItemDto and FinalPaymentDto; Added @ApiProperty decorators for proper OpenAPI generation
   * @field_transformation roomInspectionNotes → notes (mapped in controller lines 809-811)
   * @field_types
   *   - finalBillAmount: string | number (from frontend calculation)
   *   - billItems: BillItemDto[] (exported from check-out-booking.dto.ts)
   *   - Each BillItem has: description, quantity, unitPrice, totalPrice, category
   * @frontend_mapping
   *   - Frontend CheckOutInterface uses 'roomInspectionNotes' field
   *   - Maps to backend 'notes' field in CheckOutBookingDto
   *   - Frontend CheckOutInterface generates BillItemDto[] from booking data
   */
  @Post(':id/check-out')
  @ApiOperation({ summary: 'Check out a booking' })
  @ApiParam({ name: 'id', description: 'Booking ID' })
  @ApiBody({ type: CheckOutBookingDto })
  @ApiResponse({
    status: 200,
    description: 'Booking checked out successfully',
    type: BookingResponseDto,
  })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.CHECK_OUT)

  async checkOutBooking(
    @Param('id') id: string,
    @Body() checkOutData: CheckOutBookingDto,
    @Req() req: any
  ): Promise<BookingResponseDto> {
    // Transform REST DTO to NATS request format
    const natsRequest: CheckOutBookingNatsRequest = {
      bookingId: checkOutData.bookingId || id,
      tenantId: checkOutData.tenantId || req.user?.tenantId,
      hotelId: checkOutData.hotelId || req.user?.hotelId,
      checkedOutBy: checkOutData.checkedOutBy || req.user?.id,
      checkedOutByName: req.user?.fullName || req.user?.email,
      actualCheckOutTime: checkOutData.actualCheckOutTime,
      additionalCharges: checkOutData.additionalCharges,
      notes: checkOutData.notes || checkOutData.roomInspectionNotes,
      finalAmount: checkOutData.finalAmount,
      finalBillAmount: checkOutData.finalBillAmount,
      paymentMethod: checkOutData.paymentMethod,
      paymentAmount: checkOutData.paymentAmount,
      corporateAccountId: checkOutData.corporateAccountId,
      billItems: checkOutData.billItems,
    };

    // Validate required fields
    if (!natsRequest.tenantId || !natsRequest.hotelId || !natsRequest.checkedOutBy) {
      throw new BadRequestException('tenantId, hotelId, and checkedOutBy are required');
    }

    // Send to NATS handler with CheckOutBookingNatsRequest
    const response = await firstValueFrom(this.bookingService.checkOutBooking(id, natsRequest));
    return handleNatsResponse(response, 'Failed to check out booking', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint GET /bookings/:id/room-assignment-history
   * @summary Get room assignment history for a booking
   *
   * @swagger_request Path param: id (required); Query params: tenantId?, hotelId?
   * @swagger_response RoomAssignmentHistoryResponseDto (200)
   *
   * @function_input id: string (from @Param), query: RoomAssignmentHistoryQueryDto (from @Query), req: any
   * @function_output Promise<BookingResponseTypes.RoomAssignmentHistoryResponseDto>
   *
   * @nats_pattern booking.room_assignment_history.get
   * @nats_request GetRoomAssignmentHistoryNatsRequest { bookingId: id, tenantId, hotelId }
   * @nats_response GetRoomAssignmentHistoryNatsResponse
   *
   * @contract_match PARTIAL
   * @mismatch_details Controller uses 'as any' casts at lines 856-857.
   * @fix_required Remove 'as any' casts
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Get(':id/room-assignment-history')
  @ApiOperation({ summary: 'Get room assignment history for a booking' })
  @ApiParam({ name: 'id', description: 'Booking ID' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID' })
  @ApiResponse({
    status: 200,
    description: 'Returns room assignment history for the booking',
    type: BookingResponseTypes.RoomAssignmentHistoryResponseDto,
  })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async getRoomAssignmentHistory(
    @Param('id') id: string,
    @Query() query: RoomAssignmentHistoryQueryDto,
    @Req() req: any,
  ): Promise<RoomAssignmentHistoryData> {
    // Auto-inject tenantId from token if not provided
    if (!query.tenantId && req.user?.tenantId) {
      query.tenantId = req.user.tenantId;
    }

    if (!query.hotelId && req.user?.hotelId) {
      query.hotelId = req.user.hotelId;
    }

    // Validate required fields
    if (!query.tenantId || !query.hotelId) {
      throw new BadRequestException('tenantId and hotelId are required');
    }

    const response = await firstValueFrom(this.bookingService.getRoomAssignmentHistory(id, query as Omit<GetRoomAssignmentHistoryNatsRequest, 'bookingId'>));
    return handleNatsResponse(response, 'Failed to get room assignment history', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint POST /bookings/room/reassign
   * @summary Reassign booking to a different room
   *
   * @swagger_request Body: { bookingId, newRoomId, assignedBy, reason?, tenantId?, hotelId? }
   * @swagger_response RoomAssignmentDto (200)
   *
   * @function_input reassignData: RoomReassignDto (from @Body), req: any
   * @function_output Promise<BookingResponseTypes.RoomAssignmentDto>
   *
   * @nats_pattern booking.room.reassign
   * @nats_request ReassignRoomNatsRequest { ...reassignData, tenantId, hotelId, assignedBy }
   * @nats_response ReassignRoomNatsResponse
   *
   * @contract_match PARTIAL
   * @mismatch_details Service uses 'as ReassignRoomNatsRequest' cast at line 404. Controller uses 'as any' casts at lines 917-918.
   * @fix_required Remove unsafe casts; Use proper type narrowing
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Post('room/reassign')
  @ApiOperation({ summary: 'Reassign booking to a different room' })
  @ApiResponse({ status: 200, description: 'Room reassigned successfully', type: BookingResponseTypes.RoomAssignmentDto })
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
        hotelId: { type: 'string', format: 'uuid' },
      },
    },
  })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.UPDATE)
  async reassignRoom(@Body() reassignData: RoomReassignDto, @Req() req: any): Promise<RoomAssignmentData> {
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

    // Validate required fields
    if (!reassignData.tenantId || !reassignData.hotelId || !reassignData.assignedBy) {
      throw new BadRequestException('tenantId, hotelId, and assignedBy are required');
    }

    const response = await firstValueFrom(this.bookingService.reassignRoom(reassignData as Omit<ReassignRoomNatsRequest, 'tenantId' | 'hotelId'>));
    return handleNatsResponse(response, 'Failed to reassign room', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint POST /bookings/:id/services
   * @summary Add service to booking
   *
   * @swagger_request Path param: id (required); Body: Service data
   * @swagger_response BookingSimpleDto (200)
   *
   * @function_input id: string (from @Param), serviceData: AddServiceDto (from @Body), req: any
   * @function_output Promise<Booking>
   *
   * @nats_pattern booking.add_service
   * @nats_request AddServiceNatsRequest { bookingId: id, ...serviceData, tenantId, hotelId, addedBy }
   * @nats_response AddServiceNatsResponse
   *
   * @contract_match PARTIAL
   * @mismatch_details Function return type Promise<Booking> doesn't match Swagger BookingSimpleDto. Controller uses 'as any' casts at lines 965-966. Response unwrapping: returns result?.booking || result.
   * @fix_required Change return type from Promise<Booking> to Promise<BookingSimpleDto>; Remove 'as any' casts
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Post(':id/services')
  @ApiOperation({ summary: 'Add service to booking' })
  @ApiParam({ name: 'id', description: 'Booking ID' })
  @ApiBody({ description: 'Service data', type: AddServiceDto })
  @ApiResponse({ status: 200, description: 'Service added to booking successfully', type: BookingResponseTypes.BookingSimpleDto })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.UPDATE)
  async addBookingService(@Param('id') id: string, @Body() serviceData: AddServiceDto, @Req() req: any): Promise<AddServiceResponseData['booking']> {
    // Auto-inject metadata from token
    if (!serviceData.tenantId && req.user?.tenantId) {
      serviceData.tenantId = req.user.tenantId;
    }

    if (!serviceData.hotelId && req.user?.hotelId) {
      serviceData.hotelId = req.user.hotelId;
    }

    if (!serviceData.addedBy && req.user?.id) {
      serviceData.addedBy = req.user.id;
    }

    // Validate required fields
    if (!serviceData.tenantId || !serviceData.hotelId || !serviceData.addedBy) {
      throw new BadRequestException('tenantId, hotelId, and addedBy are required');
    }

    const response = await firstValueFrom(this.bookingService.addService(id, serviceData as Omit<AddServiceNatsRequest, 'bookingId'>));
    const result = handleNatsResponse(response, 'Failed to add booking service', HttpStatus.BAD_REQUEST);
    return result.booking;
  }

  /**
   * @endpoint POST /bookings/:id/payments
   * @summary Add payment to booking
   *
   * @swagger_request Path param: id (required); Body: Payment data
   * @swagger_response BookingSimpleDto (200)
   *
   * @function_input id: string (from @Param), paymentData: AddPaymentDto (from @Body), req: any
   * @function_output Promise<Booking>
   *
   * @nats_pattern booking.add_payment
   * @nats_request AddPaymentNatsRequest { bookingId: id, ...paymentData, tenantId, hotelId, addedBy }
   * @nats_response AddPaymentNatsResponse
   *
   * @contract_match PARTIAL
   * @mismatch_details Function return type Promise<Booking> doesn't match Swagger BookingSimpleDto. Controller uses 'as any' casts at lines 1014-1015. Response unwrapping: returns result?.booking || result.
   * @fix_required Change return type from Promise<Booking> to Promise<BookingSimpleDto>; Remove 'as any' casts
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Post(':id/payments')
  @ApiOperation({ summary: 'Add payment to booking' })
  @ApiParam({ name: 'id', description: 'Booking ID' })
  @ApiBody({ description: 'Payment data' })
  @ApiResponse({ status: 200, description: 'Payment added to booking successfully', type: BookingResponseTypes.BookingSimpleDto })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.UPDATE)
  async addBookingPayment(@Param('id') id: string, @Body() paymentData: AddPaymentDto, @Req() req: any): Promise<AddPaymentResponseData['booking']> {
    // Auto-inject metadata from token
    if (!paymentData.tenantId && req.user?.tenantId) {
      paymentData.tenantId = req.user.tenantId;
    }

    if (!paymentData.hotelId && req.user?.hotelId) {
      paymentData.hotelId = req.user.hotelId;
    }

    if (!paymentData.addedBy && req.user?.id) {
      paymentData.addedBy = req.user.id;
    }

    // Auto-inject payer name from JWT
    if (!paymentData.payerName) {
      paymentData.payerName = req.user?.fullName || req.user?.email;
    }

    // Validate required fields
    if (!paymentData.tenantId || !paymentData.hotelId || !paymentData.addedBy) {
      throw new BadRequestException('tenantId, hotelId, and addedBy are required');
    }

    const response = await firstValueFrom(this.bookingService.addPayment(id, paymentData as Omit<AddPaymentNatsRequest, 'bookingId'>));
    const result = handleNatsResponse(response, 'Failed to add booking payment', HttpStatus.BAD_REQUEST);
    return result.booking;
  }

  /**
   * @endpoint GET /bookings/recent-activities
   * @summary Get recent booking activities
   *
   * @swagger_request Query params: tenantId?, hotelId?, limit?
   * @swagger_response RecentActivitiesResponseDto (200)
   *
   * @function_input query: RecentActivitiesQueryDto (from @Query), req: any
   * @function_output Promise<BookingResponseTypes.RecentActivitiesResponseDto>
   *
   * @nats_pattern booking.recent_activities
   * @nats_request { tenantId, hotelId, limit: parseInt(limit) || 10 }
   * @nats_response NatsResponse<{ activities: BookingTimeline[], total: number }>
   *
   * @contract_match PARTIAL
   * @mismatch_details Service uses inline type definition instead of contract types. Default limit: 10.
   * @fix_required Create proper contract type for GetRecentActivitiesNatsRequest/Response
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Get('recent-activities')
  @ApiOperation({ summary: 'Get recent booking activities' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID' })
  @ApiQuery({ name: 'limit', required: false, description: 'Number of activities to return (default: 10)' })
  @ApiResponse({
    status: 200,
    description: 'Returns recent booking activities',
    type: BookingResponseTypes.RecentActivitiesResponseDto,
  })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async getRecentActivities(@Query() query: RecentActivitiesQueryDto, @Req() req: any): Promise<BookingResponseTypes.RecentActivitiesResponseDto> {
    // Auto-inject tenant info from token if not provided
    const tenantId = query.tenantId || req.user?.tenantId;
    const hotelId = query.hotelId || req.user?.hotelId;
    const limit = query.limit ? parseInt(query.limit.toString(), 10) : 10;

    const response = await firstValueFrom(this.bookingService.getRecentActivities({ tenantId, hotelId, limit }));
    return handleNatsResponse(response, 'Failed to get recent activities', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  // Advanced Booking Features

  /**
   * @endpoint PATCH /bookings/:id/move
   * @summary Move booking to different dates or room
   *
   * @swagger_request Path param: id (required); Body: BookingMoveDto with @ApiPropertyOptional
   * @swagger_response MoveBookingResponseDto (200)
   *
   * @function_input id: string (from @Param), moveData: BookingMoveDto (from @Body), req: any
   * @function_output Promise<MoveBookingResponse>
   *
   * @nats_pattern booking.move
   * @nats_request MoveBookingRequest { id, tenantId, hotelId, checkInDate, checkOutDate, roomId?, transferReason?, movedBy }
   * @nats_response NatsResponse<MoveBookingResponse>
   *
   * @contract_match PARTIAL
   * @mismatch_details Service manually maps field names (newCheckInDate→checkInDate, newCheckOutDate→checkOutDate, newRoomId→roomId, reason→transferReason, updatedBy→movedBy). Uses unsafe cast at booking.service.ts.
   * @fix_required Service layer field mapping should be replaced with proper DTO mapping utility to eliminate unsafe cast
   * @deep_verify yes
   * @verified_date 2026-02-08
   */
  @Patch(':id/move')
  @ApiOperation({
    summary: 'Move booking to different dates or room',
    description: 'Move a booking to different dates and/or room. At least one of newCheckInDate, newCheckOutDate, or newRoomId must be provided.',
  })
  @ApiParam({ name: 'id', description: 'Booking ID (UUID)', example: 'booking-uuid' })
  @ApiBody({
    type: BookingMoveDto,
    description: 'Move booking data containing new dates and/or room information',
    required: true,
  })
  @ApiResponse({
    status: 200,
    description: 'Booking moved successfully',
    type: BookingResponseTypes.MoveBookingResponseDto,
    examples: {
      success: {
        summary: 'Successful move response',
        value: {
          id: 'booking-uuid',
          bookingCode: 'BK-2025-001',
          status: 'CONFIRMED',
          checkInDate: '2025-09-01',
          checkOutDate: '2025-09-05',
          guestName: 'John Doe',
          totalAmount: 1500,
          rooms: [
            {
              roomId: 'room-uuid',
              roomNumber: '301',
              roomTypeId: 'roomtype-uuid',
              roomTypeName: 'Deluxe Room',
              checkInDate: '2025-09-01',
              checkOutDate: '2025-09-05',
              pricePerNight: 300,
              totalPrice: 1500,
            },
          ],
          numberOfNights: 4,
          movedAt: '2026-02-08T10:30:00Z',
          movedBy: 'user-uuid',
          moveReason: 'Guest requested room upgrade',
        },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - booking conflict or invalid data',
  })
  @ApiResponse({
    status: 404,
    description: 'Booking not found',
  })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.UPDATE)
  async moveBooking(
    @Param('id') id: string,
    @Body() moveData: BookingMoveDto,
    @Req() req: any,
  ): Promise<MoveBookingResponse> {
    if (!moveData.tenantId && req.user?.tenantId) {
      moveData.tenantId = req.user.tenantId;
    }
    if (!moveData.updatedBy && req.user?.id) {
      moveData.updatedBy = req.user.id;
    }
    const hotelId = req.user?.hotelId;
    const response = await firstValueFrom(this.bookingService.moveBooking(id, moveData, hotelId));
    return handleNatsResponse(response, 'Failed to move booking', HttpStatus.BAD_REQUEST);
  }

  // Smart Booking Features

  /**
   * @endpoint POST /bookings/smart-search
   * @summary Smart booking search with AI-powered recommendations
   *
   * ============================================================
   * INTELLIGENT ROOM MATCHING ALGORITHM
   * ============================================================
   * Returns ranked room recommendations with confidence scores based on:
   * - Room Availability: 30% - Is room available for requested dates?
   * - Budget Match: 30% - Does room price fit budget constraints?
   * - Guest Preferences: 25% - Does room match room type/amenities preferences?
   * - Payment Status: 15% - Booking payment status (completed bookings ranked higher)
   *
   * Confidence Score Ranges:
   * - 80-100%: Top Matches - Show in "Top Recommendations" section
   * - 60-79%: Good Matches - Show in "Good Matches" section
   * - <60%: Alternative Options - Show in collapsed "Other Options" section
   *
   * Response Structure:
   * - recommendations: SmartRecommendation[] (top 5 matches with confidence >= 60%)
   * - suggestions?: SmartRecommendation[] (3-5 alternative suggestions with confidence < 60%)
   * - matchScore: number (0-100) - Average confidence of top recommendations
   * - total: number - Total available rooms considered
   * - searchedAt: string - ISO timestamp of search
   *
   * ============================================================
   * REQUEST CONTRACT
   * ============================================================
   * @contract_type SmartSearchRequest (@hotel/contracts/booking)
   * @required_fields tenantId, hotelId, checkInDate, checkOutDate, adultCount
   * @optional_fields childCount, budgetRange, preferences, guestEmail, specialRequests
   *
   * @swagger_request Body: SmartSearchRequest with:
   *   - checkInDate: YYYY-MM-DD
   *   - checkOutDate: YYYY-MM-DD
   *   - adultCount: number
   *   - childCount?: number
   *   - budgetRange?: { min?: number, max?: number }
   *   - preferences?: {
   *       roomTypes?: string[],
   *       amenities?: string[],
   *       floorPreference?: 'LOW' | 'MIDDLE' | 'HIGH' | 'ANY',
   *       accessibility?: string[]
   *     }
   *
   * ============================================================
   * RESPONSE CONTRACT
   * ============================================================
   * @contract_type SmartSearchResponseDto (@hotel/contracts/booking)
   * @swagger_response SmartSearchResponseDto (200)
   *
   * Response includes:
   * - recommendations: SmartRecommendation[]
   *   - id, roomId, roomNumber, roomType
   *   - confidence: 0-100 (matches filtering logic)
   *   - reasons: string[] (why recommended)
   *   - pricing: { basePrice, dynamicPrice, totalPrice, pricePerNight, discountAmount? }
   *   - availability: { isAvailable, alternativeDates? }
   *   - features: string[], amenities: string[]
   *   - guestMatchScore: 0-10 (preference match)
   *   - upgrade: { isUpgrade, upgradeType?, originalRoomType? }
   *   - promotions: { id, name, description, discount, applicable }[]
   *
   * - suggestions?: SmartRecommendation[] (alternative options)
   * - matchScore: number (average confidence)
   * - total: number (total options)
   * - searchedAt: string (ISO timestamp)
   *
   * ============================================================
   * BACKEND VERIFICATION
   * ============================================================
   * @function_input searchData: SmartSearchRequest (from @Body), req: any
   * @function_output Promise<SmartSearchResponseDto>
   *
   * @nats_pattern booking.search_smart
   * @nats_handler booking-service:BookingController.handleSmartBookingSearch
   * @nats_request SmartSearchRequest { tenantId, hotelId, checkInDate, checkOutDate, adultCount, budgetRange, preferences }
   * @nats_response NatsResponse<SmartSearchResponseDto> (wrapped in success/error response)
   * @response_unwrapped handleNatsResponse extracts data from NatsResponse
   *
   * @contract_match YES ✅ (100% - dedicated contract types)
   * @deep_verify yes ✅
   * @verified_date 2026-02-07
   * @verified_backend_handler services/booking-service/src/modules/booking/booking.controller.ts:handleSmartBookingSearch
   * @verified_contract services/contracts/src/booking/nats/smart-search.nats.ts
   *
   * @notes Dedicated NATS pattern (booking.search_smart) with dedicated contract types.
   * Returns top 5 recommendations (confidence >= 60%) and 3-5 suggestions (confidence < 60% or alternative dates).
   * Alternative date checking enabled for lower-confidence matches.
   */
  @Post('smart-search')
  @ApiOperation({ summary: 'Smart booking search with AI-powered recommendations' })
  @ApiBody({ description: 'Smart search criteria with guest requirements and preferences' })
  @ApiResponse({ status: 200, description: 'Smart booking recommendations ranked by confidence', type: SmartSearchResponseDto })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async smartBookingSearch(@Body() searchData: SmartSearchRequest, @Req() req: any): Promise<SmartSearchResponseDto> {
    if (!searchData.tenantId && req.user?.tenantId) {
      searchData.tenantId = req.user.tenantId;
    }
    if (!searchData.hotelId && req.user?.hotelId) {
      searchData.hotelId = req.user.hotelId;
    }
    const response = await firstValueFrom(this.bookingService.smartBookingSearch(searchData));
    return handleNatsResponse(response, 'Failed to perform smart booking search', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint POST /bookings/smart-create
   * @summary Create smart booking with AI optimization
   *
   * @swagger_request Body: Smart booking data
   * @swagger_response CreateBookingResponseDto (201)
   *
   * @function_input bookingData: CreateBookingDto (from @Body), req: any
   * @function_output Promise<BookingResponseTypes.CreateBookingResponseDto>
   *
   * @nats_pattern booking.create
   * @nats_request CreateBookingRequest { ...bookingData, tenantId, hotelId, createdBy }
   * @nats_response NatsResponse<CreateBookingResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Smart create currently delegates to regular booking.create. AI optimization to be added in future.
   */
  @Post('smart-create')
  @ApiOperation({ summary: 'Create smart booking with AI optimization' })
  @ApiBody({ type: CreateBookingDto, description: 'Smart booking data' })
  @ApiResponse({ status: 201, description: 'Smart booking created successfully', type: BookingResponseTypes.CreateBookingResponseDto })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.CREATE)
  async createSmartBooking(@Body() bookingData: CreateBookingDto, @Req() req: any): Promise<BookingResponseTypes.CreateBookingResponseDto> {
    if (!bookingData.tenantId && req.user?.tenantId) {
      bookingData.tenantId = req.user.tenantId;
    }
    if (!bookingData.hotelId && req.user?.hotelId) {
      bookingData.hotelId = req.user.hotelId;
    }
    if (bookingData.bookingDetails && !bookingData.bookingDetails.createdBy && req.user?.id) {
      bookingData.bookingDetails.createdBy = req.user.id;
    }
    const response = await firstValueFrom(this.bookingService.createSmartBooking(bookingData));
    return handleNatsResponse(response, 'Failed to create smart booking', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint GET /bookings/guests/search
   * @summary Search guests by phone number
   *
   * @swagger_request Query params: tenantId (required), hotelId (required), phone (required)
   * @swagger_response GuestSearchResponseDto (200), 400, 500
   *
   * @function_input tenantId: string, hotelId: string, phone: string (from @Query)
   * @function_output Promise<BookingResponseTypes.GuestSearchResponseDto>
   *
   * @nats_pattern booking.guests.search
   * @nats_request { query: phone, tenantId, hotelId, limit: 10 }
   * @nats_response NatsResponse<{ data: Array<{ id, fullName, email, phone }>, total: number }>
   *
   * @contract_match PARTIAL
   * @mismatch_details Service uses inline type definition instead of contract types. Default limit: 10.
   * @fix_required Create proper contract type for SearchGuestsNatsRequest/Response
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Get('guests/search')
  @ApiOperation({ summary: 'Search guests by phone number' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: true, description: 'Hotel ID' })
  @ApiQuery({ name: 'phone', required: true, description: 'Phone number to search' })
  @ApiResponse({
    status: 200,
    description: 'Guest search results',
    type: BookingResponseTypes.GuestSearchResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Bad request - missing required parameters' })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async searchGuests(
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Query('phone') phone: string,
  ): Promise<BookingResponseTypes.GuestSearchResponseDto> {
    if (!tenantId || !hotelId || !phone) {
      throw new Error('tenantId, hotelId, and phone are required parameters');
    }

    const response = await firstValueFrom(
      this.bookingService.searchGuests({ query: phone, tenantId, hotelId, limit: 10 }),
    );
    const result = handleNatsResponse(response, 'Failed to search guests', HttpStatus.INTERNAL_SERVER_ERROR);
    return result;
  }

  /**
   * Get default rate by room type name as fallback when pricing service fails
   */
  private getDefaultRateByRoomType(roomTypeName: string): number {
    // Default rates in VND based on room type
    const defaultRates: Record<string, number> = {
      'Standard': 120000,
      'Standard Room': 120000,
      'Deluxe': 180000,
      'Deluxe Room': 180000,
      'Suite': 300000,
      'Junior Suite': 250000,
      'Family Room': 220000,
      'Presidential Suite': 500000,
      'Executive': 200000,
      'Economy': 80000,
      'Single': 100000,
      'Double': 120000,
      'Twin': 120000,
      'Triple': 150000,
    };

    // Try exact match first, then partial match, then default
    if (defaultRates[roomTypeName]) {
      return defaultRates[roomTypeName];
    }

    const partialMatch = Object.keys(defaultRates).find(key =>
      roomTypeName.toLowerCase().includes(key.toLowerCase())
    );

    return partialMatch ? defaultRates[partialMatch] : 120000; // Default 120k VND
  }

  /**
   * Transform CreateBookingDto to CreateBookingRequest format
   * Ensures all required fields are properly typed
   */
}
