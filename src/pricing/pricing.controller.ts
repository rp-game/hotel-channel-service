import { Body, Controller, Delete, Get, Param, Post, Put, Query, UseGuards, HttpStatus, HttpException } from '@nestjs/common';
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
  GetPricingAnalyticsQueryDto,
  GetPromotionsPaginatedQueryDto
} from './dto/pricing-query.dto';
import {
  GetRatesResponseDto,
  CalculatedRateResponseDto,
  UpdateRateResponseDto,
  SyncRatesResponseDto,
  RateDetailsResponseDto,
  CreateRateResponseDto,
  BulkRatesResponseDto,
  GetPromotionsResponseDto,
  PromotionDetailsResponseDto,
  CreatePromotionResponseDto,
  UpdatePromotionResponseDto,
  DeletePromotionResponseDto,
  ValidatePromotionResponseDto,
  GetRoomTypeBaseRatesResponseDto,
  UpsertRoomTypeBaseRateResponseDto,
  BulkUpsertRoomTypeBaseRatesResponseDto
} from './dto/pricing-response.dto';
import {
  CreateHourlyPricingRuleDto,
  UpdateHourlyPricingRuleDto,
  CreatePeakPeriodDto,
  UpdatePeakPeriodDto,
} from './dto/hourly-pricing.dto';
import {
  CalculateRateRequestDto,
  UpdateRateRequestDto,
  SyncRatesRequestDto,
  CreateRateRequestDto,
  UpdateRateByIdRequestDto,
  BulkCreateRatesRequestDto,
  BulkUpdateRatesRequestDto,
  CreatePromotionRequestDto,
  UpdatePromotionRequestDto,
  ValidatePromotionRequestDto,
  UpsertRoomTypeBaseRateRequestDto,
  BulkUpsertRoomTypeBaseRatesRequestDto
} from './dto/pricing-request.dto';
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
  CalculateHourlyRateResponse
} from '@hotel/contracts/pricing';

@ApiTags('pricing')
@Controller('pricing')
@UseGuards(JwtAuthGuard, CasbinGuard)
export class PricingController {
  constructor(private readonly pricingService: PricingService) {}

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
    type: GetRatesResponseDto,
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
  ): Promise<GetRatesResponseDto> {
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

  @Post('rates/calculate')
  @ApiOperation({ summary: 'Calculate real-time rates based on input parameters' })
  @ApiBody({ type: CalculateRateRequestDto, description: 'Rate calculation parameters' })
  @ApiResponse({
    status: 200,
    description: 'Returns calculated rates',
    type: CalculatedRateResponseDto,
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
  ): Promise<CalculatedRateResponseDto> {
    const tenantId = calculateRateDto.tenantId;
    const response = await this.pricingService.calculateRate(tenantId, calculateRateDto);
    // pricingService.calculateRate() returns the data object directly (not wrapped in NATS response)
    return response;
  }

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

  @Delete('rates/:id')
  @ApiOperation({ summary: 'Delete specific rate by ID' })
  @ApiParam({ name: 'id', description: 'Rate ID' })
  @ApiResponse({ status: 200, description: 'Rate deleted successfully', type: DeletePromotionResponseDto })
  @ApiResponse({ status: 404, description: 'Rate not found' })
  async deleteRate(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
  ): Promise<DeletePromotionResponseDto> {
    const response = await this.pricingService.deleteRate(tenantId, id);
    return handleNatsResponse(response, 'Failed to delete rate', HttpStatus.BAD_REQUEST);
  }

  @Get('rates/room-type/:roomTypeId')
  @ApiOperation({ summary: 'Get rates for specific room type' })
  @ApiParam({ name: 'roomTypeId', description: 'Room Type ID' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: true, description: 'Hotel ID' })
  @ApiQuery({ name: 'checkIn', required: false, description: 'Check-in date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'checkOut', required: false, description: 'Check-out date (YYYY-MM-DD)' })
  @ApiResponse({ status: 200, description: 'Returns rates for the specified room type', type: GetRatesResponseDto })
  async getRatesByRoomType(
    @Param('roomTypeId') roomTypeId: string,
    @Query() query: GetPricingRulesQueryDto,
  ): Promise<GetRatesResponseDto> {
    const tenantId = query.tenantId;
    const response = await this.pricingService.getRatesByRoomType(tenantId!, roomTypeId, query);
    return handleNatsResponse(response, 'Failed to get rates by room type', HttpStatus.INTERNAL_SERVER_ERROR);
  }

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
    type: GetPromotionsResponseDto,
    schema: {
      example: {
        data: [
          {
            id: '550e8400-e29b-41d4-a716-446655440040',
            tenantId: '550e8400-e29b-41d4-a716-446655440000',
            hotelId: '550e8400-e29b-41d4-a716-446655440002',
            name: 'Early Bird Discount',
            promoCode: 'EARLYBIRD2025',
            discountType: 'PERCENTAGE',
            discountValue: 15,
            startDate: '2025-01-01',
            endDate: '2025-03-31',
            minNights: 2,
            maxNights: 30,
            isActive: true,
            createdAt: '2025-10-05T10:30:00Z',
            updatedAt: '2025-10-05T10:30:00Z',
          }
        ],
        total: 1,
        page: 1,
        limit: 20,
      },
    },
  })
  async getPromotions(
    @Query() query: GetPromotionsPaginatedQueryDto,
  ): Promise<GetPromotionsResponseDto> {
    const tenantId = query.tenantId;
    const response = await this.pricingService.getPromotions(tenantId!, query);

    return handleNatsResponse(response, 'Failed to get promotions', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('promotions/:id')
  @ApiOperation({ summary: 'Get promotion by ID' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiParam({ name: 'id', description: 'Promotion ID' })
  @ApiResponse({ status: 200, description: 'Returns the promotion details', type: PromotionDetailsResponseDto })
  @ApiResponse({ status: 404, description: 'Promotion not found' })
  async getPromotionById(
    @Param('tenantId') tenantId: string,
    @Param('id') id: string,
  ): Promise<PromotionDetailsResponseDto> {
    const response = await this.pricingService.getPromotionById(tenantId, id);
    return handleNatsResponse(response, 'Failed to get promotion', HttpStatus.NOT_FOUND);
  }

  @Post('promotions')
  @ApiOperation({ summary: 'Create a new promotion' })
  @ApiResponse({
    status: 201,
    description: 'Promotion created successfully',
    type: CreatePromotionResponseDto,
    schema: {
      example: {
        id: '550e8400-e29b-41d4-a716-446655440040',
        tenantId: '550e8400-e29b-41d4-a716-446655440000',
        hotelId: '550e8400-e29b-41d4-a716-446655440002',
        name: 'Early Bird Discount',
        promoCode: 'EARLYBIRD2025',
        discountType: 'PERCENTAGE',
        discountValue: 15,
        startDate: '2025-01-01',
        endDate: '2025-03-31',
        minNights: 2,
        maxNights: null,
        applicableRoomTypes: [],
        isActive: true,
        createdAt: '2025-01-01T00:00:00.000Z',
        updatedAt: '2025-01-01T00:00:00.000Z',
      },
    },
  })
  async createPromotion(
    @Body() createPromotionDto: CreatePromotionRequestDto,
  ): Promise<CreatePromotionResponseDto> {
    const tenantId = createPromotionDto.tenantId;
    const response = await this.pricingService.createPromotion(tenantId, createPromotionDto);
    return handleNatsResponse(response, 'Failed to create promotion', HttpStatus.BAD_REQUEST);
  }

  @Put('promotions/:id')
  @ApiOperation({ summary: 'Update a promotion' })
  @ApiParam({ name: 'id', description: 'Promotion ID' })
  @ApiResponse({ status: 200, description: 'Promotion updated successfully', type: UpdatePromotionResponseDto })
  @ApiResponse({ status: 404, description: 'Promotion not found' })
  async updatePromotion(
    @Param('id') id: string,
    @Body() updatePromotionDto: UpdatePromotionRequestDto,
  ): Promise<UpdatePromotionResponseDto> {
    const tenantId = updatePromotionDto.tenantId;
    const response = await this.pricingService.updatePromotion(tenantId, id, updatePromotionDto);
    return handleNatsResponse(response, 'Failed to update promotion', HttpStatus.BAD_REQUEST);
  }

  @Delete('promotions/:id')
  @ApiOperation({ summary: 'Delete (deactivate) a promotion' })
  @ApiParam({ name: 'id', description: 'Promotion ID' })
  @ApiResponse({ status: 200, description: 'Promotion deactivated successfully', type: DeletePromotionResponseDto })
  @ApiResponse({ status: 404, description: 'Promotion not found' })
  async deletePromotion(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
  ): Promise<DeletePromotionResponseDto> {
    const response = await this.pricingService.deletePromotion(tenantId, id);
    return handleNatsResponse(response, 'Failed to delete promotion', HttpStatus.BAD_REQUEST);
  }

  @Post('promotions/validate')
  @ApiOperation({ summary: 'Validate a promotion code' })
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
    @Body() validatePromotionDto: ValidatePromotionRequestDto,
  ): Promise<ValidatePromotionResponseDto> {
    const tenantId = validatePromotionDto.tenantId;
    const response = await this.pricingService.validatePromotion(tenantId, validatePromotionDto);
    return handleNatsResponse(response, 'Failed to validate promotion', HttpStatus.BAD_REQUEST);
  }

  // ==================== Room Type Base Rates Endpoints ====================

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
    type: GetRoomTypeBaseRatesResponseDto,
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

  @Put('room-type-base-rates/:roomTypeId')
  @ApiOperation({
    summary: 'Upsert room type base rate',
    description: 'Create or update the base rate for a specific room type'
  })
  @ApiParam({ name: 'roomTypeId', description: 'Room type ID' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: true, description: 'Hotel ID' })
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

  @Post('hourly-pricing-rules')
  @Resource(CasbinResource.PRICING)
  @Action(CasbinAction.CREATE)
  @ApiOperation({
    summary: 'Create hourly pricing rule for a room type',
    description: 'Creates a new hourly pricing rule with tiered blocks and peak periods',
  })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: true, description: 'Hotel ID' })
  @ApiBody({ type: CreateHourlyPricingRuleDto })
  @ApiResponse({ status: 201, description: 'Hourly pricing rule created successfully' })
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

  @Get('hourly-pricing-rules')
  @Resource(CasbinResource.PRICING)
  @Action(CasbinAction.READ)
  @ApiOperation({
    summary: 'Get all hourly pricing rules for a hotel',
    description: 'Returns all hourly pricing rules with their peak periods',
  })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: true, description: 'Hotel ID' })
  @ApiResponse({ status: 200, description: 'List of hourly pricing rules' })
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
  @ApiResponse({ status: 200, description: 'Hourly pricing rule details' })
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

  @Put('hourly-pricing-rules/:id')
  @Resource(CasbinResource.PRICING)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({
    summary: 'Update an hourly pricing rule',
    description: 'Updates an existing hourly pricing rule',
  })
  @ApiParam({ name: 'id', description: 'Hourly pricing rule ID' })
  @ApiBody({ type: UpdateHourlyPricingRuleDto })
  @ApiResponse({ status: 200, description: 'Hourly pricing rule updated successfully' })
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

  @Delete('hourly-pricing-rules/:id')
  @Resource(CasbinResource.PRICING)
  @Action(CasbinAction.DELETE)
  @ApiOperation({
    summary: 'Delete an hourly pricing rule',
    description: 'Deletes an hourly pricing rule and all associated peak periods',
  })
  @ApiParam({ name: 'id', description: 'Hourly pricing rule ID' })
  @ApiResponse({ status: 200, description: 'Hourly pricing rule deleted successfully' })
  @ApiResponse({ status: 404, description: 'Hourly pricing rule not found' })
  async deleteHourlyPricingRule(@Param('id') id: string): Promise<{ message: string }> {
    const response = await this.pricingService.sendNatsMessage('pricing.hourly-rules.delete', {
      id,
    });
    return handleNatsResponse(response, 'Failed to delete hourly pricing rule', HttpStatus.NOT_FOUND);
  }

  // ============= Peak Period Endpoints =============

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
  @ApiBody({ type: CreatePeakPeriodDto })
  @ApiResponse({ status: 201, description: 'Peak period created successfully' })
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

  @Put('peak-periods/:periodId')
  @Resource(CasbinResource.PRICING)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({
    summary: 'Update a peak/off-peak period',
    description: 'Updates an existing peak or off-peak period',
  })
  @ApiParam({ name: 'periodId', description: 'Peak period ID' })
  @ApiBody({ type: UpdatePeakPeriodDto })
  @ApiResponse({ status: 200, description: 'Peak period updated successfully' })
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

  @Delete('peak-periods/:periodId')
  @Resource(CasbinResource.PRICING)
  @Action(CasbinAction.DELETE)
  @ApiOperation({
    summary: 'Delete a peak/off-peak period',
    description: 'Removes a peak or off-peak period from the hourly pricing rule',
  })
  @ApiParam({ name: 'periodId', description: 'Peak period ID' })
  @ApiResponse({ status: 200, description: 'Peak period deleted successfully' })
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

  @Get('hourly-rate-preview')
  @ApiOperation({
    summary: 'Preview hourly rate calculation',
    description: 'Calculate hourly rate based on tiered blocks, peak/off-peak hours, and dynamic adjustments',
  })
  @ApiQuery({ name: 'tenantId', description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', description: 'Hotel ID' })
  @ApiQuery({ name: 'roomTypeId', description: 'Room type ID' })
  @ApiQuery({ name: 'checkIn', description: 'Check-in date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'startTime', description: 'Start time (HH:00 format)' })
  @ApiQuery({ name: 'endTime', description: 'End time (HH:00 format)' })
  @ApiResponse({ status: 200, description: 'Rate calculation successful' })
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
