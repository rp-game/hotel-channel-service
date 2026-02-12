import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpStatus,
  HttpException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiParam, ApiBody } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard as CasbinGuard } from '../casbin/guards/casbin-authorization.guard';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { PricingService } from './pricing.service';
import {
  FindAllMealPlanRatesResponse,
  FindMealPlanRateByIdResponse,
  CreateMealPlanRateRequest,
  CreateMealPlanRateResponse,
  UpdateMealPlanRateRequest,
  UpdateMealPlanRateResponse,
  DeleteMealPlanRateResponse,
} from '@hotel/contracts/pricing';

@ApiTags('Pricing - Meal Plan Rates')
@Controller('pricing/meal-plan-rates')
@UseGuards(JwtAuthGuard, CasbinGuard)
export class MealPlanRatesController {
  private readonly logger = new (require('@nestjs/common').Logger)(MealPlanRatesController.name);

  constructor(private readonly pricingService: PricingService) {}

  /**
   * @endpoint GET /pricing/meal-plan-rates
   * @summary Get all meal plan rates for a hotel
   *
   * @deep_verified YES
   * @verified_date 2026-02-12
   * @methodology Full flow: NATS handler → Contracts → API Gateway → REST DTO
   *
   * ============================================================================
   * NATS PATTERN VERIFICATION
   * ============================================================================
   * @nats_pattern_actual pricing.meal-plan-rates.findAll ✅ VERIFIED
   * @nats_handler pricing-service/src/meal-plan-rates/meal-plan-rates-nats.controller.ts:27
   * @nats_request FindAllMealPlanRatesRequest { tenantId, hotelId, roomTypeId? }
   * @nats_response NatsResponse<FindAllMealPlanRatesResponse> → { success, data: { data: MealPlanRate[] } }
   *
   * ============================================================================
   * CONTRACT VERIFICATION
   * ============================================================================
   * @contract_match YES ✅
   * @contract_file services/contracts/src/pricing/nats/meal-plan-rates.nats.ts:8-18
   * @contract_request FindAllMealPlanRatesRequest (interface)
   * @contract_response FindAllMealPlanRatesResponse { data: MealPlanRate[] }
   * @handler_implementation MATCHES contract ✅
   *
   * ============================================================================
   * TYPE FLOW VERIFICATION
   * ============================================================================
   * Handler returns: NatsResponse<{ data: MealPlanRate[] }>
   *   → Structure: { success: true, data: { data: MealPlanRate[] } }
   * Service returns: Full NATS response (unchanged)
   * Controller receives: { success: true, data: { data: MealPlanRate[] } }
   * handleNatsResponse extracts: .data → { data: MealPlanRate[] }
   * Declared return type: GetMealPlanRatesResponseDto { data: MealPlanRateResponseDto[] }
   * @type_flow_status CORRECT ✅ (structure matches despite using local DTO)
   *
   * ============================================================================
   * SWAGGER DOCUMENTATION
   * ============================================================================
   * @swagger_params Query: tenantId (required), hotelId (required), roomTypeId? (optional)
   * @swagger_response 200: GetMealPlanRatesResponseDto
   * @swagger_response 400: Invalid request parameters
   * @swagger_accuracy PARTIAL ⚠️ (using local DTO instead of contract)
   *
   * ============================================================================
   * ISSUES FOUND
   * ============================================================================
   * @issue_1 JSDoc claimed wrong NATS pattern (FIXED in this comment)
   *   - Old: pricing.mealPlanRate.getAll
   *   - Actual: pricing.meal-plan-rates.findAll
   * @issue_2 Using local DTO instead of contract type
   *   - Current: GetMealPlanRatesResponseDto (local)
   *   - Contract: FindAllMealPlanRatesResponse (centralized)
   *   - Impact: Duplicate maintenance, potential drift
   *
   * ============================================================================
   * FIXES REQUIRED
   * ============================================================================
   * @fix_priority MEDIUM
   * @fix_1 Contract Centralization (Future)
   *   - Convert FindAllMealPlanRatesResponse interface to class with @ApiProperty
   *   - Replace GetMealPlanRatesResponseDto with contract class
   *   - Update @ApiResponse decorator to use contract class
   *
   * @notes Returns meal plan rates (BB, HB, FB, etc.); optional room type filtering; includes additional charges
   */
  @Get()
  @ApiOperation({ summary: 'Get all meal plan rates for a hotel' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: true, description: 'Hotel ID' })
  @ApiQuery({ name: 'roomTypeId', required: false, description: 'Optional: Filter by room type ID' })
  @ApiResponse({
    status: 200,
    description: 'Meal plan rates retrieved successfully',
    type: FindAllMealPlanRatesResponse,
    schema: {
      example: {
        data: [
          {
            id: '550e8400-e29b-41d4-a716-446655440098',
            tenantId: '550e8400-e29b-41d4-a716-446655440000',
            hotelId: '550e8400-e29b-41d4-a716-446655440002',
            roomTypeId: '550e8400-e29b-41d4-a716-446655440001',
            mealPlanType: 'BB',
            description: 'Bed and Breakfast',
            additionalCharge: 150000,
            currency: 'VND',
            isActive: true,
            createdAt: '2025-01-01T00:00:00.000Z',
            updatedAt: '2025-01-01T00:00:00.000Z',
          },
          {
            id: '550e8400-e29b-41d4-a716-446655440097',
            tenantId: '550e8400-e29b-41d4-a716-446655440000',
            hotelId: '550e8400-e29b-41d4-a716-446655440002',
            roomTypeId: '550e8400-e29b-41d4-a716-446655440001',
            mealPlanType: 'HB',
            description: 'Half Board',
            additionalCharge: 300000,
            currency: 'VND',
            isActive: true,
            createdAt: '2025-01-01T00:00:00.000Z',
            updatedAt: '2025-01-01T00:00:00.000Z',
          },
        ],
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Invalid request parameters' })
  async findAll(
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Query('roomTypeId') roomTypeId?: string,
  ): Promise<FindAllMealPlanRatesResponse> {
    this.logger.log(`Getting meal plan rates for hotel: ${hotelId}, roomType: ${roomTypeId || 'all'}`);

    if (!tenantId || !hotelId) {
      throw new HttpException('tenantId and hotelId are required', HttpStatus.BAD_REQUEST);
    }

    const response = await this.pricingService.getMealPlanRates(tenantId, hotelId, roomTypeId);
    return handleNatsResponse(response, 'Failed to get meal plan rates', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /pricing/meal-plan-rates/:id
   * @summary Get meal plan rate by ID
   *
   * @deep_verified YES
   * @verified_date 2026-02-12
   * @methodology Full flow: NATS handler → Contracts → API Gateway → REST DTO
   *
   * ============================================================================
   * NATS PATTERN VERIFICATION
   * ============================================================================
   * @nats_pattern_actual pricing.meal-plan-rates.findById ✅ VERIFIED
   * @nats_handler pricing-service/src/meal-plan-rates/meal-plan-rates-nats.controller.ts:41
   * @nats_request FindMealPlanRateByIdRequest { id, tenantId }
   * @nats_response NatsResponse<FindMealPlanRateByIdResponse> → { success, data: { data: MealPlanRate } }
   *
   * ============================================================================
   * CONTRACT VERIFICATION
   * ============================================================================
   * @contract_match YES ✅
   * @contract_file services/contracts/src/pricing/nats/meal-plan-rates.nats.ts:20-29
   * @contract_request FindMealPlanRateByIdRequest (interface)
   * @contract_response FindMealPlanRateByIdResponse { data: MealPlanRate }
   * @handler_implementation MATCHES contract ✅
   *
   * ============================================================================
   * TYPE FLOW VERIFICATION
   * ============================================================================
   * Handler returns: NatsResponse<{ data: MealPlanRate }>
   *   → Structure: { success: true, data: { data: MealPlanRate } }
   * Service returns: Full NATS response (unchanged)
   * Controller receives: { success: true, data: { data: MealPlanRate } }
   * handleNatsResponse extracts: .data → { data: MealPlanRate }
   * Declared return type: GetMealPlanRateResponseDto { data: MealPlanRateResponseDto }
   * @type_flow_status CORRECT ✅
   *
   * ============================================================================
   * SWAGGER DOCUMENTATION
   * ============================================================================
   * @swagger_params Path: id; Query: tenantId (required)
   * @swagger_response 200: GetMealPlanRateResponseDto
   * @swagger_response 404: Meal plan rate not found
   * @swagger_accuracy PARTIAL ⚠️ (using local DTO instead of contract)
   *
   * ============================================================================
   * ISSUES FOUND
   * ============================================================================
   * @issue_1 JSDoc claimed wrong NATS pattern (FIXED in this comment)
   *   - Old: pricing.mealPlanRate.getById
   *   - Actual: pricing.meal-plan-rates.findById
   * @issue_2 Using local DTO instead of contract type
   *
   * ============================================================================
   * FIXES REQUIRED
   * ============================================================================
   * @fix_priority MEDIUM
   * @fix_1 Contract Centralization (Future)
   *   - Convert FindMealPlanRateByIdResponse interface to class
   *   - Replace GetMealPlanRateResponseDto with contract class
   *
   * @notes Retrieves single meal plan rate configuration by ID
   */
  @Get(':id')
  @ApiOperation({ summary: 'Get meal plan rate by ID' })
  @ApiParam({ name: 'id', description: 'Meal plan rate ID' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiResponse({
    status: 200,
    description: 'Meal plan rate retrieved successfully',
    type: FindMealPlanRateByIdResponse,
  })
  @ApiResponse({ status: 404, description: 'Meal plan rate not found' })
  async findById(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
  ): Promise<FindMealPlanRateByIdResponse> {
    this.logger.log(`Getting meal plan rate: ${id}`);

    if (!tenantId) {
      throw new HttpException('tenantId is required', HttpStatus.BAD_REQUEST);
    }

    const response = await this.pricingService.getMealPlanRateById(tenantId, id);
    return handleNatsResponse(response, 'Failed to get meal plan rate', HttpStatus.NOT_FOUND);
  }

  /**
   * @endpoint POST /pricing/meal-plan-rates
   * @summary Create meal plan rate configuration
   *
   * @deep_verified YES
   * @verified_date 2026-02-12
   * @methodology Full flow: NATS handler → Contracts → API Gateway → REST DTO
   *
   * ============================================================================
   * NATS PATTERN VERIFICATION
   * ============================================================================
   * @nats_pattern_actual pricing.meal-plan-rates.create ✅ VERIFIED
   * @nats_handler pricing-service/src/meal-plan-rates/meal-plan-rates-nats.controller.ts:55
   * @nats_request CreateMealPlanRateRequest { tenantId, hotelId, roomTypeId, mealPlanType, additionalCharge, currency, description?, isActive? }
   * @nats_response NatsResponse<CreateMealPlanRateResponse> → { success, data: { data: MealPlanRate, message: string } }
   *
   * ============================================================================
   * CONTRACT VERIFICATION
   * ============================================================================
   * @contract_match YES ✅
   * @contract_file services/contracts/src/pricing/nats/meal-plan-rates.nats.ts:31-47
   * @contract_request CreateMealPlanRateRequest (interface)
   * @contract_response CreateMealPlanRateResponse { data: MealPlanRate, message: string }
   * @handler_implementation MATCHES contract ✅
   *
   * ============================================================================
   * TYPE FLOW VERIFICATION
   * ============================================================================
   * Handler returns: NatsResponse<{ data: MealPlanRate, message: string }>
   *   → Structure: { success: true, data: { data: MealPlanRate, message: string } }
   * Service returns: Full NATS response (unchanged)
   * Controller receives: { success: true, data: { data: MealPlanRate, message: string } }
   * handleNatsResponse extracts: .data → { data: MealPlanRate, message: string }
   * Declared return type: GetMealPlanRateResponseDto { data: MealPlanRateResponseDto }
   * @type_flow_status MISMATCH ❌ Runtime returns { data, message } but declares { data } only!
   *
   * ============================================================================
   * SWAGGER DOCUMENTATION
   * ============================================================================
   * @swagger_params Body: CreateMealPlanRateDto
   * @swagger_response 201: GetMealPlanRateResponseDto
   * @swagger_response 400: Invalid input data or validation failed
   * @swagger_accuracy INCOMPLETE ❌
   *   - Missing @ApiBody decorator
   *   - Response type missing 'message' field
   *
   * ============================================================================
   * ISSUES FOUND - CRITICAL
   * ============================================================================
   * @issue_1 JSDoc claimed wrong NATS pattern (FIXED in this comment)
   *   - Old: pricing.mealPlanRate.create
   *   - Actual: pricing.meal-plan-rates.create
   * @issue_2 TYPE MISMATCH - Return type incomplete ❌ CRITICAL
   *   - Runtime returns: { data: MealPlanRate, message: string }
   *   - TypeScript declares: { data: MealPlanRateResponseDto }
   *   - Missing: message field in declared type
   *   - Impact: TypeScript can't catch errors, Swagger docs incomplete
   * @issue_3 Missing @ApiBody decorator ❌ CRITICAL
   *   - Line 171: Should have @ApiBody({ type: CreateMealPlanRateDto })
   *   - Impact: Swagger doesn't document request body properly
   * @issue_4 Service parameter type is 'any'
   *   - pricing.service.ts:979 - createMealPlanRate(createDto: any)
   *   - Should be: createDto: CreateMealPlanRateDto
   *
   * ============================================================================
   * FIXES REQUIRED - HIGH PRIORITY
   * ============================================================================
   * @fix_priority HIGH ❌
   * @fix_1 Add @ApiBody decorator
   *   Line 171: Add @ApiBody({ type: CreateMealPlanRateDto })
   * @fix_2 Fix return type mismatch
   *   Option A: Add message field to GetMealPlanRateResponseDto
   *   Option B: Create separate CreateMealPlanRateResponseDto with message field
   *   Option C: Remove message from handler (breaking change)
   * @fix_3 Fix service parameter type
   *   pricing.service.ts:979 - Change 'any' to CreateMealPlanRateDto
   * @fix_4 Contract Centralization (Future)
   *   - Convert CreateMealPlanRateResponse to class with @ApiProperty
   *
   * @notes Creates meal plan rate config; includes plan type (BB/HB/FB), description, additional charge
   */
  @Post()
  @ApiOperation({ summary: 'Create meal plan rate configuration' })
  @ApiBody({ type: CreateMealPlanRateRequest })
  @ApiResponse({
    status: 201,
    description: 'Meal plan rate created successfully',
    type: CreateMealPlanRateResponse,
    schema: {
      example: {
        data: {
          id: '550e8400-e29b-41d4-a716-446655440098',
          tenantId: '550e8400-e29b-41d4-a716-446655440000',
          hotelId: '550e8400-e29b-41d4-a716-446655440002',
          roomTypeId: '550e8400-e29b-41d4-a716-446655440001',
          mealPlanType: 'BB',
          description: 'Bed and Breakfast',
          additionalCharge: 150000,
          currency: 'VND',
          isActive: true,
          createdAt: '2025-01-01T00:00:00.000Z',
          updatedAt: '2025-01-01T00:00:00.000Z',
        },
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Invalid input data or validation failed' })
  async create(@Body() dto: CreateMealPlanRateRequest): Promise<CreateMealPlanRateResponse> {
    this.logger.log(`Creating meal plan rate ${dto.mealPlanType} for room type ${dto.roomTypeId}`);

    const response = await this.pricingService.createMealPlanRate(dto);
    return handleNatsResponse(response, 'Failed to create meal plan rate', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint PUT /pricing/meal-plan-rates/:id
   * @summary Update meal plan rate configuration
   *
   * @deep_verified YES
   * @verified_date 2026-02-12
   * @methodology Full flow: NATS handler → Contracts → API Gateway → REST DTO
   *
   * ============================================================================
   * NATS PATTERN VERIFICATION
   * ============================================================================
   * @nats_pattern_actual pricing.meal-plan-rates.update ✅ VERIFIED
   * @nats_handler pricing-service/src/meal-plan-rates/meal-plan-rates-nats.controller.ts:72
   * @nats_request UpdateMealPlanRateRequest { id, tenantId, mealPlanType?, additionalCharge?, description?, isActive? }
   * @nats_response NatsResponse<UpdateMealPlanRateResponse> → { success, data: { data: MealPlanRate, message: string } }
   *
   * ============================================================================
   * CONTRACT VERIFICATION
   * ============================================================================
   * @contract_match PARTIAL ⚠️
   * @contract_file services/contracts/src/pricing/nats/meal-plan-rates.nats.ts:49-63
   * @contract_request UpdateMealPlanRateRequest { id, tenantId, mealPlanType?, additionalCharge?, description?, isActive? }
   * @contract_response UpdateMealPlanRateResponse { data: MealPlanRate, message: string }
   * @handler_implementation MATCHES contract ✅
   * @dto_implementation MISSING FIELD ❌ UpdateMealPlanRateDto lacks 'mealPlanType' field
   *
   * ============================================================================
   * TYPE FLOW VERIFICATION
   * ============================================================================
   * Handler returns: NatsResponse<{ data: MealPlanRate, message: string }>
   *   → Structure: { success: true, data: { data: MealPlanRate, message: string } }
   * Service returns: Full NATS response (unchanged)
   * Controller receives: { success: true, data: { data: MealPlanRate, message: string } }
   * handleNatsResponse extracts: .data → { data: MealPlanRate, message: string }
   * Declared return type: GetMealPlanRateResponseDto { data: MealPlanRateResponseDto }
   * @type_flow_status MISMATCH ❌ Runtime returns { data, message } but declares { data } only!
   *
   * ============================================================================
   * SWAGGER DOCUMENTATION
   * ============================================================================
   * @swagger_params Path: id; Query: tenantId (required); Body: UpdateMealPlanRateDto
   * @swagger_response 200: GetMealPlanRateResponseDto
   * @swagger_response 404: Meal plan rate not found
   * @swagger_response 400: Invalid input data
   * @swagger_accuracy INCOMPLETE ❌
   *   - Missing @ApiBody decorator
   *   - Response type missing 'message' field
   *   - DTO missing 'mealPlanType' field
   *
   * ============================================================================
   * ISSUES FOUND - CRITICAL
   * ============================================================================
   * @issue_1 JSDoc claimed wrong NATS pattern (FIXED in this comment)
   *   - Old: pricing.mealPlanRate.update
   *   - Actual: pricing.meal-plan-rates.update
   * @issue_2 TYPE MISMATCH - Return type incomplete ❌ CRITICAL
   *   - Runtime returns: { data: MealPlanRate, message: string }
   *   - TypeScript declares: { data: MealPlanRateResponseDto }
   *   - Missing: message field in declared type
   * @issue_3 MISSING DTO FIELD ❌ CRITICAL
   *   - Contract has: mealPlanType?: MealPlanType
   *   - DTO has: description?, additionalCharge?, isActive? only
   *   - Impact: Cannot update meal plan type via API
   *   - File: meal-plan-rate.dto.ts:46-67
   * @issue_4 Missing @ApiBody decorator ❌ CRITICAL
   *   - Line 221: Should have @ApiBody({ type: UpdateMealPlanRateDto })
   * @issue_5 Service parameter type is 'any'
   *   - pricing.service.ts:996 - updateMealPlanRate(..., updateDto: any)
   *   - Should be: updateDto: UpdateMealPlanRateDto
   *
   * ============================================================================
   * FIXES REQUIRED - HIGH PRIORITY
   * ============================================================================
   * @fix_priority HIGH ❌
   * @fix_1 Add missing field to UpdateMealPlanRateDto
   *   File: meal-plan-rate.dto.ts:46-67
   *   Add: @ApiProperty() mealPlanType?: MealPlanType;
   * @fix_2 Add @ApiBody decorator
   *   Line 221: Add @ApiBody({ type: UpdateMealPlanRateDto })
   * @fix_3 Fix return type mismatch
   *   Same as Create endpoint - add message field or create separate response DTO
   * @fix_4 Fix service parameter type
   *   pricing.service.ts:996 - Change 'any' to UpdateMealPlanRateDto
   *
   * @notes Updates meal plan rate configuration; partial update supported
   */
  @Put(':id')
  @ApiOperation({ summary: 'Update meal plan rate configuration' })
  @ApiParam({ name: 'id', description: 'Meal plan rate ID' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiBody({ type: UpdateMealPlanRateRequest })
  @ApiResponse({
    status: 200,
    description: 'Meal plan rate updated successfully',
    type: UpdateMealPlanRateResponse,
  })
  @ApiResponse({ status: 404, description: 'Meal plan rate not found' })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  async update(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Body() dto: UpdateMealPlanRateRequest,
  ): Promise<UpdateMealPlanRateResponse> {
    this.logger.log(`Updating meal plan rate: ${id}`);

    if (!tenantId) {
      throw new HttpException('tenantId is required', HttpStatus.BAD_REQUEST);
    }

    const response = await this.pricingService.updateMealPlanRate(tenantId, id, dto);
    return handleNatsResponse(response, 'Failed to update meal plan rate', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint DELETE /pricing/meal-plan-rates/:id
   * @summary Delete meal plan rate configuration
   *
   * @deep_verified YES
   * @verified_date 2026-02-12
   * @methodology Full flow: NATS handler → Contracts → API Gateway → REST DTO
   *
   * ============================================================================
   * NATS PATTERN VERIFICATION
   * ============================================================================
   * @nats_pattern_actual pricing.meal-plan-rates.delete ✅ VERIFIED
   * @nats_handler pricing-service/src/meal-plan-rates/meal-plan-rates-nats.controller.ts:90
   * @nats_request DeleteMealPlanRateRequest { id, tenantId }
   * @nats_response NatsResponse<DeleteMealPlanRateResponse> → { success, data: { message: string } }
   *
   * ============================================================================
   * CONTRACT VERIFICATION
   * ============================================================================
   * @contract_match YES ✅
   * @contract_file services/contracts/src/pricing/nats/meal-plan-rates.nats.ts:65-74
   * @contract_request DeleteMealPlanRateRequest (interface)
   * @contract_response DeleteMealPlanRateResponse { message: string }
   * @handler_implementation MATCHES contract ✅
   *
   * ============================================================================
   * TYPE FLOW VERIFICATION
   * ============================================================================
   * Handler returns: NatsResponse<{ message: string }>
   *   → Structure: { success: true, data: { message: string } }
   * Service returns: Full NATS response (unchanged)
   * Controller receives: { success: true, data: { message: string } }
   * handleNatsResponse called for error checking (result ignored)
   * Controller returns: { message: 'Meal plan rate deleted successfully' }
   * Declared return type: Promise<{ message: string }>
   * @type_flow_status CORRECT ✅ (controller creates own message, uses handleNatsResponse for error checking only)
   *
   * ============================================================================
   * SWAGGER DOCUMENTATION
   * ============================================================================
   * @swagger_params Path: id; Query: tenantId (required)
   * @swagger_response 200: { message: string }
   * @swagger_response 404: Meal plan rate not found
   * @swagger_accuracy CORRECT ✅
   *
   * ============================================================================
   * ISSUES FOUND
   * ============================================================================
   * @issue_1 JSDoc claimed wrong NATS pattern (FIXED in this comment)
   *   - Old: pricing.mealPlanRate.delete
   *   - Actual: pricing.meal-plan-rates.delete
   *
   * ============================================================================
   * FIXES REQUIRED
   * ============================================================================
   * @fix_priority LOW
   * @fix_1 Contract Centralization (Future)
   *   - Convert DeleteMealPlanRateResponse interface to class with @ApiProperty
   *
   * @notes Deletes meal plan rate configuration; returns success message
   */
  @Delete(':id')
  @ApiOperation({ summary: 'Delete meal plan rate configuration' })
  @ApiParam({ name: 'id', description: 'Meal plan rate ID' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiResponse({
    status: 200,
    description: 'Meal plan rate deleted successfully',
    schema: {
      example: {
        message: 'Meal plan rate deleted successfully',
      },
    },
  })
  @ApiResponse({ status: 404, description: 'Meal plan rate not found' })
  async delete(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
  ): Promise<{ message: string }> {
    this.logger.log(`Deleting meal plan rate: ${id}`);

    if (!tenantId) {
      throw new HttpException('tenantId is required', HttpStatus.BAD_REQUEST);
    }

    const response = await this.pricingService.deleteMealPlanRate(tenantId, id);
    handleNatsResponse(response, 'Failed to delete meal plan rate', HttpStatus.NOT_FOUND);

    return { message: 'Meal plan rate deleted successfully' };
  }
}
