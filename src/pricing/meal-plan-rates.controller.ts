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
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiParam } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard as CasbinGuard } from '../casbin/guards/casbin-authorization.guard';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { PricingService } from './pricing.service';
import {
  CreateMealPlanRateDto,
  UpdateMealPlanRateDto,
  MealPlanRateResponseDto,
  GetMealPlanRatesResponseDto,
  GetMealPlanRateResponseDto,
} from './dto/meal-plan-rate.dto';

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
   * @swagger_request Query params: tenantId (required), hotelId (required), roomTypeId?
   * @swagger_response GetMealPlanRatesResponseDto (200, 400)
   *
   * @function_input tenantId: string, hotelId: string, roomTypeId?: string (from @Query)
   * @function_output Promise<GetMealPlanRatesResponseDto>
   *
   * @nats_pattern pricing.mealPlanRate.getAll
   * @nats_request { tenantId, hotelId, roomTypeId? }
   * @nats_response NatsResponse<MealPlanRate[]>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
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
    type: GetMealPlanRatesResponseDto,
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
  ): Promise<GetMealPlanRatesResponseDto> {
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
   * @swagger_request Path param: id; Query param: tenantId (required)
   * @swagger_response GetMealPlanRateResponseDto (200, 404)
   *
   * @function_input id: string (from @Param), tenantId: string (from @Query)
   * @function_output Promise<GetMealPlanRateResponseDto>
   *
   * @nats_pattern pricing.mealPlanRate.getById
   * @nats_request { tenantId, id }
   * @nats_response NatsResponse<MealPlanRate>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Retrieves single meal plan rate configuration by ID
   */
  @Get(':id')
  @ApiOperation({ summary: 'Get meal plan rate by ID' })
  @ApiParam({ name: 'id', description: 'Meal plan rate ID' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiResponse({
    status: 200,
    description: 'Meal plan rate retrieved successfully',
    type: GetMealPlanRateResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Meal plan rate not found' })
  async findById(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
  ): Promise<GetMealPlanRateResponseDto> {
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
   * @swagger_request CreateMealPlanRateDto
   * @swagger_response GetMealPlanRateResponseDto (201, 400)
   *
   * @function_input dto: CreateMealPlanRateDto (from @Body)
   * @function_output Promise<GetMealPlanRateResponseDto>
   *
   * @nats_pattern pricing.mealPlanRate.create
   * @nats_request CreateMealPlanRateDto
   * @nats_response NatsResponse<MealPlanRate>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Creates meal plan rate config; includes plan type (BB/HB/FB), description, additional charge
   */
  @Post()
  @ApiOperation({ summary: 'Create meal plan rate configuration' })
  @ApiResponse({
    status: 201,
    description: 'Meal plan rate created successfully',
    type: GetMealPlanRateResponseDto,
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
  async create(@Body() dto: CreateMealPlanRateDto): Promise<GetMealPlanRateResponseDto> {
    this.logger.log(`Creating meal plan rate ${dto.mealPlanType} for room type ${dto.roomTypeId}`);

    const response = await this.pricingService.createMealPlanRate(dto);
    return handleNatsResponse(response, 'Failed to create meal plan rate', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint PUT /pricing/meal-plan-rates/:id
   * @summary Update meal plan rate configuration
   *
   * @swagger_request Path param: id; Query param: tenantId (required); Body: UpdateMealPlanRateDto
   * @swagger_response GetMealPlanRateResponseDto (200, 400, 404)
   *
   * @function_input id: string (from @Param), tenantId: string (from @Query), dto: UpdateMealPlanRateDto (from @Body)
   * @function_output Promise<GetMealPlanRateResponseDto>
   *
   * @nats_pattern pricing.mealPlanRate.update
   * @nats_request { tenantId, id, ...dto }
   * @nats_response NatsResponse<MealPlanRate>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Updates meal plan rate configuration; partial update supported
   */
  @Put(':id')
  @ApiOperation({ summary: 'Update meal plan rate configuration' })
  @ApiParam({ name: 'id', description: 'Meal plan rate ID' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiResponse({
    status: 200,
    description: 'Meal plan rate updated successfully',
    type: GetMealPlanRateResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Meal plan rate not found' })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  async update(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Body() dto: UpdateMealPlanRateDto,
  ): Promise<GetMealPlanRateResponseDto> {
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
   * @swagger_request Path param: id; Query param: tenantId (required)
   * @swagger_response { message: string } (200, 404)
   *
   * @function_input id: string (from @Param), tenantId: string (from @Query)
   * @function_output Promise<{ message: string }>
   *
   * @nats_pattern pricing.mealPlanRate.delete
   * @nats_request { tenantId, id }
   * @nats_response NatsResponse<void>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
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
