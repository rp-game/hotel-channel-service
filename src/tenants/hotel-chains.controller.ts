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
import { BrandStandardsDto } from './dto/hotel-chains-request.dto';
// Import from contracts (centralized)
import {
  CreateHotelChainDto,
  UpdateHotelChainDto,
  HotelChainResponseDto,
  HotelChainListResponseDto,
  CreateHotelDto,
  HotelDto,
  HotelListResponseDto,
} from '@hotel/contracts/tenants';

@ApiTags('hotel-chains')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('hotel-chains')
export class HotelChainsController {
  constructor(private readonly hotelChainsService: HotelChainsService) {}

  /**
   * @endpoint GET /hotel-chains
   * @summary Get all hotel chains
   *
   * @swagger_request Query params: country?, region?, status?
   * @swagger_response HotelChainListResponseDto (200)
   *
   * @function_input req: any (user context), country?: string, region?: string, status?: string (from @Query)
   * @function_output Promise<hotel chains list>
   *
   * @nats_pattern hotel-chains.findAll
   * @nats_request { country?, region?, status?, tenantId? }
   * @nats_response NatsResponse<hotel chains array>
   *
   * @contract_match YES
   * @verified_date 2026-02-15
   * @deep_verify YES - Contracts verified: Query params → NATS → HotelChainListResponseDto
   * @notes Returns hotel chains with optional filters; PLATFORM_ADMIN sees all, CHAIN_OWNER sees only their chain (auto-filtered by tenantId)
   */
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

  /**
   * @endpoint GET /hotel-chains/:id
   * @summary Get a hotel chain by ID
   *
   * @swagger_request Path param: id
   * @swagger_response Hotel chain details (200, 404)
   *
   * @function_input id: string (from @Param)
   * @function_output Promise<hotel chain>
   *
   * @nats_pattern hotel-chains.findById
   * @nats_request { id }
   * @nats_response NatsResponse<hotel chain>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Returns hotel chain details: name, headquarters, total hotels, brand standards, contact info
   */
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

  /**
   * @endpoint POST /hotel-chains
   * @summary Create a new hotel chain
   *
   * @swagger_request CreateHotelChainDto
   * @swagger_response HotelChainResponseDto (201)
   *
   * @function_input createHotelChainDto: CreateHotelChainDto (from @Body)
   * @function_output Promise<HotelChainResponseDto>
   *
   * @nats_pattern hotel-chains.create
   * @nats_request CreateHotelChainDto
   * @nats_response NatsResponse<HotelChainResponseDto>
   *
   * @contract_match YES
   * @verified_date 2026-02-15
   * @deep_verify YES - Contracts verified: CreateHotelChainDto → NATS → HotelChainResponseDto
   * @notes Creates new hotel chain with tenant; includes name, headquarters location, contact, brand standards
   */
  @Post()
  @Resource(CasbinResource.HOTEL_CHAIN)
  @Action(CasbinAction.CREATE)
  @ApiOperation({ summary: 'Create a new hotel chain' })
  @ApiBody({ type: CreateHotelChainDto })
  @ApiResponse({ status: 201, description: 'Hotel chain created successfully', type: HotelChainResponseDto })
  async create(@Body() createHotelChainDto: CreateHotelChainDto) {
    const response = await this.hotelChainsService.create(createHotelChainDto);
    return response;
  }

  /**
   * @endpoint POST /hotel-chains/admin/fix-orphaned-hotels
   * @summary Admin: Fix orphaned hotels by creating missing tenant records
   *
   * @swagger_request none
   * @swagger_response { fixed, failed, total } (200)
   *
   * @function_input none
   * @function_output Promise<{ fixed: number, failed: number, total: number }>
   *
   * @nats_pattern hotel-chains.fixOrphanedHotels
   * @nats_request none
   * @nats_response NatsResponse<fix results>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Admin utility to fix hotels missing tenant records; creates missing tenant entries; returns fix summary
   */
  @Post('admin/fix-orphaned-hotels')
  @Resource(CasbinResource.HOTEL_CHAIN)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Admin: Fix orphaned hotels by creating missing tenant records' })
  @ApiResponse({ status: 200, description: 'Orphaned hotels fixed', schema: { example: { fixed: 2, failed: 0, total: 2 } } })
  async fixOrphanedHotels() {
    const response = await this.hotelChainsService.fixOrphanedHotels();
    return response;
  }

  /**
   * @endpoint PATCH /hotel-chains/:id
   * @summary Update a hotel chain (partial)
   *
   * @swagger_request Path param: id; Body: UpdateHotelChainDto
   * @swagger_response Updated hotel chain (200, 404)
   *
   * @function_input id: string (from @Param), updateHotelChainDto: UpdateHotelChainDto (from @Body)
   * @function_output Promise<updated hotel chain>
   *
   * @nats_pattern hotel-chains.update
   * @nats_request { id, ...UpdateHotelChainDto }
   * @nats_response NatsResponse<updated hotel chain>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Partial update of hotel chain; updates only provided fields; allows updating name, contact, brand standards
   */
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

  /**
   * @endpoint PUT /hotel-chains/:id
   * @summary Update a hotel chain (full)
   *
   * @swagger_request Path param: id; Body: UpdateHotelChainDto
   * @swagger_response Updated hotel chain (200, 404)
   *
   * @function_input id: string (from @Param), updateHotelChainDto: UpdateHotelChainDto (from @Body)
   * @function_output Promise<updated hotel chain>
   *
   * @nats_pattern hotel-chains.update
   * @nats_request { id, ...UpdateHotelChainDto }
   * @nats_response NatsResponse<updated hotel chain>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Full update of hotel chain; replaces all editable fields; uses same service method as PATCH
   */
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

  /**
   * @endpoint DELETE /hotel-chains/:id
   * @summary Delete a hotel chain
   *
   * @swagger_request Path param: id
   * @swagger_response Success object { success: boolean } (200, 404)
   *
   * @function_input id: string (from @Param)
   * @function_output Promise<{ success: boolean }>
   *
   * @nats_pattern hotel-chains.delete
   * @nats_request { id }
   * @nats_response NatsResponse<{ success: boolean }>
   *
   * @contract_match YES
   * @verified_date 2026-02-15
   * @deep_verify YES - Contracts verified: DELETE id → NATS → success response
   * @notes Deletes hotel chain; may cascade delete or orphan hotels based on business logic; requires DELETE permission
   */
  @Delete(':id')
  @Resource(CasbinResource.HOTEL_CHAIN)
  @Action(CasbinAction.DELETE)
  @ApiOperation({ summary: 'Delete a hotel chain' })
  @ApiParam({ name: 'id', description: 'Hotel Chain ID' })
  @ApiResponse({ status: 200, description: 'Hotel chain deleted successfully', schema: { type: 'object', properties: { success: { type: 'boolean' } } } })
  @ApiResponse({ status: 404, description: 'Hotel chain not found' })
  async remove(@Param('id') id: string) {
    const response = await this.hotelChainsService.remove(id);
    return response;
  }

  /**
   * @endpoint GET /hotel-chains/:id/hotels
   * @summary Get all hotels in a chain
   *
   * @swagger_request Path param: id; Query params: city?, country?, status?
   * @swagger_response HotelListResponseDto (200)
   *
   * @function_input chainId: string (from @Param 'id'), city?: string, country?: string, status?: string (from @Query)
   * @function_output Promise<HotelListResponseDto>
   *
   * @nats_pattern hotel-chains.getChainHotels
   * @nats_request { chainId, city?, country?, status? }
   * @nats_response NatsResponse<Hotel[]>
   *
   * @contract_match YES
   * @verified_date 2026-02-15
   * @deep_verify YES - Contracts verified: Path/Query params → NATS → HotelListResponseDto
   * @notes Returns all hotels in chain with optional filters; wraps Hotel[] array in pagination format for frontend compatibility
   */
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

  /**
   * @endpoint POST /hotel-chains/:id/hotels
   * @summary Add a hotel to the chain
   *
   * @swagger_request Path param: id; Body: CreateHotelDto
   * @swagger_response HotelDto (201, 400, 404, 500)
   *
   * @function_input chainId: string (from @Param 'id'), createHotelDto: CreateHotelDto (from @Body)
   * @function_output Promise<HotelDto>
   *
   * @nats_pattern hotel-chains.addHotelToChain
   * @nats_request { chainId, ...CreateHotelDto }
   * @nats_response NatsResponse<HotelDto>
   *
   * @contract_match YES
   * @verified_date 2026-02-15
   * @deep_verify YES - Contracts verified: CreateHotelDto → NATS → HotelDto
   * @notes Adds new hotel to chain; creates hotel with chain association; inherits chain brand standards
   */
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

  /**
   * @endpoint DELETE /hotel-chains/:chainId/hotels/:hotelId
   * @summary Remove a hotel from the chain
   *
   * @swagger_request Path params: chainId, hotelId
   * @swagger_response Success message (200)
   *
   * @function_input chainId: string (from @Param), hotelId: string (from @Param)
   * @function_output Promise<remove result>
   *
   * @nats_pattern hotel-chains.removeHotelFromChain
   * @nats_request { chainId, hotelId }
   * @nats_response NatsResponse<remove result>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Removes hotel from chain; may convert to independent hotel or delete based on business logic
   */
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

  /**
   * @endpoint GET /hotel-chains/:id/analytics
   * @summary Get hotel chain analytics and metrics
   *
   * @swagger_request Path param: id; Query param: period? (daily/weekly/monthly)
   * @swagger_response Chain analytics data (200)
   *
   * @function_input chainId: string (from @Param 'id'), period?: 'daily' | 'weekly' | 'monthly' (from @Query)
   * @function_output Promise<chain analytics>
   *
   * @nats_pattern hotel-chains.getChainAnalytics
   * @nats_request { chainId, period? }
   * @nats_response NatsResponse<chain analytics>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Returns chain-wide analytics: total revenue, occupancy rates, performance metrics, aggregated across all hotels in chain
   */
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

  /**
   * @endpoint GET /hotel-chains/:id/performance
   * @summary Get hotel chain performance comparison
   *
   * @swagger_request Path param: id; Query param: metric? (occupancy/revenue/adr/revpar)
   * @swagger_response Chain performance data (200)
   *
   * @function_input chainId: string (from @Param 'id'), metric?: 'occupancy' | 'revenue' | 'adr' | 'revpar' (from @Query)
   * @function_output Promise<chain performance>
   *
   * @nats_pattern hotel-chains.getChainPerformance
   * @nats_request { chainId, metric? }
   * @nats_response NatsResponse<chain performance>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Returns performance comparison across chain hotels; supports metrics: occupancy, revenue, ADR (average daily rate), RevPAR (revenue per available room)
   */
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

  /**
   * @endpoint POST /hotel-chains/:id/standards
   * @summary Set brand standards for the hotel chain
   *
   * @swagger_request Path param: id; Body: BrandStandardsDto
   * @swagger_response Success message (200)
   *
   * @function_input chainId: string (from @Param 'id'), standardsDto: BrandStandardsDto (from @Body)
   * @function_output Promise<updated standards>
   *
   * @nats_pattern hotel-chains.setBrandStandards
   * @nats_request { chainId, ...BrandStandardsDto }
   * @nats_response NatsResponse<updated standards>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Sets brand standards for chain; includes service quality, amenity requirements, design guidelines; propagates to member hotels
   */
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

  /**
   * @endpoint GET /hotel-chains/:id/standards
   * @summary Get brand standards for the hotel chain
   *
   * @swagger_request Path param: id
   * @swagger_response Brand standards data (200)
   *
   * @function_input chainId: string (from @Param 'id')
   * @function_output Promise<brand standards>
   *
   * @nats_pattern hotel-chains.getBrandStandards
   * @nats_request { chainId }
   * @nats_response NatsResponse<brand standards>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Returns chain brand standards: service requirements, amenity specifications, quality benchmarks, design guidelines
   */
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

  /**
   * @endpoint POST /hotel-chains/:id/loyalty-sync
   * @summary Sync loyalty programs across chain hotels
   *
   * @swagger_request Path param: id
   * @swagger_response Sync result (200)
   *
   * @function_input chainId: string (from @Param 'id')
   * @function_output Promise<sync result>
   *
   * @nats_pattern hotel-chains.syncLoyaltyPrograms
   * @nats_request { chainId }
   * @nats_response NatsResponse<sync result>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Synchronizes loyalty programs across all hotels in chain; ensures consistent point earning/redemption; updates member benefits
   */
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