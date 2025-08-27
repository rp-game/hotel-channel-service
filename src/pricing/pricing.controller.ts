import { Body, Controller, Delete, Get, Param, Post, Put, Query, UseGuards, HttpStatus } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { PricingService } from './pricing.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard as CasbinGuard } from '../casbin/guards/casbin-authorization.guard';
import {
  GetPricingRulesQueryDto,
  GetRateCalendarQueryDto,
  GetPricingAnalyticsQueryDto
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
  ValidatePromotionResponseDto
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
  ValidatePromotionRequestDto
} from './dto/pricing-request.dto';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { firstValueFrom } from 'rxjs';

@ApiTags('pricing')
@Controller('pricing')
@UseGuards(JwtAuthGuard, CasbinGuard)
export class PricingController {
  constructor(private readonly pricingService: PricingService) {}

  @Get('rates')
  @ApiOperation({ summary: 'Get room rates based on criteria' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: true, description: 'Hotel ID' })
  @ApiQuery({ name: 'roomTypeId', required: false, description: 'Room type ID' })
  @ApiQuery({ name: 'checkIn', required: false, description: 'Check-in date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'checkOut', required: false, description: 'Check-out date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'guests', required: false, description: 'Number of guests' })
  @ApiQuery({ name: 'channel', required: false, description: 'Distribution channel' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number' })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page' })
  @ApiResponse({ status: 200, description: 'Returns room rates based on the provided criteria', type: GetRatesResponseDto })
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
  @ApiResponse({ status: 200, description: 'Returns calculated rates', type: CalculatedRateResponseDto })
  async calculateRate(
    @Body() calculateRateDto: CalculateRateRequestDto,
  ) {
    const tenantId = calculateRateDto.tenantId;
    const response = await this.pricingService.calculateRate(tenantId, calculateRateDto);
    return handleNatsResponse(response, 'Failed to calculate rate', HttpStatus.BAD_REQUEST);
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
    return this.pricingService.syncRates(tenantId, syncRatesDto);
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
    return this.pricingService.getRateById(tenantId, id);
  }

  @Post('rates')
  @ApiOperation({ summary: 'Create a new rate' })
  @ApiResponse({ status: 201, description: 'Rate created successfully', type: CreateRateResponseDto })
  async createRate(
    @Body() createRateDto: CreateRateRequestDto,
  ) {
    const tenantId = createRateDto.tenantId;
    return this.pricingService.createRate(tenantId, createRateDto);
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
    return this.pricingService.updateRateById(tenantId, id, updateRateDto);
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
    return this.pricingService.deleteRate(tenantId, id);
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
    return this.pricingService.getRatesByRoomType(tenantId!, roomTypeId, query);
  }

  @Post('rates/bulk')
  @ApiOperation({ summary: 'Create multiple rates in bulk' })
  @ApiResponse({ status: 201, description: 'Bulk rates created successfully', type: BulkRatesResponseDto })
  async createBulkRates(
    @Body() bulkCreateDto: BulkCreateRatesRequestDto,
  ) {
    const tenantId = bulkCreateDto.tenantId;
    return this.pricingService.createBulkRates(tenantId, bulkCreateDto);
  }

  @Put('rates/bulk')
  @ApiOperation({ summary: 'Update multiple rates in bulk' })
  @ApiResponse({ status: 200, description: 'Bulk rates updated successfully', type: BulkRatesResponseDto })
  async updateBulkRates(
    @Body() bulkUpdateDto: BulkUpdateRatesRequestDto,
  ) {
    const tenantId = bulkUpdateDto.tenantId;
    return this.pricingService.updateBulkRates(tenantId, bulkUpdateDto);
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
  @ApiResponse({ status: 200, description: 'Returns a list of available promotions', type: GetPromotionsResponseDto })
  async getPromotions(
    @Query() query: GetPricingAnalyticsQueryDto,
  ) {
    const tenantId = query.tenantId;
    return this.pricingService.getPromotions(tenantId!, query);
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
    return this.pricingService.getPromotionById(tenantId, id);
  }

  @Post('promotions')
  @ApiOperation({ summary: 'Create a new promotion' })
  @ApiResponse({ status: 201, description: 'Promotion created successfully', type: CreatePromotionResponseDto })
  async createPromotion(
    @Body() createPromotionDto: CreatePromotionRequestDto,
  ) {
    const tenantId = createPromotionDto.tenantId;
    return this.pricingService.createPromotion(tenantId, createPromotionDto);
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
    return this.pricingService.updatePromotion(tenantId, id, updatePromotionDto);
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
    return this.pricingService.deletePromotion(tenantId, id);
  }

  @Post('promotions/validate')
  @ApiOperation({ summary: 'Validate a promotion code' })
  @ApiResponse({ status: 200, description: 'Returns validation result and applicable discount', type: ValidatePromotionResponseDto })
  async validatePromotion(
    @Body() validatePromotionDto: ValidatePromotionRequestDto,
  ) {
    const tenantId = validatePromotionDto.tenantId;
    return this.pricingService.validatePromotion(tenantId, validatePromotionDto);
  }
}
