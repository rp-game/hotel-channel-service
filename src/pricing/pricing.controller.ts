import { Body, Controller, Get, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { PricingService } from './pricing.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinGuard } from '../casbin/casbin.guard';

@ApiTags('pricing')
@Controller('pricing/:tenantId')
@UseGuards(JwtAuthGuard, CasbinGuard)
export class PricingController {
  constructor(private readonly pricingService: PricingService) {}

  @Get('rates')
  @ApiOperation({ summary: 'Get room rates based on criteria' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: true, description: 'Hotel ID' })
  @ApiQuery({ name: 'roomTypeId', required: false, description: 'Room type ID' })
  @ApiQuery({ name: 'checkIn', required: false, description: 'Check-in date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'checkOut', required: false, description: 'Check-out date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'guests', required: false, description: 'Number of guests' })
  @ApiQuery({ name: 'channel', required: false, description: 'Distribution channel' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number' })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page' })
  @ApiResponse({ status: 200, description: 'Returns room rates based on the provided criteria' })
  async getRates(
    @Param('tenantId') tenantId: string,
    @Query() query: any,
  ) {
    return this.pricingService.getRates(tenantId, query);
  }

  @Post('rates/calculate')
  @ApiOperation({ summary: 'Calculate real-time rates based on input parameters' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiResponse({ status: 200, description: 'Returns calculated rates' })
  async calculateRate(
    @Param('tenantId') tenantId: string,
    @Body() calculateRateDto: any,
  ) {
    return this.pricingService.calculateRate(tenantId, calculateRateDto);
  }

  @Put('rates/update')
  @ApiOperation({ summary: 'Update room rates' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiResponse({ status: 200, description: 'Returns updated rates' })
  async updateRate(
    @Param('tenantId') tenantId: string,
    @Body() updateRateDto: any,
  ) {
    return this.pricingService.updateRate(tenantId, updateRateDto);
  }

  @Post('rates/sync')
  @ApiOperation({ summary: 'Synchronize rates with OTA channels' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiResponse({ status: 200, description: 'Returns sync status' })
  async syncRates(
    @Param('tenantId') tenantId: string,
    @Body() syncRatesDto: any,
  ) {
    return this.pricingService.syncRates(tenantId, syncRatesDto);
  }

  @Get('promotions')
  @ApiOperation({ summary: 'Get available promotions' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: true, description: 'Hotel ID' })
  @ApiQuery({ name: 'roomTypeId', required: false, description: 'Room type ID' })
  @ApiQuery({ name: 'checkIn', required: false, description: 'Check-in date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'checkOut', required: false, description: 'Check-out date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'promoCode', required: false, description: 'Promotion code' })
  @ApiQuery({ name: 'status', required: false, description: 'Promotion status' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number' })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page' })
  @ApiResponse({ status: 200, description: 'Returns a list of available promotions' })
  async getPromotions(
    @Param('tenantId') tenantId: string,
    @Query() query: any,
  ) {
    return this.pricingService.getPromotions(tenantId, query);
  }

  @Get('promotions/:id')
  @ApiOperation({ summary: 'Get promotion by ID' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiParam({ name: 'id', description: 'Promotion ID' })
  @ApiResponse({ status: 200, description: 'Returns the promotion details' })
  @ApiResponse({ status: 404, description: 'Promotion not found' })
  async getPromotionById(
    @Param('tenantId') tenantId: string,
    @Param('id') id: string,
  ) {
    return this.pricingService.getPromotionById(tenantId, id);
  }

  @Post('promotions')
  @ApiOperation({ summary: 'Create a new promotion' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiResponse({ status: 201, description: 'Promotion created successfully' })
  async createPromotion(
    @Param('tenantId') tenantId: string,
    @Body() createPromotionDto: any,
  ) {
    return this.pricingService.createPromotion(tenantId, createPromotionDto);
  }

  @Post('promotions/validate')
  @ApiOperation({ summary: 'Validate a promotion code' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiResponse({ status: 200, description: 'Returns validation result and applicable discount' })
  async validatePromotion(
    @Param('tenantId') tenantId: string,
    @Body() validatePromotionDto: any,
  ) {
    return this.pricingService.validatePromotion(tenantId, validatePromotionDto);
  }
}
