import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource } from '../casbin/interfaces/casbin.constants';
import { CasbinAction } from '../casbin/interfaces/casbin.constants';
import { HotelsService } from './hotels.service';
import {
  CreateHotelDto,
  UpdateHotelDto,
  HotelSettingsDto,
  CreateHotelResponseDto,
  UpdateHotelResponseDto,
} from './dto/hotels.dto';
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
  @ApiResponse({ status: 200, description: 'Return all hotels' })
  async findAll(
    @Query('chainId') chainId?: string,
    @Query('city') city?: string,
    @Query('country') country?: string,
    @Query('status') status?: string,
  ) {
    const response = await this.hotelsService.findAll({ chainId, city, country, status });
    return response;
  }

  @Get(':id')
  @Resource(CasbinResource.HOTEL)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get a hotel by ID' })
  @ApiParam({ name: 'id', description: 'Hotel ID' })
  @ApiResponse({ status: 200, description: 'Return the hotel' })
  @ApiResponse({ status: 404, description: 'Hotel not found' })
  async findOne(@Param('id') id: string) {
    const response = await this.hotelsService.findOne(id);
    return response;
  }

  @Post()
  @Resource(CasbinResource.HOTEL)
  @Action(CasbinAction.CREATE)
  @ApiOperation({ summary: 'Create a new hotel' })
  @ApiResponse({ status: 201, description: 'Hotel created successfully', type: CreateHotelResponseDto })
  async create(@Body() createHotelDto: CreateHotelDto) {
    const response = await this.hotelsService.create(createHotelDto);
    return response;
  }

  @Patch(':id')
  @Resource(CasbinResource.HOTEL)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Update a hotel (partial)' })
  @ApiParam({ name: 'id', description: 'Hotel ID' })
  @ApiResponse({ status: 200, description: 'Hotel updated successfully' })
  @ApiResponse({ status: 404, description: 'Hotel not found' })
  async update(@Param('id') id: string, @Body() updateHotelDto: UpdateHotelDto) {
    const response = await this.hotelsService.update(id, updateHotelDto);
    return response;
  }

  @Put(':id')
  @Resource(CasbinResource.HOTEL)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Update a hotel (full)' })
  @ApiParam({ name: 'id', description: 'Hotel ID' })
  @ApiResponse({ status: 200, description: 'Hotel updated successfully' })
  @ApiResponse({ status: 404, description: 'Hotel not found' })
  async updateFull(@Param('id') id: string, @Body() updateHotelDto: UpdateHotelDto) {
    const response = await this.hotelsService.update(id, updateHotelDto);
    return response;
  }

  @Delete(':id')
  @Resource(CasbinResource.HOTEL)
  @Action(CasbinAction.DELETE)
  @ApiOperation({ summary: 'Delete a hotel' })
  @ApiParam({ name: 'id', description: 'Hotel ID' })
  @ApiResponse({ status: 200, description: 'Hotel deleted successfully' })
  @ApiResponse({ status: 404, description: 'Hotel not found' })
  async remove(@Param('id') id: string) {
    const response = await this.hotelsService.remove(id);
    return response;
  }

  @Post(':id/status')
  @Resource(CasbinResource.HOTEL)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Update hotel status' })
  @ApiParam({ name: 'id', description: 'Hotel ID' })
  @ApiResponse({ status: 200, description: 'Hotel status updated successfully' })
  async updateStatus(
    @Param('id') id: string,
    @Body() statusDto: { status: 'ACTIVE' | 'INACTIVE' | 'MAINTENANCE' | 'CLOSED' },
  ) {
    const response = await this.hotelsService.updateStatus(id, statusDto.status);
    return response;
  }

  @Get(':id/rooms')
  @Resource(CasbinResource.ROOM)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get all rooms for a hotel' })
  @ApiParam({ name: 'id', description: 'Hotel ID' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter by room status' })
  @ApiQuery({ name: 'floor', required: false, description: 'Filter by floor' })
  @ApiResponse({ status: 200, description: 'Return hotel rooms' })
  async getHotelRooms(@Param('id') hotelId: string, @Query('status') status?: string, @Query('floor') floor?: number) {
    const response = await this.hotelsService.getHotelRooms(hotelId, { status, floor });
    return response;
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
  async getHotelAnalytics(@Param('id') hotelId: string, @Query('period') period?: 'daily' | 'weekly' | 'monthly') {
    const response = await this.hotelsService.getHotelAnalytics(hotelId, period);
    return response;
  }

  @Post(':id/settings')
  @Resource(CasbinResource.HOTEL)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Update hotel operational settings' })
  @ApiParam({ name: 'id', description: 'Hotel ID' })
  @ApiResponse({ status: 200, description: 'Hotel settings updated successfully', type: UpdateHotelResponseDto })
  async updateSettings(@Param('id') id: string, @Body() settingsDto: HotelSettingsDto) {
    const response = await this.hotelsService.updateSettings(id, settingsDto);
    return response;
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
  async getSettings(@Param('id') id: string) {
    const response = await this.hotelsService.getSettings(id);
    return response;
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
