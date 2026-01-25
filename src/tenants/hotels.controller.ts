import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query, UseGuards, HttpStatus, HttpException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { firstValueFrom } from 'rxjs';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource } from '../casbin/interfaces/casbin.constants';
import { CasbinAction } from '../casbin/interfaces/casbin.constants';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { HotelsService, Hotel, HotelWithRoomCount, HotelWithStats, Room } from './hotels.service';
import {
  CreateHotelDto,
  UpdateHotelDto,
  HotelSettingsDto,
  CreateHotelResponseDto,
  UpdateHotelResponseDto,
} from './dto/hotels.dto';
import {
  HotelResponseDto,
  HotelWithRoomCountDto,
  HotelWithStatsDto,
  RoomResponseDto,
} from './dto/hotels-response.dto';
import { HotelOperationSettingsResponseDto } from '../rooms/dto/rooms-response.dto';

@ApiTags('hotels')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('hotels')
export class HotelsController {
  constructor(private readonly hotelsService: HotelsService) {}

  @Get()
  @Resource(CasbinResource.HOTEL)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get all hotels' })
  @ApiQuery({ name: 'chainId', required: false, description: 'Filter by hotel chain ID' })
  @ApiQuery({ name: 'city', required: false, description: 'Filter by city' })
  @ApiQuery({ name: 'country', required: false, description: 'Filter by country' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter by status' })
  @ApiResponse({ status: 200, description: 'Return all hotels', type: [HotelWithRoomCountDto] })
  async findAll(
    @Query('chainId') chainId?: string,
    @Query('city') city?: string,
    @Query('country') country?: string,
    @Query('status') status?: string,
  ): Promise<HotelWithRoomCount[]> {
    const response = await firstValueFrom(
      this.hotelsService.findAll({ chainId, city, country, status })
    );
    return handleNatsResponse(
      response,
      'Failed to get hotels',
      HttpStatus.INTERNAL_SERVER_ERROR
    );
  }

  @Get(':id')
  @Resource(CasbinResource.HOTEL)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get a hotel by ID' })
  @ApiParam({ name: 'id', description: 'Hotel ID' })
  @ApiResponse({ status: 200, description: 'Return the hotel', type: HotelWithStatsDto })
  @ApiResponse({ status: 404, description: 'Hotel not found' })
  async findOne(@Param('id') id: string): Promise<HotelWithStats> {
    const response = await this.hotelsService.findOne(id);
    const result = handleNatsResponse(
      response,
      'Hotel not found',
      HttpStatus.NOT_FOUND
    );
    return result!;
  }

  @Post()
  @Resource(CasbinResource.HOTEL)
  @Action(CasbinAction.CREATE)
  @ApiOperation({ summary: 'Create a new hotel' })
  @ApiResponse({ status: 201, description: 'Hotel created successfully', type: HotelResponseDto })
  @ApiResponse({ status: 400, description: 'Bad request - Invalid data or tenant not found' })
  async create(@Body() createHotelDto: CreateHotelDto): Promise<Hotel> {
    const response = await this.hotelsService.create(createHotelDto);

    // Check errorType to determine HTTP status
    if (!response.success) {
      const status = (response as any).errorType === 'CLIENT_ERROR'
        ? HttpStatus.BAD_REQUEST  // 400
        : HttpStatus.INTERNAL_SERVER_ERROR;  // 500

      throw new HttpException(response.message || 'Failed to create hotel', status);
    }

    return response.data!;
  }

  @Patch(':id')
  @Resource(CasbinResource.HOTEL)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Update a hotel (partial)' })
  @ApiParam({ name: 'id', description: 'Hotel ID' })
  @ApiResponse({ status: 200, description: 'Hotel updated successfully', type: HotelResponseDto })
  @ApiResponse({ status: 404, description: 'Hotel not found' })
  async update(@Param('id') id: string, @Body() updateHotelDto: UpdateHotelDto): Promise<Hotel> {
    const response = await this.hotelsService.update(id, updateHotelDto);
    const result = handleNatsResponse(
      response,
      'Hotel not found',
      HttpStatus.NOT_FOUND
    );
    return result!;
  }

  @Put(':id')
  @Resource(CasbinResource.HOTEL)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Update a hotel (full)' })
  @ApiParam({ name: 'id', description: 'Hotel ID' })
  @ApiResponse({ status: 200, description: 'Hotel updated successfully', type: HotelResponseDto })
  @ApiResponse({ status: 404, description: 'Hotel not found' })
  async updateFull(@Param('id') id: string, @Body() updateHotelDto: UpdateHotelDto): Promise<Hotel> {
    const response = await this.hotelsService.update(id, updateHotelDto);
    const result = handleNatsResponse(
      response,
      'Hotel not found',
      HttpStatus.NOT_FOUND
    );
    return result!;
  }

  @Delete(':id')
  @Resource(CasbinResource.HOTEL)
  @Action(CasbinAction.DELETE)
  @ApiOperation({ summary: 'Delete a hotel' })
  @ApiParam({ name: 'id', description: 'Hotel ID' })
  @ApiResponse({ status: 200, description: 'Hotel deleted successfully' })
  @ApiResponse({ status: 400, description: 'Cannot delete hotel with active bookings' })
  @ApiResponse({ status: 404, description: 'Hotel not found' })
  async remove(@Param('id') id: string): Promise<{ message: string }> {
    const response = await this.hotelsService.remove(id);

    // Check errorType to determine HTTP status
    if (!response.success) {
      const status = (response as any).errorType === 'CLIENT_ERROR'
        ? HttpStatus.BAD_REQUEST  // 400
        : HttpStatus.NOT_FOUND;  // 404 for not found

      throw new HttpException(response.message || 'Failed to delete hotel', status);
    }

    return response.data!;
  }

  @Post(':id/status')
  @Resource(CasbinResource.HOTEL)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Update hotel status' })
  @ApiParam({ name: 'id', description: 'Hotel ID' })
  @ApiResponse({ status: 200, description: 'Hotel status updated successfully', type: HotelWithStatsDto })
  @ApiResponse({ status: 404, description: 'Hotel not found' })
  async updateStatus(
    @Param('id') id: string,
    @Body() statusDto: { status: 'ACTIVE' | 'INACTIVE' | 'MAINTENANCE' | 'CLOSED' },
  ): Promise<HotelWithStats> {
    const response = await this.hotelsService.updateStatus(id, statusDto.status);
    return handleNatsResponse(
      response,
      'Hotel not found',
      HttpStatus.NOT_FOUND
    );
  }

  @Get(':id/rooms')
  @Resource(CasbinResource.ROOM)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get all rooms for a hotel' })
  @ApiParam({ name: 'id', description: 'Hotel ID' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter by room status' })
  @ApiQuery({ name: 'floor', required: false, description: 'Filter by floor' })
  @ApiResponse({ status: 200, description: 'Return hotel rooms', type: [RoomResponseDto] })
  async getHotelRooms(
    @Param('id') hotelId: string,
    @Query('status') status?: string,
    @Query('floor') floor?: number
  ): Promise<Room[]> {
    const response = await this.hotelsService.getHotelRooms(hotelId, { status, floor });
    return handleNatsResponse(
      response,
      'Failed to get hotel rooms',
      HttpStatus.INTERNAL_SERVER_ERROR
    );
  }

  @Get(':id/analytics')
  @Resource(CasbinResource.HOTEL)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get hotel analytics and metrics' })
  @ApiParam({ name: 'id', description: 'Hotel ID' })
  @ApiQuery({
    name: 'period',
    required: false,
    description: 'Analytics period (daily, weekly, monthly)',
    enum: ['daily', 'weekly', 'monthly'],
  })
  @ApiResponse({ status: 200, description: 'Return hotel analytics' })
  async getHotelAnalytics(
    @Param('id') hotelId: string,
    @Query('period') period?: 'daily' | 'weekly' | 'monthly'
  ): Promise<any> {
    const response = await this.hotelsService.getHotelAnalytics(hotelId, period);
    return handleNatsResponse(
      response,
      'Failed to get hotel analytics',
      HttpStatus.INTERNAL_SERVER_ERROR
    );
  }

  @Post(':id/settings')
  @Resource(CasbinResource.HOTEL)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Update hotel operational settings' })
  @ApiParam({ name: 'id', description: 'Hotel ID' })
  @ApiResponse({ status: 200, description: 'Hotel settings updated successfully' })
  @ApiResponse({ status: 400, description: 'Invalid settings' })
  async updateSettings(
    @Param('id') id: string,
    @Body() settingsDto: HotelSettingsDto
  ): Promise<any> {
    const response = await this.hotelsService.updateSettings(id, settingsDto);
    return handleNatsResponse(
      response,
      'Failed to update hotel settings',
      HttpStatus.BAD_REQUEST
    );
  }

  @Get(':id/settings')
  @Resource(CasbinResource.HOTEL)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get hotel operational settings' })
  @ApiParam({ name: 'id', description: 'Hotel ID' })
  @ApiResponse({
    status: 200,
    description: 'Hotel operational settings retrieved successfully',
    type: HotelOperationSettingsResponseDto
  })
  @ApiResponse({ status: 404, description: 'Hotel not found' })
  async getSettings(@Param('id') id: string): Promise<any> {
    const response = await this.hotelsService.getSettings(id);
    return handleNatsResponse(
      response,
      'Hotel not found',
      HttpStatus.NOT_FOUND
    );
  }

  @Get(':id/configuration')
  @Resource(CasbinResource.HOTEL)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get hotel configuration' })
  @ApiParam({ name: 'id', description: 'Hotel ID' })
  @ApiResponse({ status: 200, description: 'Return hotel configuration' })
  async getConfiguration(@Param('id') id: string) {
    const response = await this.hotelsService.getConfiguration(id);
    return response;
  }
}
