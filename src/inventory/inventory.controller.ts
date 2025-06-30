import { Controller, Get, Post, Body, Query, UseGuards, Req } from '@nestjs/common';
import { InventoryService } from './inventory.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Public } from '../auth/decorators/public.decorator';
import { ApiTags, ApiOperation, ApiQuery, ApiBody, ApiResponse } from '@nestjs/swagger';
import { FindAvailableRoomsDto } from './dto/find-available-rooms.dto';
import { CheckRoomAvailableDto } from './dto/check-room-available.dto';
import { BookRoomDto } from './dto/book-room.dto';
import { GetRoomStatusDto } from './dto/get-room-status.dto';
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
  @ApiResponse({ status: 200, description: 'Returns list of all rooms' })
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

  @Get('rooms/available')
  @ApiOperation({ summary: 'Find available rooms' })
  @ApiResponse({ status: 200, description: 'Returns list of available rooms' })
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
  @ApiResponse({ status: 200, description: 'Returns availability status of the room' })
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
  @ApiResponse({ status: 200, description: 'Returns booking confirmation' })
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
}
