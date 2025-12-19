import { Body, Controller, Delete, Get, Param, Post, Put, Query, UseGuards, HttpStatus, HttpException } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { PricingService } from './pricing.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard as CasbinGuard } from '../casbin/guards/casbin-authorization.guard';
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
  ) {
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
  @ApiResponse({
    status: 200,
    description: 'Returns calculated rates',
    type: CalculatedRateResponseDto,
    schema: {
      example: {
        roomTypeId: '550e8400-e29b-41d4-a716-446655440001',
        baseRate: 100,
        calculatedRate: 120,
        breakdown: {
          basePrice: 100,
          seasonalAdjustment: 10,
          weekendSurcharge: 10,
          totalBeforeTax: 120,
        },
        currency: 'USD',
      },
    },
  })
  async calculateRate(
    @Body() calculateRateDto: CalculateRateRequestDto,
  ) {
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
  ) {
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
  ) {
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
  ) {
    const response = await this.pricingService.getRateById(tenantId, id);
    return handleNatsResponse(response, 'Failed to get rate', HttpStatus.NOT_FOUND);
  }

  @Post('rates')
  @ApiOperation({ summary: 'Create a new rate' })
  @ApiResponse({ status: 201, description: 'Rate created successfully', type: CreateRateResponseDto })
  async createRate(
    @Body() createRateDto: CreateRateRequestDto,
  ) {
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
  ) {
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
  ) {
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
  ) {
    const tenantId = query.tenantId;
    const response = await this.pricingService.getRatesByRoomType(tenantId!, roomTypeId, query);
    return handleNatsResponse(response, 'Failed to get rates by room type', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Post('rates/bulk')
  @ApiOperation({ summary: 'Create multiple rates in bulk' })
  @ApiResponse({ status: 201, description: 'Bulk rates created successfully', type: BulkRatesResponseDto })
  async createBulkRates(
    @Body() bulkCreateDto: BulkCreateRatesRequestDto,
  ) {
    const tenantId = bulkCreateDto.tenantId;
    const response = await this.pricingService.createBulkRates(tenantId, bulkCreateDto);
    return handleNatsResponse(response, 'Failed to create bulk rates', HttpStatus.BAD_REQUEST);
  }

  @Put('rates/bulk')
  @ApiOperation({ summary: 'Update multiple rates in bulk' })
  @ApiResponse({ status: 200, description: 'Bulk rates updated successfully', type: BulkRatesResponseDto })
  async updateBulkRates(
    @Body() bulkUpdateDto: BulkUpdateRatesRequestDto,
  ) {
    const tenantId = bulkUpdateDto.tenantId;
    const response = await this.pricingService.updateBulkRates(tenantId, bulkUpdateDto);
    return handleNatsResponse(response, 'Failed to update bulk rates', HttpStatus.BAD_REQUEST);
  }

  @Get('promotions')
  @ApiOperation({ summary: 'Get available promotions' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: true, description: 'Hotel ID' })
  @ApiQuery({ name: 'roomTypeId', required: false, description: 'Room type ID' })
  @ApiQuery({ name: 'checkIn', required: false, description: 'Check-in date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'checkOut', required: false, description: 'Check-out date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'promoCode', required: false, description: 'Promotion code' })
  @ApiQuery({ name: 'status', required: false, description: 'Promotion status' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number' })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page' })
  @ApiResponse({
    status: 200,
    description: 'Returns a list of available promotions',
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
            isActive: true,
            createdAt: '2025-01-01T00:00:00.000Z',
            updatedAt: '2025-01-01T00:00:00.000Z',
          },
          {
            id: '550e8400-e29b-41d4-a716-446655440041',
            tenantId: '550e8400-e29b-41d4-a716-446655440000',
            hotelId: '550e8400-e29b-41d4-a716-446655440002',
            name: 'Weekend Special',
            promoCode: 'WEEKEND50',
            discountType: 'FIXED',
            discountValue: 50,
            startDate: '2025-01-01',
            endDate: '2025-12-31',
            isActive: true,
            createdAt: '2025-01-01T00:00:00.000Z',
            updatedAt: '2025-01-01T00:00:00.000Z',
          },
        ],
        total: 2,
        page: 1,
        limit: 10,
      },
    },
  })
  async getPromotions(
    @Query() query: GetPromotionsPaginatedQueryDto,
  ) {
    const tenantId = query.tenantId;
    const response = await this.pricingService.getPromotions(tenantId!, query);
    
    // For pagination endpoints, we want to return the full pagination structure
    // handleNatsResponse extracts .data field, but .data already contains {data: [], total, page, limit}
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
  ) {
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
  ) {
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
  ) {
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
  ) {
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
  ) {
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
  ) {
    const response = await this.pricingService.getRoomTypeBaseRates(tenantId, hotelId);
    const data = handleNatsResponse(response, 'Failed to get room type base rates', HttpStatus.BAD_REQUEST);
    return { data };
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
  })
  async upsertRoomTypeBaseRate(
    @Param('roomTypeId') roomTypeId: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Body() upsertDto: UpsertRoomTypeBaseRateRequestDto,
  ) {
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
  })
  async bulkUpsertRoomTypeBaseRates(
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Body() bulkUpsertDto: BulkUpsertRoomTypeBaseRatesRequestDto,
  ) {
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
    handleNatsResponse(response, 'Failed to delete room type base rate', HttpStatus.NOT_FOUND);
    return { message: 'Room type base rate deleted successfully' };
  }
}
