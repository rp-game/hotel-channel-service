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
  Inject
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiParam } from '@nestjs/swagger';
import { firstValueFrom } from 'rxjs';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard as CasbinGuard } from '../casbin/guards/casbin-authorization.guard';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import {
  CreateSeasonalAdjustmentDto,
  UpdateSeasonalAdjustmentDto,
  SeasonalAdjustmentResponseDto,
  GetSeasonalAdjustmentsResponseDto,
  GetSeasonalAdjustmentResponseDto,
} from './dto';
import {
  FindAllSeasonalAdjustmentsRequest,
  FindAllSeasonalAdjustmentsNatsResponse,
  FindSeasonalAdjustmentByIdRequest,
  FindSeasonalAdjustmentByIdNatsResponse,
  CreateSeasonalAdjustmentRequest,
  CreateSeasonalAdjustmentNatsResponse,
  UpdateSeasonalAdjustmentRequest,
  UpdateSeasonalAdjustmentNatsResponse,
  DeleteSeasonalAdjustmentRequest,
  DeleteSeasonalAdjustmentNatsResponse,
} from '@hotel/contracts/pricing';

@ApiTags('Pricing - Seasonal Adjustments')
@Controller('pricing/seasonal-adjustments')
@UseGuards(JwtAuthGuard, CasbinGuard)
export class SeasonalAdjustmentsController {
  private readonly logger = new (require('@nestjs/common').Logger)(SeasonalAdjustmentsController.name);

  constructor(
    @Inject('PRICING_SERVICE') private readonly pricingClient: ClientProxy,
  ) {}

  /**
   * @endpoint GET /pricing/seasonal-adjustments
   * @summary Get all seasonal adjustments for a hotel
   *
   * @swagger_request Query params: tenantId (required), hotelId (required), roomTypeId?
   * @swagger_response GetSeasonalAdjustmentsResponseDto (200, 400)
   *
   * @function_input tenantId: string, hotelId: string, roomTypeId?: string (from @Query)
   * @function_output Promise<GetSeasonalAdjustmentsResponseDto>
   *
   * @nats_pattern pricing.seasonal-adjustments.findAll
   * @nats_request { tenantId, hotelId, roomTypeId? }
   * @nats_response NatsResponse<SeasonalAdjustment[]>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Returns seasonal pricing adjustments; optional room type filtering; includes season dates, adjustment type/value
   */
  @Get()
  @ApiOperation({ summary: 'Get all seasonal adjustments for a hotel' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: true, description: 'Hotel ID' })
  @ApiQuery({ name: 'roomTypeId', required: false, description: 'Optional: Filter by room type ID' })
  @ApiResponse({
    status: 200,
    description: 'Seasonal adjustments retrieved successfully',
    type: GetSeasonalAdjustmentsResponseDto,
    schema: {
      example: {
        data: [
          {
            id: '550e8400-e29b-41d4-a716-446655440050',
            tenantId: '550e8400-e29b-41d4-a716-446655440000',
            hotelId: '550e8400-e29b-41d4-a716-446655440002',
            roomTypeId: '550e8400-e29b-41d4-a716-446655440001',
            seasonName: 'Summer 2025',
            startDate: '2025-06-01',
            endDate: '2025-08-31',
            adjustmentType: 'PERCENTAGE',
            adjustmentValue: 20,
            description: 'Peak summer season pricing',
            isActive: true,
            createdAt: '2025-01-01T00:00:00.000Z',
            updatedAt: '2025-01-01T00:00:00.000Z',
          },
          {
            id: '550e8400-e29b-41d4-a716-446655440051',
            tenantId: '550e8400-e29b-41d4-a716-446655440000',
            hotelId: '550e8400-e29b-41d4-a716-446655440002',
            roomTypeId: '550e8400-e29b-41d4-a716-446655440001',
            seasonName: 'Winter Discount 2025',
            startDate: '2025-11-01',
            endDate: '2026-02-28',
            adjustmentType: 'PERCENTAGE',
            adjustmentValue: -15,
            description: 'Off-season discount',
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
  ): Promise<GetSeasonalAdjustmentsResponseDto> {
    this.logger.log(`Getting seasonal adjustments for hotel: ${hotelId}, roomType: ${roomTypeId || 'all'}`);

    if (!tenantId || !hotelId) {
      throw new HttpException('tenantId and hotelId are required', HttpStatus.BAD_REQUEST);
    }

    const response = await firstValueFrom(
      this.pricingClient.send<FindAllSeasonalAdjustmentsNatsResponse, FindAllSeasonalAdjustmentsRequest>('pricing.seasonal-adjustments.findAll', { tenantId, hotelId, roomTypeId }),
    );

    return handleNatsResponse(response, 'Failed to get seasonal adjustments', HttpStatus.INTERNAL_SERVER_ERROR) as any;
  }

  /**
   * @endpoint POST /pricing/seasonal-adjustments
   * @summary Create seasonal adjustment configuration
   *
   * @swagger_request CreateSeasonalAdjustmentDto
   * @swagger_response GetSeasonalAdjustmentResponseDto (201, 400)
   *
   * @function_input dto: CreateSeasonalAdjustmentDto (from @Body)
   * @function_output Promise<GetSeasonalAdjustmentResponseDto>
   *
   * @nats_pattern pricing.seasonal-adjustments.create
   * @nats_request CreateSeasonalAdjustmentDto
   * @nats_response NatsResponse<SeasonalAdjustment>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Creates seasonal adjustment config; includes season name, dates, adjustment type (PERCENTAGE/FIXED), value
   */
  @Post()
  @ApiOperation({ summary: 'Create a new seasonal adjustment' })
  @ApiResponse({
    status: 201,
    description: 'Seasonal adjustment created successfully',
    type: GetSeasonalAdjustmentResponseDto,
    schema: {
      example: {
        data: {
          id: '550e8400-e29b-41d4-a716-446655440050',
          tenantId: '550e8400-e29b-41d4-a716-446655440000',
          hotelId: '550e8400-e29b-41d4-a716-446655440002',
          roomTypeId: '550e8400-e29b-41d4-a716-446655440001',
          seasonName: 'Summer 2025',
          startDate: '2025-06-01',
          endDate: '2025-08-31',
          adjustmentType: 'PERCENTAGE',
          adjustmentValue: 20,
          description: 'Peak summer season pricing',
          isActive: true,
          createdAt: '2025-01-01T00:00:00.000Z',
          updatedAt: '2025-01-01T00:00:00.000Z',
        },
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Invalid input data or validation failed' })
  async create(@Body() dto: CreateSeasonalAdjustmentDto): Promise<GetSeasonalAdjustmentResponseDto> {
    this.logger.log(`Creating seasonal adjustment: ${dto.seasonName}`);

    const response = await firstValueFrom(
      this.pricingClient.send<CreateSeasonalAdjustmentNatsResponse, CreateSeasonalAdjustmentRequest>('pricing.seasonal-adjustments.create', dto),
    );

    return handleNatsResponse(response, 'Failed to create seasonal adjustment', HttpStatus.BAD_REQUEST) as any;
  }

  /**
   * @endpoint GET /pricing/seasonal-adjustments/:id
   * @summary Get seasonal adjustment by ID
   *
   * @swagger_request Path param: id; Query param: tenantId (required)
   * @swagger_response GetSeasonalAdjustmentResponseDto (200, 404)
   *
   * @function_input id: string (from @Param), tenantId: string (from @Query)
   * @function_output Promise<GetSeasonalAdjustmentResponseDto>
   *
   * @nats_pattern pricing.seasonal-adjustments.findById
   * @nats_request { id, tenantId }
   * @nats_response NatsResponse<SeasonalAdjustment>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Retrieves single seasonal adjustment configuration by ID
   */
  @Get(':id')
  @ApiOperation({ summary: 'Get seasonal adjustment by ID' })
  @ApiParam({ name: 'id', description: 'Seasonal adjustment ID' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiResponse({
    status: 200,
    description: 'Seasonal adjustment retrieved successfully',
    type: GetSeasonalAdjustmentResponseDto,
    schema: {
      example: {
        data: {
          id: '550e8400-e29b-41d4-a716-446655440050',
          tenantId: '550e8400-e29b-41d4-a716-446655440000',
          hotelId: '550e8400-e29b-41d4-a716-446655440002',
          roomTypeId: '550e8400-e29b-41d4-a716-446655440001',
          seasonName: 'Summer 2025',
          startDate: '2025-06-01',
          endDate: '2025-08-31',
          adjustmentType: 'PERCENTAGE',
          adjustmentValue: 20,
          description: 'Peak summer season pricing',
          isActive: true,
          createdAt: '2025-01-01T00:00:00.000Z',
          updatedAt: '2025-01-01T00:00:00.000Z',
        },
      },
    },
  })
  @ApiResponse({ status: 404, description: 'Seasonal adjustment not found' })
  async findById(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
  ): Promise<GetSeasonalAdjustmentResponseDto> {
    this.logger.log(`Getting seasonal adjustment: ${id}`);

    if (!tenantId) {
      throw new HttpException('tenantId is required', HttpStatus.BAD_REQUEST);
    }

    const response = await firstValueFrom(
      this.pricingClient.send<FindSeasonalAdjustmentByIdNatsResponse, FindSeasonalAdjustmentByIdRequest>('pricing.seasonal-adjustments.findById', { id, tenantId }),
    );

    return handleNatsResponse(response, 'Failed to get seasonal adjustment', HttpStatus.NOT_FOUND) as any;
  }

  /**
   * @endpoint PUT /pricing/seasonal-adjustments/:id
   * @summary Update seasonal adjustment configuration
   *
   * @swagger_request Path param: id; Query param: tenantId (required); Body: UpdateSeasonalAdjustmentDto
   * @swagger_response GetSeasonalAdjustmentResponseDto (200, 400, 404)
   *
   * @function_input id: string (from @Param), tenantId: string (from @Query), dto: UpdateSeasonalAdjustmentDto (from @Body)
   * @function_output Promise<GetSeasonalAdjustmentResponseDto>
   *
   * @nats_pattern pricing.seasonal-adjustments.update
   * @nats_request { id, tenantId, dto }
   * @nats_response NatsResponse<SeasonalAdjustment>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Updates seasonal adjustment configuration; partial update supported
   */
  @Put(':id')
  @ApiOperation({ summary: 'Update a seasonal adjustment' })
  @ApiParam({ name: 'id', description: 'Seasonal adjustment ID' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiResponse({
    status: 200,
    description: 'Seasonal adjustment updated successfully',
    type: GetSeasonalAdjustmentResponseDto,
    schema: {
      example: {
        data: {
          id: '550e8400-e29b-41d4-a716-446655440050',
          tenantId: '550e8400-e29b-41d4-a716-446655440000',
          hotelId: '550e8400-e29b-41d4-a716-446655440002',
          roomTypeId: '550e8400-e29b-41d4-a716-446655440001',
          seasonName: 'Summer 2025',
          startDate: '2025-06-01',
          endDate: '2025-08-31',
          adjustmentType: 'PERCENTAGE',
          adjustmentValue: 20,
          description: 'Peak summer season pricing',
          isActive: true,
          createdAt: '2025-01-01T00:00:00.000Z',
          updatedAt: '2025-01-01T00:00:00.000Z',
        },
      },
    },
  })
  @ApiResponse({ status: 404, description: 'Seasonal adjustment not found' })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  async update(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Body() dto: UpdateSeasonalAdjustmentDto,
  ): Promise<GetSeasonalAdjustmentResponseDto> {
    this.logger.log(`Updating seasonal adjustment: ${id}`);

    if (!tenantId) {
      throw new HttpException('tenantId is required', HttpStatus.BAD_REQUEST);
    }

    const response = await firstValueFrom(
      this.pricingClient.send<UpdateSeasonalAdjustmentNatsResponse, UpdateSeasonalAdjustmentRequest>('pricing.seasonal-adjustments.update', { id, tenantId, dto }),
    );

    return handleNatsResponse(response, 'Failed to update seasonal adjustment', HttpStatus.BAD_REQUEST) as any;
  }

  /**
   * @endpoint DELETE /pricing/seasonal-adjustments/:id
   * @summary Delete seasonal adjustment configuration
   *
   * @swagger_request Path param: id; Query param: tenantId (required)
   * @swagger_response { message: string } (200, 404)
   *
   * @function_input id: string (from @Param), tenantId: string (from @Query)
   * @function_output Promise<{ message: string }>
   *
   * @nats_pattern pricing.seasonal-adjustments.delete
   * @nats_request { id, tenantId }
   * @nats_response NatsResponse<void>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Deletes seasonal adjustment configuration; returns success message
   */
  @Delete(':id')
  @ApiOperation({ summary: 'Delete seasonal adjustment' })
  @ApiParam({ name: 'id', description: 'Seasonal adjustment ID' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiResponse({
    status: 200,
    description: 'Seasonal adjustment deleted successfully',
    schema: {
      example: {
        message: 'Seasonal adjustment deleted successfully',
      },
    },
  })
  @ApiResponse({ status: 404, description: 'Seasonal adjustment not found' })
  async delete(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
  ): Promise<{ message: string }> {
    this.logger.log(`Deleting seasonal adjustment: ${id}`);

    if (!tenantId) {
      throw new HttpException('tenantId is required', HttpStatus.BAD_REQUEST);
    }

    const response = await firstValueFrom(
      this.pricingClient.send<DeleteSeasonalAdjustmentNatsResponse, DeleteSeasonalAdjustmentRequest>('pricing.seasonal-adjustments.delete', { id, tenantId }),
    );

    handleNatsResponse(response, 'Failed to delete seasonal adjustment', HttpStatus.NOT_FOUND);

    return { message: 'Seasonal adjustment deleted successfully' };
  }
}
