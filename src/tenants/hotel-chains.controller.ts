import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource } from '../casbin/interfaces/casbin.constants';
import { CasbinAction } from '../casbin/interfaces/casbin.constants';
import { HotelChainsService } from './hotel-chains.service';

@ApiTags('hotel-chains')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('hotel-chains')
export class HotelChainsController {
  constructor(private readonly hotelChainsService: HotelChainsService) {}

  @Get()
  @Resource(CasbinResource.HOTEL_CHAIN)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get all hotel chains' })
  @ApiQuery({ name: 'country', required: false, description: 'Filter by country' })
  @ApiQuery({ name: 'region', required: false, description: 'Filter by region' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter by status' })
  @ApiResponse({ status: 200, description: 'Return all hotel chains' })
  async findAll(
    @Query('country') country?: string,
    @Query('region') region?: string,
    @Query('status') status?: string,
  ) {
    return this.hotelChainsService.findAll({ country, region, status });
  }

  @Get(':id')
  @Resource(CasbinResource.HOTEL_CHAIN)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get a hotel chain by ID' })
  @ApiParam({ name: 'id', description: 'Hotel Chain ID' })
  @ApiResponse({ status: 200, description: 'Return the hotel chain' })
  @ApiResponse({ status: 404, description: 'Hotel chain not found' })
  async findOne(@Param('id') id: string) {
    return this.hotelChainsService.findOne(id);
  }

  @Post()
  @Resource(CasbinResource.HOTEL_CHAIN)
  @Action(CasbinAction.CREATE)
  @ApiOperation({ summary: 'Create a new hotel chain' })
  @ApiResponse({ status: 201, description: 'Hotel chain created successfully' })
  async create(@Body() createHotelChainDto: any) {
    return this.hotelChainsService.create(createHotelChainDto);
  }

  @Patch(':id')
  @Resource(CasbinResource.HOTEL_CHAIN)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Update a hotel chain (partial)' })
  @ApiParam({ name: 'id', description: 'Hotel Chain ID' })
  @ApiResponse({ status: 200, description: 'Hotel chain updated successfully' })
  @ApiResponse({ status: 404, description: 'Hotel chain not found' })
  async update(@Param('id') id: string, @Body() updateHotelChainDto: any) {
    return this.hotelChainsService.update(id, updateHotelChainDto);
  }

  @Put(':id')
  @Resource(CasbinResource.HOTEL_CHAIN)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Update a hotel chain (full)' })
  @ApiParam({ name: 'id', description: 'Hotel Chain ID' })
  @ApiResponse({ status: 200, description: 'Hotel chain updated successfully' })
  @ApiResponse({ status: 404, description: 'Hotel chain not found' })
  async updateFull(@Param('id') id: string, @Body() updateHotelChainDto: any) {
    return this.hotelChainsService.update(id, updateHotelChainDto);
  }

  @Delete(':id')
  @Resource(CasbinResource.HOTEL_CHAIN)
  @Action(CasbinAction.DELETE)
  @ApiOperation({ summary: 'Delete a hotel chain' })
  @ApiParam({ name: 'id', description: 'Hotel Chain ID' })
  @ApiResponse({ status: 200, description: 'Hotel chain deleted successfully' })
  @ApiResponse({ status: 404, description: 'Hotel chain not found' })
  async remove(@Param('id') id: string) {
    return this.hotelChainsService.remove(id);
  }

  @Get(':id/hotels')
  @Resource(CasbinResource.HOTEL)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get all hotels in a chain' })
  @ApiParam({ name: 'id', description: 'Hotel Chain ID' })
  @ApiQuery({ name: 'city', required: false, description: 'Filter by city' })
  @ApiQuery({ name: 'country', required: false, description: 'Filter by country' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter by status' })
  @ApiResponse({ status: 200, description: 'Return hotels in the chain' })
  async getChainHotels(
    @Param('id') chainId: string,
    @Query('city') city?: string,
    @Query('country') country?: string,
    @Query('status') status?: string,
  ) {
    return this.hotelChainsService.getChainHotels(chainId, { city, country, status });
  }

  @Post(':id/hotels')
  @Resource(CasbinResource.HOTEL)
  @Action(CasbinAction.CREATE)
  @ApiOperation({ summary: 'Add a hotel to the chain' })
  @ApiParam({ name: 'id', description: 'Hotel Chain ID' })
  @ApiResponse({ status: 201, description: 'Hotel added to chain successfully' })
  async addHotelToChain(@Param('id') chainId: string, @Body() createHotelDto: any) {
    return this.hotelChainsService.addHotelToChain(chainId, createHotelDto);
  }

  @Delete(':chainId/hotels/:hotelId')
  @Resource(CasbinResource.HOTEL)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Remove a hotel from the chain' })
  @ApiParam({ name: 'chainId', description: 'Hotel Chain ID' })
  @ApiParam({ name: 'hotelId', description: 'Hotel ID' })
  @ApiResponse({ status: 200, description: 'Hotel removed from chain successfully' })
  async removeHotelFromChain(
    @Param('chainId') chainId: string,
    @Param('hotelId') hotelId: string,
  ) {
    return this.hotelChainsService.removeHotelFromChain(chainId, hotelId);
  }

  @Get(':id/analytics')
  @Resource(CasbinResource.HOTEL_CHAIN)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get hotel chain analytics and metrics' })
  @ApiParam({ name: 'id', description: 'Hotel Chain ID' })
  @ApiQuery({ name: 'period', required: false, description: 'Analytics period (daily, weekly, monthly)', enum: ['daily', 'weekly', 'monthly'] })
  @ApiResponse({ status: 200, description: 'Return hotel chain analytics' })
  async getChainAnalytics(
    @Param('id') chainId: string,
    @Query('period') period?: 'daily' | 'weekly' | 'monthly',
  ) {
    return this.hotelChainsService.getChainAnalytics(chainId, period);
  }

  @Get(':id/performance')
  @Resource(CasbinResource.HOTEL_CHAIN)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get hotel chain performance comparison' })
  @ApiParam({ name: 'id', description: 'Hotel Chain ID' })
  @ApiQuery({ name: 'metric', required: false, description: 'Performance metric', enum: ['occupancy', 'revenue', 'adr', 'revpar'] })
  @ApiResponse({ status: 200, description: 'Return hotel chain performance data' })
  async getChainPerformance(
    @Param('id') chainId: string,
    @Query('metric') metric?: 'occupancy' | 'revenue' | 'adr' | 'revpar',
  ) {
    return this.hotelChainsService.getChainPerformance(chainId, metric);
  }

  @Post(':id/standards')
  @Resource(CasbinResource.HOTEL_CHAIN)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Set brand standards for the hotel chain' })
  @ApiParam({ name: 'id', description: 'Hotel Chain ID' })
  @ApiResponse({ status: 200, description: 'Brand standards updated successfully' })
  async setBrandStandards(@Param('id') chainId: string, @Body() standardsDto: any) {
    return this.hotelChainsService.setBrandStandards(chainId, standardsDto);
  }

  @Get(':id/standards')
  @Resource(CasbinResource.HOTEL_CHAIN)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get brand standards for the hotel chain' })
  @ApiParam({ name: 'id', description: 'Hotel Chain ID' })
  @ApiResponse({ status: 200, description: 'Return brand standards' })
  async getBrandStandards(@Param('id') chainId: string) {
    return this.hotelChainsService.getBrandStandards(chainId);
  }

  @Post(':id/loyalty-sync')
  @Resource(CasbinResource.HOTEL_CHAIN)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Sync loyalty programs across chain hotels' })
  @ApiParam({ name: 'id', description: 'Hotel Chain ID' })
  @ApiResponse({ status: 200, description: 'Loyalty programs synced successfully' })
  async syncLoyaltyPrograms(@Param('id') chainId: string) {
    return this.hotelChainsService.syncLoyaltyPrograms(chainId);
  }
}