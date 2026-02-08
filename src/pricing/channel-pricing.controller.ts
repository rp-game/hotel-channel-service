import {
  Controller,
  Get,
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
  UpdateChannelPricingConfigDto,
  ChannelRateMappingWithConfigResponseDto,
} from './dto/channel-pricing-config.dto';

@ApiTags('Pricing - Channel Pricing Configuration')
@Controller('pricing/channel-pricing')
@UseGuards(JwtAuthGuard, CasbinGuard)
export class ChannelPricingController {
  private readonly logger = new (require('@nestjs/common').Logger)(ChannelPricingController.name);

  constructor(private readonly pricingService: PricingService) {}

  /**
   * @endpoint GET /pricing/channel-pricing/mappings/:id
   * @summary Get channel rate mapping by ID
   *
   * @swagger_request Path param: id; Query param: tenantId (required)
   * @swagger_response ChannelRateMappingWithConfigResponseDto (200, 404)
   *
   * @function_input id: string (from @Param), tenantId: string (from @Query)
   * @function_output Promise<ChannelRateMappingWithConfigResponseDto>
   *
   * @nats_pattern pricing.channelRateMapping.getById
   * @nats_request { tenantId, id }
   * @nats_response NatsResponse<ChannelRateMapping>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Retrieves channel rate mapping with pricing config; includes markup type/value, rate limits, commission settings
   */
  @Get('mappings/:id')
  @ApiOperation({ summary: 'Get channel rate mapping by ID' })
  @ApiParam({ name: 'id', description: 'Channel rate mapping ID' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiResponse({
    status: 200,
    description: 'Channel rate mapping retrieved successfully',
    type: ChannelRateMappingWithConfigResponseDto,
    schema: {
      example: {
        id: '550e8400-e29b-41d4-a716-446655440096',
        ratePlanId: '550e8400-e29b-41d4-a716-446655440095',
        channelProvider: 'STAAH',
        channelName: 'Booking.com',
        externalRateId: '436399',
        isActive: true,
        pricingConfig: {
          markupType: 'PERCENTAGE',
          markupValue: 10,
          minRate: 100000,
          maxRate: 5000000,
          commissionIncluded: false,
        },
        createdAt: '2025-01-01T00:00:00.000Z',
        updatedAt: '2025-01-01T00:00:00.000Z',
      },
    },
  })
  @ApiResponse({ status: 404, description: 'Channel rate mapping not found' })
  async getMapping(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
  ): Promise<ChannelRateMappingWithConfigResponseDto> {
    this.logger.log(`Getting channel rate mapping: ${id}`);

    if (!tenantId) {
      throw new HttpException('tenantId is required', HttpStatus.BAD_REQUEST);
    }

    const response = await this.pricingService.getChannelRateMapping(tenantId, id);
    return handleNatsResponse(response, 'Failed to get channel rate mapping', HttpStatus.NOT_FOUND);
  }

  /**
   * @endpoint GET /pricing/channel-pricing/rate-plans/:ratePlanId/mappings
   * @summary Get all channel mappings for a rate plan
   *
   * @swagger_request Path param: ratePlanId; Query param: tenantId (required)
   * @swagger_response Array of ChannelRateMappingWithConfigResponseDto (200, 400)
   *
   * @function_input ratePlanId: string (from @Param), tenantId: string (from @Query)
   * @function_output Promise<ChannelRateMappingWithConfigResponseDto[]>
   *
   * @nats_pattern pricing.channelMappings.getByRatePlan
   * @nats_request { tenantId, ratePlanId }
   * @nats_response NatsResponse<ChannelRateMapping[]>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Returns all OTA channel mappings for rate plan; includes Booking.com, Agoda, etc.; pricing config may be null
   */
  @Get('rate-plans/:ratePlanId/mappings')
  @ApiOperation({ summary: 'Get all channel mappings for a rate plan' })
  @ApiParam({ name: 'ratePlanId', description: 'Rate Plan ID' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiResponse({
    status: 200,
    description: 'Channel mappings retrieved successfully',
    type: [ChannelRateMappingWithConfigResponseDto],
    schema: {
      example: [
        {
          id: '550e8400-e29b-41d4-a716-446655440096',
          ratePlanId: '550e8400-e29b-41d4-a716-446655440095',
          channelProvider: 'STAAH',
          channelName: 'Booking.com',
          externalRateId: '436399',
          isActive: true,
          pricingConfig: {
            markupType: 'PERCENTAGE',
            markupValue: 10,
          },
          createdAt: '2025-01-01T00:00:00.000Z',
          updatedAt: '2025-01-01T00:00:00.000Z',
        },
        {
          id: '550e8400-e29b-41d4-a716-446655440097',
          ratePlanId: '550e8400-e29b-41d4-a716-446655440095',
          channelProvider: 'STAAH',
          channelName: 'Agoda',
          externalRateId: '436400',
          isActive: true,
          pricingConfig: null,
          createdAt: '2025-01-01T00:00:00.000Z',
          updatedAt: '2025-01-01T00:00:00.000Z',
        },
      ],
    },
  })
  @ApiResponse({ status: 400, description: 'Invalid request parameters' })
  async getMappingsByRatePlan(
    @Param('ratePlanId') ratePlanId: string,
    @Query('tenantId') tenantId: string,
  ): Promise<ChannelRateMappingWithConfigResponseDto[]> {
    this.logger.log(`Getting channel mappings for rate plan: ${ratePlanId}`);

    if (!tenantId) {
      throw new HttpException('tenantId is required', HttpStatus.BAD_REQUEST);
    }

    const response = await this.pricingService.getChannelMappingsByRatePlan(tenantId, ratePlanId);
    return handleNatsResponse(response, 'Failed to get channel mappings', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint PUT /pricing/channel-pricing/mappings/:id/config
   * @summary Update channel pricing configuration
   *
   * @swagger_request Path param: id; Query param: tenantId (required); Body: UpdateChannelPricingConfigDto
   * @swagger_response ChannelRateMappingWithConfigResponseDto (200, 400, 404)
   *
   * @function_input id: string (from @Param), tenantId: string (from @Query), dto: UpdateChannelPricingConfigDto (from @Body)
   * @function_output Promise<ChannelRateMappingWithConfigResponseDto>
   *
   * @nats_pattern pricing.channelPricingConfig.update
   * @nats_request { tenantId, id, ...dto }
   * @nats_response NatsResponse<ChannelRateMapping>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Updates channel-specific pricing config; includes markup type (PERCENTAGE/FIXED), value, min/max rates, commission
   */
  @Put('mappings/:id/config')
  @ApiOperation({ summary: 'Update channel pricing configuration' })
  @ApiParam({ name: 'id', description: 'Channel rate mapping ID' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiResponse({
    status: 200,
    description: 'Channel pricing configuration updated successfully',
    type: ChannelRateMappingWithConfigResponseDto,
    schema: {
      example: {
        id: '550e8400-e29b-41d4-a716-446655440096',
        ratePlanId: '550e8400-e29b-41d4-a716-446655440095',
        channelProvider: 'STAAH',
        channelName: 'Booking.com',
        externalRateId: '436399',
        isActive: true,
        pricingConfig: {
          markupType: 'PERCENTAGE',
          markupValue: 15,
          minRate: 150000,
          maxRate: 6000000,
          commissionIncluded: true,
        },
        createdAt: '2025-01-01T00:00:00.000Z',
        updatedAt: '2025-01-01T00:00:00.000Z',
      },
    },
  })
  @ApiResponse({ status: 404, description: 'Channel rate mapping not found' })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  async updateConfig(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Body() dto: UpdateChannelPricingConfigDto,
  ): Promise<ChannelRateMappingWithConfigResponseDto> {
    this.logger.log(`Updating channel pricing config for mapping: ${id}`);

    if (!tenantId) {
      throw new HttpException('tenantId is required', HttpStatus.BAD_REQUEST);
    }

    const response = await this.pricingService.updateChannelPricingConfig(tenantId, id, dto);
    return handleNatsResponse(response, 'Failed to update channel pricing config', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint DELETE /pricing/channel-pricing/mappings/:id/config
   * @summary Clear channel pricing configuration
   *
   * @swagger_request Path param: id; Query param: tenantId (required)
   * @swagger_response { data, message } (200, 404)
   *
   * @function_input id: string (from @Param), tenantId: string (from @Query)
   * @function_output Promise<{ data: ChannelRateMappingWithConfigResponseDto; message: string }>
   *
   * @nats_pattern pricing.channelPricingConfig.clear
   * @nats_request { tenantId, id }
   * @nats_response NatsResponse<ChannelRateMapping>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Clears channel pricing config, setting pricingConfig to null; returns updated mapping with success message
   */
  @Delete('mappings/:id/config')
  @ApiOperation({ summary: 'Clear channel pricing configuration' })
  @ApiParam({ name: 'id', description: 'Channel rate mapping ID' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiResponse({
    status: 200,
    description: 'Channel pricing configuration cleared successfully',
    schema: {
      example: {
        data: {
          id: '550e8400-e29b-41d4-a716-446655440096',
          ratePlanId: '550e8400-e29b-41d4-a716-446655440095',
          channelProvider: 'STAAH',
          channelName: 'Booking.com',
          externalRateId: '436399',
          isActive: true,
          pricingConfig: null,
          createdAt: '2025-01-01T00:00:00.000Z',
          updatedAt: '2025-01-01T00:00:00.000Z',
        },
        message: 'Channel pricing configuration cleared successfully',
      },
    },
  })
  @ApiResponse({ status: 404, description: 'Channel rate mapping not found' })
  async clearConfig(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
  ): Promise<{ data: ChannelRateMappingWithConfigResponseDto; message: string }> {
    this.logger.log(`Clearing channel pricing config for mapping: ${id}`);

    if (!tenantId) {
      throw new HttpException('tenantId is required', HttpStatus.BAD_REQUEST);
    }

    const response = await this.pricingService.clearChannelPricingConfig(tenantId, id);
    return handleNatsResponse(response, 'Failed to clear channel pricing config', HttpStatus.NOT_FOUND);
  }
}
