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
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiParam } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard as CasbinGuard } from '../casbin/guards/casbin-authorization.guard';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { PricingService } from './pricing.service';
import {
  CreateExtraPersonChargeDto,
  UpdateExtraPersonChargeDto,
  ExtraPersonChargeResponseDto,
  GetExtraPersonChargesResponseDto,
} from './dto/extra-person-charge.dto';

@ApiTags('Pricing - Extra Person Charges')
@Controller('pricing/extra-person-charges')
@UseGuards(JwtAuthGuard, CasbinGuard)
export class ExtraPersonChargesController {
  private readonly logger = new (require('@nestjs/common').Logger)(ExtraPersonChargesController.name);

  constructor(private readonly pricingService: PricingService) {}

  @Get()
  @ApiOperation({ summary: 'Get all extra person charges for a hotel' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: true, description: 'Hotel ID' })
  @ApiResponse({
    status: 200,
    description: 'Extra person charges retrieved successfully',
    type: GetExtraPersonChargesResponseDto,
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
  ): Promise<GetExtraPersonChargesResponseDto> {
    this.logger.log(`Getting extra person charges for hotel: ${hotelId}`);

    if (!tenantId || !hotelId) {
      throw new HttpException('tenantId and hotelId are required', HttpStatus.BAD_REQUEST);
    }

    const response = await this.pricingService.getExtraPersonCharges(tenantId, hotelId);
    return handleNatsResponse(response, 'Failed to get extra person charges', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get extra person charge by ID' })
  @ApiParam({ name: 'id', description: 'Extra person charge ID' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiResponse({
    status: 200,
    description: 'Extra person charge retrieved successfully',
    type: ExtraPersonChargeResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Extra person charge not found' })
  async findById(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
  ): Promise<ExtraPersonChargeResponseDto> {
    this.logger.log(`Getting extra person charge: ${id}`);

    if (!tenantId) {
      throw new HttpException('tenantId is required', HttpStatus.BAD_REQUEST);
    }

    const response = await this.pricingService.getExtraPersonChargeById(tenantId, id);
    return handleNatsResponse(response, 'Failed to get extra person charge', HttpStatus.NOT_FOUND);
  }

  @Post()
  @ApiOperation({ summary: 'Create extra person charge configuration' })
  @ApiResponse({
    status: 201,
    description: 'Extra person charge created successfully',
    type: ExtraPersonChargeResponseDto,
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
  async create(@Body() dto: CreateExtraPersonChargeDto): Promise<ExtraPersonChargeResponseDto> {
    this.logger.log(`Creating extra person charge for room type ${dto.roomTypeId}`);

    const response = await this.pricingService.createExtraPersonCharge(dto);
    return handleNatsResponse(response, 'Failed to create extra person charge', HttpStatus.BAD_REQUEST);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update extra person charge configuration' })
  @ApiParam({ name: 'id', description: 'Extra person charge ID' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiResponse({
    status: 200,
    description: 'Extra person charge updated successfully',
    type: ExtraPersonChargeResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Extra person charge not found' })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  async update(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Body() dto: UpdateExtraPersonChargeDto,
  ): Promise<ExtraPersonChargeResponseDto> {
    this.logger.log(`Updating extra person charge: ${id}`);

    if (!tenantId) {
      throw new HttpException('tenantId is required', HttpStatus.BAD_REQUEST);
    }

    const response = await this.pricingService.updateExtraPersonCharge(tenantId, id, dto);
    return handleNatsResponse(response, 'Failed to update extra person charge', HttpStatus.BAD_REQUEST);
  }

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
