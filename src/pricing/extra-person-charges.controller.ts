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
// Import contract classes directly for Swagger (needs direct import, not re-export)
import {
  CreateExtraPersonChargeRequest,
  CreateExtraPersonChargeResponse,
  UpdateExtraPersonChargeRequest,
  UpdateExtraPersonChargeResponse,
  ExtraPersonChargeResponse,
  FindAllExtraPersonChargesRequest,
  FindAllExtraPersonChargesResponse,
  FindExtraPersonChargeByIdRequest,
  FindExtraPersonChargeByIdResponse,
  DeleteExtraPersonChargeRequest,
  DeleteExtraPersonChargeResponse,
} from '@hotel/contracts/pricing';

@ApiTags('Pricing - Extra Person Charges')
@Controller('pricing/extra-person-charges')
@UseGuards(JwtAuthGuard, CasbinGuard)
export class ExtraPersonChargesController {
  private readonly logger = new (require('@nestjs/common').Logger)(ExtraPersonChargesController.name);

  constructor(private readonly pricingService: PricingService) {}

  /**
   * @endpoint GET /pricing/extra-person-charges
   * @summary Get all extra person charges for a hotel
   * @deep_verify yes
   *
   * @swagger_request Query params: tenantId (required), hotelId (required)
   * @swagger_response FindAllExtraPersonChargesResponse (200, 400)
   *
   * @function_input tenantId: string, hotelId: string (from @Query)
   * @function_output Promise<FindAllExtraPersonChargesResponse>
   *
   * @nats_pattern pricing.extra-person-charges.findAll
   * @nats_request FindAllExtraPersonChargesRequest { tenantId, hotelId }
   * @nats_response FindAllExtraPersonChargesNatsResponse (NatsResponse<FindAllExtraPersonChargesResponse>)
   *
   * @contract_match YES
   * @verified_date 2026-02-12
   * @last_fixed 2026-02-12
   * @contract_centralization Contracts centralized in @hotel/contracts; FindAllExtraPersonChargesRequest/Response classes with @ApiProperty
   * @notes Returns extra person charges for hotel; includes standard/max occupancy, adult/child charges, currency
   */
  @Get()
  @ApiOperation({ summary: 'Get all extra person charges for a hotel' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: true, description: 'Hotel ID' })
  @ApiResponse({
    status: 200,
    description: 'Extra person charges retrieved successfully',
    type: FindAllExtraPersonChargesResponse,
    schema: {
      example: {
        data: [
          {
            id: '550e8400-e29b-41d4-a716-446655440099',
            tenantId: '550e8400-e29b-41d4-a716-446655440000',
            hotelId: '550e8400-e29b-41d4-a716-446655440002',
            roomTypeId: '550e8400-e29b-41d4-a716-446655440001',
            standardOccupancy: 2,
            maxOccupancy: 4,
            extraAdultCharge: 200000,
            extraChildCharge: 100000,
            childMaxAge: 12,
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
  ): Promise<FindAllExtraPersonChargesResponse> {
    this.logger.log(`Getting extra person charges for hotel: ${hotelId}`);

    if (!tenantId || !hotelId) {
      throw new HttpException('tenantId and hotelId are required', HttpStatus.BAD_REQUEST);
    }

    const response = await this.pricingService.getExtraPersonCharges(tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to get extra person charges', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /pricing/extra-person-charges/:id
   * @summary Get extra person charge by ID
   * @deep_verify yes
   *
   * @swagger_request Path param: id; Query param: tenantId (required)
   * @swagger_response ExtraPersonChargeResponse (200, 404)
   *
   * @function_input id: string (from @Param), tenantId: string (from @Query)
   * @function_output Promise<ExtraPersonChargeResponse>
   *
   * @nats_pattern pricing.extra-person-charges.findById
   * @nats_request FindExtraPersonChargeByIdRequest { tenantId, id }
   * @nats_response FindExtraPersonChargeByIdNatsResponse (NatsResponse<FindExtraPersonChargeByIdResponse>)
   *
   * @contract_match YES
   * @verified_date 2026-02-12
   * @contract_centralization Contracts centralized in @hotel/contracts; FindExtraPersonChargeByIdRequest class with @ApiProperty
   * @notes Retrieves single extra person charge configuration by ID
   */
  @Get(':id')
  @ApiOperation({ summary: 'Get extra person charge by ID' })
  @ApiParam({ name: 'id', description: 'Extra person charge ID' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiResponse({
    status: 200,
    description: 'Extra person charge retrieved successfully',
    type: ExtraPersonChargeResponse,
  })
  @ApiResponse({ status: 404, description: 'Extra person charge not found' })
  async findById(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
  ): Promise<ExtraPersonChargeResponse> {
    this.logger.log(`Getting extra person charge: ${id}`);

    if (!tenantId) {
      throw new HttpException('tenantId is required', HttpStatus.BAD_REQUEST);
    }

    const response = await this.pricingService.getExtraPersonChargeById(tenantId, id);
    const result = handleNatsResponse<FindExtraPersonChargeByIdResponse>(response, 'Failed to get extra person charge', HttpStatus.NOT_FOUND);
    return result.data; // Extract charge from { data } wrapper
  }

  /**
   * @endpoint POST /pricing/extra-person-charges
   * @summary Create extra person charge configuration
   * @deep_verify yes
   *
   * @swagger_request CreateExtraPersonChargeRequest (with @ApiBody decorator)
   * @swagger_response ExtraPersonChargeResponse (201, 400)
   *
   * @function_input dto: CreateExtraPersonChargeRequest (from @Body)
   * @function_output Promise<ExtraPersonChargeResponse>
   *
   * @nats_pattern pricing.extra-person-charges.create
   * @nats_request CreateExtraPersonChargeRequest { tenantId, hotelId, roomTypeId, standardOccupancy, maxOccupancy, extraAdultCharge, extraChildCharge?, childMaxAge?, currency?, isActive? }
   * @nats_response CreateExtraPersonChargeNatsResponse (NatsResponse<CreateExtraPersonChargeResponse>)
   *
   * @contract_match YES
   * @verified_date 2026-02-12
   * @last_fixed 2026-02-12
   * @contract_centralization Contracts centralized in @hotel/contracts; CreateExtraPersonChargeRequest/Response classes with @ApiProperty; @ApiBody decorator added
   * @notes Creates extra person charge config for room type; includes occupancy limits, adult/child charges, currency
   */
  @Post()
  @ApiOperation({ summary: 'Create extra person charge configuration' })
  @ApiBody({ type: CreateExtraPersonChargeRequest, description: 'Extra person charge configuration data' })
  @ApiResponse({
    status: 201,
    description: 'Extra person charge created successfully',
    type: ExtraPersonChargeResponse,
    schema: {
      example: {
        id: '550e8400-e29b-41d4-a716-446655440099',
        tenantId: '550e8400-e29b-41d4-a716-446655440000',
        hotelId: '550e8400-e29b-41d4-a716-446655440002',
        roomTypeId: '550e8400-e29b-41d4-a716-446655440001',
        standardOccupancy: 2,
        maxOccupancy: 4,
        extraAdultCharge: 200000,
        extraChildCharge: 100000,
        childMaxAge: 12,
        currency: 'VND',
        isActive: true,
        createdAt: '2025-01-01T00:00:00.000Z',
        updatedAt: '2025-01-01T00:00:00.000Z',
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Invalid input data or validation failed' })
  async create(@Body() dto: CreateExtraPersonChargeRequest): Promise<ExtraPersonChargeResponse> {
    this.logger.log(`Creating extra person charge for room type ${dto.roomTypeId}`);

    const response = await this.pricingService.createExtraPersonCharge(dto);
    const result = handleNatsResponse<CreateExtraPersonChargeResponse>(response, 'Failed to create extra person charge', HttpStatus.BAD_REQUEST);
    return result.data; // Extract charge from { data, message } wrapper
  }

  /**
   * @endpoint PUT /pricing/extra-person-charges/:id
   * @summary Update extra person charge configuration
   * @deep_verify yes
   *
   * @swagger_request Path param: id; Query param: tenantId (required); Body: UpdateExtraPersonChargeRequest (with @ApiBody decorator)
   * @swagger_response ExtraPersonChargeResponse (200, 400, 404)
   *
   * @function_input id: string (from @Param), tenantId: string (from @Query), dto: partial UpdateExtraPersonChargeRequest (from @Body)
   * @function_output Promise<ExtraPersonChargeResponse>
   *
   * @nats_pattern pricing.extra-person-charges.update
   * @nats_request UpdateExtraPersonChargeRequest { id, tenantId, standardOccupancy?, maxOccupancy?, extraAdultCharge?, extraChildCharge?, childMaxAge?, currency?, isActive? }
   * @nats_response UpdateExtraPersonChargeNatsResponse (NatsResponse<UpdateExtraPersonChargeResponse>)
   *
   * @contract_match YES
   * @verified_date 2026-02-12
   * @last_fixed 2026-02-12
   * @contract_centralization Contracts centralized in @hotel/contracts; UpdateExtraPersonChargeRequest class with @ApiProperty; @ApiBody decorator added
   * @notes Updates extra person charge configuration; partial update supported
   */
  @Put(':id')
  @ApiOperation({ summary: 'Update extra person charge configuration' })
  @ApiParam({ name: 'id', description: 'Extra person charge ID' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiBody({ type: UpdateExtraPersonChargeRequest, description: 'Extra person charge update data (partial)' })
  @ApiResponse({
    status: 200,
    description: 'Extra person charge updated successfully',
    type: ExtraPersonChargeResponse,
  })
  @ApiResponse({ status: 404, description: 'Extra person charge not found' })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  async update(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Body() dto: Omit<UpdateExtraPersonChargeRequest, 'id' | 'tenantId'>,
  ): Promise<ExtraPersonChargeResponse> {
    this.logger.log(`Updating extra person charge: ${id}`);

    if (!tenantId) {
      throw new HttpException('tenantId is required', HttpStatus.BAD_REQUEST);
    }

    const response = await this.pricingService.updateExtraPersonCharge(tenantId, id, dto);
    const result = handleNatsResponse<UpdateExtraPersonChargeResponse>(response, 'Failed to update extra person charge', HttpStatus.BAD_REQUEST);
    return result.data; // Extract charge from { data, message } wrapper
  }

  /**
   * @endpoint DELETE /pricing/extra-person-charges/:id
   * @summary Delete extra person charge configuration
   * @deep_verify yes
   *
   * @swagger_request Path param: id; Query param: tenantId (required)
   * @swagger_response { message: string } (200, 404)
   *
   * @function_input id: string (from @Param), tenantId: string (from @Query)
   * @function_output Promise<{ message: string }>
   *
   * @nats_pattern pricing.extra-person-charges.delete
   * @nats_request DeleteExtraPersonChargeRequest { tenantId, id }
   * @nats_response DeleteExtraPersonChargeNatsResponse (NatsResponse<DeleteExtraPersonChargeResponse>)
   *
   * @contract_match YES
   * @verified_date 2026-02-12
   * @contract_centralization Contracts centralized in @hotel/contracts; DeleteExtraPersonChargeRequest class with @ApiProperty
   * @notes Deletes extra person charge configuration; returns success message
   */
  @Delete(':id')
  @ApiOperation({ summary: 'Delete extra person charge configuration' })
  @ApiParam({ name: 'id', description: 'Extra person charge ID' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiResponse({
    status: 200,
    description: 'Extra person charge deleted successfully',
    schema: {
      example: {
        message: 'Extra person charge deleted successfully',
      },
    },
  })
  @ApiResponse({ status: 404, description: 'Extra person charge not found' })
  async delete(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
  ): Promise<{ message: string }> {
    this.logger.log(`Deleting extra person charge: ${id}`);

    if (!tenantId) {
      throw new HttpException('tenantId is required', HttpStatus.BAD_REQUEST);
    }

    const response = await this.pricingService.deleteExtraPersonCharge(tenantId, id);
    handleNatsResponse(response, 'Failed to delete extra person charge', HttpStatus.NOT_FOUND);

    return { message: 'Extra person charge deleted successfully' };
  }
}
