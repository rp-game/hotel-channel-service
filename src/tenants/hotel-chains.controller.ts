import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query, UseGuards, HttpStatus, Req } from '@nestjs/common';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery, ApiBearerAuth, ApiBody } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource } from '../casbin/interfaces/casbin.constants';
import { CasbinAction } from '../casbin/interfaces/casbin.constants';
import { HotelChainsService } from './hotel-chains.service';
import {
  CreateHotelChainDto,
  UpdateHotelChainDto,
  BrandStandardsDto,
  HotelChainListResponseDto
} from './dto/hotel-chains-request.dto';
import { CreateHotelDto, HotelDto, HotelListResponseDto } from './dto/hotels.dto';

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
  @ApiResponse({ status: 200, description: 'Return all hotel chains', type: HotelChainListResponseDto })
  async findAll(
    @Req() req: any,
    @Query('country') country?: string,
    @Query('region') region?: string,
    @Query('status') status?: string,
  ) {
    // Auto-inject tenantId based on user role
    let tenantId: string | undefined;

    const userRoles = req.user?.roles || [];
    const isPlatformAdmin = userRoles.includes('PLATFORM_ADMIN');

    // PLATFORM_ADMIN sees all chains (no filter)
    // CHAIN_OWNER sees only their chain
    if (!isPlatformAdmin && req.user?.tenantId) {
      tenantId = req.user.tenantId;
    }

    const response = await this.hotelChainsService.findAll({
      country,
      region,
      status,
      tenantId,
    });
    return response;
  }

  @Get(':id')
  @Resource(CasbinResource.HOTEL_CHAIN)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get a hotel chain by ID' })
  @ApiParam({ name: 'id', description: 'Hotel Chain ID' })
  @ApiResponse({ status: 200, description: 'Return the hotel chain' })
  @ApiResponse({ status: 404, description: 'Hotel chain not found' })
  async findOne(@Param('id') id: string) {
    const response = await this.hotelChainsService.findOne(id);
    return response;
  }

  @Post()
  @Resource(CasbinResource.HOTEL_CHAIN)
  @Action(CasbinAction.CREATE)
  @ApiOperation({ summary: 'Create a new hotel chain' })
  @ApiResponse({ status: 201, description: 'Hotel chain created successfully' })
  async create(@Body() createHotelChainDto: CreateHotelChainDto) {
    const response = await this.hotelChainsService.create(createHotelChainDto);
    return response;
  }

  @Post('admin/fix-orphaned-hotels')
  @Resource(CasbinResource.HOTEL_CHAIN)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Admin: Fix orphaned hotels by creating missing tenant records' })
  @ApiResponse({ status: 200, description: 'Orphaned hotels fixed', schema: { example: { fixed: 2, failed: 0, total: 2 } } })
  async fixOrphanedHotels() {
    const response = await this.hotelChainsService.fixOrphanedHotels();
    return response;
  }

  @Patch(':id')
  @Resource(CasbinResource.HOTEL_CHAIN)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Update a hotel chain (partial)' })
  @ApiParam({ name: 'id', description: 'Hotel Chain ID' })
  @ApiResponse({ status: 200, description: 'Hotel chain updated successfully' })
  @ApiResponse({ status: 404, description: 'Hotel chain not found' })
  async update(@Param('id') id: string, @Body() updateHotelChainDto: UpdateHotelChainDto) {
    const response = await this.hotelChainsService.update(id, updateHotelChainDto);
    return response;
  }

  @Put(':id')
  @Resource(CasbinResource.HOTEL_CHAIN)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Update a hotel chain (full)' })
  @ApiParam({ name: 'id', description: 'Hotel Chain ID' })
  @ApiResponse({ status: 200, description: 'Hotel chain updated successfully' })
  @ApiResponse({ status: 404, description: 'Hotel chain not found' })
  async updateFull(@Param('id') id: string, @Body() updateHotelChainDto: UpdateHotelChainDto) {
    const response = await this.hotelChainsService.update(id, updateHotelChainDto);
    return response;
  }

  @Delete(':id')
  @Resource(CasbinResource.HOTEL_CHAIN)
  @Action(CasbinAction.DELETE)
  @ApiOperation({ summary: 'Delete a hotel chain' })
  @ApiParam({ name: 'id', description: 'Hotel Chain ID' })
  @ApiResponse({ status: 200, description: 'Hotel chain deleted successfully' })
  @ApiResponse({ status: 404, description: 'Hotel chain not found' })
  async remove(@Param('id') id: string) {
    const response = await this.hotelChainsService.remove(id);
    return response;
  }

  @Get(':id/hotels')
  @Resource(CasbinResource.HOTEL)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get all hotels in a chain' })
  @ApiParam({ name: 'id', description: 'Hotel Chain ID' })
  @ApiQuery({ name: 'city', required: false, description: 'Filter by city' })
  @ApiQuery({ name: 'country', required: false, description: 'Filter by country' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter by status' })
  @ApiResponse({ status: 200, description: 'Return hotels in the chain', type: HotelListResponseDto })
  async getChainHotels(
    @Param('id') chainId: string,
    @Query('city') city?: string,
    @Query('country') country?: string,
    @Query('status') status?: string,
  ) {
    // Service returns Hotel[] array (no pagination support yet)
    const hotels = await this.hotelChainsService.getChainHotels(chainId, { city, country, status });
    // Wrap in HotelListResponseDto format for frontend
    return {
      data: hotels || [],
      total: hotels?.length || 0,
      page: 1,
      limit: hotels?.length || 0,
      totalPages: 1
    };
  }

  @Post(':id/hotels')
  @Resource(CasbinResource.HOTEL)
  @Action(CasbinAction.CREATE)
  @ApiOperation({ summary: 'Add a hotel to the chain' })
  @ApiParam({ name: 'id', description: 'Hotel Chain ID' })
  @ApiBody({ type: CreateHotelDto })
  @ApiResponse({ status: 201, description: 'Hotel added to chain successfully', type: HotelDto })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  @ApiResponse({ status: 404, description: 'Hotel chain not found' })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  async addHotelToChain(@Param('id') chainId: string, @Body() createHotelDto: CreateHotelDto) {
    const response = await this.hotelChainsService.addHotelToChain(chainId, createHotelDto);
    return response;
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
    const response = await this.hotelChainsService.removeHotelFromChain(chainId, hotelId);
    return response;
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
    const response = await this.hotelChainsService.getChainAnalytics(chainId, period);
    return response;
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
    const response = await this.hotelChainsService.getChainPerformance(chainId, metric);
    return response;
  }

  @Post(':id/standards')
  @Resource(CasbinResource.HOTEL_CHAIN)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Set brand standards for the hotel chain' })
  @ApiParam({ name: 'id', description: 'Hotel Chain ID' })
  @ApiResponse({ status: 200, description: 'Brand standards updated successfully' })
  async setBrandStandards(@Param('id') chainId: string, @Body() standardsDto: BrandStandardsDto) {
    const response = await this.hotelChainsService.setBrandStandards(chainId, standardsDto);
    return response;
  }

  @Get(':id/standards')
  @Resource(CasbinResource.HOTEL_CHAIN)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get brand standards for the hotel chain' })
  @ApiParam({ name: 'id', description: 'Hotel Chain ID' })
  @ApiResponse({ status: 200, description: 'Return brand standards' })
  async getBrandStandards(@Param('id') chainId: string) {
    const response = await this.hotelChainsService.getBrandStandards(chainId);
    return response;
  }

  @Post(':id/loyalty-sync')
  @Resource(CasbinResource.HOTEL_CHAIN)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Sync loyalty programs across chain hotels' })
  @ApiParam({ name: 'id', description: 'Hotel Chain ID' })
  @ApiResponse({ status: 200, description: 'Loyalty programs synced successfully' })
  async syncLoyaltyPrograms(@Param('id') chainId: string) {
    const response = await this.hotelChainsService.syncLoyaltyPrograms(chainId);
    return response;
  }
}