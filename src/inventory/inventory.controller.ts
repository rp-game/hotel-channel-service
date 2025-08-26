import { Controller, Get, Post, Put, Delete, Body, Query, Param, UseGuards, Req, HttpStatus } from '@nestjs/common';
import { InventoryService } from './inventory.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Public } from '../auth/decorators/public.decorator';
import { ApiTags, ApiOperation, ApiQuery, ApiBody, ApiResponse } from '@nestjs/swagger';
import { firstValueFrom } from 'rxjs';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { FindAvailableRoomsDto } from './dto/find-available-rooms.dto';
import { CheckRoomAvailableDto } from './dto/check-room-available.dto';
import { BookRoomDto } from './dto/book-room.dto';
import { GetRoomStatusDto } from './dto/get-room-status.dto';
import { CreateRoomDto, UpdateRoomDto, CreateRoomTypeDto, UpdateRoomTypeDto } from './dto/inventory-request.dto';
import {
  RoomListResponseDto,
  RoomDetailsResponseDto,
  CreateRoomResponseDto,
  UpdateRoomResponseDto,
  AvailableRoomsResponseDto,
  RoomAvailabilityResponseDto,
  BookingConfirmationResponseDto,
  CancellationResponseDto,
  RoomStatusResponseDto,
  RoomTypeListResponseDto,
  CreateRoomTypeResponseDto,
  UpdateRoomTypeResponseDto,
  AlternativeRoomsResponseDto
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
  @ApiResponse({ status: 200, description: 'Returns list of all rooms', type: RoomListResponseDto })
  @Resource(CasbinResource.ROOM)
  @Action(CasbinAction.READ)
  async getAllRooms(
    @Query('tenantId') tenantId?: string,
    @Query('hotelId') hotelId?: string,
    @Query('status') status?: string,
    @Req() req?: any,
  ) {
    const params = {
      tenantId: tenantId || req.user?.tenantId,
      hotelId: hotelId || req.user?.hotelId,
      status,
    };
    
    return this.inventoryService.getAllRooms(params);
  }

  @Get('rooms/:id')
  @ApiOperation({ summary: 'Get a room by ID' })
  @ApiResponse({ status: 200, description: 'Returns room details', type: RoomDetailsResponseDto })
  @Resource(CasbinResource.ROOM)
  @Action(CasbinAction.READ)
  async getRoom(
    @Param('id') id: string,
    @Query('tenantId') tenantId?: string,
    @Req() req?: any,
  ) {
    const params = {
      tenantId: tenantId || req.user?.tenantId,
    };
    
    const response = await firstValueFrom(this.inventoryService.getRoom(id, params));
    return handleNatsResponse(response, 'Room not found', HttpStatus.NOT_FOUND);
  }

  @Post('rooms')
  @ApiOperation({ summary: 'Create a new room' })
  @ApiResponse({ status: 201, description: 'Room created successfully', type: CreateRoomResponseDto })
  @Resource(CasbinResource.ROOM)
  @Action(CasbinAction.CREATE)
  async createRoom(
    @Body() roomData: CreateRoomDto,
    @Req() req: any,
  ) {
    if (!roomData.tenantId && req.user?.tenantId) {
      roomData.tenantId = req.user.tenantId;
    }
    if (!roomData.hotelId && req.user?.hotelId) {
      roomData.hotelId = req.user.hotelId;
    }
    
    return this.inventoryService.createRoom(roomData);
  }

  @Put('rooms/:id')
  @ApiOperation({ summary: 'Update a room' })
  @ApiResponse({ status: 200, description: 'Room updated successfully' })
  @Resource(CasbinResource.ROOM)
  @Action(CasbinAction.UPDATE)
  async updateRoom(
    @Param('id') id: string,
    @Body() roomData: UpdateRoomDto,
    @Query('tenantId') tenantId?: string,
    @Req() req?: any,
  ) {
    const params = {
      tenantId: tenantId || req.user?.tenantId,
    };
    
    return this.inventoryService.updateRoom(id, roomData, params);
  }

  @Delete('rooms/:id')
  @ApiOperation({ summary: 'Delete a room' })
  @ApiResponse({ status: 200, description: 'Room deleted successfully' })
  @Resource(CasbinResource.ROOM)
  @Action(CasbinAction.DELETE)
  async deleteRoom(
    @Param('id') id: string,
    @Query('tenantId') tenantId?: string,
    @Req() req?: any,
  ) {
    const params = {
      tenantId: tenantId || req.user?.tenantId,
    };
    
    return this.inventoryService.deleteRoom(id, params);
  }

  @Get('rooms/available')
  @ApiOperation({ summary: 'Find available rooms' })
  @ApiResponse({ status: 200, description: 'Returns list of available rooms', type: AvailableRoomsResponseDto })
  @Resource(CasbinResource.ROOM)
  @Action(CasbinAction.READ)
  async findAvailableRooms(
    @Query() query: FindAvailableRoomsDto,
    @Req() req: any,
  ) {
    // Nếu tenantId không được cung cấp trong query, sử dụng từ token
    if (!query.tenantId && req.user?.tenantId) {
      query.tenantId = req.user.tenantId;
    }
    
    return this.inventoryService.findAvailableRooms(query);
  }

  @Get('rooms/check-availability')
  @ApiOperation({ summary: 'Check if a specific room is available' })
  @ApiResponse({ status: 200, description: 'Returns availability status of the room', type: RoomAvailabilityResponseDto })
  @Resource(CasbinResource.ROOM)
  @Action(CasbinAction.READ)
  async checkRoomAvailability(
    @Query() query: CheckRoomAvailableDto,
    @Req() req: any,
  ) {
    // Nếu tenantId không được cung cấp trong query, sử dụng từ token
    if (!query.tenantId && req.user?.tenantId) {
      query.tenantId = req.user.tenantId;
    }
    
    return this.inventoryService.checkRoomAvailability(query);
  }

  @Post('rooms/book')
  @ApiOperation({ summary: 'Book a room' })
  @ApiBody({ type: BookRoomDto, description: 'Booking details' })
  @ApiResponse({ status: 200, description: 'Returns booking confirmation', type: BookingConfirmationResponseDto })
  @Resource(CasbinResource.ROOM)
  @Action(CasbinAction.UPDATE)
  async bookRoom(
    @Body() bookingData: BookRoomDto,
    @Req() req: any,
  ) {
    // Nếu tenantId không được cung cấp trong body, sử dụng từ token
    if (!bookingData.tenantId && req.user?.tenantId) {
      bookingData.tenantId = req.user.tenantId;
    }
    
    return this.inventoryService.bookRoom(bookingData);
  }

  @Post('rooms/cancel')
  @ApiOperation({ summary: 'Cancel a room booking' })
  @ApiBody({ type: BookRoomDto, description: 'Cancellation details' })
  @ApiResponse({ status: 200, description: 'Returns cancellation confirmation' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.CANCEL)
  async cancelBooking(
    @Body() cancelData: BookRoomDto,
    @Req() req: any,
  ) {
    // Nếu tenantId không được cung cấp trong body, sử dụng từ token
    if (!cancelData.tenantId && req.user?.tenantId) {
      cancelData.tenantId = req.user.tenantId;
    }
    
    return this.inventoryService.cancelBooking(cancelData);
  }

  @Get('rooms/status')
  @ApiOperation({ summary: 'Get room status by date' })
  @ApiResponse({ status: 200, description: 'Returns status of rooms for the specified date' })
  @Resource(CasbinResource.ROOM)
  @Action(CasbinAction.READ)
  async getRoomStatusByDate(
    @Query() query: GetRoomStatusDto,
    @Req() req: any,
  ) {
    // Nếu tenantId không được cung cấp trong query, sử dụng từ token
    if (!query.tenantId && req.user?.tenantId) {
      query.tenantId = req.user.tenantId;
    }
    
    return this.inventoryService.getRoomStatusByDate(query);
  }

  // Room Types Management Endpoints
  @Get('room-types')
  @ApiOperation({ summary: 'Get all room types' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 200, description: 'Returns list of room types' })
  @Resource(CasbinResource.ROOM)
  @Action(CasbinAction.READ)
  async getRoomTypes(
    @Query('tenantId') tenantId?: string,
    @Query('hotelId') hotelId?: string,
    @Req() req?: any,
  ) {
    const params = {
      tenantId: tenantId || req.user?.tenantId,
      hotelId: hotelId || req.user?.hotelId,
    };
    
    return this.inventoryService.getRoomTypes(params);
  }

  @Post('room-types')
  @ApiOperation({ summary: 'Create a new room type' })
  @ApiResponse({ status: 201, description: 'Room type created successfully' })
  @Resource(CasbinResource.ROOM)
  @Action(CasbinAction.CREATE)
  async createRoomType(
    @Body() roomTypeData: CreateRoomTypeDto,
    @Req() req: any,
  ) {
    if (!roomTypeData.tenantId && req.user?.tenantId) {
      roomTypeData.tenantId = req.user.tenantId;
    }
    if (!roomTypeData.hotelId && req.user?.hotelId) {
      roomTypeData.hotelId = req.user.hotelId;
    }
    
    return this.inventoryService.createRoomType(roomTypeData);
  }

  @Put('room-types/:id')
  @ApiOperation({ summary: 'Update a room type' })
  @ApiResponse({ status: 200, description: 'Room type updated successfully' })
  @Resource(CasbinResource.ROOM)
  @Action(CasbinAction.UPDATE)
  async updateRoomType(
    @Param('id') id: string,
    @Body() roomTypeData: UpdateRoomTypeDto,
    @Req() req: any,
  ) {
    if (!roomTypeData.tenantId && req.user?.tenantId) {
      roomTypeData.tenantId = req.user.tenantId;
    }
    if (!roomTypeData.hotelId && req.user?.hotelId) {
      roomTypeData.hotelId = req.user.hotelId;
    }
    
    return this.inventoryService.updateRoomType(id, roomTypeData);
  }

  @Delete('room-types/:id')
  @ApiOperation({ summary: 'Delete a room type' })
  @ApiResponse({ status: 200, description: 'Room type deleted successfully' })
  @Resource(CasbinResource.ROOM)
  @Action(CasbinAction.DELETE)
  async deleteRoomType(
    @Param('id') id: string,
    @Query('tenantId') tenantId?: string,
    @Query('hotelId') hotelId?: string,
    @Req() req?: any,
  ) {
    const params = {
      tenantId: tenantId || req.user?.tenantId,
      hotelId: hotelId || req.user?.hotelId,
    };
    
    return this.inventoryService.deleteRoomType(id, params);
  }

  @Get('alternatives')
  @ApiOperation({ summary: 'Get alternative rooms for conflict resolution' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiQuery({ name: 'conflictId', required: false })
  @ApiResponse({ status: 200, description: 'Returns alternative rooms' })
  @Resource(CasbinResource.ROOM)
  @Action(CasbinAction.READ)
  async getAlternativeRooms(
    @Query('tenantId') tenantId?: string,
    @Query('hotelId') hotelId?: string,
    @Query('conflictId') conflictId?: string,
    @Req() req?: any,
  ) {
    const params = {
      tenantId: tenantId || req.user?.tenantId,
      hotelId: hotelId || req.user?.hotelId,
      conflictId,
    };
    
    return this.inventoryService.getAlternativeRooms(params);
  }
}
