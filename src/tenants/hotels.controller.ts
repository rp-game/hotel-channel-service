import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query, Req, UseGuards, HttpStatus, HttpException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery, ApiBody, ApiBearerAuth } from '@nestjs/swagger';
import { firstValueFrom } from 'rxjs';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource } from '../casbin/interfaces/casbin.constants';
import { CasbinAction } from '../casbin/interfaces/casbin.constants';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { HotelsService } from './hotels.service';

// Import contracts from shared packages
import {
  HotelDto,
  HotelWithRoomCountDto,
  HotelWithStatsDto,
  RoomData,
  UpdateHotelSettingsRequestDto,
  HotelSettingsResponseDto,
} from '@hotel/contracts/inventory';

import {
  CreateHotelDto,
  UpdateHotelDto,
} from '@hotel/contracts/tenants';

import { HotelOperationSettingsResponseDto } from '../rooms/dto/rooms-response.dto';

@ApiTags('hotels')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('hotels')
export class HotelsController {
  constructor(private readonly hotelsService: HotelsService) {}

  /**
   * @endpoint GET /hotels
   * @summary Get all hotels
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiQuery(chainId, city, country, status - all optional), @ApiResponse(200, type: [HotelWithRoomCountDto])
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input chainId?: string, city?: string, country?: string, status?: string
   * @function_output Promise<HotelWithRoomCount[]> - Has explicit return type ✓
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 55)
   * @nats_pattern hotels.findAll
   * @nats_request { chainId?, city?, country?, status? }
   * @nats_response Observable<FindAllHotelsNatsResponse>
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<HotelWithRoomCount[]>
   * @uses_handleNatsResponse YES (controller line 71) with firstValueFrom wrapper
   * @response_transformation NO - Direct unwrap from NatsResponse
   *
   * @contract_match YES
   * @mismatch_details None - Full type safety and correct decorators
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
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
    @Req() req?: any,
  ): Promise<HotelWithRoomCountDto[]> {
    const tenantId = req?.user?.tenantId;
    const hotelId = req?.user?.hotelId;
    const response = await firstValueFrom(
      this.hotelsService.findAll({ chainId, city, country, status, tenantId, hotelId })
    );
    return handleNatsResponse(
      response,
      'Failed to get hotels',
      HttpStatus.INTERNAL_SERVER_ERROR
    );
  }

  /**
   * @endpoint GET /hotels/:id
   * @summary Get a hotel by ID
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiParam(id), @ApiResponse(200, type: HotelWithStatsDto), @ApiResponse(404)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input id: string
   * @function_output Promise<HotelWithStats> - Has explicit return type ✓
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 68)
   * @nats_pattern hotels.findOne
   * @nats_request { id }
   * @nats_response FindOneHotelNatsResponse (enriched with rooms and analytics)
   * @data_enrichment Service calls getHotelRooms and getBasicAnalytics to enrich response
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<HotelWithStats>
   * @uses_handleNatsResponse YES (controller line 106)
   * @response_transformation YES - Service enriches hotel data with room count and analytics
   *
   * @contract_match YES
   * @mismatch_details None - Full type safety and correct decorators
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Get(':id')
  @Resource(CasbinResource.HOTEL)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get a hotel by ID' })
  @ApiParam({ name: 'id', description: 'Hotel ID' })
  @ApiResponse({ status: 200, description: 'Return the hotel', type: HotelWithStatsDto })
  @ApiResponse({ status: 404, description: 'Hotel not found' })
  async findOne(@Param('id') id: string): Promise<HotelWithStatsDto> {
    const response = await this.hotelsService.findOne(id);
    const result = handleNatsResponse(
      response,
      'Hotel not found',
      HttpStatus.NOT_FOUND
    );
    return result!;
  }

  /**
   * @endpoint POST /hotels
   * @summary Create a new hotel
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiResponse(201, type: HotelDto), @ApiResponse(400)
   * @swagger_match PARTIAL - Missing @ApiBody decorator
   *
   * @function_input createHotelDto: CreateHotelDto
   * @function_output Promise<Hotel> - Has explicit return type ✓
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 113/133)
   * @nats_pattern hotels.create (also validates tenant via tenants.findById)
   * @nats_request createHotelDto (entire DTO)
   * @nats_response CreateHotelNatsResponse
   * @validation Service validates tenant exists before creating hotel
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<Hotel>
   * @uses_handleNatsResponse NO - Controller checks response.success and throws HttpException directly
   * @error_handling errorType field determines HTTP status (CLIENT_ERROR=400, SERVER_ERROR=500)
   *
   * @contract_match PARTIAL
   * @mismatch_details Missing @ApiBody decorator
   * @business_logic Validates tenant before creation; throws 400 if tenant not found or invalid data
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Post()
  @Resource(CasbinResource.HOTEL)
  @Action(CasbinAction.CREATE)
  @ApiOperation({ summary: 'Create a new hotel' })
  @ApiBody({ type: CreateHotelDto })
  @ApiResponse({ status: 201, description: 'Hotel created successfully', type: HotelDto })
  @ApiResponse({ status: 400, description: 'Bad request - Invalid data or tenant not found' })
  async create(@Body() createHotelDto: CreateHotelDto): Promise<HotelDto> {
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

  /**
   * @endpoint PATCH /hotels/:id
   * @summary Update a hotel (partial)
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiParam(id), @ApiResponse(200, type: HotelDto), @ApiResponse(404)
   * @swagger_match PARTIAL - Missing @ApiBody decorator
   *
   * @function_input id: string, updateHotelDto: UpdateHotelDto
   * @function_output Promise<Hotel> - Has explicit return type ✓
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 154)
   * @nats_pattern hotels.update
   * @nats_request { id, ...updateHotelDto }
   * @nats_response UpdateHotelNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<Hotel>
   * @uses_handleNatsResponse YES (controller line 179)
   * @response_transformation NO - Direct unwrap from NatsResponse
   *
   * @contract_match PARTIAL
   * @mismatch_details Missing @ApiBody decorator
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Patch(':id')
  @Resource(CasbinResource.HOTEL)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Update a hotel (partial)' })
  @ApiParam({ name: 'id', description: 'Hotel ID' })
  @ApiBody({ type: UpdateHotelDto })
  @ApiResponse({ status: 200, description: 'Hotel updated successfully', type: HotelDto })
  @ApiResponse({ status: 404, description: 'Hotel not found' })
  async update(@Param('id') id: string, @Body() updateHotelDto: UpdateHotelDto): Promise<HotelDto> {
    const response = await this.hotelsService.update(id, updateHotelDto);
    const result = handleNatsResponse(
      response,
      'Hotel not found',
      HttpStatus.NOT_FOUND
    );
    return result!;
  }

  /**
   * @endpoint PUT /hotels/:id
   * @summary Update a hotel (full)
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiParam(id), @ApiResponse(200, type: HotelDto), @ApiResponse(404)
   * @swagger_match PARTIAL - Missing @ApiBody decorator
   *
   * @function_input id: string, updateHotelDto: UpdateHotelDto
   * @function_output Promise<Hotel> - Has explicit return type ✓
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 154)
   * @nats_pattern hotels.update (same as PATCH - no distinction in service)
   * @nats_request { id, ...updateHotelDto }
   * @nats_response UpdateHotelNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<Hotel>
   * @uses_handleNatsResponse YES (controller line 214)
   * @response_transformation NO - Direct unwrap from NatsResponse
   *
   * @contract_match PARTIAL
   * @mismatch_details Missing @ApiBody decorator
   * @business_logic Identical to PATCH - no server-side distinction between full and partial update
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Put(':id')
  @Resource(CasbinResource.HOTEL)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Update a hotel (full)' })
  @ApiParam({ name: 'id', description: 'Hotel ID' })
  @ApiBody({ type: UpdateHotelDto })
  @ApiResponse({ status: 200, description: 'Hotel updated successfully', type: HotelDto })
  @ApiResponse({ status: 404, description: 'Hotel not found' })
  async updateFull(@Param('id') id: string, @Body() updateHotelDto: UpdateHotelDto): Promise<HotelDto> {
    const response = await this.hotelsService.update(id, updateHotelDto);
    const result = handleNatsResponse(
      response,
      'Hotel not found',
      HttpStatus.NOT_FOUND
    );
    return result!;
  }

  /**
   * @endpoint DELETE /hotels/:id
   * @summary Delete a hotel
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiParam(id), @ApiResponse(200), @ApiResponse(400), @ApiResponse(404)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input id: string
   * @function_output Promise<{ message: string }> - Has explicit return type ✓
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 188)
   * @nats_pattern hotels.delete
   * @nats_request { id }
   * @nats_response DeleteHotelNatsResponse
   * @validation Service checks for active bookings before deletion
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<{ message: string }>
   * @uses_handleNatsResponse NO - Controller checks response.success and throws HttpException directly
   * @error_handling errorType field determines HTTP status (CLIENT_ERROR=400 for active bookings, NOT_FOUND=404)
   *
   * @contract_match YES
   * @mismatch_details None - Full type safety and correct decorators
   * @business_logic Validates no active bookings before allowing deletion; throws 400 if bookings exist
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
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

  /**
   * @endpoint POST /hotels/:id/status
   * @summary Update hotel status
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiParam(id), @ApiResponse(200, type: HotelWithStatsDto), @ApiResponse(404)
   * @swagger_match PARTIAL - Missing @ApiBody decorator for status enum
   *
   * @function_input id: string, statusDto: { status: 'ACTIVE' | 'INACTIVE' | 'MAINTENANCE' | 'CLOSED' }
   * @function_output Promise<HotelWithStats> - Has explicit return type ✓
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 212)
   * @nats_pattern hotels.updateStatus
   * @nats_request { id, status }
   * @nats_response UpdateHotelStatusNatsResponse
   * @side_effect Service calls notifyStatusChange (fire-and-forget notification to other services)
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<HotelWithStats>
   * @uses_handleNatsResponse YES (controller line 293)
   * @response_transformation NO - Direct unwrap from NatsResponse
   *
   * @contract_match PARTIAL
   * @mismatch_details Missing @ApiBody decorator
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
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
  ): Promise<HotelWithStatsDto> {
    const response = await this.hotelsService.updateStatus(id, statusDto.status);
    return handleNatsResponse(
      response,
      'Hotel not found',
      HttpStatus.NOT_FOUND
    );
  }

  /**
   * @endpoint GET /hotels/:id/rooms
   * @summary Get all rooms for a hotel
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiParam(id), @ApiQuery(status, floor - both optional), @ApiResponse(200, type: [RoomData])
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input hotelId: string, status?: string, floor?: number
   * @function_output Promise<Room[]> - Has explicit return type ✓
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 236)
   * @nats_pattern rooms.findByHotel (NOTE: PREVIOUS JSDoc had WRONG pattern 'hotels.rooms'!)
   * @nats_request { hotelId } (filters passed but service doesn't use them in NATS call)
   * @nats_response FindRoomsByHotelNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<Room[]>
   * @uses_handleNatsResponse YES (controller line 331)
   * @response_transformation NO - Direct unwrap from NatsResponse
   *
   * @contract_match PARTIAL
   * @mismatch_details 1) PREVIOUS JSDoc had WRONG NATS pattern (hotels.rooms vs rooms.findByHotel); 2) Query params status/floor not passed to NATS
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Get(':id/rooms')
  @Resource(CasbinResource.ROOM)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get all rooms for a hotel' })
  @ApiParam({ name: 'id', description: 'Hotel ID' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter by room status' })
  @ApiQuery({ name: 'floor', required: false, description: 'Filter by floor' })
  @ApiResponse({ status: 200, description: 'Return hotel rooms', type: [RoomData] })
  async getHotelRooms(
    @Param('id') hotelId: string,
    @Query('status') status?: string,
    @Query('floor') floor?: number
  ): Promise<RoomData[]> {
    const response = await this.hotelsService.getHotelRooms(hotelId, { status, floor });
    return handleNatsResponse(
      response,
      'Failed to get hotel rooms',
      HttpStatus.INTERNAL_SERVER_ERROR
    );
  }

  /**
   * @endpoint GET /hotels/:id/analytics
   * @summary Get hotel analytics and metrics
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiParam(id), @ApiQuery(period with enum), @ApiResponse(200, description only - no type)
   * @swagger_match PARTIAL - Missing response type in @ApiResponse
   *
   * @function_input hotelId: string, period?: 'daily' | 'weekly' | 'monthly'
   * @function_output Promise<any> - Uses any type ⚠️
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 256)
   * @nats_pattern MULTIPLE PATTERNS (NOTE: PREVIOUS JSDoc had WRONG pattern 'hotels.analytics'!)
   * @nats_patterns_actual hotels.analytics.occupancy, hotels.analytics.revenue, hotels.analytics.customers (CRM service)
   * @nats_request { hotelId, period }
   * @nats_response Aggregated from 3 services via Promise.allSettled
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES but uses Promise<any> ⚠️ (should be Promise<HotelAnalytics>)
   * @uses_handleNatsResponse YES (controller line 374)
   * @response_transformation YES - Service aggregates data from 3 NATS calls (occupancy, revenue, customers)
   *
   * @contract_match PARTIAL
   * @mismatch_details 1) PREVIOUS JSDoc had WRONG NATS pattern (hotels.analytics vs 3 separate patterns); 2) Uses Promise<any>; 3) Missing @ApiResponse type
   * @data_aggregation Service makes 3 parallel NATS calls and aggregates results
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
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

  /**
   * @endpoint POST /hotels/:id/settings
   * @summary Update hotel operational settings
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiParam(id), @ApiResponse(200), @ApiResponse(400)
   * @swagger_match PARTIAL - Missing @ApiBody decorator and response types
   *
   * @function_input id: string, settingsDto: HotelSettingsDto
   * @function_output Promise<any> - Uses any type ⚠️
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 304)
   * @nats_pattern hotels.settings.updated (NOTE: PREVIOUS JSDoc had WRONG pattern 'hotels.updateSettings'!)
   * @nats_request { hotelId, settings }
   * @nats_response HotelSettingsUpdatedNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES but uses Promise<any> ⚠️
   * @uses_handleNatsResponse YES (controller line 411)
   * @response_transformation YES - Service wraps settings in success response if update successful
   *
   * @contract_match PARTIAL
   * @mismatch_details 1) PREVIOUS JSDoc had WRONG NATS pattern (hotels.updateSettings vs hotels.settings.updated); 2) Uses Promise<any>; 3) Missing @ApiBody decorator and response types
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Post(':id/settings')
  @Resource(CasbinResource.HOTEL)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Update hotel settings (basic info and operation settings)' })
  @ApiParam({ name: 'id', description: 'Hotel ID' })
  @ApiBody({ type: UpdateHotelSettingsRequestDto })
  @ApiResponse({
    status: 200,
    description: 'Hotel settings updated successfully',
    type: HotelSettingsResponseDto
  })
  @ApiResponse({ status: 400, description: 'Invalid settings' })
  async updateSettings(
    @Param('id') id: string,
    @Body() updateDto: UpdateHotelSettingsRequestDto
  ): Promise<HotelSettingsResponseDto> {
    const response = await this.hotelsService.updateSettings(id, updateDto);
    return handleNatsResponse(
      response,
      'Failed to update hotel settings',
      HttpStatus.BAD_REQUEST
    );
  }

  /**
   * @endpoint GET /hotels/:id/settings
   * @summary Get hotel operational settings
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiParam(id), @ApiResponse(200, type: HotelOperationSettingsResponseDto), @ApiResponse(404)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input id: string
   * @function_output Promise<any> - Uses any type ⚠️
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 339)
   * @nats_pattern hotels.findOne (NOTE: PREVIOUS JSDoc had WRONG pattern 'hotels.getSettings'! Service reuses findOne and extracts operationSettings)
   * @nats_request { id: hotelId }
   * @nats_response FindOneHotelNatsResponse
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES but uses Promise<any> ⚠️
   * @uses_handleNatsResponse YES (controller line 449)
   * @response_transformation YES - Service extracts operationSettings from hotel object
   *
   * @contract_match PARTIAL
   * @mismatch_details 1) PREVIOUS JSDoc had WRONG NATS pattern (hotels.getSettings vs hotels.findOne); 2) Uses Promise<any>; 3) Service extracts settings from findOne result
   * @data_extraction Service calls hotels.findOne and returns only operationSettings field
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Get(':id/settings')
  @Resource(CasbinResource.HOTEL)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get hotel settings (includes basic info and operation settings)' })
  @ApiParam({ name: 'id', description: 'Hotel ID' })
  @ApiResponse({
    status: 200,
    description: 'Hotel settings retrieved successfully',
    type: HotelSettingsResponseDto
  })
  @ApiResponse({ status: 404, description: 'Hotel not found' })
  async getSettings(@Param('id') id: string): Promise<HotelSettingsResponseDto> {
    const response = await this.hotelsService.getSettings(id);
    return handleNatsResponse(
      response,
      'Hotel not found',
      HttpStatus.NOT_FOUND
    );
  }

  /**
   * @endpoint GET /hotels/:id/configuration
   * @summary Get hotel configuration
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiParam(id), @ApiResponse(200, description only - no type)
   * @swagger_match PARTIAL - Missing response type in @ApiResponse
   *
   * @function_input id: string
   * @function_output Missing explicit return type ❌ (should be Promise<any> or specific type)
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 370)
   * @nats_pattern tenants.settings.get (NOTE: PREVIOUS JSDoc had WRONG pattern 'hotels.getConfiguration'! Calls TENANT service, not hotel service)
   * @nats_request { hotelId }
   * @nats_response NatsResponse<any>
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type NO - Missing return type annotation ❌
   * @uses_handleNatsResponse NO - Service unwraps and returns data directly (line 373)
   * @response_transformation YES - Service immediately unwraps configuration?.data
   *
   * @contract_match PARTIAL
   * @mismatch_details 1) PREVIOUS JSDoc had WRONG NATS pattern (hotels.getConfiguration vs tenants.settings.get); 2) Missing explicit return type; 3) Missing @ApiResponse type; 4) Calls TENANT service not HOTEL service
   * @cross_service_call Calls user service (tenants.settings.get) instead of inventory service
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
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
