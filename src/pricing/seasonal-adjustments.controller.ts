import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  Req,
  UseGuards,
  HttpStatus,
  HttpException,
  Inject
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiParam, ApiBody } from '@nestjs/swagger';
import { firstValueFrom } from 'rxjs';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard as CasbinGuard } from '../casbin/guards/casbin-authorization.guard';
import { handleNatsResponse } from '../common/utils/nats-response.util';

// Import contract classes directly for Swagger metadata (NestJS requirement)
import {
  FindAllSeasonalAdjustmentsRequest,
  FindAllSeasonalAdjustmentsResponse,
  FindAllSeasonalAdjustmentsNatsResponse,
  FindSeasonalAdjustmentByIdRequest,
  FindSeasonalAdjustmentByIdResponse,
  FindSeasonalAdjustmentByIdNatsResponse,
  CreateSeasonalAdjustmentRequest,
  CreateSeasonalAdjustmentResponse,
  CreateSeasonalAdjustmentNatsResponse,
  UpdateSeasonalAdjustmentDto,
  UpdateSeasonalAdjustmentRequest,
  UpdateSeasonalAdjustmentResponse,
  UpdateSeasonalAdjustmentNatsResponse,
  DeleteSeasonalAdjustmentRequest,
  DeleteSeasonalAdjustmentResponse,
  DeleteSeasonalAdjustmentNatsResponse,
} from '@hotel/contracts/pricing/nats';

// Import REST DTOs (these omit tenantId/hotelId which come from JWT)
import {
  CreateSeasonalAdjustmentDto,
} from './dto';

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
  /**
   * @deep_verify ✅
   * @contract_match YES - uses contracts
   * @nats_pattern pricing.seasonal-adjustments.findAll
   */
  @Get()
  @ApiOperation({ summary: 'Get all seasonal adjustments for a hotel' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: true, description: 'Hotel ID' })
  @ApiQuery({ name: 'roomTypeId', required: false, description: 'Optional: Filter by room type ID' })
  @ApiResponse({
    status: 200,
    description: 'Seasonal adjustments retrieved successfully',
    type: FindAllSeasonalAdjustmentsResponse,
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
  ): Promise<FindAllSeasonalAdjustmentsResponse> {
    this.logger.log(`Getting seasonal adjustments for hotel: ${hotelId}, roomType: ${roomTypeId || 'all'}`);

    if (!tenantId || !hotelId) {
      throw new HttpException('tenantId and hotelId are required', HttpStatus.BAD_REQUEST);
    }

    const response = await firstValueFrom(
      this.pricingClient.send<FindAllSeasonalAdjustmentsNatsResponse, FindAllSeasonalAdjustmentsRequest>('pricing.seasonal-adjustments.findAll', { tenantId, hotelId, roomTypeId }),
    );

    return handleNatsResponse(response, 'Failed to get seasonal adjustments', HttpStatus.INTERNAL_SERVER_ERROR) as FindAllSeasonalAdjustmentsResponse;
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
  /**
   * @deep_verify ✅
   * @contract_match YES - uses contracts
   * @nats_pattern pricing.seasonal-adjustments.create
   */
  @Post()
  @ApiOperation({ summary: 'Create a new seasonal adjustment' })
  @ApiBody({ type: CreateSeasonalAdjustmentDto, description: 'Seasonal adjustment creation data' })
  @ApiResponse({
    status: 201,
    description: 'Seasonal adjustment created successfully',
    type: CreateSeasonalAdjustmentResponse,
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
        message: 'Seasonal adjustment created successfully',
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Invalid input data or validation failed' })
  async create(@Body() dto: CreateSeasonalAdjustmentDto, @Req() req: any): Promise<CreateSeasonalAdjustmentResponse> {
    this.logger.log(`Creating seasonal adjustment: ${dto.seasonName}`);

    // Map REST DTO to NATS request: hotelId from body (CHAIN_OWNER via hotel selector) or JWT
    const natsRequest: CreateSeasonalAdjustmentRequest = {
      ...dto,
      tenantId: req.user.tenantId,
      hotelId: req.user.hotelId || dto.hotelId,
    };

    const response = await firstValueFrom(
      this.pricingClient.send<CreateSeasonalAdjustmentNatsResponse, CreateSeasonalAdjustmentRequest>('pricing.seasonal-adjustments.create', natsRequest),
    );

    return handleNatsResponse(response, 'Failed to create seasonal adjustment', HttpStatus.BAD_REQUEST) as CreateSeasonalAdjustmentResponse;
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
  /**
   * @deep_verify ✅
   * @contract_match YES - uses contracts
   * @nats_pattern pricing.seasonal-adjustments.findById
   */
  @Get(':id')
  @ApiOperation({ summary: 'Get seasonal adjustment by ID' })
  @ApiParam({ name: 'id', description: 'Seasonal adjustment ID' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiResponse({
    status: 200,
    description: 'Seasonal adjustment retrieved successfully',
    type: FindSeasonalAdjustmentByIdResponse,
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
  ): Promise<FindSeasonalAdjustmentByIdResponse> {
    this.logger.log(`Getting seasonal adjustment: ${id}`);

    if (!tenantId) {
      throw new HttpException('tenantId is required', HttpStatus.BAD_REQUEST);
    }

    const response = await firstValueFrom(
      this.pricingClient.send<FindSeasonalAdjustmentByIdNatsResponse, FindSeasonalAdjustmentByIdRequest>('pricing.seasonal-adjustments.findById', { id, tenantId }),
    );

    return handleNatsResponse(response, 'Failed to get seasonal adjustment', HttpStatus.NOT_FOUND) as FindSeasonalAdjustmentByIdResponse;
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
  /**
   * @deep_verify ✅
   * @contract_match YES - uses contracts (wraps flat DTO into nested structure for NATS)
   * @nats_pattern pricing.seasonal-adjustments.update
   */
  @Put(':id')
  @ApiOperation({ summary: 'Update a seasonal adjustment' })
  @ApiParam({ name: 'id', description: 'Seasonal adjustment ID' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiBody({ type: UpdateSeasonalAdjustmentDto, description: 'Seasonal adjustment update data' })
  @ApiResponse({
    status: 200,
    description: 'Seasonal adjustment updated successfully',
    type: UpdateSeasonalAdjustmentResponse,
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
        message: 'Seasonal adjustment updated successfully',
      },
    },
  })
  @ApiResponse({ status: 404, description: 'Seasonal adjustment not found' })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  async update(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Body() dto: UpdateSeasonalAdjustmentDto,
  ): Promise<UpdateSeasonalAdjustmentResponse> {
    this.logger.log(`Updating seasonal adjustment: ${id}`);

    if (!tenantId) {
      throw new HttpException('tenantId is required', HttpStatus.BAD_REQUEST);
    }

    // Wrap flat DTO into nested structure for NATS message
    const natsRequest: UpdateSeasonalAdjustmentRequest = { id, tenantId, dto };

    const response = await firstValueFrom(
      this.pricingClient.send<UpdateSeasonalAdjustmentNatsResponse, UpdateSeasonalAdjustmentRequest>('pricing.seasonal-adjustments.update', natsRequest),
    );

    return handleNatsResponse(response, 'Failed to update seasonal adjustment', HttpStatus.BAD_REQUEST) as UpdateSeasonalAdjustmentResponse;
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
  /**
   * @deep_verify ✅
   * @contract_match YES - uses contracts
   * @nats_pattern pricing.seasonal-adjustments.delete
   */
  @Delete(':id')
  @ApiOperation({ summary: 'Delete seasonal adjustment' })
  @ApiParam({ name: 'id', description: 'Seasonal adjustment ID' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiResponse({
    status: 200,
    description: 'Seasonal adjustment deleted successfully',
    type: DeleteSeasonalAdjustmentResponse,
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
  ): Promise<DeleteSeasonalAdjustmentResponse> {
    this.logger.log(`Deleting seasonal adjustment: ${id}`);

    if (!tenantId) {
      throw new HttpException('tenantId is required', HttpStatus.BAD_REQUEST);
    }

    const response = await firstValueFrom(
      this.pricingClient.send<DeleteSeasonalAdjustmentNatsResponse, DeleteSeasonalAdjustmentRequest>('pricing.seasonal-adjustments.delete', { id, tenantId }),
    );

    return handleNatsResponse(response, 'Failed to delete seasonal adjustment', HttpStatus.NOT_FOUND) as DeleteSeasonalAdjustmentResponse;
  }
}
