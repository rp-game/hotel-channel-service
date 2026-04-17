import { Controller, Get, Post, Put, Delete, Body, Query, Param, UseGuards, Req, HttpStatus, HttpCode, UseInterceptors, UploadedFile, BadRequestException } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CmsService } from '../cms/cms.service';
import { HotelCacheService } from '../cms/hotel-cache.service';
import {
  InventoryService,
  UpdateRoomRequest,
  FindAvailableRoomsRequest,
  CheckAvailabilityRequest,
  BookingRequest,
  CancelBookingRequest,
  GetRoomStatusRequest,
  CreateRoomTypeRequest,
  UpdateRoomTypeRequest,
  GetAlternativeRoomsRequest,
} from './inventory.service';
import { FindAllRoomsResponse, RoomType, SearchHotelsResponse } from '@hotel/contracts/inventory';
import { RoomStatusSummary, RoomDetailResponse, DeleteRoomResponse, RoomStatusByDateResponse, FindAvailableRoomsResponse, RoomAvailabilityResponse, BookRoomData, ReleaseRoomResponse, FindAllRoomTypesResponse, CreateRoomTypeResponse, UpdateRoomTypeResponse, DeleteRoomTypeResponse, GetAlternativeRoomsResponse, GenerateAvailabilityRecordsResponse, CreateRoomTypeRequest as ContractCreateRoomTypeRequest, UpdateRoomTypeRequest as ContractUpdateRoomTypeRequest } from '@hotel/contracts/inventory/nats';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Public } from '../auth/decorators/public.decorator';
import { ApiTags, ApiOperation, ApiQuery, ApiBody, ApiResponse } from '@nestjs/swagger';
import { firstValueFrom } from 'rxjs';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { FindAvailableRoomsDto } from './dto/find-available-rooms.dto';
import { CheckRoomAvailableDto } from './dto/check-room-available.dto';
import { BookRoomDto } from './dto/book-room.dto';
import { CancelRoomDto } from './dto/cancel-room.dto';
import { GetRoomStatusDto } from './dto/get-room-status.dto';
import { CreateRoomDto, UpdateRoomDto, CreateRoomTypeDto, UpdateRoomTypeDto } from './dto/inventory-request.dto';
import {
  RoomDetailsResponseDto,
  CreateRoomResponseDto,
  DeleteRoomResponseDto,
  InventoryAvailableRoomsResponseDto,
  InventoryRoomAvailabilityResponseDto,
  BookingConfirmationResponseDto,
  CancellationResponseDto,
  RoomStatusResponseDto,
  RoomStatusDataDto,
  RoomStatusSummaryDto,
  RoomStatusByDateDto,
  GetRoomTypesResponseDto,
  CreateRoomTypeResponseDto,
  UpdateRoomTypeResponseDto,
  DeleteRoomTypeResponseDto,
  AlternativeRoomsResponseDto,
  GenerateAvailabilityResponseDto,
} from './dto/inventory-response.dto';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource } from '../casbin/interfaces/casbin.constants';
import { CasbinAction } from '../casbin/interfaces/casbin.constants';
import { hotelTimezoneCache, todayInTimezone, addDaysInTimezone, formatDateInTimezone } from '@hotel/contracts';

@ApiTags('inventory')
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('inventory')
export class InventoryController {
  constructor(
    private readonly inventoryService: InventoryService,
    private readonly cmsService: CmsService,
    private readonly hotelCache: HotelCacheService,
  ) {}

  /**
   * @endpoint GET /inventory/rooms
   * @summary Get all rooms
   *
   * @swagger_verification COMPLETE
   * @swagger_match YES - All decorators present
   * @swagger_decorators @ApiOperation ✅, @ApiQuery (tenantId, hotelId, status, page, limit) ✅, @ApiResponse with type ✅
   * @swagger_request Query params: tenantId?, hotelId?, status?, page?, limit?
   * @swagger_response RoomListResponseDto (200)
   *
   * @function_input tenantId?, hotelId?, status? (from @Query), req (user context)
   * @function_output Promise<FindAllRoomsResponse> ✅
   *
   * @nats_pattern inventory.rooms.findAll (line 106)
   * @nats_request { tenantId, hotelId, status? }
   * @nats_response NatsResponse<FindAllRoomsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns all rooms with pagination; tenant/hotel ID default to user context; optional status filter (AVAILABLE/OCCUPIED/MAINTENANCE/OUT_OF_ORDER/CLEANING); default 50/page
   */
  @Get('rooms')
  @ApiOperation({ summary: 'Get all rooms' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter by room status (AVAILABLE, OCCUPIED, MAINTENANCE, etc)' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number for pagination (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page (default: 50)' })
  @ApiResponse({
    status: 200,
    description: 'Returns list of all rooms with pagination',
    type: FindAllRoomsResponse,
  })
  @Resource(CasbinResource.ROOM)
  @Action(CasbinAction.READ)
  async getAllRooms(
    @Query('tenantId') tenantId?: string,
    @Query('hotelId') hotelId?: string,
    @Query('status') status?: string,
    @Req() req?: any,
  ): Promise<FindAllRoomsResponse> {
    const params = {
      tenantId: tenantId || req.user?.tenantId,
      hotelId: hotelId || req.user?.hotelId,
      status,
    };

    const response = await firstValueFrom(this.inventoryService.getAllRooms(params));
    return handleNatsResponse(response, 'Failed to get rooms', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint POST /inventory/rooms
   * @summary Create a new room
   *
   * @swagger_verification COMPLETE
   * @swagger_match YES - All decorators present
   * @swagger_decorators @ApiOperation ✅, @ApiBody ✅, @ApiResponse with type ✅
   * @swagger_request CreateRoomDto
   * @swagger_response CreateRoomResponseDto (201)
   *
   * @function_input roomData: CreateRoomDto (from @Body), req (user context)
   * @function_output Promise<RoomDetailResponse> ✅
   *
   * @nats_pattern inventory.rooms.create (line 154)
   * @nats_request { ...roomData, maxOccupancy: 1, baseRate: 0, createdBy }
   * @nats_response NatsResponse<RoomDetailResponse>
   *
   * @field_transformation maxOccupancy defaults to 1, baseRate defaults to 0, tenantId/hotelId auto-filled
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Creates new room; tenant/hotel ID auto-filled from user context; default maxOccupancy=1, baseRate=0; includes createdBy tracking
   */
  @Post('rooms')
  @ApiOperation({ summary: 'Create a new room' })
  @ApiBody({ type: CreateRoomDto, description: 'Room creation data' })
  @ApiResponse({
    status: 201,
    description: 'Room created successfully',
    type: CreateRoomResponseDto,
  })
  @Resource(CasbinResource.ROOM)
  @Action(CasbinAction.CREATE)
  async createRoom(@Body() roomData: CreateRoomDto, @Req() req: any): Promise<RoomDetailResponse> {
    if (!roomData.tenantId && req.user?.tenantId) {
      roomData.tenantId = req.user.tenantId;
    }
    if (!roomData.hotelId && req.user?.hotelId) {
      roomData.hotelId = req.user.hotelId;
    }

    const createRoomRequest = {
      ...roomData,
      maxOccupancy: roomData.maxOccupancy || 1,
      baseRate: (roomData as CreateRoomDto & { baseRate?: number }).baseRate || 0,
      createdBy: req.user?.userId,
    };

    const response = await firstValueFrom(this.inventoryService.createRoom(createRoomRequest));
    return handleNatsResponse(response, 'Failed to create room', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint PUT /inventory/rooms/:id
   * @summary Update a room
   *
   * @swagger_request Path param: id; Body: UpdateRoomDto; Query param: tenantId?
   * @swagger_response RoomDetailsResponseDto (200, 404)
   *
   * @function_input id: string (from @Param), roomData: UpdateRoomDto (from @Body), tenantId? (from @Query), req (user context)
   * @function_output Promise<RoomDetailResponse | null>
   *
   * @nats_pattern inventory.rooms.update
   * @nats_request { id, ...UpdateRoomDto, tenantId }
   * @nats_response NatsResponse<updated room>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Updates room details; tenant ID defaults to user context; supports status changes; 404 if not found
   */
  @Put('rooms/:id')
  @ApiOperation({ summary: 'Update a room' })
  @ApiResponse({
    status: 200,
    description: 'Room updated successfully',
    type: RoomDetailsResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Room not found',
  })
  @Resource(CasbinResource.ROOM)
  @Action(CasbinAction.UPDATE)
  async updateRoom(
    @Param('id') id: string,
    @Body() roomData: UpdateRoomDto,
    @Query('tenantId') tenantId?: string,
    @Req() req?: any,
  ): Promise<RoomDetailResponse | null> {
    const updateRoomRequest: UpdateRoomRequest = {
      id,
      ...roomData,
      tenantId: tenantId || req.user?.tenantId,
      status: roomData.status,
    };

    const response = await firstValueFrom(this.inventoryService.updateRoom(id, updateRoomRequest));
    return handleNatsResponse(response, 'Failed to update room', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint DELETE /inventory/rooms/:id
   * @summary Delete a room
   *
   * @swagger_request Path param: id; Query param: tenantId?
   * @swagger_response No content (204, 400)
   *
   * @function_input id: string (from @Param), tenantId? (from @Query), req (user context)
   * @function_output Promise<void>
   *
   * @nats_pattern inventory.rooms.delete
   * @nats_request { id, tenantId }
   * @nats_response NatsResponse<void>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Deletes room; 400 if room has active bookings; tenant ID defaults to user context; returns 204 on success
   */
  @Delete('rooms/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a room' })
  @ApiResponse({
    status: 204,
    description: 'Room deleted successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Cannot delete room (may have active bookings)',
  })
  @Resource(CasbinResource.ROOM)
  @Action(CasbinAction.DELETE)
  async deleteRoom(@Param('id') id: string, @Query('tenantId') tenantId?: string, @Req() req?: any): Promise<void> {
    const params = {
      tenantId: tenantId || req.user?.tenantId,
    };

    const response = await firstValueFrom(this.inventoryService.deleteRoom(id, params));
    handleNatsResponse(response, 'Failed to delete room', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint GET /inventory/rooms/available
   * @summary Find available rooms
   *
   * @swagger_request Query params: FindAvailableRoomsDto (date, startTime, endTime, tenantId?, hotelId?, roomTypeId?)
   * @swagger_response InventoryAvailableRoomsResponseDto (200)
   *
   * @function_input query: FindAvailableRoomsDto (from @Query), req (user context)
   * @function_output Promise<FindAvailableRoomsResponse>
   *
   * @nats_pattern inventory.rooms.available
   * @nats_request { tenantId, hotelId, checkInDate, checkOutDate, guestCount, roomTypeId? }
   * @nats_response NatsResponse<available rooms>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Finds available rooms for date/time range; tenant/hotel ID default to user context; combines date+startTime/endTime into datetime; default guestCount=1
   */
  @Get('rooms/available')
  @ApiOperation({ summary: 'Find available rooms' })
  @ApiResponse({ status: 200, description: 'Returns list of available rooms', type: InventoryAvailableRoomsResponseDto })
  @Resource(CasbinResource.ROOM)
  @Action(CasbinAction.READ)
  async findAvailableRooms(@Query() query: FindAvailableRoomsDto, @Req() req: any): Promise<FindAvailableRoomsResponse> {
    // Nếu tenantId không được cung cấp trong query, sử dụng từ token
    const tenantId = query.tenantId || req.user?.tenantId;
    const hotelId = query.hotelId || req.user?.hotelId;

    const tz = await hotelTimezoneCache.getTimezone(hotelId);
    const dateStr = formatDateInTimezone(query.date, tz);
    const findRequest: FindAvailableRoomsRequest = {
      tenantId,
      hotelId,
      checkInDate: dateStr + ' ' + query.startTime,
      checkOutDate: dateStr + ' ' + query.endTime,
      guestCount: 1, // Default guest count
      roomTypeId: query.roomTypeId,
    };

    const response = await firstValueFrom(this.inventoryService.findAvailableRooms(findRequest));
    return handleNatsResponse(response, 'Failed to find available rooms', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /inventory/rooms/check-availability
   * @summary Check if a specific room is available
   *
   * @swagger_request Query params: CheckRoomAvailableDto (roomId?, date, startTime, endTime, tenantId?, hotelId?)
   * @swagger_response InventoryRoomAvailabilityResponseDto (200)
   *
   * @function_input query: CheckRoomAvailableDto (from @Query), req (user context)
   * @function_output Promise<InventoryRoomAvailabilityResponseDto>
   *
   * @nats_pattern room.check_availability
   * @nats_request { tenantId, hotelId, roomIds?, checkInDate, checkOutDate }
   * @nats_response NatsResponse<availability status>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Checks room availability for specific date/time; tenant/hotel ID default to user context; combines date+time into datetime; returns boolean availability
   */
  @Get('rooms/check-availability')
  @ApiOperation({ summary: 'Check if a specific room is available' })
  @ApiResponse({
    status: 200,
    description: 'Returns availability status of the room',
    type: InventoryRoomAvailabilityResponseDto,
  })
  @Resource(CasbinResource.ROOM)
  @Action(CasbinAction.READ)
  async checkRoomAvailability(@Query() query: CheckRoomAvailableDto, @Req() req: any): Promise<InventoryRoomAvailabilityResponseDto> {
    // Nếu tenantId không được cung cấp trong query, sử dụng từ token
    const tenantId = query.tenantId || req.user?.tenantId;
    const hotelId = query.hotelId || req.user?.hotelId;

    const tz = await hotelTimezoneCache.getTimezone(hotelId);
    const dateStr = formatDateInTimezone(query.date, tz);
    const checkRequest: CheckAvailabilityRequest = {
      tenantId,
      hotelId,
      roomIds: query.roomId ? [query.roomId] : undefined,
      checkInDate: dateStr + ' ' + query.startTime,
      checkOutDate: dateStr + ' ' + query.endTime,
    };

    const response = await firstValueFrom(this.inventoryService.checkRoomAvailability(checkRequest));
    return handleNatsResponse(response, 'Failed to check room availability', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /inventory/room-types/availability
   * @summary Get available room count per room type for a date range
   *
   * @swagger_request Query params: checkInDate, checkOutDate, roomTypeIds? (comma-separated), tenantId?, hotelId?
   * @swagger_response Array of { roomTypeId, availableCount } (200)
   *
   * @function_input query params, req (user context)
   * @function_output Promise<{ roomTypeId: string; availableCount: number }[]>
   *
   * @nats_pattern room.check_availability
   * @nats_request { tenantId, hotelId, roomTypeId, checkInDate, checkOutDate }
   * @nats_response NatsResponse<RoomAvailabilityResponse>
   */
  @Get('room-types/availability')
  @ApiOperation({ summary: 'Get available room count per room type for a date range' })
  @ApiQuery({ name: 'checkInDate', required: true, description: 'Check-in date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'checkOutDate', required: true, description: 'Check-out date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'roomTypeIds', required: false, description: 'Comma-separated room type IDs to check' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiResponse({ status: 200, description: 'Returns available count per room type', schema: { type: 'array', items: { type: 'object', properties: { roomTypeId: { type: 'string' }, availableCount: { type: 'number' } } } } })
  @Resource(CasbinResource.ROOM)
  @Action(CasbinAction.READ)
  async getRoomTypeAvailability(
    @Query('checkInDate') checkInDate: string,
    @Query('checkOutDate') checkOutDate: string,
    @Query('roomTypeIds') roomTypeIds?: string,
    @Query('tenantId') tenantId?: string,
    @Query('hotelId') hotelId?: string,
    @Req() req?: any,
  ): Promise<{ roomTypeId: string; availableCount: number }[]> {
    const resolvedTenantId = tenantId || req.user?.tenantId;
    const resolvedHotelId = hotelId || req.user?.hotelId;
    const ids = roomTypeIds ? roomTypeIds.split(',').filter(Boolean) : [];

    if (ids.length === 0) {
      return [];
    }

    const results = await Promise.all(
      ids.map(async (roomTypeId) => {
        const checkRequest: CheckAvailabilityRequest = {
          tenantId: resolvedTenantId,
          hotelId: resolvedHotelId,
          roomTypeId,
          checkInDate,
          checkOutDate,
        };
        try {
          const response = await firstValueFrom(this.inventoryService.checkRoomAvailability(checkRequest));
          const data = handleNatsResponse(response, 'Failed to check availability', HttpStatus.INTERNAL_SERVER_ERROR) as any;
          return { roomTypeId, availableCount: data?.availableCount ?? 0 };
        } catch {
          return { roomTypeId, availableCount: 0 };
        }
      }),
    );

    return results;
  }

  /**
   * @endpoint POST /inventory/rooms/book
   * @summary Book a room
   *
   * @swagger_request BookRoomDto
   * @swagger_response BookingConfirmationResponseDto (200)
   *
   * @function_input bookingData: BookRoomDto (from @Body), req (user context)
   * @function_output Promise<BookRoomData>
   *
   * @nats_pattern room.book
   * @nats_request { tenantId, hotelId, roomIds, bookingId, checkInDate, checkOutDate, startTime, endTime }
   * @nats_response NatsResponse<booking confirmation>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Books room for specific date/time; tenant/hotel ID default to user context; creates room availability record for booking
   */
  @Post('rooms/book')
  @ApiOperation({ summary: 'Book a room' })
  @ApiBody({ type: BookRoomDto, description: 'Booking details' })
  @ApiResponse({ status: 200, description: 'Returns booking confirmation', type: BookingConfirmationResponseDto })
  @Resource(CasbinResource.ROOM)
  @Action(CasbinAction.UPDATE)
  async bookRoom(@Body() bookingData: BookRoomDto, @Req() req: any): Promise<BookRoomData> {
    // Nếu tenantId không được cung cấp trong body, sử dụng từ token
    const tenantId = bookingData.tenantId || req.user?.tenantId;
    const hotelId = bookingData.hotelId || req.user?.hotelId;

    const tz = await hotelTimezoneCache.getTimezone(hotelId);
    const dateStr = formatDateInTimezone(bookingData.date, tz);
    const bookingRequest: BookingRequest = {
      tenantId,
      hotelId,
      roomIds: [bookingData.roomId],
      bookingId: bookingData.bookingId,
      checkInDate: dateStr,
      checkOutDate: dateStr,
      startTime: bookingData.startTime,
      endTime: bookingData.endTime,
    };

    const response = await firstValueFrom(this.inventoryService.bookRoom(bookingRequest));
    return handleNatsResponse(response, 'Failed to book room', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint POST /inventory/rooms/cancel
   * @summary Cancel a room booking
   *
   * @swagger_request CancelRoomDto
   * @swagger_response CancellationResponseDto (200)
   *
   * @function_input cancelData: CancelRoomDto (from @Body), req (user context)
   * @function_output Promise<ReleaseRoomResponse>
   *
   * @nats_pattern room.release
   * @nats_request { tenantId, hotelId, bookingId, reason, cancelledBy }
   * @nats_response NatsResponse<release result>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Cancels room booking; releases room availability; tenant ID defaults to user context; tracks cancellation reason and cancelledBy user
   */
  @Post('rooms/cancel')
  @ApiOperation({ summary: 'Cancel a room booking' })
  @ApiBody({ type: CancelRoomDto, description: 'Cancellation details' })
  @ApiResponse({ status: 200, description: 'Returns cancellation confirmation', type: CancellationResponseDto })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.CANCEL)
  async cancelBooking(@Body() cancelData: CancelRoomDto, @Req() req: any): Promise<ReleaseRoomResponse> {
    // Nếu tenantId không được cung cấp trong body, sử dụng từ token
    const tenantId = cancelData.tenantId || req.user?.tenantId;

    const cancelRequest: CancelBookingRequest = {
      tenantId,
      hotelId: cancelData.hotelId,
      bookingId: cancelData.bookingId,
      reason: cancelData.reason,
      cancelledBy: req.user?.userId,
    };

    const response = await firstValueFrom(this.inventoryService.cancelBooking(cancelRequest));
    return handleNatsResponse(response, 'Failed to cancel booking', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint GET /inventory/rooms/status
   * @summary Get room status by date
   *
   * @swagger_request Query params: GetRoomStatusDto (date, tenantId?, hotelId?)
   * @swagger_response RoomStatusByDateResponse (200) - from @hotel/contracts/inventory/nats
   *
   * @function_input query: GetRoomStatusDto (from @Query), req (user context)
   * @function_output Promise<RoomStatusByDateResponse>
   *
   * @nats_pattern inventory.rooms.status
   * @nats_request { tenantId, hotelId, date }
   * @nats_response NatsResponse<room status by date>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns room availability status for specific date; tenant/hotel ID default to user context; shows occupied, available, maintenance rooms
   */
  @Get('rooms/status')
  @ApiOperation({ summary: 'Get room status by date' })
  @ApiResponse({
    status: 200,
    description: 'Returns status of rooms for the specified date',
    type: RoomStatusByDateDto,
  })
  @Resource(CasbinResource.ROOM)
  @Action(CasbinAction.READ)
  async getRoomStatusByDate(
    @Query() query: GetRoomStatusDto,
    @Req() req: any,
  ): Promise<RoomStatusByDateResponse> {
    // Nếu tenantId không được cung cấp trong query, sử dụng từ token
    const tenantId = query.tenantId || req.user?.tenantId;
    const hotelId = query.hotelId || req.user?.hotelId;

    const tz = await hotelTimezoneCache.getTimezone(hotelId);
    const statusRequest: GetRoomStatusRequest = {
      tenantId,
      hotelId,
      date: formatDateInTimezone(query.date, tz),
    };

    const response = await firstValueFrom(this.inventoryService.getRoomStatusByDate(statusRequest));
    return handleNatsResponse(response, 'Failed to get room status', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /inventory/rooms/:id
   * @summary Get a room by ID
   *
   * @swagger_request Path param: id; Query param: tenantId?
   * @swagger_response RoomDetailsResponseDto (200, 404)
   *
   * @function_input id: string (from @Param), tenantId? (from @Query), req (user context)
   * @function_output Promise<RoomDetailResponse | null>
   *
   * @nats_pattern inventory.rooms.findOne
   * @nats_request { id, tenantId }
   * @nats_response NatsResponse<room details>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns room details by ID; tenant ID defaults to user context; 404 if not found; includes room type, status, occupancy
   */
  @Get('rooms/:id')
  @ApiOperation({ summary: 'Get a room by ID' })
  @ApiResponse({ status: 200, description: 'Returns room details', type: RoomDetailsResponseDto })
  @Resource(CasbinResource.ROOM)
  @Action(CasbinAction.READ)
  async getRoom(@Param('id') id: string, @Query('tenantId') tenantId?: string, @Req() req?: any): Promise<RoomDetailResponse | null> {
    const params = {
      id,
      tenantId: tenantId || req.user?.tenantId,
    };

    const response = await firstValueFrom(this.inventoryService.getRoom(id, params));
    return handleNatsResponse(response, 'Room not found', HttpStatus.NOT_FOUND);
  }

  // Room Types Management Endpoints

  /**
   * @endpoint GET /inventory/room-types
   * @summary Get all room types
   *
   * @swagger_request Query params: tenantId?, hotelId?
   * @swagger_response GetRoomTypesResponseDto (200)
   *
   * @function_input tenantId?, hotelId? (from @Query), req (user context)
   * @function_output Promise<FindAllRoomTypesResponse>
   *
   * @nats_pattern inventory.roomTypes.findAll
   * @nats_request { tenantId, hotelId }
   * @nats_response NatsResponse<room types array>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns all room types; tenant/hotel ID default to user context; includes type name, description, amenities, capacity
   */
  @Get('room-types')
  @ApiOperation({ summary: 'Get all room types' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 200, description: 'Returns list of room types', type: GetRoomTypesResponseDto })
  @Resource(CasbinResource.ROOM)
  @Action(CasbinAction.READ)
  async getRoomTypes(@Query('tenantId') tenantId?: string, @Query('hotelId') hotelId?: string, @Req() req?: any): Promise<FindAllRoomTypesResponse> {
    const params = {
      tenantId: tenantId || req.user?.tenantId,
      hotelId: hotelId || req.user?.hotelId,
    };

    const response = await firstValueFrom(this.inventoryService.getRoomTypes(params));
    return handleNatsResponse(response, 'Failed to get room types', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint POST /inventory/room-types
   * @summary Create a new room type
   *
   * @swagger_request CreateRoomTypeRequest (from contracts)
   * @swagger_response RoomType (201)
   *
   * @function_input roomTypeData: CreateRoomTypeRequest (from @Body), req (user context)
   * @function_output Promise<CreateRoomTypeResponse>
   *
   * @nats_pattern inventory.roomTypes.create
   * @nats_request CreateRoomTypeRequest with auto-filled tenantId, hotelId, default description
   * @nats_response NatsResponse<created room type>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Creates new room type; tenant/hotel ID auto-filled from user context; default empty description if not provided
   */
  @Post('room-types')
  @ApiOperation({ summary: 'Create a new room type' })
  @ApiBody({ type: CreateRoomTypeDto, description: 'Room type creation data' })
  @ApiResponse({ status: 201, description: 'Room type created successfully', type: RoomType })
  @Resource(CasbinResource.ROOM)
  @Action(CasbinAction.CREATE)
  async createRoomType(@Body() roomTypeData: CreateRoomTypeDto, @Req() req: any): Promise<CreateRoomTypeResponse> {
    const tenantId = req.user?.tenantId;
    const hotelId = req.user?.hotelId;

    const roomTypeRequest: CreateRoomTypeRequest = {
      ...roomTypeData,
      tenantId,
      hotelId,
      description: roomTypeData.description || '', // Provide default empty string if not provided
    };

    const response = await firstValueFrom(this.inventoryService.createRoomType(roomTypeRequest));
    return handleNatsResponse(response, 'Failed to create room type', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint PUT /inventory/room-types/:id
   * @summary Update a room type
   *
   * @swagger_request Path param: id; Body: UpdateRoomTypeRequest (from contracts)
   * @swagger_response RoomType (200)
   *
   * @function_input id: string (from @Param), roomTypeData: UpdateRoomTypeRequest (from @Body), req (user context)
   * @function_output Promise<UpdateRoomTypeResponse>
   *
   * @nats_pattern inventory.roomTypes.update
   * @nats_request { id, ...UpdateRoomTypeRequest, tenantId, hotelId }
   * @nats_response NatsResponse<updated room type>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Updates room type; tenant/hotel ID auto-filled from user context; allows updating name, description, amenities, capacity, features
   */
  @Put('room-types/:id')
  @ApiOperation({ summary: 'Update a room type' })
  @ApiBody({ type: UpdateRoomTypeDto, description: 'Room type update data' })
  @ApiResponse({ status: 200, description: 'Room type updated successfully', type: RoomType })
  @Resource(CasbinResource.ROOM)
  @Action(CasbinAction.UPDATE)
  async updateRoomType(@Param('id') id: string, @Body() roomTypeData: UpdateRoomTypeDto, @Req() req: any): Promise<UpdateRoomTypeResponse> {
    const updateRequest: UpdateRoomTypeRequest = {
      id,
      tenantId: req.user?.tenantId,
      ...roomTypeData,
      hotelId: roomTypeData.hotelId || req.user?.hotelId,
    };

    const response = await firstValueFrom(this.inventoryService.updateRoomType(id, updateRequest));
    return handleNatsResponse(response, 'Failed to update room type', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint DELETE /inventory/room-types/:id
   * @summary Delete a room type
   *
   * @swagger_request Path param: id; Query params: tenantId?, hotelId?
   * @swagger_response No content (204)
   *
   * @function_input id: string (from @Param), tenantId?, hotelId? (from @Query), req (user context)
   * @function_output Promise<void>
   *
   * @nats_pattern inventory.roomTypes.delete
   * @nats_request { id, tenantId, hotelId }
   * @nats_response NatsResponse<void>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Deletes room type; tenant/hotel ID default to user context; may fail if rooms of this type exist; returns 204 on success
   */
  @Delete('room-types/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a room type' })
  @ApiResponse({ status: 204, description: 'Room type deleted successfully' })
  @Resource(CasbinResource.ROOM)
  @Action(CasbinAction.DELETE)
  async deleteRoomType(
    @Param('id') id: string,
    @Query('tenantId') tenantId?: string,
    @Query('hotelId') hotelId?: string,
    @Req() req?: any,
  ): Promise<void> {
    const params = {
      tenantId: tenantId || req.user?.tenantId,
      hotelId: hotelId || req.user?.hotelId,
    };

    const response = await firstValueFrom(this.inventoryService.deleteRoomType(id, params));
    handleNatsResponse(response, 'Failed to delete room type', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint GET /inventory/alternatives
   * @summary Get alternative rooms for conflict resolution
   *
   * @swagger_request Query params: tenantId?, hotelId?, conflictId?, originalRoomId?, checkInDate?, checkOutDate?, guestCount?
   * @swagger_response Array of RoomDetailsResponseDto (200)
   *
   * @function_input various query params (from @Query), req (user context)
   * @function_output Promise<GetAlternativeRoomsResponse>
   *
   * @nats_pattern inventory.rooms.alternatives
   * @nats_request { tenantId, hotelId, roomId, guestCount, criteria: { checkInDate, checkOutDate } }
   * @nats_response NatsResponse<alternative rooms>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns alternative rooms for conflict resolution; tenant/hotel ID default to user context; defaults guestCount=1, dates to today+1
   */
  @Get('alternatives')
  @ApiOperation({ summary: 'Get alternative rooms for conflict resolution' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiQuery({ name: 'conflictId', required: false })
  @ApiResponse({ status: 200, description: 'Returns alternative rooms', type: [RoomDetailsResponseDto] })
  @Resource(CasbinResource.ROOM)
  @Action(CasbinAction.READ)
  async getAlternativeRooms(
    @Query('tenantId') tenantId?: string,
    @Query('hotelId') hotelId?: string,
    @Query('conflictId') conflictId?: string,
    @Query('originalRoomId') originalRoomId?: string,
    @Query('checkInDate') checkInDate?: string,
    @Query('checkOutDate') checkOutDate?: string,
    @Query('guestCount') guestCount?: number,
    @Req() req?: any,
  ): Promise<GetAlternativeRoomsResponse> {
    const roomId = originalRoomId || conflictId || '';
    const resolvedHotelId = hotelId || req.user?.hotelId;
    const tz = await hotelTimezoneCache.getTimezone(resolvedHotelId);
    const params: GetAlternativeRoomsRequest = {
      tenantId: tenantId || req.user?.tenantId,
      hotelId: resolvedHotelId,
      roomId,
      guestCount: guestCount || 1,
      criteria: {
        checkInDate: checkInDate || todayInTimezone(tz),
        checkOutDate: checkOutDate || addDaysInTimezone(1, tz),
      },
    };

    const response = await firstValueFrom(this.inventoryService.getAlternativeRooms(params));
    return handleNatsResponse(response, 'Failed to get alternative rooms', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint POST /inventory/availability/generate
   * @summary Generate room availability records for date range
   *
   * @swagger_request Body: { startDate, endDate, tenantId? }
   * @swagger_response GenerateAvailabilityResponseDto (200)
   *
   * @function_input generateDto: { startDate, endDate, tenantId? } (from @Body), req (user context)
   * @function_output Promise<GenerateAvailabilityRecordsResponse>
   *
   * @nats_pattern inventory.availability.generate
   * @nats_request { startDate, endDate, tenantId }
   * @nats_response NatsResponse<generated records count>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Generates availability records for all rooms in date range; tenant ID defaults to user context; used for initializing inventory calendar
   */
  @Post('availability/generate')
  @ApiOperation({ summary: 'Generate room availability records for date range' })
  @ApiResponse({ status: 200, description: 'Availability records generated successfully', type: GenerateAvailabilityResponseDto })
  @Resource(CasbinResource.ROOM)
  @Action(CasbinAction.CREATE)
  async generateAvailabilityRecords(
    @Body() generateDto: {
      startDate: string;
      endDate: string;
      tenantId?: string;
    },
    @Req() req: any,
  ): Promise<GenerateAvailabilityRecordsResponse> {
    const tenantId = generateDto.tenantId || req.user?.tenantId;

    const generateRequest = {
      startDate: generateDto.startDate,
      endDate: generateDto.endDate,
      tenantId,
    };

    const response = await firstValueFrom(
      this.inventoryService.generateAvailabilityRecords(generateRequest),
    );
    return handleNatsResponse(response, 'Failed to generate availability records', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint POST /inventory/room-types/:id/images/upload
   * @summary Upload an image for a room type via CMS S3
   */
  @Post('room-types/:id/images/upload')
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({ summary: 'Upload image for a room type' })
  @ApiResponse({ status: 201, description: 'Image uploaded, URL saved to room type', schema: { properties: { images: { type: 'array', items: { type: 'string' } } } } })
  @Resource(CasbinResource.ROOM)
  @Action(CasbinAction.UPDATE)
  async uploadRoomTypeImage(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @Query('hotelSlug') hotelSlug: string,
    @Req() req: any,
  ): Promise<{ images: string[] }> {
    if (!file) {
      throw new BadRequestException('File is required');
    }
    if (!file.mimetype.startsWith('image/')) {
      throw new BadRequestException('Only image files are allowed');
    }
    if (file.size > 5 * 1024 * 1024) {
      throw new BadRequestException('File size exceeds 5MB limit');
    }

    const tenantId = req.user?.tenantId;

    // Resolve hotel to get CMS organizer_id (numeric code)
    let hotel = hotelSlug ? await this.hotelCache.getBySlug(hotelSlug) : null;
    if (!hotel && tenantId) {
      hotel = this.hotelCache.getById(tenantId);
    }
    if (!hotel) {
      throw new BadRequestException('Cannot resolve hotel for CMS upload');
    }

    // Upload to CMS S3
    const cmsResponse = await this.cmsService.uploadImage({
      file_name: file.originalname,
      file_data: file.buffer,
      content_type: file.mimetype,
      organizer_id: hotel.code,
    }).toPromise();

    if (!cmsResponse?.success) {
      throw new BadRequestException(cmsResponse?.errorMessage || 'Failed to upload image to CMS');
    }

    const img = (cmsResponse as any).image;
    const imageUrl = img?.urls?.['original'] || img?.urls?.['medium'] || img?.urls?.['large'] || img?.s3Path;
    if (!imageUrl) {
      throw new BadRequestException('CMS did not return an image URL');
    }

    const natsResponse = await firstValueFrom(
      this.inventoryService.addRoomTypeImage(id, imageUrl, tenantId),
    );
    return handleNatsResponse(natsResponse, 'Failed to add image to room type', HttpStatus.BAD_REQUEST);
  }

  @Get('hotels/search')
  @Public()
  @ApiOperation({ summary: 'Search hotels in a chain with availability and best price' })
  @ApiQuery({ name: 'chainId', required: true, description: 'Hotel chain ID' })
  @ApiQuery({ name: 'checkInDate', required: true, description: 'Check-in date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'checkOutDate', required: true, description: 'Check-out date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'adults', required: false, description: 'Number of adults (default 2)' })
  @ApiQuery({ name: 'children', required: false, description: 'Number of children (default 0)' })
  @ApiQuery({ name: 'provinceId', required: false, description: 'Filter by province ID' })
  @ApiQuery({ name: 'stars', required: false, description: 'Filter by minimum star rating' })
  @ApiQuery({ name: 'sortBy', required: false, description: 'Sort: price, stars, name (default price)' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number (default 1)' })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page (default 20)' })
  @ApiResponse({ status: 200, description: 'Returns hotels with availability and pricing', type: SearchHotelsResponse })
  async searchHotels(
    @Query('chainId') chainId: string,
    @Query('checkInDate') checkInDate: string,
    @Query('checkOutDate') checkOutDate: string,
    @Query('adults') adults?: string,
    @Query('children') children?: string,
    @Query('provinceId') provinceId?: string,
    @Query('stars') stars?: string,
    @Query('sortBy') sortBy?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const natsResponse = await firstValueFrom(
      this.inventoryService.searchHotels({
        chainId,
        checkInDate,
        checkOutDate,
        adults: adults ? parseInt(adults, 10) : undefined,
        children: children ? parseInt(children, 10) : undefined,
        provinceId: provinceId ? parseInt(provinceId, 10) : undefined,
        stars: stars ? parseInt(stars, 10) : undefined,
        sortBy: sortBy as 'price' | 'stars' | 'name' | undefined,
        page: page ? parseInt(page, 10) : undefined,
        limit: limit ? parseInt(limit, 10) : undefined,
      }),
    );
    return handleNatsResponse(natsResponse, 'Failed to search hotels', HttpStatus.BAD_REQUEST);
  }
}
