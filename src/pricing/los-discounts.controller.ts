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

// Import contracts directly for Swagger metadata (re-exports lose @ApiProperty)
import {
  CreateLosDiscountRequest,
  UpdateLosDiscountRequest,
  FindAllLosDiscountsResponse,
  FindLosDiscountByIdResponse,
  CreateLosDiscountResponse,
  UpdateLosDiscountResponse,
  DeleteLosDiscountResponse,
} from '@hotel/contracts/pricing/nats';

// Import DTO aliases for backward compatibility
import {
  CreateLosDiscountRequest as CreateLosDiscountDto,
  UpdateLosDiscountRequest as UpdateLosDiscountDto,
} from '@hotel/contracts/pricing';

@ApiTags('Pricing - LOS Discounts')
@Controller('pricing/los-discounts')
@UseGuards(JwtAuthGuard, CasbinGuard)
export class LosDiscountsController {
  private readonly logger = new (require('@nestjs/common').Logger)(LosDiscountsController.name);

  constructor(private readonly pricingService: PricingService) {}

  /**
   * @endpoint GET /pricing/los-discounts
   * @summary Get all LOS (Length of Stay) discounts for a hotel
   *
   * @swagger_request Query params: tenantId (required), hotelId (required), roomTypeId?
   * @swagger_response FindAllLosDiscountsResponse (200, 400)
   *
   * @function_input tenantId: string, hotelId: string, roomTypeId?: string (from @Query)
   * @function_output Promise<FindAllLosDiscountsResponse>
   *
   * @nats_pattern pricing.los-discounts.findAll
   * @nats_request FindAllLosDiscountsRequest { tenantId, hotelId, roomTypeId? }
   * @nats_response FindAllLosDiscountsNatsResponse
   *
   * @deep_verify YES
   * @contract_match YES - All fields verified in NATS handler real code
   * @verified_date 2026-02-12
   * @notes Returns LOS discounts; optional room type filtering; includes min/max nights, discount type/value, validity period
   */
  @Get()
  @ApiOperation({ summary: 'Get all LOS (Length of Stay) discounts for a hotel' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: true, description: 'Hotel ID' })
  @ApiQuery({ name: 'roomTypeId', required: false, description: 'Optional: Filter by room type ID' })
  @ApiResponse({
    status: 200,
    description: 'LOS discounts retrieved successfully',
    type: FindAllLosDiscountsResponse,
    schema: {
      example: {
        data: [
          {
            id: '550e8400-e29b-41d4-a716-446655440097',
            tenantId: '550e8400-e29b-41d4-a716-446655440000',
            hotelId: '550e8400-e29b-41d4-a716-446655440002',
            roomTypeId: '550e8400-e29b-41d4-a716-446655440001',
            minNights: 3,
            maxNights: 7,
            discountType: 'PERCENTAGE',
            discountValue: 10,
            description: 'Stay 3+ nights, get 10% off',
            currency: 'VND',
            validFrom: '2025-01-01',
            validTo: '2025-12-31',
            isActive: true,
            createdAt: '2025-01-01T00:00:00.000Z',
            updatedAt: '2025-01-01T00:00:00.000Z',
          },
          {
            id: '550e8400-e29b-41d4-a716-446655440096',
            tenantId: '550e8400-e29b-41d4-a716-446655440000',
            hotelId: '550e8400-e29b-41d4-a716-446655440002',
            roomTypeId: null,
            minNights: 7,
            maxNights: null,
            discountType: 'PERCENTAGE',
            discountValue: 15,
            description: 'Stay 7+ nights, get 15% off (hotel-wide)',
            currency: 'VND',
            validFrom: null,
            validTo: null,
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
  ): Promise<FindAllLosDiscountsResponse> {
    this.logger.log(`Getting LOS discounts for hotel: ${hotelId}, roomType: ${roomTypeId || 'all'}`);

    if (!tenantId || !hotelId) {
      throw new HttpException('tenantId and hotelId are required', HttpStatus.BAD_REQUEST);
    }

    const response = await this.pricingService.getLosDiscounts(tenantId, hotelId, roomTypeId);
    return handleNatsResponse(response, 'Failed to get LOS discounts', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /pricing/los-discounts/:id
   * @summary Get LOS discount by ID
   *
   * @swagger_request Path param: id; Query param: tenantId (required)
   * @swagger_response FindLosDiscountByIdResponse (200, 404)
   *
   * @function_input id: string (from @Param), tenantId: string (from @Query)
   * @function_output Promise<FindLosDiscountByIdResponse>
   *
   * @nats_pattern pricing.los-discounts.findById
   * @nats_request FindLosDiscountByIdRequest { tenantId, id }
   * @nats_response FindLosDiscountByIdNatsResponse
   *
   * @deep_verify YES
   * @contract_match YES - All fields verified in NATS handler real code
   * @verified_date 2026-02-12
   * @notes Retrieves single LOS discount configuration by ID
   */
  @Get(':id')
  @ApiOperation({ summary: 'Get LOS discount by ID' })
  @ApiParam({ name: 'id', description: 'LOS discount ID' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiResponse({
    status: 200,
    description: 'LOS discount retrieved successfully',
    type: FindLosDiscountByIdResponse,
    schema: {
      example: {
        data: {
          id: '550e8400-e29b-41d4-a716-446655440097',
          tenantId: '550e8400-e29b-41d4-a716-446655440000',
          hotelId: '550e8400-e29b-41d4-a716-446655440002',
          roomTypeId: '550e8400-e29b-41d4-a716-446655440001',
          minNights: 3,
          maxNights: 7,
          discountType: 'PERCENTAGE',
          discountValue: 10,
          description: 'Stay 3+ nights, get 10% off',
          currency: 'VND',
          validFrom: '2025-01-01',
          validTo: '2025-12-31',
          isActive: true,
          createdAt: '2025-01-01T00:00:00.000Z',
          updatedAt: '2025-01-01T00:00:00.000Z',
        },
      },
    },
  })
  @ApiResponse({ status: 404, description: 'LOS discount not found' })
  async findById(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
  ): Promise<FindLosDiscountByIdResponse> {
    this.logger.log(`Getting LOS discount: ${id}`);

    if (!tenantId) {
      throw new HttpException('tenantId is required', HttpStatus.BAD_REQUEST);
    }

    const response = await this.pricingService.getLosDiscountById(tenantId, id);
    return handleNatsResponse(response, 'Failed to get LOS discount', HttpStatus.NOT_FOUND);
  }

  /**
   * @endpoint POST /pricing/los-discounts
   * @summary Create LOS discount configuration
   *
   * @swagger_request CreateLosDiscountRequest (@ApiBody)
   * @swagger_response CreateLosDiscountResponse (201, 400)
   *
   * @function_input dto: CreateLosDiscountRequest (from @Body)
   * @function_output Promise<CreateLosDiscountResponse>
   *
   * @nats_pattern pricing.los-discounts.create
   * @nats_request CreateLosDiscountRequest
   * @nats_response CreateLosDiscountNatsResponse
   *
   * @deep_verify YES
   * @contract_match YES - All fields verified in NATS handler real code
   * @verified_date 2026-02-12
   * @notes Creates LOS discount config; includes min/max nights, discount type (PERCENTAGE/FIXED), value, validity dates; returns data + message
   */
  @Post()
  @ApiOperation({ summary: 'Create LOS discount configuration' })
  @ApiBody({ type: CreateLosDiscountRequest, description: 'LOS discount creation data' })
  @ApiResponse({
    status: 201,
    description: 'LOS discount created successfully',
    type: CreateLosDiscountResponse,
    schema: {
      example: {
        data: {
          id: '550e8400-e29b-41d4-a716-446655440097',
          tenantId: '550e8400-e29b-41d4-a716-446655440000',
          hotelId: '550e8400-e29b-41d4-a716-446655440002',
          roomTypeId: '550e8400-e29b-41d4-a716-446655440001',
          minNights: 3,
          maxNights: 7,
          discountType: 'PERCENTAGE',
          discountValue: 10,
          description: 'Stay 3+ nights, get 10% off',
          currency: 'VND',
          validFrom: '2025-01-01',
          validTo: '2025-12-31',
          isActive: true,
          createdAt: '2025-01-01T00:00:00.000Z',
          updatedAt: '2025-01-01T00:00:00.000Z',
        },
        message: 'LOS discount created successfully',
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Invalid input data or validation failed' })
  async create(@Body() dto: CreateLosDiscountDto): Promise<CreateLosDiscountResponse> {
    this.logger.log(`Creating LOS discount for ${dto.minNights} nights`);

    const response = await this.pricingService.createLosDiscount(dto);
    return handleNatsResponse(response, 'Failed to create LOS discount', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint PUT /pricing/los-discounts/:id
   * @summary Update LOS discount configuration
   *
   * @swagger_request Path param: id; Query param: tenantId (required); Body: UpdateLosDiscountRequest (@ApiBody)
   * @swagger_response UpdateLosDiscountResponse (200, 400, 404)
   *
   * @function_input id: string (from @Param), tenantId: string (from @Query), dto: UpdateLosDiscountRequest (from @Body)
   * @function_output Promise<UpdateLosDiscountResponse>
   *
   * @nats_pattern pricing.los-discounts.update
   * @nats_request UpdateLosDiscountRequest { tenantId, id, ...dto }
   * @nats_response UpdateLosDiscountNatsResponse
   *
   * @deep_verify YES
   * @contract_match YES - All fields verified in NATS handler real code
   * @verified_date 2026-02-12
   * @notes Updates LOS discount configuration; partial update supported; now includes currency field; returns data + message
   */
  @Put(':id')
  @ApiOperation({ summary: 'Update LOS discount configuration' })
  @ApiParam({ name: 'id', description: 'LOS discount ID' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiBody({ type: UpdateLosDiscountRequest, description: 'LOS discount update data' })
  @ApiResponse({
    status: 200,
    description: 'LOS discount updated successfully',
    type: UpdateLosDiscountResponse,
    schema: {
      example: {
        data: {
          id: '550e8400-e29b-41d4-a716-446655440097',
          tenantId: '550e8400-e29b-41d4-a716-446655440000',
          hotelId: '550e8400-e29b-41d4-a716-446655440002',
          roomTypeId: '550e8400-e29b-41d4-a716-446655440001',
          minNights: 3,
          maxNights: 7,
          discountType: 'PERCENTAGE',
          discountValue: 10,
          description: 'Stay 3+ nights, get 10% off',
          currency: 'VND',
          validFrom: '2025-01-01',
          validTo: '2025-12-31',
          isActive: true,
          createdAt: '2025-01-01T00:00:00.000Z',
          updatedAt: '2025-01-01T00:00:00.000Z',
        },
        message: 'LOS discount updated successfully',
      },
    },
  })
  @ApiResponse({ status: 404, description: 'LOS discount not found' })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  async update(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Body() dto: UpdateLosDiscountDto,
  ): Promise<UpdateLosDiscountResponse> {
    this.logger.log(`Updating LOS discount: ${id}`);

    if (!tenantId) {
      throw new HttpException('tenantId is required', HttpStatus.BAD_REQUEST);
    }

    const response = await this.pricingService.updateLosDiscount(tenantId, id, dto);
    return handleNatsResponse(response, 'Failed to update LOS discount', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint DELETE /pricing/los-discounts/:id
   * @summary Delete LOS discount configuration
   *
   * @swagger_request Path param: id; Query param: tenantId (required)
   * @swagger_response DeleteLosDiscountResponse (200, 404)
   *
   * @function_input id: string (from @Param), tenantId: string (from @Query)
   * @function_output Promise<DeleteLosDiscountResponse>
   *
   * @nats_pattern pricing.los-discounts.delete
   * @nats_request DeleteLosDiscountRequest { tenantId, id }
   * @nats_response DeleteLosDiscountNatsResponse
   *
   * @deep_verify YES
   * @contract_match YES - All fields verified in NATS handler real code
   * @verified_date 2026-02-12
   * @notes Deletes LOS discount configuration; returns success message
   */
  @Delete(':id')
  @ApiOperation({ summary: 'Delete LOS discount configuration' })
  @ApiParam({ name: 'id', description: 'LOS discount ID' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiResponse({
    status: 200,
    description: 'LOS discount deleted successfully',
    type: DeleteLosDiscountResponse,
    schema: {
      example: {
        message: 'LOS discount deleted successfully',
      },
    },
  })
  @ApiResponse({ status: 404, description: 'LOS discount not found' })
  async delete(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
  ): Promise<DeleteLosDiscountResponse> {
    this.logger.log(`Deleting LOS discount: ${id}`);

    if (!tenantId) {
      throw new HttpException('tenantId is required', HttpStatus.BAD_REQUEST);
    }

    const response = await this.pricingService.deleteLosDiscount(tenantId, id);
    return handleNatsResponse(response, 'Failed to delete LOS discount', HttpStatus.NOT_FOUND);
  }
}
