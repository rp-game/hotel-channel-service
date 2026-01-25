import { Controller, Get, Post, Put, Delete, Body, Query, Param, UseGuards, Req, HttpStatus, HttpCode } from '@nestjs/common';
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
import { FindAllRoomsResponse } from '@hotel/contracts/inventory';
import { RoomStatusSummary, RoomDetailResponse, DeleteRoomResponse, RoomStatusByDateResponse, FindAvailableRoomsResponse, RoomAvailabilityResponse, BookRoomData, ReleaseRoomResponse, FindAllRoomTypesResponse, CreateRoomTypeResponse, UpdateRoomTypeResponse, DeleteRoomTypeResponse, GetAlternativeRoomsResponse, GenerateAvailabilityRecordsResponse } from '@hotel/contracts/inventory/nats';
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
  RoomListResponseDto,
  RoomDetailsResponseDto,
  CreateRoomResponseDto,
  UpdateRoomResponseDto,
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
  RoomTypeDto,
  AlternativeRoomsResponseDto,
  GenerateAvailabilityResponseDto,
} from './dto/inventory-response.dto';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource } from '../casbin/interfaces/casbin.constants';
import { CasbinAction } from '../casbin/interfaces/casbin.constants';

@ApiTags('inventory')
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('inventory')
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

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
    type: RoomListResponseDto,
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
      status: roomData.status as 'AVAILABLE' | 'OCCUPIED' | 'MAINTENANCE' | 'OUT_OF_ORDER' | 'CLEANING',
    };

    const response = await firstValueFrom(this.inventoryService.updateRoom(id, updateRoomRequest));
    return handleNatsResponse(response, 'Failed to update room', HttpStatus.BAD_REQUEST);
  }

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

  @Get('rooms/available')
  @ApiOperation({ summary: 'Find available rooms' })
  @ApiResponse({ status: 200, description: 'Returns list of available rooms', type: InventoryAvailableRoomsResponseDto })
  @Resource(CasbinResource.ROOM)
  @Action(CasbinAction.READ)
  async findAvailableRooms(@Query() query: FindAvailableRoomsDto, @Req() req: any): Promise<FindAvailableRoomsResponse> {
    // Nếu tenantId không được cung cấp trong query, sử dụng từ token
    const tenantId = query.tenantId || req.user?.tenantId;
    const hotelId = query.hotelId || req.user?.hotelId;

    const findRequest: FindAvailableRoomsRequest = {
      tenantId,
      hotelId,
      checkInDate: query.date.toISOString().split('T')[0] + ' ' + query.startTime,
      checkOutDate: query.date.toISOString().split('T')[0] + ' ' + query.endTime,
      guestCount: 1, // Default guest count
      roomTypeId: query.roomTypeId,
    };

    const response = await firstValueFrom(this.inventoryService.findAvailableRooms(findRequest));
    return handleNatsResponse(response, 'Failed to find available rooms', HttpStatus.INTERNAL_SERVER_ERROR);
  }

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

    const checkRequest: CheckAvailabilityRequest = {
      tenantId,
      hotelId,
      roomIds: query.roomId ? [query.roomId] : undefined,
      checkInDate: query.date.toISOString().split('T')[0] + ' ' + query.startTime,
      checkOutDate: query.date.toISOString().split('T')[0] + ' ' + query.endTime,
    };

    const response = await firstValueFrom(this.inventoryService.checkRoomAvailability(checkRequest));
    return handleNatsResponse(response, 'Failed to check room availability', HttpStatus.INTERNAL_SERVER_ERROR);
  }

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

    const bookingRequest: BookingRequest = {
      tenantId,
      hotelId,
      roomIds: [bookingData.roomId],
      bookingId: bookingData.bookingId,
      checkInDate: bookingData.date.toISOString().split('T')[0],
      checkOutDate: bookingData.date.toISOString().split('T')[0],
      startTime: bookingData.startTime,
      endTime: bookingData.endTime,
    };

    const response = await firstValueFrom(this.inventoryService.bookRoom(bookingRequest));
    return handleNatsResponse(response, 'Failed to book room', HttpStatus.BAD_REQUEST);
  }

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

    const statusRequest: GetRoomStatusRequest = {
      tenantId,
      hotelId,
      date: query.date.toISOString().split('T')[0], // Convert Date to string format
    };

    const response = await firstValueFrom(this.inventoryService.getRoomStatusByDate(statusRequest));
    return handleNatsResponse(response, 'Failed to get room status', HttpStatus.INTERNAL_SERVER_ERROR);
  }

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

  @Post('room-types')
  @ApiOperation({ summary: 'Create a new room type' })
  @ApiResponse({ status: 201, description: 'Room type created successfully', type: RoomTypeDto })
  @Resource(CasbinResource.ROOM)
  @Action(CasbinAction.CREATE)
  async createRoomType(@Body() roomTypeData: CreateRoomTypeDto, @Req() req: any): Promise<CreateRoomTypeResponse> {
    const tenantId = roomTypeData.tenantId || req.user?.tenantId;
    const hotelId = roomTypeData.hotelId || req.user?.hotelId;

    const roomTypeRequest: CreateRoomTypeRequest = {
      ...roomTypeData,
      tenantId,
      hotelId,
      description: roomTypeData.description || '', // Provide default empty string if not provided
    };

    const response = await firstValueFrom(this.inventoryService.createRoomType(roomTypeRequest));
    return handleNatsResponse(response, 'Failed to create room type', HttpStatus.BAD_REQUEST);
  }

  @Put('room-types/:id')
  @ApiOperation({ summary: 'Update a room type' })
  @ApiResponse({ status: 200, description: 'Room type updated successfully', type: RoomTypeDto })
  @Resource(CasbinResource.ROOM)
  @Action(CasbinAction.UPDATE)
  async updateRoomType(@Param('id') id: string, @Body() roomTypeData: UpdateRoomTypeDto, @Req() req: any): Promise<UpdateRoomTypeResponse> {
    const updateRequest: UpdateRoomTypeRequest = {
      id,
      ...roomTypeData,
      tenantId: roomTypeData.tenantId || req.user?.tenantId,
      hotelId: roomTypeData.hotelId || req.user?.hotelId,
    };

    const response = await firstValueFrom(this.inventoryService.updateRoomType(id, updateRequest));
    return handleNatsResponse(response, 'Failed to update room type', HttpStatus.BAD_REQUEST);
  }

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
    const params: GetAlternativeRoomsRequest = {
      tenantId: tenantId || req.user?.tenantId,
      hotelId: hotelId || req.user?.hotelId,
      roomId,
      guestCount: guestCount || 1,
      criteria: {
        checkInDate: checkInDate || new Date().toISOString().split('T')[0],
        checkOutDate: checkOutDate || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      },
    };

    const response = await firstValueFrom(this.inventoryService.getAlternativeRooms(params));
    return handleNatsResponse(response, 'Failed to get alternative rooms', HttpStatus.INTERNAL_SERVER_ERROR);
  }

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
}
