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
  Inject,
  ParseFloatPipe
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiParam } from '@nestjs/swagger';
import { firstValueFrom } from 'rxjs';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard as CasbinGuard } from '../casbin/guards/casbin-authorization.guard';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import {
  RatePlanResponseDto,
  ChannelRateMappingResponseDto,
  CalculatePriceResponseDto,
  CreateRatePlanDto,
  UpdateRatePlanDto,
  CreateChannelMappingDto,
  GetRatePlansResponseDto,
} from './dto';
import {
  ListRatePlansRequest,
  ListRatePlansNatsResponse,
  GetRatePlanRequest,
  GetRatePlanNatsResponse,
  UpdateRatePlanRequest,
  UpdateRatePlanNatsResponse,
  DeleteRatePlanRequest,
  DeleteRatePlanNatsResponse,
  GetChannelMappingsRequest,
  GetChannelMappingsNatsResponse,
  AddChannelMappingRequest,
  AddChannelMappingNatsResponse,
  RemoveChannelMappingRequest,
  RemoveChannelMappingNatsResponse,
  CalculateRatePlanPriceRequest,
  CalculateRatePlanPriceNatsResponse,
  CreateRatePlanRequest,
  CreateRatePlanNatsResponse,
} from '@hotel/contracts/pricing';

@ApiTags('Pricing - Rate Plans')
@Controller('pricing/rate-plans')
@UseGuards(JwtAuthGuard, CasbinGuard)
export class RatePlansController {
  private readonly logger = new (require('@nestjs/common').Logger)(RatePlansController.name);

  constructor(
    @Inject('PRICING_SERVICE') private readonly pricingClient: ClientProxy,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Get all rate plans for a hotel' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: true, description: 'Hotel ID' })
  @ApiResponse({
    status: 200,
    description: 'Rate plans retrieved successfully',
    type: GetRatePlansResponseDto,
    schema: {
      example: {
        data: [
          {
            id: '550e8400-e29b-41d4-a716-446655440010',
            tenantId: '550e8400-e29b-41d4-a716-446655440000',
            hotelId: '550e8400-e29b-41d4-a716-446655440002',
            name: 'Best Available Rate',
            type: 'BASE',
            parentRatePlanId: null,
            derivationType: null,
            derivationValue: null,
            description: 'Standard rate for all channels',
            isActive: true,
            createdAt: '2025-01-01T00:00:00.000Z',
            updatedAt: '2025-01-01T00:00:00.000Z',
            channelMappings: [],
          },
          {
            id: '550e8400-e29b-41d4-a716-446655440011',
            tenantId: '550e8400-e29b-41d4-a716-446655440000',
            hotelId: '550e8400-e29b-41d4-a716-446655440002',
            name: 'BAR + 4% (Booking.com)',
            type: 'DERIVED',
            parentRatePlanId: '550e8400-e29b-41d4-a716-446655440010',
            derivationType: 'PERCENTAGE',
            derivationValue: 4,
            description: '4% markup for Booking.com',
            isActive: true,
            createdAt: '2025-01-01T00:00:00.000Z',
            updatedAt: '2025-01-01T00:00:00.000Z',
            channelMappings: [],
          },
        ],
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Invalid request parameters' })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  async findAll(
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ): Promise<GetRatePlansResponseDto> {
    this.logger.log(`Getting rate plans for hotel: ${hotelId}`);

    if (!tenantId || !hotelId) {
      throw new HttpException('tenantId and hotelId are required', HttpStatus.BAD_REQUEST);
    }

    const response = await firstValueFrom(
      this.pricingClient.send<ListRatePlansNatsResponse, ListRatePlansRequest>('pricing.rate-plan.list', { tenantId, hotelId }),
    );

    return handleNatsResponse(response, 'Failed to get rate plans', HttpStatus.INTERNAL_SERVER_ERROR) as any;
  }

  @Post()
  @ApiOperation({ summary: 'Create a new rate plan' })
  @ApiResponse({
    status: 201,
    description: 'Rate plan created successfully',
    type: RatePlanResponseDto,
    schema: {
      example: {
        id: '550e8400-e29b-41d4-a716-446655440010',
        tenantId: '550e8400-e29b-41d4-a716-446655440000',
        hotelId: '550e8400-e29b-41d4-a716-446655440002',
        name: 'Best Available Rate',
        type: 'BASE',
        parentRatePlanId: null,
        derivationType: null,
        derivationValue: null,
        description: 'Standard rate for all channels',
        isActive: true,
        createdAt: '2025-01-01T00:00:00.000Z',
        updatedAt: '2025-01-01T00:00:00.000Z',
        channelMappings: [],
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Invalid input data or validation failed' })
  async create(@Body() dto: CreateRatePlanDto): Promise<RatePlanResponseDto> {
    this.logger.log(`Creating rate plan: ${dto.name}`);

    const response = await firstValueFrom(
      this.pricingClient.send<CreateRatePlanNatsResponse, CreateRatePlanRequest>('pricing.rate-plan.create', dto as any),
    );

    return handleNatsResponse(response, 'Failed to create rate plan', HttpStatus.BAD_REQUEST) as any;
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get rate plan by ID with details' })
  @ApiParam({ name: 'id', description: 'Rate plan ID' })
  @ApiResponse({
    status: 200,
    description: 'Rate plan retrieved successfully',
    type: RatePlanResponseDto,
    schema: {
      example: {
        id: '550e8400-e29b-41d4-a716-446655440010',
        tenantId: '550e8400-e29b-41d4-a716-446655440000',
        hotelId: '550e8400-e29b-41d4-a716-446655440002',
        name: 'Best Available Rate',
        type: 'BASE',
        parentRatePlanId: null,
        derivationType: null,
        derivationValue: null,
        description: 'Standard rate for all channels',
        isActive: true,
        createdAt: '2025-01-01T00:00:00.000Z',
        updatedAt: '2025-01-01T00:00:00.000Z',
        channelMappings: [
          {
            id: '550e8400-e29b-41d4-a716-446655440020',
            ratePlanId: '550e8400-e29b-41d4-a716-446655440010',
            channelId: 'booking-com',
            externalRatePlanId: 'BAR-12345',
            externalRatePlanName: 'Best Available Rate',
            isActive: true,
            createdAt: '2025-01-01T00:00:00.000Z',
            updatedAt: '2025-01-01T00:00:00.000Z',
          },
        ],
      },
    },
  })
  @ApiResponse({ status: 404, description: 'Rate plan not found' })
  async findById(@Param('id') id: string): Promise<RatePlanResponseDto> {
    this.logger.log(`Getting rate plan: ${id}`);

    const response = await firstValueFrom(
      this.pricingClient.send<GetRatePlanNatsResponse, GetRatePlanRequest>('pricing.rate-plan.get', { id }),
    );

    return handleNatsResponse(response, 'Failed to get rate plan', HttpStatus.NOT_FOUND) as any;
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a rate plan' })
  @ApiParam({ name: 'id', description: 'Rate plan ID' })
  @ApiResponse({
    status: 200,
    description: 'Rate plan updated successfully',
    type: RatePlanResponseDto,
    schema: {
      example: {
        id: '550e8400-e29b-41d4-a716-446655440011',
        tenantId: '550e8400-e29b-41d4-a716-446655440000',
        hotelId: '550e8400-e29b-41d4-a716-446655440002',
        name: 'BAR + 5% (Booking.com)',
        type: 'DERIVED',
        parentRatePlanId: '550e8400-e29b-41d4-a716-446655440010',
        derivationType: 'PERCENTAGE',
        derivationValue: 5,
        description: '5% markup for Booking.com (updated)',
        isActive: true,
        createdAt: '2025-01-01T00:00:00.000Z',
        updatedAt: '2025-01-02T10:30:00.000Z',
        channelMappings: [],
      },
    },
  })
  @ApiResponse({ status: 404, description: 'Rate plan not found' })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateRatePlanDto,
  ): Promise<RatePlanResponseDto> {
    this.logger.log(`Updating rate plan: ${id}`);

    const response = await firstValueFrom(
      this.pricingClient.send<UpdateRatePlanNatsResponse, UpdateRatePlanRequest>('pricing.rate-plan.update', { id, dto }),
    );

    return handleNatsResponse(response, 'Failed to update rate plan', HttpStatus.BAD_REQUEST) as any;
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete rate plan (soft delete)' })
  @ApiParam({ name: 'id', description: 'Rate plan ID' })
  @ApiResponse({
    status: 200,
    description: 'Rate plan deleted successfully',
    schema: {
      example: {
        message: 'Rate plan deleted successfully',
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Cannot delete rate plan - in use' })
  @ApiResponse({ status: 404, description: 'Rate plan not found' })
  async delete(@Param('id') id: string): Promise<{ message: string }> {
    this.logger.log(`Deleting rate plan: ${id}`);

    const response = await firstValueFrom(
      this.pricingClient.send<DeleteRatePlanNatsResponse, DeleteRatePlanRequest>('pricing.rate-plan.delete', { id }),
    );

    handleNatsResponse(response, 'Failed to delete rate plan', HttpStatus.BAD_REQUEST);

    return { message: 'Rate plan deleted successfully' };
  }

  @Get(':id/channel-mappings')
  @ApiOperation({ summary: 'Get all channel mappings for a rate plan' })
  @ApiParam({ name: 'id', description: 'Rate plan ID' })
  @ApiResponse({
    status: 200,
    description: 'Channel mappings retrieved successfully',
    type: [ChannelRateMappingResponseDto],
    schema: {
      example: [
        {
          id: '550e8400-e29b-41d4-a716-446655440020',
          ratePlanId: '550e8400-e29b-41d4-a716-446655440010',
          channelId: 'booking-com',
          externalRatePlanId: 'BAR-12345',
          externalRatePlanName: 'Best Available Rate',
          isActive: true,
          createdAt: '2025-01-01T00:00:00.000Z',
          updatedAt: '2025-01-01T00:00:00.000Z',
        },
        {
          id: '550e8400-e29b-41d4-a716-446655440021',
          ratePlanId: '550e8400-e29b-41d4-a716-446655440010',
          channelId: 'expedia',
          externalRatePlanId: 'EXP-BAR-789',
          externalRatePlanName: 'Standard Rate',
          isActive: true,
          createdAt: '2025-01-02T00:00:00.000Z',
          updatedAt: '2025-01-02T00:00:00.000Z',
        },
      ],
    },
  })
  async getChannelMappings(@Param('id') id: string): Promise<ChannelRateMappingResponseDto[]> {
    this.logger.log(`Getting channel mappings for rate plan: ${id}`);

    const response = await firstValueFrom(
      this.pricingClient.send<GetChannelMappingsNatsResponse, GetChannelMappingsRequest>('pricing.rate-plan.get-channel-mappings', { ratePlanId: id }),
    );

    return handleNatsResponse(response, 'Failed to get channel mappings', HttpStatus.INTERNAL_SERVER_ERROR) as any;
  }

  @Post(':id/channel-mappings')
  @ApiOperation({ summary: 'Add channel mapping to rate plan' })
  @ApiParam({ name: 'id', description: 'Rate plan ID' })
  @ApiResponse({
    status: 201,
    description: 'Channel mapping created successfully',
    type: ChannelRateMappingResponseDto,
    schema: {
      example: {
        id: '550e8400-e29b-41d4-a716-446655440020',
        ratePlanId: '550e8400-e29b-41d4-a716-446655440010',
        channelId: 'booking-com',
        externalRatePlanId: 'BAR-12345',
        externalRatePlanName: 'Best Available Rate',
        isActive: true,
        createdAt: '2025-01-01T00:00:00.000Z',
        updatedAt: '2025-01-01T00:00:00.000Z',
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Mapping already exists or invalid data' })
  async addChannelMapping(
    @Param('id') id: string,
    @Body() dto: CreateChannelMappingDto,
  ): Promise<ChannelRateMappingResponseDto> {
    this.logger.log(`Adding channel mapping to rate plan: ${id}`);

    const response = await firstValueFrom(
      this.pricingClient.send<AddChannelMappingNatsResponse, AddChannelMappingRequest>('pricing.rate-plan.add-channel-mapping', { ratePlanId: id, dto: dto as any }),
    );

    return handleNatsResponse(response, 'Failed to add channel mapping', HttpStatus.BAD_REQUEST) as any;
  }

  @Delete('channel-mappings/:mappingId')
  @ApiOperation({ summary: 'Remove channel mapping' })
  @ApiParam({ name: 'mappingId', description: 'Channel mapping ID' })
  @ApiResponse({
    status: 200,
    description: 'Channel mapping removed successfully',
    schema: {
      example: {
        message: 'Channel mapping removed successfully',
      },
    },
  })
  @ApiResponse({ status: 404, description: 'Channel mapping not found' })
  async removeChannelMapping(@Param('mappingId') mappingId: string): Promise<{ message: string }> {
    this.logger.log(`Removing channel mapping: ${mappingId}`);

    const response = await firstValueFrom(
      this.pricingClient.send<RemoveChannelMappingNatsResponse, RemoveChannelMappingRequest>('pricing.rate-plan.remove-channel-mapping', { mappingId }),
    );

    handleNatsResponse(response, 'Failed to remove channel mapping', HttpStatus.NOT_FOUND);

    return { message: 'Channel mapping removed successfully' };
  }

  @Get(':id/calculate-price')
  @ApiOperation({ summary: 'Calculate derived price for a rate plan' })
  @ApiParam({ name: 'id', description: 'Rate plan ID' })
  @ApiQuery({ name: 'basePrice', required: true, type: Number, description: 'Base price to calculate from' })
  @ApiResponse({
    status: 200,
    description: 'Price calculated successfully',
    type: CalculatePriceResponseDto,
    schema: {
      example: {
        ratePlanId: '550e8400-e29b-41d4-a716-446655440011',
        basePrice: 100,
        calculatedPrice: 104,
        derivationType: 'PERCENTAGE',
        derivationValue: 4,
        currency: 'USD',
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Invalid basePrice parameter' })
  @ApiResponse({ status: 404, description: 'Rate plan not found' })
  async calculatePrice(
    @Param('id') id: string,
    @Query('basePrice', new ParseFloatPipe({ errorHttpStatusCode: HttpStatus.BAD_REQUEST })) basePrice: number,
  ): Promise<CalculatePriceResponseDto> {
    this.logger.log(`Calculating price for rate plan: ${id}, basePrice: ${basePrice}`);

    if (basePrice <= 0) {
      throw new HttpException('basePrice must be a positive number', HttpStatus.BAD_REQUEST);
    }

    const response = await firstValueFrom(
      this.pricingClient.send<CalculateRatePlanPriceNatsResponse, CalculateRatePlanPriceRequest>('pricing.rate-plan.calculate-price', { ratePlanId: id, basePrice }),
    );

    return handleNatsResponse(response, 'Failed to calculate price', HttpStatus.BAD_REQUEST) as any;
  }
}
