import { Body, Controller, Delete, Get, Param, Post, Put, Query, Req, UseGuards, HttpStatus, HttpException, HttpCode } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags, ApiBearerAuth, ApiBody } from '@nestjs/swagger';
import { PricingService } from './pricing.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard as CasbinGuard } from '../casbin/guards/casbin-authorization.guard';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource } from '../casbin/interfaces/casbin.constants';
import { CasbinAction } from '../casbin/interfaces/casbin.constants';
import {
  GetPricingRulesQueryDto,
  GetRateCalendarQueryDto,
  GetPricingAnalyticsQueryDto
} from './dto/pricing-query.dto';
import {
  UpdateRateResponseDto,
  SyncRatesResponseDto,
  RateDetailsResponseDto,
  CreateRateResponseDto,
  BulkRatesResponseDto,
  DeleteRateResponse as DeleteRateResponseDto,
  GetRoomTypeBaseRatesResponseDto,
  UpsertRoomTypeBaseRateResponseDto,
  BulkUpsertRoomTypeBaseRatesResponseDto
} from '@hotel/contracts/pricing';
// Promotion DTOs from contracts
import {
  GetPromotionsRequest,
  PromotionsPaginatedResponseDto,
  PromotionDto,
  CreatePromotionRequest,
  UpdatePromotionRequest,
  DeletePromotionResponse as DeletePromotionResponseDto,
  ValidatePromotionRequest,
  ValidatePromotionResponse as ValidatePromotionResponseDto
} from '@hotel/contracts/pricing';
import {
  CreateHourlyPricingRuleDto,
  UpdateHourlyPricingRuleDto,
  CreatePeakPeriodDto,
  UpdatePeakPeriodDto,
} from '@hotel/contracts/pricing';
import {
  CalculateRateRequestDto,
  UpdateRateRequestDto,
  SyncRatesRequestDto,
  CreateRateRequestDto,
  UpdateRateByIdRequestDto,
  BulkCreateRatesRequestDto,
  BulkUpdateRatesRequestDto,
  UpsertRoomTypeBaseRateRequestDto,
  BulkUpsertRoomTypeBaseRatesRequestDto,
} from '@hotel/contracts/pricing';
import { CalculateRateForPlansRequest, CalculateRateForPlansResponse } from '@hotel/contracts/pricing/nats';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { firstValueFrom } from 'rxjs';
import {
  FindAllRoomTypeBaseRatesResponse,
  GetPromotionsResponse,
  CreateHourlyPricingRuleResponse,
  UpdateHourlyPricingRuleResponse,
  FindOneHourlyPricingRuleResponse,
  FindAllHourlyPricingRulesResponse,
  CreatePeakPeriodResponse,
  UpdatePeakPeriodResponse,
  DeletePeakPeriodResponse,
  DeleteHourlyPricingRuleResponse,
  CalculateHourlyRateResponse,
  GetRatesResponse,
  CalculateRateResponse,
  DynamicRateCalculation,
  HourlyPricingRule,
  PeakPeriod,
  HourlyRateCalculation,
} from '@hotel/contracts/pricing';

@ApiTags('pricing')
@Controller('pricing')
@UseGuards(JwtAuthGuard, CasbinGuard)
export class PricingController {
  constructor(private readonly pricingService: PricingService) {}

  /**
   * @endpoint GET /pricing/rates
   * @summary Get room rates for all room types
   *
   * @swagger_verification PARTIAL
   * @swagger_match @ApiQuery decorators ✅ | @ApiResponse type ✅ | Field transformations ⚠️
   * @swagger_decorators Multiple @ApiQuery (lines 79-87) ✅ | @ApiResponse GetRatesResponseDto (line 91) ✅
   * @swagger_request Query: GetRateCalendarQueryDto (tenantId, hotelId, roomType?, startDate?, endDate?)
   * @swagger_response GetRatesResponseDto (200)
   *
   * @function_input query: GetRateCalendarQueryDto (from @Query)
   * @function_output Promise<GetRatesResponseDto> ✅ (controller line 117 - explicit type)
   *
   * @nats_pattern pricing.rates.get (service line 317)
   * @nats_request GetRatesRequest = { tenantId, hotelId, roomTypeId?, checkIn?, guests, channel, page, limit } (contract lines 16-27)
   * @nats_response GetRatesNatsResponse = NatsResponse<GetRatesResponse> (contract line 49)
   * @nats_result_after_unwrap GetRatesResponse = { tenantId, hotelId, roomTypes: RoomRate[] } (contract lines 30-47)
   *
   * @field_transformation query.roomType → roomTypeId (line 121); query.startDate → checkIn (line 122); query.endDate → checkOut (line 123)
   * @hardcoded_values guests=1, channel='web', page=1, limit=50 (lines 124-127)
   *
   * @contract_match YES
   * @design_notes Field name transformations intentional: roomType→roomTypeId, startDate→checkIn, endDate→checkOut; Hardcoded defaults (guests=1, channel='web', page=1, limit=50) for simplicity
   * @fix_priority NONE - Functionality works, transformations documented and intentional
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @verified_by Claude Sonnet 4.5
   * @notes Returns room types with rates; Hardcodes some query params; Field transformations documented above
   */
  @Get('rates')
  @ApiOperation({
    summary: 'Get room rates for all room types',
    description: 'Returns room types from inventory service with their associated base rates. If no base rate exists for a room type, it will return with baseRate=0 and id=null.'
  })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: true, description: 'Hotel ID' })
  @ApiQuery({ name: 'roomTypeId', required: false, description: 'Optional: Filter by specific room type ID' })
  @ApiQuery({ name: 'checkIn', required: false, description: 'Optional: Check-in date for dynamic rate calculation (YYYY-MM-DD)' })
  @ApiQuery({ name: 'checkOut', required: false, description: 'Optional: Check-out date for dynamic rate calculation (YYYY-MM-DD)' })
  @ApiQuery({ name: 'guests', required: false, description: 'Number of guests (not currently used)' })
  @ApiQuery({ name: 'channel', required: false, description: 'Distribution channel (not currently used)' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number (not currently used)' })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page (not currently used)' })
  @ApiResponse({
    status: 200,
    description: 'Successfully retrieved room types with rates. Returns room types from inventory with their base rate configuration.',
    type: GetRatesResponse,
    schema: {
      example: {
        tenantId: '550e8400-e29b-41d4-a716-446655440000',
        hotelId: '550e8400-e29b-41d4-a716-446655440002',
        roomTypes: [
          {
            id: null,
            roomTypeId: '550e8400-e29b-41d4-a716-446655440001',
            roomTypeName: 'Standard',
            baseRate: 0,
            currentRate: 0,
            currency: 'VND',
            availableRooms: 0,
            rateDetails: {
              weekdayRate: 0,
              weekendRate: 0,
              extraPersonCharge: 0
            }
          }
        ]
      }
    }
  })
  async getRates(
    @Query() query: GetRateCalendarQueryDto,
  ): Promise<GetRatesResponse> {
    const mappedQuery = {
      tenantId: query.tenantId!,
      hotelId: query.hotelId!,
      roomTypeId: query.roomType,
      checkIn: query.startDate,
      checkOut: query.endDate,
      guests: 1,
      channel: 'web',
      page: 1,
      limit: 50
    };
    
    const response = await this.pricingService.getRates(query.tenantId!, mappedQuery);
    return handleNatsResponse(response, 'Failed to get rates', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint POST /pricing/rates/calculate
   * @summary Calculate real-time rates based on input parameters
   *
   * @swagger_verification PARTIAL
   * @swagger_match @ApiBody ✅ | @ApiResponse type ✅ | Type differences ⚠️
   * @swagger_decorators @ApiBody CalculateRateRequestDto (line 166) ✅ | @ApiResponse CalculatedRateResponseDto (line 170) ✅
   * @swagger_request Body: CalculateRateRequestDto
   * @swagger_response CalculatedRateResponseDto (200)
   *
   * @function_input calculateRateDto: CalculateRateRequestDto (from @Body)
   * @function_output Promise<CalculatedRateResponseDto> ✅ (controller line 201 - explicit type)
   *
   * @nats_pattern pricing.rates.calculate (service line 338)
   * @nats_request CalculateRateRequest = { tenantId, ...dto } (service line 333; contract lines 56-71)
   * @nats_response CalculateRateNatsResponse = NatsResponse<{ data: DynamicRateCalculation }> (contract line 77)
   * @nats_result_after_unwrap DynamicRateCalculation (service line 342 returns response.data)
   *
   * @response_handling Manual unwrap - service returns response.data directly (line 342), not using handleNatsResponse
   *
   * @contract_match PARTIAL
   * @type_mismatch baseRate: number|string in DTO (line 77) vs number in contract (line 71); baseAmount: number|string in DTO (line 87) vs number in contract (line 75)
   * @code_issues Manual NATS unwrapping instead of handleNatsResponse; Type flexibility (number|string) in DTO not in contract
   * @fix_priority LOW - Functionality works, type differences minor
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @verified_by Claude Sonnet 4.5
   * @notes Returns calculated rate with breakdown; Manual unwrap of NATS response; DTO allows string for baseRate/baseAmount but contract only has number
   */
  @Post('rates/calculate')
  @HttpCode(200)
  @ApiOperation({ summary: 'Calculate real-time rates based on input parameters' })
  @ApiBody({ type: CalculateRateRequestDto, description: 'Rate calculation parameters' })
  @ApiResponse({
    status: 200,
    description: 'Returns calculated rates',
    type: DynamicRateCalculation,
    schema: {
      example: {
        tenantId: '550e8400-e29b-41d4-a716-446655440001',
        hotelId: '550e8400-e29b-41d4-a716-446655440010',
        roomTypeId: '650e8400-e29b-41d4-a716-446655440101',
        checkIn: '2026-01-22',
        checkOut: '2026-01-22',
        guests: 1,
        nights: 1,
        units: 3,
        baseRate: '60000.00',
        calculatedRate: 180000,
        currency: 'VND',
        breakdown: {
          baseAmount: '180000.00',
          seasonalAdjustment: 0,
          occupancyAdjustment: 0,
          lengthOfStayDiscount: 0,
          promotionDiscount: 0,
          yieldAdjustment: 0,
          advanceBookingDiscount: 0,
          lastMinuteDiscount: 0,
          taxes: 0,
        },
        adjustmentDetails: [],
      },
    },
  })
  async calculateRate(
    @Body() calculateRateDto: CalculateRateRequestDto,
  ): Promise<DynamicRateCalculation> {
    const tenantId = calculateRateDto.tenantId;
    if (!calculateRateDto.taxConfiguration) {
      calculateRateDto.taxConfiguration = await this.pricingService.getHotelTaxConfig(tenantId, calculateRateDto.hotelId);
    }
    const response = await this.pricingService.calculateRate(tenantId, calculateRateDto);
    const result = handleNatsResponse<{ data: DynamicRateCalculation }>(response, 'Failed to calculate rate', HttpStatus.INTERNAL_SERVER_ERROR);
    return result.data;
  }

  /**
   * @endpoint POST /pricing/rates/calculate-for-plans
   * @summary Batch calculate rates for multiple rate plans
   */
  @Post('rates/calculate-for-plans')
  @HttpCode(200)
  @ApiOperation({ summary: 'Batch calculate rates for multiple rate plans (for rate plan selector UI)' })
  @ApiBody({ type: CalculateRateForPlansRequest })
  @ApiResponse({ status: 200, description: 'Rates per plan', type: CalculateRateForPlansResponse })
  async calculateRateForPlans(@Body() body: CalculateRateForPlansRequest) {
    if (!body.taxConfiguration) {
      body.taxConfiguration = await this.pricingService.getHotelTaxConfig(body.tenantId, body.hotelId);
    }
    const response = await this.pricingService.sendNatsMessage('pricing.rates.calculateForPlans', body);
    return handleNatsResponse(response, 'Failed to calculate rates for plans', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint PUT /pricing/rates/update
   * @summary Update room rates
   *
   * @swagger_verification NO - CRITICAL BUG
   * @swagger_match @ApiParam WRONG ❌ | @ApiResponse type ✅
   * @swagger_decorators @ApiParam tenantId (line 240) ❌ INCORRECT - no :tenantId in route | @ApiResponse UpdateRateResponseDto (line 241) ✅
   * @swagger_request Body: UpdateRateRequestDto
   * @swagger_response UpdateRateResponseDto (200)
   *
   * @function_input tenantId: string (from @Param - WRONG!), updateRateDto: UpdateRateRequestDto (from @Body)
   * @function_output Promise<UpdateRateResponseDto> ✅ (controller line 245 - explicit type)
   *
   * @nats_pattern pricing.rates.update (service line 358)
   * @nats_request UpdateRateRequest = { tenantId, ...updateRateDto } (service line 358; contract lines 82-90)
   * @nats_response UpdateRateNatsResponse = NatsResponse<{ data: Rate }> (contract line 96)
   * @nats_result_after_unwrap Rate (service line 360 returns response.data)
   *
   * @response_handling Manual unwrap - service returns response.data, controller uses handleNatsResponse (line 247)
   *
   * @contract_match NO - CRITICAL IMPLEMENTATION BUG
   * @code_issues ❌ CRITICAL BUG: @ApiParam tenantId but route is PUT /rates/update (no :tenantId in path!); @Param('tenantId') will always be undefined; Endpoint is BROKEN; Manual unwrap in service but handleNatsResponse in controller (double unwrap?)
   * @fix_priority CRITICAL - Endpoint is broken, tenantId extraction fails
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @verified_by Claude Sonnet 4.5
   * @notes CRITICAL BUG: tenantId should be in body (UpdateRateRequestDto) not path param; Route has no :tenantId placeholder but tries to extract from path
   */
  @Put('rates/update')
  @ApiOperation({ summary: 'Update room rates' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiResponse({ status: 200, description: 'Returns updated rates', type: UpdateRateResponseDto })
  async updateRate(
    @Param('tenantId') tenantId: string,
    @Body() updateRateDto: UpdateRateRequestDto,
  ): Promise<UpdateRateResponseDto> {
    const response = await this.pricingService.updateRate(tenantId, updateRateDto);
    return handleNatsResponse(response, 'Failed to update rate', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint POST /pricing/rates/sync
   * @summary Synchronize rates with OTA channels
   *
   * @swagger_verification NO - CRITICAL BUG
   * @swagger_match @ApiParam WRONG ❌ | @ApiResponse type ✅
   * @swagger_decorators @ApiParam tenantId (line 281) ❌ INCORRECT - no :tenantId in route | @ApiResponse SyncRatesResponseDto (line 282) ✅
   * @swagger_request Body: SyncRatesRequestDto
   * @swagger_response SyncRatesResponseDto (200)
   *
   * @function_input tenantId: string (from @Param - WRONG!), syncRatesDto: SyncRatesRequestDto (from @Body)
   * @function_output Promise<SyncRatesResponseDto> ✅ (controller line 286 - explicit type)
   *
   * @nats_pattern pricing.rates.sync (service line 376)
   * @nats_request SyncRatesRequest = { tenantId, ...syncRatesDto } (service line 376; contract lines 101-107)
   * @nats_response SyncRatesNatsResponse = NatsResponse<SyncRatesResponse> (contract line 116)
   * @nats_result_after_unwrap SyncRatesResponse.data (service line 378 returns response.data)
   *
   * @response_handling Manual unwrap in service, handleNatsResponse in controller (double unwrap?)
   *
   * @contract_match NO - CRITICAL IMPLEMENTATION BUG
   * @code_issues ❌ CRITICAL BUG: @ApiParam tenantId but route is POST /rates/sync (no :tenantId in path!); @Param('tenantId') will always be undefined; Endpoint is BROKEN; Same bug as updateRate endpoint
   * @fix_priority CRITICAL - Endpoint is broken, tenantId extraction fails
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @verified_by Claude Sonnet 4.5
   * @notes CRITICAL BUG: tenantId should be in body (SyncRatesRequestDto) not path param; Route has no :tenantId placeholder
   */
  @Post('rates/sync')
  @ApiOperation({ summary: 'Synchronize rates with OTA channels' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiResponse({ status: 200, description: 'Returns sync status', type: SyncRatesResponseDto })
  async syncRates(
    @Param('tenantId') tenantId: string,
    @Body() syncRatesDto: SyncRatesRequestDto,
  ): Promise<SyncRatesResponseDto> {
    const response = await this.pricingService.syncRates(tenantId, syncRatesDto);
    return handleNatsResponse(response, 'Failed to sync rates', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint GET /pricing/rates/:id
   * @summary Get specific rate by ID
   *
   * @swagger_verification PARTIAL
   * @swagger_match @ApiParam id ✅ | Missing @ApiQuery tenantId ❌ | @ApiResponse type ✅
   * @swagger_decorators @ApiParam id (line 322) ✅ | @ApiResponse RateDetailsResponseDto (line 323) ✅ | Missing @ApiQuery tenantId ❌
   * @swagger_request Path: id; Query: tenantId (undocumented)
   * @swagger_response RateDetailsResponseDto (200), 404
   *
   * @function_input id: string (from @Param), tenantId: string (from @Query)
   * @function_output Promise<RateDetailsResponseDto> ✅ (controller line 328 - explicit type)
   *
   * @nats_pattern pricing.rates.findOne (service line 525) ⚠️ Contract comment says "pricing.rates.getById" (contract line 120) - MISMATCH
   * @nats_request GetRateByIdRequest = { id, tenantId } (service line 525; contract lines 122-125)
   * @nats_response GetRateByIdNatsResponse = NatsResponse<{ data: Rate }> (contract line 131)
   * @nats_result_after_unwrap Rate (service line 527 returns response.data)
   *
   * @response_handling Manual unwrap in service, handleNatsResponse in controller (double unwrap?)
   *
   * @contract_match PARTIAL
   * @code_issues Missing @ApiQuery decorator for tenantId query param; NATS pattern mismatch between contract comment (pricing.rates.getById) and actual code (pricing.rates.findOne); Manual unwrap + handleNatsResponse pattern
   * @fix_priority MEDIUM - Missing Swagger documentation for tenantId query param; NATS pattern name inconsistency
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @verified_by Claude Sonnet 4.5
   * @notes tenantId comes from query but not documented in Swagger; NATS pattern name differs from contract comment
   */
  @Get('rates/:id')
  @ApiOperation({ summary: 'Get specific rate by ID' })
  @ApiParam({ name: 'id', description: 'Rate ID' })
  @ApiResponse({ status: 200, description: 'Returns the specific rate details', type: RateDetailsResponseDto })
  @ApiResponse({ status: 404, description: 'Rate not found' })
  async getRateById(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
  ): Promise<RateDetailsResponseDto> {
    const response = await this.pricingService.getRateById(tenantId, id);
    return handleNatsResponse(response, 'Failed to get rate', HttpStatus.NOT_FOUND);
  }

  /**
   * @endpoint POST /pricing/rates
   * @summary Create a new rate
   *
   * @swagger_verification PARTIAL
   * @swagger_match Missing @ApiBody ❌ | @ApiResponse type ✅
   * @swagger_decorators @ApiResponse CreateRateResponseDto (line 364) ✅ | Missing @ApiBody decorator ❌
   * @swagger_request Body: CreateRateRequestDto (undocumented in Swagger)
   * @swagger_response CreateRateResponseDto (201)
   *
   * @function_input createRateDto: CreateRateRequestDto (from @Body)
   * @function_output Promise<CreateRateResponseDto> ✅ (controller line 367 - explicit type)
   *
   * @nats_pattern pricing.rates.create (service line 540)
   * @nats_request CreateRateRequest = { tenantId, ...createRateDto } (service line 540; contract lines 136-145)
   * @nats_response CreateRateNatsResponse = NatsResponse<{ data: Rate }> (contract type)
   * @nats_result_after_unwrap Rate (service line 542 returns response.data)
   *
   * @response_handling Manual unwrap in service, handleNatsResponse in controller
   *
   * @contract_match PARTIAL
   * @code_issues Missing @ApiBody decorator for CreateRateRequestDto; Manual unwrap + handleNatsResponse pattern
   * @fix_priority MEDIUM - Missing Swagger documentation for request body
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @verified_by Claude Sonnet 4.5
   * @notes Request body not documented in Swagger; tenantId extracted from DTO (line 368)
   */
  @Post('rates')
  @ApiOperation({ summary: 'Create a new rate' })
  @ApiResponse({ status: 201, description: 'Rate created successfully', type: CreateRateResponseDto })
  async createRate(
    @Body() createRateDto: CreateRateRequestDto,
  ): Promise<CreateRateResponseDto> {
    const tenantId = createRateDto.tenantId;
    const response = await this.pricingService.createRate(tenantId, createRateDto);
    return handleNatsResponse(response, 'Failed to create rate', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint PUT /pricing/rates/:id
   * @summary Update specific rate by ID
   *
   * @swagger_verification NO - CRITICAL BUG
   * @swagger_match @ApiParam id ✅ | Missing @ApiBody ❌ | @ApiResponse type ✅
   * @swagger_decorators @ApiParam id (line 404) ✅ | @ApiResponse UpdateRateResponseDto (line 405) ✅ | Missing @ApiBody ❌
   * @swagger_request Path: id; Body: UpdateRateByIdRequestDto (undocumented)
   * @swagger_response UpdateRateResponseDto (200), 404
   *
   * @function_input id: string (from @Param), updateRateDto: UpdateRateByIdRequestDto (from @Body)
   * @function_output Promise<UpdateRateResponseDto> ✅ (controller line 410 - explicit type)
   *
   * @nats_pattern pricing.rates.update (service line 557) ❌ Contract comment says "pricing.rates.updateById" (contract line 154) - PATTERN MISMATCH
   * @nats_request UpdateRateByIdRequest = { id, tenantId, hotelId, ratePlanId?, baseRate?, startDate?, endDate? } (contract lines 156-164)
   * @nats_response UpdateRateByIdNatsResponse = NatsResponse<{ data: Rate }> (contract line 170)
   * @nats_result_after_unwrap Rate (service line 559 returns response.data)
   *
   * @response_handling Manual unwrap in service, handleNatsResponse in controller
   *
   * @contract_match NO - CRITICAL IMPLEMENTATION BUG
   * @code_issues ❌ CRITICAL BUG: id parameter NOT included in NATS payload! Service line 557 sends { tenantId, ...updateRateDto } but contract requires id field (line 157); id parameter is ignored!; NATS pattern mismatch (pricing.rates.update vs pricing.rates.updateById); Missing @ApiBody decorator
   * @fix_priority CRITICAL - id parameter not sent to backend, endpoint is broken
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @verified_by Claude Sonnet 4.5
   * @notes CRITICAL BUG: Path param id is extracted but never sent to NATS! Should be { id, tenantId, ...updateRateDto } in service
   */
  @Put('rates/:id')
  @ApiOperation({ summary: 'Update specific rate by ID' })
  @ApiParam({ name: 'id', description: 'Rate ID' })
  @ApiResponse({ status: 200, description: 'Rate updated successfully', type: UpdateRateResponseDto })
  @ApiResponse({ status: 404, description: 'Rate not found' })
  async updateRateById(
    @Param('id') id: string,
    @Body() updateRateDto: UpdateRateByIdRequestDto,
  ): Promise<UpdateRateResponseDto> {
    const tenantId = updateRateDto.tenantId;
    const response = await this.pricingService.updateRateById(tenantId, id, updateRateDto);
    return handleNatsResponse(response, 'Failed to update rate', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint DELETE /pricing/rates/:id
   * @summary Delete specific rate by ID
   *
   * @swagger_verification NO - WRONG RESPONSE TYPE
   * @swagger_match @ApiParam id ✅ | Missing @ApiQuery tenantId ❌ | @ApiResponse WRONG TYPE ❌
   * @swagger_decorators @ApiParam id (line 447) ✅ | @ApiResponse DeletePromotionResponseDto (line 448) ❌ WRONG TYPE - should be DeleteRateResponseDto | Missing @ApiQuery tenantId ❌
   * @swagger_request Path: id; Query: tenantId (undocumented)
   * @swagger_response DeletePromotionResponseDto (200) ❌ WRONG TYPE, 404
   *
   * @function_input id: string (from @Param), tenantId: string (from @Query)
   * @function_output Promise<DeletePromotionResponseDto> ❌ (controller line 453 - WRONG TYPE! Should be DeleteRateResponseDto or similar)
   *
   * @nats_pattern pricing.rates.delete (service line 573)
   * @nats_request DeleteRateRequest = { tenantId, id } (service line 573; contract lines 175-178)
   * @nats_response DeleteRateNatsResponse = NatsResponse<{ success: boolean, message: string }> (contract lines 180-185)
   * @nats_result_after_unwrap { success, message } (service line 575 returns response.data)
   *
   * @response_handling Manual unwrap in service, handleNatsResponse in controller
   *
   * @contract_match NO - WRONG RESPONSE DTO TYPE
   * @code_issues ❌ Wrong response DTO: DeletePromotionResponseDto instead of DeleteRateResponseDto; Missing @ApiQuery for tenantId; Type confusion between rate and promotion DTOs
   * @fix_priority HIGH - Wrong DTO type misleads API documentation and type safety
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @verified_by Claude Sonnet 4.5
   * @notes Uses DeletePromotionResponseDto for rate deletion - wrong DTO type; tenantId from query not documented
   */
  @Delete('rates/:id')
  @ApiOperation({ summary: 'Delete specific rate by ID' })
  @ApiParam({ name: 'id', description: 'Rate ID' })
  @ApiResponse({ status: 200, description: 'Rate deleted successfully', type: DeleteRateResponseDto })
  @ApiResponse({ status: 404, description: 'Rate not found' })
  async deleteRate(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
  ): Promise<DeleteRateResponseDto> {
    const response = await this.pricingService.deleteRate(tenantId, id);
    return handleNatsResponse(response, 'Failed to delete rate', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint GET /pricing/rates/room-type/:roomTypeId
   * @summary Get rates for specific room type
   *
   * @swagger_verification PARTIAL
   * @swagger_match @ApiParam ✅ | @ApiQuery decorators ✅ | @ApiResponse type ✅
   * @swagger_decorators @ApiParam roomTypeId (line 489) ✅ | @ApiQuery tenantId, hotelId, checkIn?, checkOut? (lines 490-493) ✅ | @ApiResponse GetRatesResponseDto (line 494) ✅
   * @swagger_request Path: roomTypeId; Query: GetPricingRulesQueryDto (tenantId, hotelId, checkIn?, checkOut?)
   * @swagger_response GetRatesResponseDto (200)
   *
   * @function_input roomTypeId: string (from @Param), query: GetPricingRulesQueryDto (from @Query)
   * @function_output Promise<GetRatesResponseDto> ✅ (controller line 498 - explicit type)
   *
   * @nats_pattern pricing.rates.get (service line 598) - Same pattern as GET /rates endpoint
   * @nats_request GetRatesRequest = { tenantId, hotelId, roomTypeId, checkIn, checkOut } (service lines 589-594; contract lines 16-27)
   * @nats_response GetRatesNatsResponse = NatsResponse<GetRatesResponse> (contract line 49)
   * @nats_result_after_unwrap GetRatesResponse (service line 600 returns response.data)
   *
   * @response_handling Manual unwrap in service, handleNatsResponse in controller
   *
   * @contract_match PARTIAL
   * @code_issues Manual unwrap + handleNatsResponse pattern (double unwrap?)
   * @fix_priority LOW - Good implementation, minor pattern inconsistency
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @verified_by Claude Sonnet 4.5
   * @notes Well-documented endpoint; Uses same NATS pattern as GET /rates; Constructs query object from individual fields
   */
  @Get('rates/room-type/:roomTypeId')
  @ApiOperation({ summary: 'Get rates for specific room type' })
  @ApiParam({ name: 'roomTypeId', description: 'Room Type ID' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: true, description: 'Hotel ID' })
  @ApiQuery({ name: 'checkIn', required: false, description: 'Check-in date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'checkOut', required: false, description: 'Check-out date (YYYY-MM-DD)' })
  @ApiResponse({ status: 200, description: 'Returns rates for the specified room type', type: GetRatesResponse })
  async getRatesByRoomType(
    @Param('roomTypeId') roomTypeId: string,
    @Query() query: GetPricingRulesQueryDto,
  ): Promise<GetRatesResponse> {
    const tenantId = query.tenantId;
    const response = await this.pricingService.getRatesByRoomType(tenantId!, roomTypeId, query);
    return handleNatsResponse(response, 'Failed to get rates by room type', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint POST /pricing/rates/bulk
   * @summary Create multiple rates in bulk
   *
   * @swagger_verification PARTIAL
   * @swagger_match Missing @ApiBody ❌ | @ApiResponse type ✅
   * @swagger_decorators @ApiResponse BulkRatesResponseDto (line 506) ✅ | Missing @ApiBody ❌
   * @swagger_request Body: BulkCreateRatesRequestDto (undocumented)
   * @swagger_response BulkRatesResponseDto (201)
   *
   * @function_input bulkCreateDto: BulkCreateRatesRequestDto (from @Body)
   * @function_output Promise<BulkRatesResponseDto> ✅ (controller line 509 - explicit type)
   *
   * @nats_pattern pricing.rates.bulk.create (service line 614)
   * @nats_request BulkCreateRatesRequest = { tenantId, ...bulkCreateDto } (service line 614)
   * @nats_response BulkCreateRatesNatsResponse = NatsResponse (service line 614)
   * @nats_result_after_unwrap response.data (service line 616)
   *
   * @response_handling Manual unwrap in service, handleNatsResponse in controller
   *
   * @contract_match PARTIAL
   * @code_issues Missing @ApiBody decorator; Manual unwrap + handleNatsResponse pattern
   * @fix_priority MEDIUM - Missing Swagger documentation for request body
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @verified_by Claude Sonnet 4.5
   * @notes Request body not documented in Swagger; tenantId extracted from DTO
   */
  @Post('rates/bulk')
  @ApiOperation({ summary: 'Create multiple rates in bulk' })
  @ApiResponse({ status: 201, description: 'Bulk rates created successfully', type: BulkRatesResponseDto })
  async createBulkRates(
    @Body() bulkCreateDto: BulkCreateRatesRequestDto,
  ): Promise<BulkRatesResponseDto> {
    const tenantId = bulkCreateDto.tenantId;
    const response = await this.pricingService.createBulkRates(tenantId, bulkCreateDto);
    return handleNatsResponse(response, 'Failed to create bulk rates', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint PUT /pricing/rates/bulk
   * @summary Update multiple rates in bulk
   *
   * @swagger_verification PARTIAL
   * @swagger_match Missing @ApiBody ❌ | @ApiResponse type ✅
   * @swagger_decorators @ApiResponse BulkRatesResponseDto (line 575) ✅ | Missing @ApiBody ❌
   * @swagger_request Body: BulkUpdateRatesRequestDto (undocumented)
   * @swagger_response BulkRatesResponseDto (200)
   *
   * @function_input bulkUpdateDto: BulkUpdateRatesRequestDto (from @Body)
   * @function_output Promise<BulkRatesResponseDto> ✅ (controller line 578 - explicit type)
   *
   * @nats_pattern pricing.rates.bulk.update (service line 631)
   * @nats_request BulkUpdateRatesRequest = { tenantId, ...bulkUpdateDto } (service line 631)
   * @nats_response BulkUpdateRatesNatsResponse = NatsResponse (service line 631)
   * @nats_result_after_unwrap response.data (service line 633)
   *
   * @response_handling Manual unwrap in service, handleNatsResponse in controller
   *
   * @contract_match PARTIAL
   * @code_issues Missing @ApiBody decorator; Manual unwrap + handleNatsResponse pattern
   * @fix_priority MEDIUM - Missing Swagger documentation for request body
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @verified_by Claude Sonnet 4.5
   * @notes Request body not documented in Swagger; tenantId extracted from DTO
   */
  @Put('rates/bulk')
  @ApiOperation({ summary: 'Update multiple rates in bulk' })
  @ApiResponse({ status: 200, description: 'Bulk rates updated successfully', type: BulkRatesResponseDto })
  async updateBulkRates(
    @Body() bulkUpdateDto: BulkUpdateRatesRequestDto,
  ): Promise<BulkRatesResponseDto> {
    const tenantId = bulkUpdateDto.tenantId;
    const response = await this.pricingService.updateBulkRates(tenantId, bulkUpdateDto);
    return handleNatsResponse(response, 'Failed to update bulk rates', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint GET /pricing/promotions
   * @summary Get all promotions
   *
   * @swagger_verification PARTIAL
   * @swagger_match @ApiQuery decorators ✅ | @ApiResponse type ✅
   * @swagger_decorators Multiple @ApiQuery (lines 618-624) ✅ | @ApiResponse GetPromotionsResponseDto (line 628) ✅
   * @swagger_request Query: GetPromotionsPaginatedQueryDto (tenantId, hotelId?, page?, limit?, search?, isActive?, discountType?)
   * @swagger_response GetPromotionsResponseDto (200)
   *
   * @function_input query: GetPromotionsPaginatedQueryDto (from @Query)
   * @function_output Promise<GetPromotionsResponseDto> ✅ (controller line 657 - explicit type)
   *
   * @nats_pattern pricing.promotions.get (service line 407)
   * @nats_request GetPromotionsQuery = { tenantId, hotelId, roomTypeId, checkIn, checkOut, promoCode, status, page, limit } (service lines 393-402)
   * @nats_response GetPromotionsNatsResponse (service line 388)
   * @nats_result_after_unwrap GetPromotionsResponse (handleNatsResponse in controller line 661)
   *
   * @response_handling CORRECT - Service returns full NatsResponse (line 410), controller unwraps with handleNatsResponse (line 661)
   *
   * @contract_match PARTIAL
   * @code_issues None major - good implementation
   * @fix_priority LOW - Well implemented endpoint
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @verified_by Claude Sonnet 4.5
   * @notes Well-documented with multiple query filters; Correct response handling pattern (service returns NatsResponse, controller unwraps)
   */
  @Get('promotions')
  @ApiOperation({
    summary: 'Get all promotions',
    description: 'Retrieve all promotions for a hotel with optional pagination and filtering',
  })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (optional filter)' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number for pagination (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page (default: 20)' })
  @ApiQuery({ name: 'search', required: false, description: 'Search promotions by name or code' })
  @ApiQuery({ name: 'isActive', required: false, description: 'Filter by active status (true/false)' })
  @ApiQuery({ name: 'discountType', required: false, description: 'Filter by discount type (PERCENTAGE, FIXED_AMOUNT, FREE_NIGHT)' })
  @ApiResponse({
    status: 200,
    description: 'Promotions retrieved successfully',
    type: PromotionsPaginatedResponseDto,
    schema: {
      example: {
        data: [
          {
            id: '550e8400-e29b-41d4-a716-446655440040',
            tenantId: '550e8400-e29b-41d4-a716-446655440000',
            hotelId: '550e8400-e29b-41d4-a716-446655440002',
            name: 'Early Bird Discount',
            code: 'EARLYBIRD2025',
            discountType: 'PERCENTAGE',
            discountValue: 15,
            startDate: '2025-01-01',
            endDate: '2025-03-31',
            isActive: true,
            status: 'ACTIVE',
            createdAt: '2025-10-05T10:30:00Z',
            updatedAt: '2025-10-05T10:30:00Z',
          }
        ],
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      },
    },
  })
  async getPromotions(
    @Query() query: GetPromotionsRequest,
  ): Promise<PromotionsPaginatedResponseDto> {
    const tenantId = query.tenantId;
    const response = await this.pricingService.getPromotions(tenantId!, query);

    return handleNatsResponse(response, 'Failed to get promotions', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('promotions/analytics')
  @ApiOperation({ summary: 'Get promotion usage analytics' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID' })
  @ApiQuery({ name: 'dateFrom', required: false, description: 'Date from (ISO)' })
  @ApiQuery({ name: 'dateTo', required: false, description: 'Date to (ISO)' })
  @ApiQuery({ name: 'promotionId', required: false, description: 'Filter by promotion ID' })
  @ApiResponse({ status: 200, description: 'Promotion analytics data' })
  @Resource(CasbinResource.PROMOTION)
  @Action(CasbinAction.READ)
  async getPromotionAnalytics(@Query() query: any, @Req() req: any) {
    const tenantId = query.tenantId || req.user?.tenantId;
    const response = await this.pricingService.getPromotionAnalytics({
      ...query,
      tenantId,
    });
    return handleNatsResponse(response, 'Failed to get promotion analytics');
  }

  /**
   * @endpoint GET /pricing/promotions/:id
   * @summary Get promotion by ID
   *
   * @swagger_verification NO - CRITICAL BUG
   * @swagger_match @ApiParam id ✅ | @ApiParam tenantId WRONG ❌ | @ApiResponse type ✅
   * @swagger_decorators @ApiParam tenantId (line 695) ❌ INCORRECT - no :tenantId in route | @ApiParam id (line 696) ✅ | @ApiResponse PromotionDetailsResponseDto (line 697) ✅
   * @swagger_request Path: id (tenantId incorrectly documented as path param)
   * @swagger_response PromotionDetailsResponseDto (200), 404
   *
   * @function_input tenantId: string (from @Param - WRONG!), id: string (from @Param)
   * @function_output Promise<PromotionDetailsResponseDto> ✅ (controller line 702 - explicit type)
   *
   * @nats_pattern pricing.promotions.findOne (service line 428)
   * @nats_request GetPromotionByIdQuery = { id, tenantId } (service line 423)
   * @nats_response NatsResponse<Promotion> (service line 420)
   * @nats_result_after_unwrap Promotion (handleNatsResponse in controller line 704)
   *
   * @response_handling CORRECT - Service returns full NatsResponse, controller unwraps
   *
   * @contract_match NO - CRITICAL IMPLEMENTATION BUG
   * @code_issues ❌ CRITICAL BUG: @ApiParam tenantId but route is GET promotions/:id (no :tenantId in path!); @Param('tenantId') will always be undefined; Endpoint is BROKEN; Same bug as endpoints 3, 4
   * @fix_priority CRITICAL - Endpoint is broken, tenantId extraction fails
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @verified_by Claude Sonnet 4.5
   * @notes CRITICAL BUG: tenantId should be from query (@Query) not path param; Route has no :tenantId placeholder
   */
  @Get('promotions/:id')
  @ApiOperation({ summary: 'Get promotion by ID' })
  @ApiParam({ name: 'id', description: 'Promotion ID' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiResponse({ status: 200, description: 'Returns the promotion details', type: PromotionDto })
  @ApiResponse({ status: 404, description: 'Promotion not found' })
  async getPromotionById(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
  ): Promise<PromotionDto> {
    const response = await this.pricingService.getPromotionById(tenantId, id);
    return handleNatsResponse(response, 'Failed to get promotion', HttpStatus.NOT_FOUND);
  }

  /**
   * @endpoint POST /pricing/promotions
   * @summary Create a new promotion
   *
   * @swagger_verification PARTIAL
   * @swagger_match Missing @ApiBody ❌ | @ApiResponse type ✅
   * @swagger_decorators @ApiResponse CreatePromotionResponseDto (line 741) ✅ | Missing @ApiBody ❌
   * @swagger_request Body: CreatePromotionRequestDto (undocumented)
   * @swagger_response CreatePromotionResponseDto (201)
   *
   * @function_input createPromotionDto: CreatePromotionRequestDto (from @Body)
   * @function_output Promise<CreatePromotionResponseDto> ✅ (controller line 764 - explicit type)
   *
   * @nats_pattern pricing.promotions.create (service line 447)
   * @nats_request CreatePromotionRequest = { ...createPromotionDto, tenantId } (service line 443)
   * @nats_response NatsResponse<Promotion> (service line 440)
   * @nats_result_after_unwrap Promotion (handleNatsResponse in controller line 767)
   *
   * @response_handling CORRECT - Service returns full NatsResponse, controller unwraps
   *
   * @contract_match PARTIAL
   * @code_issues Missing @ApiBody decorator
   * @fix_priority MEDIUM - Missing Swagger documentation for request body
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @verified_by Claude Sonnet 4.5
   * @notes Request body not documented in Swagger; tenantId extracted from DTO
   */
  @Post('promotions')
  @ApiOperation({ summary: 'Create a new promotion' })
  @ApiBody({ type: CreatePromotionRequest, description: 'Promotion creation data' })
  @ApiResponse({
    status: 201,
    description: 'Promotion created successfully',
    type: PromotionDto,
    schema: {
      example: {
        id: '550e8400-e29b-41d4-a716-446655440040',
        tenantId: '550e8400-e29b-41d4-a716-446655440000',
        hotelId: '550e8400-e29b-41d4-a716-446655440002',
        name: 'Early Bird Discount',
        code: 'EARLYBIRD2025',
        discountType: 'PERCENTAGE',
        discountValue: 15,
        startDate: '2025-01-01',
        endDate: '2025-03-31',
        isActive: true,
        status: 'UPCOMING',
        usageLimit: 0,
        usageCount: 0,
        createdAt: '2025-01-01T00:00:00.000Z',
        updatedAt: '2025-01-01T00:00:00.000Z',
      },
    },
  })
  async createPromotion(
    @Body() createPromotionDto: CreatePromotionRequest,
    @Req() req: any,
  ): Promise<PromotionDto> {
    const tenantId = createPromotionDto.tenantId;
    const payload = { ...createPromotionDto, performedBy: req.user?.sub, performedByName: req.user?.fullName || req.user?.email };
    const response = await this.pricingService.createPromotion(tenantId, payload);
    return handleNatsResponse(response, 'Failed to create promotion', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint PUT /pricing/promotions/:id
   * @summary Update a promotion
   *
   * @swagger_verification PARTIAL
   * @swagger_match @ApiParam id ✅ | Missing @ApiBody ❌ | @ApiResponse type ✅
   * @swagger_decorators @ApiParam id (line 772) ✅ | @ApiResponse UpdatePromotionResponseDto (line 773) ✅ | Missing @ApiBody ❌
   * @swagger_request Path: id; Body: UpdatePromotionRequestDto (undocumented)
   * @swagger_response UpdatePromotionResponseDto (200), 404
   *
   * @function_input id: string (from @Param), updatePromotionDto: UpdatePromotionRequestDto (from @Body)
   * @function_output Promise<UpdatePromotionResponseDto> ✅ (controller line 778 - explicit type)
   *
   * @nats_pattern pricing.promotions.update (service line 467)
   * @nats_request UpdatePromotionRequest & { id } = { id, ...updatePromotionDto, tenantId } (service line 463)
   * @nats_response NatsResponse<Promotion> (service line 460)
   * @nats_result_after_unwrap Promotion (handleNatsResponse)
   *
   * @response_handling CORRECT - Service returns full NatsResponse, controller unwraps
   *
   * @contract_match PARTIAL
   * @code_issues Missing @ApiBody decorator
   * @fix_priority MEDIUM - Missing Swagger documentation for request body
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @verified_by Claude Sonnet 4.5
   * @notes Request body not documented; tenantId extracted from DTO
   */
  @Put('promotions/:id')
  @ApiOperation({ summary: 'Update a promotion' })
  @ApiParam({ name: 'id', description: 'Promotion ID' })
  @ApiBody({ type: UpdatePromotionRequest, description: 'Promotion update data' })
  @ApiResponse({ status: 200, description: 'Promotion updated successfully', type: PromotionDto })
  @ApiResponse({ status: 404, description: 'Promotion not found' })
  async updatePromotion(
    @Param('id') id: string,
    @Body() updatePromotionDto: UpdatePromotionRequest,
    @Req() req: any,
  ): Promise<PromotionDto> {
    const tenantId = updatePromotionDto.tenantId;
    const payload = { ...updatePromotionDto, performedBy: req.user?.sub, performedByName: req.user?.fullName || req.user?.email };
    const response = await this.pricingService.updatePromotion(tenantId, id, payload);
    return handleNatsResponse(response, 'Failed to update promotion', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint DELETE /pricing/promotions/:id
   * @summary Delete (deactivate) a promotion
   *
   * @swagger_verification PARTIAL
   * @swagger_match @ApiParam id ✅ | Missing @ApiQuery tenantId ❌ | @ApiResponse type ✅
   * @swagger_decorators @ApiParam id (line 844) ✅ | @ApiResponse DeletePromotionResponseDto (line 845) ✅ | Missing @ApiQuery tenantId ❌
   * @swagger_request Path: id; Query: tenantId (undocumented)
   * @swagger_response DeletePromotionResponseDto (200), 404
   *
   * @function_input id: string (from @Param), tenantId: string (from @Query)
   * @function_output Promise<DeletePromotionResponseDto> ✅ (controller line 850 - explicit type)
   *
   * @nats_pattern pricing.promotions.delete (service line 487)
   * @nats_request { tenantId, id } (service line 483)
   * @nats_response NatsResponse<{ success: boolean }> (service line 480)
   * @nats_result_after_unwrap { success } (handleNatsResponse in controller line 852)
   *
   * @response_handling CORRECT - Service returns full NatsResponse, controller unwraps
   *
   * @contract_match PARTIAL
   * @code_issues Missing @ApiQuery decorator for tenantId query param
   * @fix_priority MEDIUM - Missing Swagger documentation for tenantId query param
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @verified_by Claude Sonnet 4.5
   * @notes tenantId from query not documented in Swagger
   */
  @Get('promotions/:id/usage')
  @ApiOperation({ summary: 'Get promotion usage history' })
  @ApiParam({ name: 'id', description: 'Promotion ID' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number' })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page' })
  @ApiResponse({ status: 200, description: 'Promotion usage history' })
  async getPromotionUsage(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    const response = await this.pricingService.getPromotionUsage(tenantId, id, page, limit);
    return handleNatsResponse(response, 'Failed to get promotion usage');
  }

  @Delete('promotions/:id')
  @ApiOperation({ summary: 'Delete (deactivate) a promotion' })
  @ApiParam({ name: 'id', description: 'Promotion ID' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiResponse({ status: 200, description: 'Promotion deactivated successfully', type: DeletePromotionResponseDto })
  @ApiResponse({ status: 404, description: 'Promotion not found' })
  async deletePromotion(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Req() req: any,
  ): Promise<DeletePromotionResponseDto> {
    const response = await this.pricingService.deletePromotion(tenantId, id, req.user?.sub, req.user?.fullName || req.user?.email);
    return handleNatsResponse(response, 'Failed to delete promotion', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint POST /pricing/promotions/validate
   * @summary Validate a promotion code
   *
   * @swagger_verification PARTIAL
   * @swagger_match Missing @ApiBody ❌ | @ApiResponse type ✅
   * @swagger_decorators @ApiResponse ValidatePromotionResponseDto (line 889) ✅ | Missing @ApiBody ❌
   * @swagger_request Body: ValidatePromotionRequestDto (undocumented)
   * @swagger_response ValidatePromotionResponseDto (200)
   *
   * @function_input validatePromotionDto: ValidatePromotionRequestDto (from @Body)
   * @function_output Promise<ValidatePromotionResponseDto> ✅ (controller line 905 - explicit type)
   *
   * @nats_pattern pricing.promotions.validate (service line 507)
   * @nats_request ValidatePromotionRequest = { ...validatePromotionDto, tenantId } (service line 503)
   * @nats_response NatsResponse<ValidatePromotionResponse> (service line 500)
   * @nats_result_after_unwrap ValidatePromotionResponse (handleNatsResponse in controller line 908)
   *
   * @response_handling CORRECT - Service returns full NatsResponse, controller unwraps
   *
   * @contract_match PARTIAL
   * @code_issues Missing @ApiBody decorator
   * @fix_priority MEDIUM - Missing Swagger documentation for request body
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @verified_by Claude Sonnet 4.5
   * @notes Request body not documented; tenantId extracted from DTO
   */
  @Post('promotions/validate')
  @ApiOperation({ summary: 'Validate a promotion code' })
  @ApiBody({ type: ValidatePromotionRequest, description: 'Promotion validation request' })
  @ApiResponse({
    status: 200,
    description: 'Returns validation result and applicable discount',
    type: ValidatePromotionResponseDto,
    schema: {
      example: {
        isValid: true,
        promotionId: '550e8400-e29b-41d4-a716-446655440040',
        promoCode: 'EARLYBIRD2025',
        discountType: 'PERCENTAGE',
        discountValue: 15,
        message: 'Promotion code is valid',
        applicableAmount: 150,
        finalAmount: 127.5,
      },
    },
  })
  async validatePromotion(
    @Body() validatePromotionDto: ValidatePromotionRequest,
  ): Promise<ValidatePromotionResponseDto> {
    const tenantId = validatePromotionDto.tenantId;
    const response = await this.pricingService.validatePromotion(tenantId, validatePromotionDto);
    return handleNatsResponse(response, 'Failed to validate promotion', HttpStatus.BAD_REQUEST);
  }

  // ==================== Room Type Base Rates Endpoints ====================

  /**
   * @endpoint GET /pricing/room-type-base-rates
   * @summary Get all room type base rates
   *
   * @swagger_verification YES
   * @swagger_match @ApiQuery decorators ✅ | @ApiResponse type ✅
   * @swagger_decorators @ApiQuery tenantId, hotelId ✅ | @ApiResponse FindAllRoomTypeBaseRatesResponse ✅
   * @swagger_request Query: tenantId, hotelId
   * @swagger_response FindAllRoomTypeBaseRatesResponse (200)
   *
   * @function_input tenantId: string (from @Query), hotelId: string (from @Query)
   * @function_output Promise<FindAllRoomTypeBaseRatesResponse> ✅
   *
   * @nats_pattern pricing.room-type-base-rates.findAll
   * @nats_request FindAllRoomTypeBaseRatesRequest = { tenantId, hotelId }
   * @nats_response FindAllRoomTypeBaseRatesNatsResponse
   * @nats_result_after_unwrap FindAllRoomTypeBaseRatesResponse (handleNatsResponse in controller)
   *
   * @response_handling CORRECT - Service returns full NatsResponse, controller unwraps
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-12
   * @last_fixed 2026-02-12
   * @verified_by Claude Sonnet 4.5
   * @notes Aligned @ApiResponse type with contract type for consistency
   */
  @Get('room-type-base-rates')
  @ApiOperation({
    summary: 'Get all room type base rates',
    description: 'Returns simple base rates for all room types (Layer 1 - Foundation pricing)'
  })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: true, description: 'Hotel ID' })
  @ApiResponse({
    status: 200,
    description: 'Successfully retrieved room type base rates',
    type: FindAllRoomTypeBaseRatesResponse,
    schema: {
      example: {
        data: [
          {
            id: '550e8400-e29b-41d4-a716-446655440030',
            tenantId: '550e8400-e29b-41d4-a716-446655440000',
            hotelId: '550e8400-e29b-41d4-a716-446655440002',
            roomTypeId: '550e8400-e29b-41d4-a716-446655440001',
            roomTypeName: 'Deluxe Room',
            baseRate: 150,
            currency: 'USD',
            isActive: true,
            createdAt: '2025-01-01T00:00:00.000Z',
            updatedAt: '2025-01-01T00:00:00.000Z',
          },
          {
            id: '550e8400-e29b-41d4-a716-446655440031',
            tenantId: '550e8400-e29b-41d4-a716-446655440000',
            hotelId: '550e8400-e29b-41d4-a716-446655440002',
            roomTypeId: '550e8400-e29b-41d4-a716-446655440003',
            roomTypeName: 'Suite',
            baseRate: 300,
            currency: 'USD',
            isActive: true,
            createdAt: '2025-01-01T00:00:00.000Z',
            updatedAt: '2025-01-01T00:00:00.000Z',
          },
        ],
      },
    },
  })
  async getRoomTypeBaseRates(
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ): Promise<FindAllRoomTypeBaseRatesResponse> {
    const response = await this.pricingService.getRoomTypeBaseRates(tenantId, hotelId);
    return handleNatsResponse<FindAllRoomTypeBaseRatesResponse>(response, 'Failed to get room type base rates', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint PUT /pricing/room-type-base-rates/:roomTypeId
   * @summary Upsert room type base rate
   *
   * @swagger_verification YES
   * @swagger_match @ApiParam ✅ | @ApiQuery decorators ✅ | @ApiBody ✅ | @ApiResponse type ✅
   * @swagger_decorators @ApiParam roomTypeId ✅ | @ApiQuery tenantId, hotelId ✅ | @ApiBody UpsertRoomTypeBaseRateRequestDto ✅ | @ApiResponse UpsertRoomTypeBaseRateResponseDto ✅
   * @swagger_request Path: roomTypeId; Query: tenantId, hotelId; Body: UpsertRoomTypeBaseRateRequestDto
   * @swagger_response UpsertRoomTypeBaseRateResponseDto (200)
   *
   * @function_input roomTypeId: string (from @Param), tenantId/hotelId: string (from @Query), upsertDto: UpsertRoomTypeBaseRateRequestDto (from @Body)
   * @function_output Promise<UpsertRoomTypeBaseRateResponseDto> ✅ (controller - explicit type)
   *
   * @nats_pattern pricing.room-type-base-rates.upsert
   * @nats_request UpsertRoomTypeBaseRateRequest = { tenantId, hotelId, roomTypeId, ...upsertDto }
   * @nats_response UpsertRoomTypeBaseRateNatsResponse
   * @nats_result_after_unwrap UpsertRoomTypeBaseRateResponse (handleNatsResponse in controller)
   *
   * @response_handling CORRECT - Service returns full NatsResponse, controller unwraps
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-12
   * @last_fixed 2026-02-12
   * @verified_by Claude Sonnet 4.5
   * @notes Added @ApiBody decorator for complete Swagger documentation; tenantId/hotelId from query params
   */
  @Put('room-type-base-rates/:roomTypeId')
  @ApiOperation({
    summary: 'Upsert room type base rate',
    description: 'Create or update the base rate for a specific room type'
  })
  @ApiParam({ name: 'roomTypeId', description: 'Room type ID' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: true, description: 'Hotel ID' })
  @ApiBody({ type: UpsertRoomTypeBaseRateRequestDto, description: 'Room type base rate data' })
  @ApiResponse({
    status: 200,
    description: 'Successfully upserted room type base rate',
    type: UpsertRoomTypeBaseRateResponseDto,
    schema: {
      example: {
        data: {
          id: '550e8400-e29b-41d4-a716-446655440030',
          tenantId: '550e8400-e29b-41d4-a716-446655440000',
          hotelId: '550e8400-e29b-41d4-a716-446655440002',
          roomTypeId: '550e8400-e29b-41d4-a716-446655440001',
          roomTypeName: 'Deluxe Room',
          baseRate: 150,
          currency: 'USD',
          isActive: true,
          createdAt: '2025-01-01T00:00:00.000Z',
          updatedAt: '2025-01-02T10:30:00.000Z',
        },
      },
    },
  })
  async upsertRoomTypeBaseRate(
    @Param('roomTypeId') roomTypeId: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Body() upsertDto: UpsertRoomTypeBaseRateRequestDto,
  ): Promise<UpsertRoomTypeBaseRateResponseDto> {
    const response = await this.pricingService.upsertRoomTypeBaseRate(
      tenantId,
      hotelId,
      roomTypeId,
      upsertDto,
    );
    return handleNatsResponse(response, 'Failed to upsert room type base rate', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint POST /pricing/room-type-base-rates/bulk
   * @summary Bulk upsert room type base rates
   *
   * @swagger_verification PARTIAL
   * @swagger_match @ApiQuery decorators ✅ | Missing @ApiBody ❌ | @ApiResponse type ✅
   * @swagger_decorators @ApiQuery tenantId, hotelId (lines 1100-1101) ✅ | @ApiResponse BulkUpsertRoomTypeBaseRatesResponseDto (line 1105) ✅ | Missing @ApiBody ❌
   * @swagger_request Query: tenantId, hotelId; Body: BulkUpsertRoomTypeBaseRatesRequestDto (undocumented)
   * @swagger_response BulkUpsertRoomTypeBaseRatesResponseDto (200)
   *
   * @function_input tenantId/hotelId: string (from @Query), bulkUpsertDto: BulkUpsertRoomTypeBaseRatesRequestDto (from @Body)
   * @function_output Promise<BulkUpsertRoomTypeBaseRatesResponseDto> ✅ (controller line 1157 - explicit type)
   *
   * @nats_pattern pricing.room-type-base-rates.bulkUpsert (service line 697)
   * @nats_request BulkUpsertRoomTypeBaseRatesRequest = { tenantId, hotelId, rates } (service lines 697-700)
   * @nats_response BulkUpsertRoomTypeBaseRatesNatsResponse (service line 697)
   * @nats_result_after_unwrap BulkUpsertRoomTypeBaseRatesResponse (handleNatsResponse in controller line 1163)
   *
   * @response_handling CORRECT - Service returns full NatsResponse, controller unwraps
   *
   * @contract_match PARTIAL
   * @code_issues Missing @ApiBody decorator; Controller extracts bulkUpsertDto.rates before passing to service (line 1161)
   * @fix_priority MEDIUM - Missing Swagger documentation for request body
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @verified_by Claude Sonnet 4.5
   * @notes Request body not documented; tenantId/hotelId from query; Controller extracts rates array from DTO
   */
  @Post('room-type-base-rates/bulk')
  @ApiOperation({
    summary: 'Bulk upsert room type base rates',
    description: 'Create or update base rates for multiple room types at once'
  })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: true, description: 'Hotel ID' })
  @ApiResponse({
    status: 200,
    description: 'Successfully bulk upserted room type base rates',
    type: BulkUpsertRoomTypeBaseRatesResponseDto,
    schema: {
      example: {
        data: {
          success: true,
          upsertedCount: 3,
          rates: [
            {
              id: '550e8400-e29b-41d4-a716-446655440030',
              tenantId: '550e8400-e29b-41d4-a716-446655440000',
              hotelId: '550e8400-e29b-41d4-a716-446655440002',
              roomTypeId: '550e8400-e29b-41d4-a716-446655440001',
              roomTypeName: 'Deluxe Room',
              baseRate: 150,
              currency: 'USD',
              isActive: true,
              createdAt: '2025-01-01T00:00:00.000Z',
              updatedAt: '2025-01-02T10:30:00.000Z',
            },
            {
              id: '550e8400-e29b-41d4-a716-446655440031',
              tenantId: '550e8400-e29b-41d4-a716-446655440000',
              hotelId: '550e8400-e29b-41d4-a716-446655440002',
              roomTypeId: '550e8400-e29b-41d4-a716-446655440003',
              roomTypeName: 'Suite',
              baseRate: 300,
              currency: 'USD',
              isActive: true,
              createdAt: '2025-01-01T00:00:00.000Z',
              updatedAt: '2025-01-02T10:30:00.000Z',
            },
            {
              id: '550e8400-e29b-41d4-a716-446655440032',
              tenantId: '550e8400-e29b-41d4-a716-446655440000',
              hotelId: '550e8400-e29b-41d4-a716-446655440002',
              roomTypeId: '550e8400-e29b-41d4-a716-446655440005',
              roomTypeName: 'Standard Room',
              baseRate: 100,
              currency: 'USD',
              isActive: true,
              createdAt: '2025-01-01T00:00:00.000Z',
              updatedAt: '2025-01-02T10:30:00.000Z',
            },
          ],
        },
      },
    },
  })
  async bulkUpsertRoomTypeBaseRates(
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Body() bulkUpsertDto: BulkUpsertRoomTypeBaseRatesRequestDto,
  ): Promise<BulkUpsertRoomTypeBaseRatesResponseDto> {
    const response = await this.pricingService.bulkUpsertRoomTypeBaseRates(
      tenantId,
      hotelId,
      bulkUpsertDto.rates,
    );
    return handleNatsResponse(response, 'Failed to bulk upsert room type base rates', HttpStatus.BAD_REQUEST);
  }


  /**
   * @endpoint DELETE /pricing/room-type-base-rates/:roomTypeId
   * @summary Delete room type base rate
   *
   * @swagger_verification PARTIAL
   * @swagger_match @ApiParam ✅ | @ApiQuery decorators ✅ | @ApiResponse missing type ❌
   * @swagger_decorators @ApiParam roomTypeId (line 1201) ✅ | @ApiQuery tenantId, hotelId (lines 1202-1203) ✅ | @ApiResponse has schema but no type (line 1204) ❌
   * @swagger_request Path: roomTypeId; Query: tenantId, hotelId
   * @swagger_response Schema with example (200), 404 - no type specified
   *
   * @function_input roomTypeId: string (from @Param), tenantId/hotelId: string (from @Query)
   * @function_output Promise<{ message: string }> ✅ (controller line 1218 - explicit inline type)
   *
   * @nats_pattern pricing.room-type-base-rates.remove (service line 714)
   * @nats_request RemoveRoomTypeBaseRateRequest = { tenantId, hotelId, roomTypeId } (service lines 714-718)
   * @nats_response RemoveRoomTypeBaseRateNatsResponse (service line 714)
   * @nats_result_after_unwrap { message } (handleNatsResponse in controller line 1224)
   *
   * @response_handling CORRECT - Service returns full NatsResponse, controller unwraps
   *
   * @contract_match PARTIAL
   * @code_issues @ApiResponse missing type specification (only has schema example)
   * @fix_priority LOW - Response works but missing type documentation
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @verified_by Claude Sonnet 4.5
   * @notes @ApiResponse uses schema example instead of type; Function has inline type { message: string }
   */
  @Delete('room-type-base-rates/:roomTypeId')
  @ApiOperation({
    summary: 'Delete room type base rate',
    description: 'Delete the base rate for a specific room type'
  })
  @ApiParam({ name: 'roomTypeId', description: 'Room type ID' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: true, description: 'Hotel ID' })
  @ApiResponse({
    status: 200,
    description: 'Successfully deleted room type base rate',
    schema: {
      example: {
        message: 'Room type base rate deleted successfully',
      },
    },
  })
  @ApiResponse({ status: 404, description: 'Room type base rate not found' })
  async deleteRoomTypeBaseRate(
    @Param('roomTypeId') roomTypeId: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ): Promise<{ message: string }> {
    const response = await this.pricingService.deleteRoomTypeBaseRate(
      tenantId,
      hotelId,
      roomTypeId,
    );
    return handleNatsResponse(response, 'Failed to delete room type base rate', HttpStatus.NOT_FOUND);
  }

  // ============= Hourly Pricing Rules Endpoints =============

  /**
   * @endpoint POST /pricing/hourly-pricing-rules
   * @summary Create hourly pricing rule for a room type
   *
   * @swagger_verification YES
   * @swagger_match @ApiQuery decorators ✅ | @ApiBody ✅ | @ApiResponse type ✅
   * @swagger_decorators @ApiQuery tenantId, hotelId ✅ | @ApiBody CreateHourlyPricingRuleDto ✅ | @ApiResponse HourlyPricingRule ✅
   * @swagger_request Query: tenantId, hotelId; Body: CreateHourlyPricingRuleDto
   * @swagger_response HourlyPricingRule (201), 400
   *
   * @function_input dto: CreateHourlyPricingRuleDto (from @Body), tenantId/hotelId: string (from @Query)
   * @function_output Promise<CreateHourlyPricingRuleResponse> ✅ (controller - explicit type)
   *
   * @nats_pattern pricing.hourly-rules.create
   * @nats_request CreateHourlyPricingRuleRequest = { tenantId, hotelId, dto }
   * @nats_response CreateHourlyPricingRuleNatsResponse
   * @nats_result_after_unwrap CreateHourlyPricingRuleResponse (handleNatsResponse in controller)
   *
   * @response_handling CORRECT - Service returns full NatsResponse, controller unwraps
   *
   * @contract_match YES
   * @deep_verify ✅
   * @verified_date 2026-02-12
   * @last_fixed 2026-02-12
   * @verified_by Claude Sonnet 4.5
   * @notes Contracts centralized; Request wraps dto in payload object
   */
  @Post('hourly-pricing-rules')
  @Resource(CasbinResource.PRICING)
  @Action(CasbinAction.CREATE)
  @ApiOperation({
    summary: 'Create hourly pricing rule for a room type',
    description: 'Creates a new hourly pricing rule with tiered blocks and peak periods',
  })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: true, description: 'Hotel ID' })
  @ApiBody({ type: CreateHourlyPricingRuleDto, description: 'Hourly pricing rule data' })
  @ApiResponse({ status: 201, description: 'Hourly pricing rule created successfully', type: HourlyPricingRule })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  async createHourlyPricingRule(
    @Body() dto: CreateHourlyPricingRuleDto,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ): Promise<CreateHourlyPricingRuleResponse> {
    const response = await this.pricingService.sendNatsMessage('pricing.hourly-rules.create', {
      tenantId,
      hotelId,
      dto,
    });
    return handleNatsResponse(response, 'Failed to create hourly pricing rule', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint GET /pricing/hourly-pricing-rules
   * @summary Get all hourly pricing rules for a hotel
   *
   * @swagger_verification YES
   * @swagger_match @ApiQuery decorators ✅ | @ApiResponse type ✅
   * @swagger_decorators @ApiQuery tenantId, hotelId ✅ | @ApiResponse [HourlyPricingRule] ✅
   * @swagger_request Query: tenantId, hotelId
   * @swagger_response [HourlyPricingRule] (200)
   *
   * @function_input tenantId/hotelId: string (from @Query)
   * @function_output Promise<FindAllHourlyPricingRulesResponse> ✅ (controller - explicit type)
   *
   * @nats_pattern pricing.hourly-rules.findAll
   * @nats_request FindAllHourlyPricingRulesRequest = { tenantId, hotelId }
   * @nats_response FindAllHourlyPricingRulesNatsResponse
   * @nats_result_after_unwrap FindAllHourlyPricingRulesResponse (handleNatsResponse in controller)
   *
   * @response_handling CORRECT - Service returns full NatsResponse, controller unwraps
   *
   * @contract_match YES
   * @deep_verify ✅
   * @verified_date 2026-02-12
   * @last_fixed 2026-02-12
   * @verified_by Claude Sonnet 4.5
   * @notes Contracts centralized
   */
  @Get('hourly-pricing-rules')
  @Resource(CasbinResource.PRICING)
  @Action(CasbinAction.READ)
  @ApiOperation({
    summary: 'Get all hourly pricing rules for a hotel',
    description: 'Returns all hourly pricing rules with their peak periods',
  })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: true, description: 'Hotel ID' })
  @ApiResponse({ status: 200, description: 'List of hourly pricing rules', type: [HourlyPricingRule] })
  async getHourlyPricingRules(
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ): Promise<FindAllHourlyPricingRulesResponse> {
    const response = await this.pricingService.sendNatsMessage('pricing.hourly-rules.findAll', {
      tenantId,
      hotelId,
    });
    return handleNatsResponse(response, 'Failed to fetch hourly pricing rules', HttpStatus.NOT_FOUND);
  }

  /**
   * @endpoint GET /pricing/hourly-pricing-rules/:roomTypeId
   * @summary Get hourly pricing rule for a specific room type
   *
   * @swagger_verification YES
   * @swagger_match @ApiParam ✅ | @ApiQuery decorators ✅ | @ApiResponse type ✅
   * @swagger_decorators @ApiParam roomTypeId ✅ | @ApiQuery tenantId, hotelId ✅ | @ApiResponse HourlyPricingRule ✅
   * @swagger_request Path: roomTypeId; Query: tenantId, hotelId
   * @swagger_response HourlyPricingRule (200), 404
   *
   * @function_input roomTypeId: string (from @Param), tenantId/hotelId: string (from @Query)
   * @function_output Promise<FindOneHourlyPricingRuleResponse> ✅ (controller - explicit type)
   *
   * @nats_pattern pricing.hourly-rules.findOne
   * @nats_request FindOneHourlyPricingRuleRequest = { tenantId, hotelId, roomTypeId }
   * @nats_response FindOneHourlyPricingRuleNatsResponse
   * @nats_result_after_unwrap FindOneHourlyPricingRuleResponse (handleNatsResponse in controller)
   *
   * @response_handling CORRECT - Service returns full NatsResponse, controller unwraps
   *
   * @contract_match YES
   * @deep_verify ✅
   * @verified_date 2026-02-12
   * @last_fixed 2026-02-12
   * @verified_by Claude Sonnet 4.5
   * @notes Contracts centralized
   */
  @Get('hourly-pricing-rules/:roomTypeId')
  @Resource(CasbinResource.PRICING)
  @Action(CasbinAction.READ)
  @ApiOperation({
    summary: 'Get hourly pricing rule for a specific room type',
    description: 'Returns the hourly pricing rule with all peak periods for a room type',
  })
  @ApiParam({ name: 'roomTypeId', description: 'Room type ID' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: true, description: 'Hotel ID' })
  @ApiResponse({ status: 200, description: 'Hourly pricing rule details', type: HourlyPricingRule })
  @ApiResponse({ status: 404, description: 'Hourly pricing rule not found' })
  async getHourlyPricingRule(
    @Param('roomTypeId') roomTypeId: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ): Promise<FindOneHourlyPricingRuleResponse> {
    const response = await this.pricingService.sendNatsMessage('pricing.hourly-rules.findOne', {
      tenantId,
      hotelId,
      roomTypeId,
    });
    return handleNatsResponse(response, 'Hourly pricing rule not found', HttpStatus.NOT_FOUND);
  }

  /**
   * @endpoint PUT /pricing/hourly-pricing-rules/:id
   * @summary Update an hourly pricing rule
   *
   * @swagger_verification YES
   * @swagger_match @ApiParam ✅ | @ApiBody ✅ | @ApiResponse type ✅
   * @swagger_decorators @ApiParam id ✅ | @ApiBody UpdateHourlyPricingRuleDto ✅ | @ApiResponse HourlyPricingRule ✅
   * @swagger_request Path: id; Body: UpdateHourlyPricingRuleDto
   * @swagger_response HourlyPricingRule (200), 404
   *
   * @function_input id: string (from @Param), dto: UpdateHourlyPricingRuleDto (from @Body)
   * @function_output Promise<UpdateHourlyPricingRuleResponse> ✅ (controller - explicit type)
   *
   * @nats_pattern pricing.hourly-rules.update
   * @nats_request UpdateHourlyPricingRuleRequest = { id, dto }
   * @nats_response UpdateHourlyPricingRuleNatsResponse
   * @nats_result_after_unwrap UpdateHourlyPricingRuleResponse (handleNatsResponse in controller)
   *
   * @response_handling CORRECT - Service returns full NatsResponse, controller unwraps
   *
   * @contract_match YES
   * @deep_verify ✅
   * @verified_date 2026-02-12
   * @last_fixed 2026-02-12
   * @verified_by Claude Sonnet 4.5
   * @notes Contracts centralized; Request wraps dto in payload
   */
  @Put('hourly-pricing-rules/:id')
  @Resource(CasbinResource.PRICING)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({
    summary: 'Update an hourly pricing rule',
    description: 'Updates an existing hourly pricing rule',
  })
  @ApiParam({ name: 'id', description: 'Hourly pricing rule ID' })
  @ApiBody({ type: UpdateHourlyPricingRuleDto, description: 'Updated hourly pricing rule data' })
  @ApiResponse({ status: 200, description: 'Hourly pricing rule updated successfully', type: HourlyPricingRule })
  @ApiResponse({ status: 404, description: 'Hourly pricing rule not found' })
  async updateHourlyPricingRule(
    @Param('id') id: string,
    @Body() dto: UpdateHourlyPricingRuleDto,
  ): Promise<UpdateHourlyPricingRuleResponse> {
    const response = await this.pricingService.sendNatsMessage('pricing.hourly-rules.update', {
      id,
      dto,
    });
    return handleNatsResponse(response, 'Failed to update hourly pricing rule', HttpStatus.NOT_FOUND);
  }

  /**
   * @endpoint DELETE /pricing/hourly-pricing-rules/:id
   * @summary Delete an hourly pricing rule
   *
   * @swagger_verification YES
   * @swagger_match @ApiParam ✅ | @ApiResponse type ✅
   * @swagger_decorators @ApiParam id ✅ | @ApiResponse DeleteHourlyPricingRuleResponse ✅
   * @swagger_request Path: id
   * @swagger_response DeleteHourlyPricingRuleResponse (200), 404
   *
   * @function_input id: string (from @Param)
   * @function_output Promise<{ message: string }> ✅ (controller - explicit inline type)
   *
   * @nats_pattern pricing.hourly-rules.delete
   * @nats_request DeleteHourlyPricingRuleRequest = { id }
   * @nats_response DeleteHourlyPricingRuleNatsResponse
   * @nats_result_after_unwrap DeleteHourlyPricingRuleResponse (handleNatsResponse in controller)
   *
   * @response_handling CORRECT - Service returns full NatsResponse, controller unwraps
   *
   * @contract_match YES
   * @deep_verify ✅
   * @verified_date 2026-02-12
   * @last_fixed 2026-02-12
   * @verified_by Claude Sonnet 4.5
   * @notes Contracts centralized
   */
  @Delete('hourly-pricing-rules/:id')
  @Resource(CasbinResource.PRICING)
  @Action(CasbinAction.DELETE)
  @ApiOperation({
    summary: 'Delete an hourly pricing rule',
    description: 'Deletes an hourly pricing rule and all associated peak periods',
  })
  @ApiParam({ name: 'id', description: 'Hourly pricing rule ID' })
  @ApiResponse({ status: 200, description: 'Hourly pricing rule deleted successfully', type: DeleteHourlyPricingRuleResponse })
  @ApiResponse({ status: 404, description: 'Hourly pricing rule not found' })
  async deleteHourlyPricingRule(@Param('id') id: string): Promise<{ message: string }> {
    const response = await this.pricingService.sendNatsMessage('pricing.hourly-rules.delete', {
      id,
    });
    return handleNatsResponse(response, 'Failed to delete hourly pricing rule', HttpStatus.NOT_FOUND);
  }

  // ============= Peak Period Endpoints =============

  /**
   * @endpoint POST /pricing/hourly-pricing-rules/:ruleId/peak-periods
   * @summary Add a peak/off-peak period to an hourly pricing rule
   *
   * @swagger_verification YES
   * @swagger_match @ApiParam ✅ | @ApiQuery decorators ✅ | @ApiBody ✅ | @ApiResponse type ✅
   * @swagger_decorators @ApiParam ruleId ✅ | @ApiQuery tenantId, hotelId ✅ | @ApiBody CreatePeakPeriodDto ✅ | @ApiResponse PeakPeriod ✅
   * @swagger_request Path: ruleId; Query: tenantId, hotelId; Body: CreatePeakPeriodDto
   * @swagger_response PeakPeriod (201), 400, 404
   *
   * @function_input ruleId: string (from @Param), tenantId/hotelId: string (from @Query), dto: CreatePeakPeriodDto (from @Body)
   * @function_output Promise<CreatePeakPeriodResponse> ✅ (controller - explicit type)
   *
   * @nats_pattern pricing.hourly-peak-periods.create
   * @nats_request CreatePeakPeriodRequest = { tenantId, hotelId, ruleId, dto }
   * @nats_response CreatePeakPeriodNatsResponse
   * @nats_result_after_unwrap CreatePeakPeriodResponse (handleNatsResponse in controller)
   *
   * @response_handling CORRECT - Service returns full NatsResponse, controller unwraps
   *
   * @contract_match YES
   * @deep_verify ✅
   * @verified_date 2026-02-12
   * @last_fixed 2026-02-12
   * @verified_by Claude Sonnet 4.5
   * @notes Contracts centralized; Request wraps dto in payload
   */
  @Post('hourly-pricing-rules/:ruleId/peak-periods')
  @Resource(CasbinResource.PRICING)
  @Action(CasbinAction.CREATE)
  @ApiOperation({
    summary: 'Add a peak/off-peak period to an hourly pricing rule',
    description: 'Creates a new peak or off-peak period with time and day-of-week specifications',
  })
  @ApiParam({ name: 'ruleId', description: 'Hourly pricing rule ID' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: true, description: 'Hotel ID' })
  @ApiBody({ type: CreatePeakPeriodDto, description: 'Peak period data' })
  @ApiResponse({ status: 201, description: 'Peak period created successfully', type: PeakPeriod })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  @ApiResponse({ status: 404, description: 'Hourly pricing rule not found' })
  async createPeakPeriod(
    @Param('ruleId') ruleId: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Body() dto: CreatePeakPeriodDto,
  ): Promise<CreatePeakPeriodResponse> {
    const response = await this.pricingService.sendNatsMessage(
      'pricing.hourly-peak-periods.create',
      {
        tenantId,
        hotelId,
        ruleId,
        dto,
      },
    );
    return handleNatsResponse(response, 'Failed to create peak period', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint PUT /peak-periods/:periodId
   * @summary Update a peak/off-peak period
   *
   * @swagger_verification YES
   * @swagger_match @ApiParam ✅ | @ApiBody ✅ | @ApiResponse type ✅
   * @swagger_decorators @ApiParam periodId ✅ | @ApiBody UpdatePeakPeriodDto ✅ | @ApiResponse PeakPeriod ✅
   * @swagger_request Path: periodId; Body: UpdatePeakPeriodDto
   * @swagger_response PeakPeriod (200), 404
   *
   * @function_input periodId: string, dto: UpdatePeakPeriodDto
   * @function_output Promise<UpdatePeakPeriodResponse> ✅
   *
   * @nats_pattern pricing.hourly-peak-periods.update
   * @nats_request UpdatePeakPeriodRequest = { periodId, dto }
   * @nats_response UpdatePeakPeriodNatsResponse
   * @nats_result_after_unwrap UpdatePeakPeriodResponse (handleNatsResponse in controller)
   *
   * @response_handling CORRECT - Service returns full NatsResponse, controller unwraps
   *
   * @contract_match YES
   * @deep_verify ✅
   * @verified_date 2026-02-12
   * @last_fixed 2026-02-12
   * @verified_by Claude Sonnet 4.5
   * @notes Contracts centralized
   */
  @Put('peak-periods/:periodId')
  @Resource(CasbinResource.PRICING)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({
    summary: 'Update a peak/off-peak period',
    description: 'Updates an existing peak or off-peak period',
  })
  @ApiParam({ name: 'periodId', description: 'Peak period ID' })
  @ApiBody({ type: UpdatePeakPeriodDto, description: 'Updated peak period data' })
  @ApiResponse({ status: 200, description: 'Peak period updated successfully', type: PeakPeriod })
  @ApiResponse({ status: 404, description: 'Peak period not found' })
  async updatePeakPeriod(
    @Param('periodId') periodId: string,
    @Body() dto: UpdatePeakPeriodDto,
  ): Promise<UpdatePeakPeriodResponse> {
    const response = await this.pricingService.sendNatsMessage(
      'pricing.hourly-peak-periods.update',
      {
        periodId,
        dto,
      },
    );
    return handleNatsResponse(response, 'Failed to update peak period', HttpStatus.NOT_FOUND);
  }

  /**
   * @endpoint DELETE /peak-periods/:periodId
   * @summary Delete a peak/off-peak period
   *
   * @swagger_verification YES
   * @swagger_match @ApiParam ✅ | @ApiResponse type ✅
   * @swagger_decorators @ApiParam periodId ✅ | @ApiResponse DeletePeakPeriodResponse ✅
   * @swagger_request Path: periodId
   * @swagger_response DeletePeakPeriodResponse (200), 404
   *
   * @function_input periodId: string
   * @function_output Promise<{ message: string }> ✅
   *
   * @nats_pattern pricing.hourly-peak-periods.delete
   * @nats_request DeletePeakPeriodRequest = { periodId }
   * @nats_response DeletePeakPeriodNatsResponse
   * @nats_result_after_unwrap DeletePeakPeriodResponse (handleNatsResponse in controller)
   *
   * @response_handling CORRECT - Service returns full NatsResponse, controller unwraps
   *
   * @contract_match YES
   * @deep_verify ✅
   * @verified_date 2026-02-12
   * @last_fixed 2026-02-12
   * @verified_by Claude Sonnet 4.5
   * @notes Contracts centralized
   */
  @Delete('peak-periods/:periodId')
  @Resource(CasbinResource.PRICING)
  @Action(CasbinAction.DELETE)
  @ApiOperation({
    summary: 'Delete a peak/off-peak period',
    description: 'Removes a peak or off-peak period from the hourly pricing rule',
  })
  @ApiParam({ name: 'periodId', description: 'Peak period ID' })
  @ApiResponse({ status: 200, description: 'Peak period deleted successfully', type: DeletePeakPeriodResponse })
  @ApiResponse({ status: 404, description: 'Peak period not found' })
  async deletePeakPeriod(@Param('periodId') periodId: string): Promise<{ message: string }> {
    const response = await this.pricingService.sendNatsMessage(
      'pricing.hourly-peak-periods.delete',
      {
        periodId,
      },
    );
    return handleNatsResponse(response, 'Failed to delete peak period', HttpStatus.NOT_FOUND);
  }

  /**
   * @endpoint GET /hourly-rate-preview
   * @summary Preview hourly rate calculation
   *
   * @swagger_verification YES
   * @swagger_match @ApiQuery decorators ✅ | @ApiResponse type ✅
   * @swagger_decorators @ApiQuery 6 params ✅ | @ApiResponse HourlyRateCalculation ✅
   * @swagger_request Query: tenantId, hotelId, roomTypeId, checkIn, startTime, endTime
   * @swagger_response HourlyRateCalculation (200), 400
   *
   * @function_input tenantId, hotelId, roomTypeId, checkIn, startTime, endTime: string
   * @function_output Promise<CalculateHourlyRateResponse> ✅
   *
   * @nats_pattern pricing.hourly-rate.calculate
   * @nats_request CalculateHourlyRateRequest = { tenantId, hotelId, roomTypeId, checkIn, startTime, endTime }
   * @nats_response CalculateHourlyRateNatsResponse
   * @nats_result_after_unwrap CalculateHourlyRateResponse (handleNatsResponse in controller)
   *
   * @response_handling CORRECT - Service returns full NatsResponse, controller unwraps
   *
   * @contract_match YES
   * @deep_verify ✅
   * @verified_date 2026-02-12
   * @last_fixed 2026-02-12
   * @verified_by Claude Sonnet 4.5
   * @notes Contracts centralized
   */
  @Get('hourly-rate-preview')
  @ApiOperation({
    summary: 'Preview hourly rate calculation',
    description: 'Calculate hourly rate based on tiered blocks, peak/off-peak hours, and dynamic adjustments',
  })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: true, description: 'Hotel ID' })
  @ApiQuery({ name: 'roomTypeId', required: true, description: 'Room type ID' })
  @ApiQuery({ name: 'checkIn', required: true, description: 'Check-in date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'startTime', required: true, description: 'Start time (HH:00 format)' })
  @ApiQuery({ name: 'endTime', required: true, description: 'End time (HH:00 format)' })
  @ApiResponse({ status: 200, description: 'Rate calculation successful', type: HourlyRateCalculation })
  @ApiResponse({ status: 400, description: 'Invalid input parameters' })
  @Resource(CasbinResource.PRICING)
  @Action(CasbinAction.READ)
  async getHourlyRatePreview(
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Query('roomTypeId') roomTypeId: string,
    @Query('checkIn') checkIn: string,
    @Query('startTime') startTime: string,
    @Query('endTime') endTime: string,
  ): Promise<CalculateHourlyRateResponse> {
    const response = await this.pricingService.sendNatsMessage(
      'pricing.hourly-rate.calculate',
      {
        tenantId,
        hotelId,
        roomTypeId,
        checkIn,
        startTime,
        endTime,
      },
    );
    return handleNatsResponse(response, 'Failed to calculate hourly rate', HttpStatus.BAD_REQUEST);
  }
}
