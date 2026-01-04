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
  UpdateBookingResponse,
  MoveBookingRequest,
  MoveBookingResponse,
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
  UpdateBookingDto,
  CheckInBookingDto,
  CheckOutBookingDto,
  AddServiceDto,
  AddPaymentDto,
  RoomReassignDto,
  BookingMoveDto,
  ConflictResolutionDto,
  SmartSearchDto,
} from './dto/booking-request.dto';
import {
  BookingListResponseDto,
  BookingResponseDto,
  PendingCheckinsResponseDto,
  BookingConflictsResponseDto,
  CalendarDataResponseDto,
  BookingOperationResponseDto,
  BookingDto,
  CheckOutResponseDto,
} from './dto/booking-response.dto';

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

  @Post()
  @ApiOperation({ summary: 'Create a new booking' })
  @ApiBody({
    type: CreateBookingDto,
    description: 'Booking creation data with guest info and booking details',
  })
  @ApiResponse({
    status: 201,
    description: 'Booking created successfully',
    schema: {
      type: 'object',
      properties: {
        bookingId: { type: 'string' },
        bookingCode: { type: 'string' },
        status: { type: 'string' },
        totalAmount: { type: 'number' },
        currency: { type: 'string' },
        roomAssignments: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              roomId: { type: 'string' },
              roomNumber: { type: 'string' },
              roomTypeId: { type: 'string' },
              checkInDate: { type: 'string' },
              checkOutDate: { type: 'string' },
            },
          },
        },
        createdAt: { type: 'string' },
        guest: {
          type: 'object',
          properties: {
            guestId: { type: 'string' },
            firstName: { type: 'string' },
            lastName: { type: 'string' },
            email: { type: 'string' },
          },
        },
      },
    },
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

  @Get()
  @ApiOperation({ summary: 'Find bookings with filters and pagination' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (UUID)', example: '550e8400-e29b-41d4-a716-446655440000' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (UUID)', example: '550e8400-e29b-41d4-a716-446655440001' })
  @ApiQuery({ name: 'status', required: false, description: 'Booking status filter', enum: ['pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled', 'completed'] })
  @ApiQuery({ name: 'source', required: false, description: 'Booking source (WEB, OTA, PHONE, etc.)' })
  @ApiQuery({ name: 'paymentStatus', required: false, description: 'Payment status filter', enum: ['PENDING', 'PARTIAL', 'COMPLETED', 'FAILED', 'CANCELLED', 'REFUNDED'] })
  @ApiQuery({ name: 'guestName', required: false, description: 'Search by guest name (substring match)' })
  @ApiQuery({ name: 'bookingReference', required: false, description: 'Search by booking reference/code' })
  @ApiQuery({ name: 'customerId', required: false, description: 'Filter by customer ID (UUID)' })
  @ApiQuery({ name: 'guestId', required: false, description: 'Filter by guest ID (UUID)' })
  @ApiQuery({ name: 'checkInDate', required: false, description: 'Filter by check-in date (YYYY-MM-DD)', example: '2025-08-27' })
  @ApiQuery({ name: 'checkInDateStart', required: false, description: 'Check-in date range start (YYYY-MM-DD)', example: '2025-08-01' })
  @ApiQuery({ name: 'checkInDateEnd', required: false, description: 'Check-in date range end (YYYY-MM-DD)', example: '2025-08-31' })
  @ApiQuery({ name: 'checkOutDateStart', required: false, description: 'Check-out date range start (YYYY-MM-DD)' })
  @ApiQuery({ name: 'checkOutDateEnd', required: false, description: 'Check-out date range end (YYYY-MM-DD)' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number (1-indexed)', example: 1 })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page (1-100)', example: 10 })
  @ApiQuery({ name: 'sortBy', required: false, description: 'Sort field', enum: ['createdAt', 'checkIn', 'checkOut', 'guestName', 'bookingReference', 'status'], example: 'createdAt' })
  @ApiQuery({ name: 'sortOrder', required: false, description: 'Sort order', enum: ['ASC', 'DESC'], example: 'DESC' })
  @ApiResponse({
    status: 200,
    description: 'Returns filtered bookings with pagination',
    type: BookingListResponseDto,
  })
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

  @Get('stats/summary')
  @ApiOperation({ summary: 'Get booking statistics summary' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID' })
  @ApiQuery({ name: 'startDate', required: false, description: 'Start date for stats' })
  @ApiQuery({ name: 'endDate', required: false, description: 'End date for stats' })
  @ApiResponse({ status: 200, description: 'Returns booking statistics', type: BookingStatsResponseDto })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async getBookingStats(@Query() query: GetBookingStatsQueryDto, @Req() req: any) {
    // Auto-inject tenantId from token if not provided
    if (!query.tenantId && req.user?.tenantId) {
      query.tenantId = req.user.tenantId;
    }

    const response = await firstValueFrom(this.bookingService.getBookingStats(query));
    return handleNatsResponse(response, 'Failed to get booking statistics', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get booking statistics' })
  @ApiResponse({
    status: 200,
    description: 'Returns booking statistics',
    type: BookingStatsResponseDto,
  })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async getBookingStatsShort(
    @Query() query: GetBookingStatsQueryDto,
    @Req() req: any,
  ): Promise<{
    totalBookings: number;
    confirmedBookings: number;
    cancelledBookings: number;
    occupancyRate: number;
    averageStay: number;
    revenue: number;
  }> {
    // Auto-inject tenantId from token if not provided
    if (!query.tenantId && req.user?.tenantId) {
      query.tenantId = req.user.tenantId;
    }

    const response = await firstValueFrom(this.bookingService.getBookingStats(query));
    return handleNatsResponse(response, 'Failed to get booking statistics', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('pending-checkins')
  @ApiOperation({ summary: 'Get bookings pending check-in' })
  @ApiResponse({
    status: 200,
    description: 'Returns bookings pending check-in',
    type: PendingCheckinsResponseDto,
  })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async getPendingCheckins(
    @Query() query: PendingCheckinsQueryDto,
    @Req() req: any,
  ): Promise<{ bookings: Booking[]; total: number; page: number; limit: number }> {
    // Auto-inject tenantId from token if not provided
    if (!query.tenantId && req.user?.tenantId) {
      query.tenantId = req.user.tenantId;
    }

    // Ensure required fields are present for booking service
    if (!query.tenantId) {
      throw new BadRequestException('tenantId is required');
    }
    if (!query.hotelId) {
      throw new BadRequestException('hotelId is required');
    }

    const response = await firstValueFrom(this.bookingService.getPendingCheckIns(query));
    return handleNatsResponse(response, 'Failed to get pending check-ins', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  // Moved to ConflictsController - see /bookings/conflicts endpoints

  @Get('calendar-data')
  @ApiOperation({ summary: 'Get booking calendar data' })
  @ApiResponse({
    status: 200,
    description: 'Calendar booking data',
    schema: {
      type: 'object',
      properties: {
        calendar: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string', format: 'uuid' },
              bookingCode: { type: 'string' },
              guestName: { type: 'string' },
              guestEmail: { type: 'string', format: 'email' },
              roomNumber: { type: 'string' },
              roomType: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  id: { type: 'string', format: 'uuid', nullable: true },
                },
              },
              checkInDate: { type: 'string', format: 'date' },
              checkOutDate: { type: 'string', format: 'date' },
              status: { type: 'string' },
              totalAmount: { type: 'string' },
              adultCount: { type: 'number' },
              childCount: { type: 'number' },
              roomId: { type: 'string', format: 'uuid', nullable: true },
              assignmentStatus: { type: 'string' },
              specialRequests: { type: 'string' },
              source: { type: 'string' },
              createdAt: { type: 'string', format: 'date-time' },
            },
          },
        },
        events: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string', format: 'uuid' },
              bookingCode: { type: 'string' },
              guestName: { type: 'string' },
              guestEmail: { type: 'string', format: 'email' },
              roomNumber: { type: 'string' },
              roomType: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  id: { type: 'string', format: 'uuid', nullable: true },
                },
              },
              checkInDate: { type: 'string', format: 'date' },
              checkOutDate: { type: 'string', format: 'date' },
              status: { type: 'string' },
              adultCount: { type: 'number' },
              childCount: { type: 'number' },
              roomId: { type: 'string', format: 'uuid', nullable: true },
              assignmentStatus: { type: 'string' },
              source: { type: 'string' },
              createdAt: { type: 'string', format: 'date-time' },
            },
          },
        },
        occupancy: {
          type: 'object',
          properties: {
            totalRooms: { type: 'number' },
            occupiedRooms: { type: 'number' },
            occupancyRate: { type: 'number' },
            averageOccupancy: { type: 'number' },
          },
        },
      },
    },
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

  @Get(':id')
  @ApiOperation({ summary: 'Get booking by ID' })
  @ApiParam({ name: 'id', description: 'Booking ID' })
  @ApiResponse({
    status: 200,
    description: 'Returns booking details',
    schema: {
      type: 'object',
      properties: {
        id: { type: 'string', format: 'uuid' },
        bookingCode: { type: 'string' },
        status: { type: 'string' },
        checkInDate: { type: 'string', format: 'date-time' },
        checkOutDate: { type: 'string', format: 'date-time' },
        guestName: { type: 'string' },
        rooms: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              roomId: { type: 'string', format: 'uuid' },
              roomNumber: { type: 'string' },
              roomTypeId: { type: 'string', format: 'uuid' },
              status: { type: 'string' },
              pricePerNight: { type: 'number' },
              totalPrice: { type: 'number' },
            },
          },
        },
        guests: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              guestId: { type: 'string', format: 'uuid' },
              firstName: { type: 'string' },
              lastName: { type: 'string' },
              email: { type: 'string', format: 'email' },
              phoneNumber: { type: 'string' },
              isMainGuest: { type: 'boolean' },
            },
          },
        },
        payments: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              paymentId: { type: 'string', format: 'uuid' },
              amount: { type: 'number' },
              status: { type: 'string' },
              paymentDate: { type: 'string', format: 'date-time' },
              method: { type: 'string' },
            },
          },
        },
      },
    },
  })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async getBookingById(
    @Param('id') id: string,
    @Query() query: BookingByIdQueryDto,
    @Req() req: any,
  ): Promise<Booking> {
    // Auto-inject tenantId from token if not provided
    const actualTenantId = query.tenantId || req.user?.tenantId;
    const actualHotelId = query.hotelId || req.user?.hotelId;

    const response = await firstValueFrom(this.bookingService.findBookingById(id, actualTenantId, actualHotelId));
    return handleNatsResponse(response, 'Booking not found', HttpStatus.NOT_FOUND);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update booking' })
  @ApiParam({ name: 'id', description: 'Booking ID' })
  @ApiResponse({
    status: 200,
    description: 'Booking updated successfully',
    schema: {
      type: 'object',
      properties: {
        id: { type: 'string', format: 'uuid' },
        bookingCode: { type: 'string' },
        status: { type: 'string' },
        checkInDate: { type: 'string', format: 'date-time' },
        checkOutDate: { type: 'string', format: 'date-time' },
        totalAmount: { type: 'number' },
        rooms: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              roomId: { type: 'string', format: 'uuid' },
              roomNumber: { type: 'string' },
              roomTypeId: { type: 'string', format: 'uuid' },
              status: { type: 'string' },
              pricePerNight: { type: 'number' },
              totalPrice: { type: 'number' },
            },
          },
        },
        guests: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              guestId: { type: 'string', format: 'uuid' },
              firstName: { type: 'string' },
              lastName: { type: 'string' },
              email: { type: 'string', format: 'email' },
              phoneNumber: { type: 'string' },
              isMainGuest: { type: 'boolean' },
            },
          },
        },
      },
    },
  })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.UPDATE)
  async updateBooking(
    @Param('id') id: string,
    @Body() updateData: UpdateBookingDto,
    @Req() req: any,
  ): Promise<Booking> {
    // Auto-inject metadata from token
    if (!updateData.tenantId && req.user?.tenantId) {
      updateData.tenantId = req.user.tenantId;
    }

    if (!updateData.updatedBy && req.user?.id) {
      updateData.updatedBy = req.user.id;
    }

    // Frontend status is already in correct uppercase format for database enum
    const mappedUpdateData: any = { ...updateData };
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

  @Delete(':id')
  @ApiOperation({ summary: 'Cancel booking' })
  @ApiParam({ name: 'id', description: 'Booking ID' })
  @ApiResponse({
    status: 200,
    description: 'Booking cancelled successfully',
    type: BookingOperationResponseDto,
  })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.CANCEL)
  async cancelBooking(
    @Param('id') id: string,
    @Query() query: CancelBookingQueryDto,
    @Req() req: any,
  ): Promise<Booking> {
    // Auto-inject metadata from token
    if (!query.tenantId && req.user?.tenantId) {
      query.tenantId = req.user.tenantId;
    }

    if (!query.cancelledBy && req.user?.id) {
      query.cancelledBy = req.user.id;
    }

    const response = await firstValueFrom(
      this.bookingService.updateBooking(id, { status: 'CANCELLED', updatedBy: query.cancelledBy }),
    );
    return handleNatsResponse(response, 'Failed to cancel booking', HttpStatus.BAD_REQUEST);
  }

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
    type: BookingDto
  })
  @ApiResponse({ status: 400, description: 'Invalid check-in data or booking not found' })
  @ApiResponse({ status: 403, description: 'Insufficient permissions to check in booking' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.CHECK_IN)
  async checkInBooking(@Param('id') id: string, @Body() checkInData: CheckInBookingDto, @Req() req: any) {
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

    const response = await firstValueFrom(this.bookingService.checkInBooking(id, checkInData));
    return handleNatsResponse(response, 'Failed to check in booking', HttpStatus.BAD_REQUEST);
  }

  @Post(':id/check-out')
  @ApiOperation({ summary: 'Check out a booking' })
  @ApiParam({ name: 'id', description: 'Booking ID' })
  @ApiBody({ description: 'Check-out data' })
  @ApiResponse({
    status: 200,
    description: 'Booking checked out successfully',
    type: BookingDto
  })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.CHECK_OUT)
  async checkOutBooking(
    @Param('id') id: string,
    @Body() checkOutData: CheckOutBookingDto,
    @Req() req: any
  ) {
    // Auto-inject metadata from token and URL param
    if (!checkOutData.tenantId && req.user?.tenantId) {
      checkOutData.tenantId = req.user.tenantId;
    }

    if (!checkOutData.hotelId && req.user?.hotelId) {
      checkOutData.hotelId = req.user.hotelId;
    }

    if (!checkOutData.bookingId) {
      checkOutData.bookingId = id;
    }

    if (!checkOutData.checkedOutBy && req.user?.id) {
      checkOutData.checkedOutBy = req.user.id;
    }

    // Map frontend field names to backend expected names
    if (checkOutData.roomInspectionNotes && !checkOutData.notes) {
      checkOutData.notes = checkOutData.roomInspectionNotes;
    }

    const response = await firstValueFrom(this.bookingService.checkOutBooking(id, checkOutData));
    return handleNatsResponse(response, 'Failed to check out booking', HttpStatus.BAD_REQUEST);
  }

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
  ) {
    // Auto-inject tenantId from token if not provided
    if (!query.tenantId && req.user?.tenantId) {
      query.tenantId = req.user.tenantId;
    }

    if (!query.hotelId && req.user?.hotelId) {
      query.hotelId = req.user.hotelId;
    }

    const response = await firstValueFrom(this.bookingService.getRoomAssignmentHistory(query));
    return handleNatsResponse(response, 'Failed to get room assignment history', HttpStatus.INTERNAL_SERVER_ERROR);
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
        hotelId: { type: 'string', format: 'uuid' },
      },
    },
  })
  @ApiResponse({ status: 200, description: 'Room reassigned successfully' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.UPDATE)
  async reassignRoom(@Body() reassignData: RoomReassignDto, @Req() req: any) {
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

    const response = await firstValueFrom(this.bookingService.assignRoom(reassignData));
    return handleNatsResponse(response, 'Failed to reassign room', HttpStatus.BAD_REQUEST);
  }

  @Post(':id/services')
  @ApiOperation({ summary: 'Add service to booking' })
  @ApiParam({ name: 'id', description: 'Booking ID' })
  @ApiBody({ description: 'Service data' })
  @ApiResponse({ status: 200, description: 'Service added to booking successfully' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.UPDATE)
  async addBookingService(@Param('id') id: string, @Body() serviceData: AddServiceDto, @Req() req: any) {
    // Auto-inject metadata from token
    if (!serviceData.tenantId && req.user?.tenantId) {
      serviceData.tenantId = req.user.tenantId;
    }

    if (!serviceData.addedBy && req.user?.id) {
      serviceData.addedBy = req.user.id;
    }

    const response = await firstValueFrom(this.bookingService.addService(id, serviceData));
    return handleNatsResponse(response, 'Failed to add booking service', HttpStatus.BAD_REQUEST);
  }

  @Post(':id/payments')
  @ApiOperation({ summary: 'Add payment to booking' })
  @ApiParam({ name: 'id', description: 'Booking ID' })
  @ApiBody({ description: 'Payment data' })
  @ApiResponse({ status: 200, description: 'Payment added to booking successfully' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.UPDATE)
  async addBookingPayment(@Param('id') id: string, @Body() paymentData: AddPaymentDto, @Req() req: any) {
    // Auto-inject metadata from token
    if (!paymentData.tenantId && req.user?.tenantId) {
      paymentData.tenantId = req.user.tenantId;
    }

    if (!paymentData.addedBy && req.user?.id) {
      paymentData.addedBy = req.user.id;
    }

    const response = await firstValueFrom(this.bookingService.addPayment(id, paymentData));
    return handleNatsResponse(response, 'Failed to add booking payment', HttpStatus.BAD_REQUEST);
  }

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
  async getRecentActivities(@Query() query: RecentActivitiesQueryDto, @Req() req: any) {
    // Auto-inject tenant info from token if not provided
    const tenantId = query.tenantId || req.user?.tenantId;
    const hotelId = query.hotelId || req.user?.hotelId;
    const limit = query.limit ? parseInt(query.limit.toString(), 10) : 10;

    const response = await firstValueFrom(this.bookingService.getRecentActivities({ tenantId, hotelId, limit }));
    return handleNatsResponse(response, 'Failed to get recent activities', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  // Advanced Booking Features

  @Patch(':id/move')
  @ApiOperation({ summary: 'Move booking to different dates or room' })
  @ApiParam({ name: 'id', description: 'Booking ID' })
  @ApiBody({ description: 'Move booking data' })
  @ApiResponse({
    status: 200,
    description: 'Booking moved successfully',
    schema: {
      type: 'object',
      properties: {
        id: { type: 'string', format: 'uuid' },
        bookingCode: { type: 'string' },
        status: { type: 'string' },
        checkInDate: { type: 'string', format: 'date-time' },
        checkOutDate: { type: 'string', format: 'date-time' },
        guestName: { type: 'string' },
        totalAmount: { type: 'number' },
        rooms: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              roomId: { type: 'string', format: 'uuid' },
              roomNumber: { type: 'string' },
              roomTypeId: { type: 'string', format: 'uuid' },
              pricePerNight: { type: 'number' },
              totalPrice: { type: 'number' },
            },
          },
        },
        numberOfNights: { type: 'number' },
        movedAt: { type: 'string', format: 'date-time' },
        movedBy: { type: 'string', format: 'uuid' },
      },
    },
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
    const response = await firstValueFrom(
      this.bookingService.resolveConflict(id, { action: 'auto', tenantId, resolvedBy }),
    );
    return handleNatsResponse(response, 'Failed to auto-resolve conflict', HttpStatus.BAD_REQUEST);
  }

  @Post('conflicts/:id/resolve')
  @ApiOperation({ summary: 'Manually resolve booking conflict' })
  @ApiParam({ name: 'id', description: 'Conflict ID' })
  @ApiBody({ description: 'Resolution data' })
  @ApiResponse({ status: 200, description: 'Conflict resolved' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.UPDATE)
  async resolveConflict(@Param('id') id: string, @Body() resolutionData: ConflictResolutionDto, @Req() req: any) {
    if (!resolutionData.tenantId && req.user?.tenantId) {
      resolutionData.tenantId = req.user.tenantId;
    }
    if (!resolutionData.resolvedBy && req.user?.id) {
      resolutionData.resolvedBy = req.user.id;
    }
    const response = await firstValueFrom(
      this.bookingService.resolveConflict(id, { ...resolutionData, tenantId: req.user?.tenantId }),
    );
    return handleNatsResponse(response, 'Failed to resolve conflict', HttpStatus.BAD_REQUEST);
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
    const response = await firstValueFrom(
      this.bookingService.resolveConflict(id, { action: 'ignore', tenantId, resolvedBy: ignoredBy }),
    );
    return handleNatsResponse(response, 'Failed to ignore conflict', HttpStatus.BAD_REQUEST);
  }

  // Smart Booking Features

  @Post('smart-search')
  @ApiOperation({ summary: 'Smart booking search with AI recommendations' })
  @ApiBody({ description: 'Smart search criteria' })
  @ApiResponse({ status: 200, description: 'Smart booking recommendations' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async smartBookingSearch(@Body() searchData: SmartSearchDto, @Req() req: any) {
    if (!searchData.tenantId && req.user?.tenantId) {
      searchData.tenantId = req.user.tenantId;
    }
    if (!searchData.hotelId && req.user?.hotelId) {
      searchData.hotelId = req.user.hotelId;
    }
    const response = await firstValueFrom(this.bookingService.smartBookingSearch(searchData));
    return handleNatsResponse(response, 'Failed to perform smart booking search', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Post('smart-create')
  @ApiOperation({ summary: 'Create smart booking with AI optimization' })
  @ApiBody({ description: 'Smart booking data' })
  @ApiResponse({ status: 201, description: 'Smart booking created successfully' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.CREATE)
  async createSmartBooking(@Body() bookingData: CreateBookingDto, @Req() req: any) {
    if (!bookingData.tenantId && req.user?.tenantId) {
      bookingData.tenantId = req.user.tenantId;
    }
    if (!bookingData.hotelId && req.user?.hotelId) {
      bookingData.hotelId = req.user.hotelId;
    }
    if (!bookingData.bookingDetails.createdBy && req.user?.id) {
      bookingData.bookingDetails.createdBy = req.user.id;
    }
    const response = await firstValueFrom(this.bookingService.createSmartBooking(bookingData));
    return handleNatsResponse(response, 'Failed to create smart booking', HttpStatus.BAD_REQUEST);
  }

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
    schema: {
      type: 'object',
      properties: {
        email: { type: 'string', description: 'Guest email address' },
        guestName: { type: 'string', description: 'Guest full name' },
        bookingId: { type: 'string', description: 'Booking ID' },
      },
    },
  })
  @ApiResponse({ status: 404, description: 'Guest or booking not found' })
  @ApiResponse({ status: 400, description: 'Bad request - missing required parameters' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async getGuestEmail(
    @Query() query: GuestEmailQueryDto,
  ): Promise<{
    email: string;
    guestName: string;
    bookingId: string;
  }> {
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

  @Get('guests/search')
  @ApiOperation({ summary: 'Search guests by phone number' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: true, description: 'Hotel ID' })
  @ApiQuery({ name: 'phone', required: true, description: 'Phone number to search' })
  @ApiResponse({
    status: 200,
    description: 'Guest search results',
    schema: {
      type: 'object',
      properties: {
        data: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              fullName: { type: 'string' },
              email: { type: 'string' },
              phone: { type: 'string' },
            },
          },
        },
        total: { type: 'number' },
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Bad request - missing required parameters' })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async searchGuests(
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Query('phone') phone: string,
  ): Promise<{
    data: {
      id: string;
      fullName: string;
      email: string;
      phone: string;
    }[];
    total: number;
  }> {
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
