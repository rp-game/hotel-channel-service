import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  Logger,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { PricingService } from './pricing.service';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import {
  CreateDateRateDto,
  BulkCreateDateRatesDto,
  UpdateDateRateDto,
  DateRateResponseDto,
  BulkCreateResponseDto,
} from './dto/date-specific-rate.dto';

@ApiTags('Date-Specific Rates')
@Controller('pricing/date-rates')
export class DateSpecificRatesController {
  private readonly logger = new Logger(DateSpecificRatesController.name);

  constructor(private readonly pricingService: PricingService) {}

  /**
   * @endpoint GET /pricing/date-rates
   * @summary Get all date-specific rates
   *
   * @swagger_request Query params: tenantId (required), hotelId (required), roomTypeId?
   * @swagger_response { data: DateRateResponseDto[] } (200)
   *
   * @function_input tenantId: string, hotelId: string, roomTypeId?: string (from @Query)
   * @function_output Promise<{ data: DateRateResponseDto[] }>
   *
   * @nats_pattern pricing.dateRate.findAll
   * @nats_request { tenantId, hotelId, roomTypeId? }
   * @nats_response NatsResponse<DateRate[]>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Returns date-specific rate overrides; optional room type filtering; includes special dates like holidays
   */
  @Get()
  @ApiOperation({
    summary: 'Get all date-specific rates',
    description: 'Retrieve all date-specific rates for a hotel, optionally filtered by room type',
  })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: true, description: 'Hotel ID' })
  @ApiQuery({ name: 'roomTypeId', required: false, description: 'Room Type ID (optional filter)' })
  @ApiResponse({
    status: 200,
    description: 'List of date-specific rates',
    type: [DateRateResponseDto],
    schema: {
      example: {
        data: [
          {
            id: '550e8400-e29b-41d4-a716-446655440099',
            tenantId: '550e8400-e29b-41d4-a716-446655440000',
            hotelId: '550e8400-e29b-41d4-a716-446655440002',
            roomTypeId: '550e8400-e29b-41d4-a716-446655440001',
            date: '2025-12-25',
            rate: 250,
            currency: 'USD',
            notes: 'Christmas Day',
            isActive: true,
            createdAt: '2025-10-05T10:30:00Z',
            updatedAt: '2025-10-05T10:30:00Z',
          },
        ],
      },
    },
  })
  async findAll(
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Query('roomTypeId') roomTypeId?: string,
  ): Promise<{ data: DateRateResponseDto[] }> {
    this.logger.log(`Getting date-specific rates for hotel ${hotelId}`);

    const response = await this.pricingService.getDateRates(tenantId, hotelId, roomTypeId);
    handleNatsResponse(response, 'Failed to get date-specific rates');

    return response.data;
  }

  /**
   * @endpoint GET /pricing/date-rates/calendar
   * @summary Get calendar view of date-specific rates
   *
   * @swagger_request Query params: tenantId (required), hotelId (required), roomTypeId (required), startDate (required), endDate (required)
   * @swagger_response Record<string, DateRateResponseDto> (200)
   *
   * @function_input tenantId: string, hotelId: string, roomTypeId: string, startDate: string, endDate: string (from @Query)
   * @function_output Promise<Record<string, DateRateResponseDto>>
   *
   * @nats_pattern pricing.dateRate.calendar
   * @nats_request { tenantId, hotelId, roomTypeId, startDate, endDate }
   * @nats_response NatsResponse<Record<string, DateRate>>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Returns calendar view with date-keyed rates (e.g., "2025-12-25": {...}); for date range rendering
   */
  @Get('calendar')
  @ApiOperation({
    summary: 'Get calendar view of date-specific rates',
    description: 'Retrieve date-specific rates for a date range as a calendar view (date-keyed object)',
  })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: true, description: 'Hotel ID' })
  @ApiQuery({ name: 'roomTypeId', required: true, description: 'Room Type ID' })
  @ApiQuery({ name: 'startDate', required: true, description: 'Start date (YYYY-MM-DD)', example: '2025-10-01' })
  @ApiQuery({ name: 'endDate', required: true, description: 'End date (YYYY-MM-DD)', example: '2025-10-31' })
  @ApiResponse({
    status: 200,
    description: 'Calendar view of date-specific rates',
    schema: {
      example: {
        '2025-12-25': {
          id: '550e8400-e29b-41d4-a716-446655440099',
          tenantId: '550e8400-e29b-41d4-a716-446655440000',
          hotelId: '550e8400-e29b-41d4-a716-446655440002',
          roomTypeId: '550e8400-e29b-41d4-a716-446655440001',
          date: '2025-12-25',
          rate: 250,
          currency: 'USD',
          notes: 'Christmas Day',
          isActive: true,
        },
        '2025-12-31': {
          id: '550e8400-e29b-41d4-a716-446655440100',
          tenantId: '550e8400-e29b-41d4-a716-446655440000',
          hotelId: '550e8400-e29b-41d4-a716-446655440002',
          roomTypeId: '550e8400-e29b-41d4-a716-446655440001',
          date: '2025-12-31',
          rate: 300,
          currency: 'USD',
          notes: "New Year's Eve",
          isActive: true,
        },
      },
    },
  })
  async getCalendar(
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Query('roomTypeId') roomTypeId: string,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
  ): Promise<Record<string, DateRateResponseDto>> {
    this.logger.log(`Getting calendar for room type ${roomTypeId} from ${startDate} to ${endDate}`);

    const response = await this.pricingService.getDateRatesCalendar(
      tenantId,
      hotelId,
      roomTypeId,
      startDate,
      endDate,
    );
    handleNatsResponse(response, 'Failed to get calendar view');

    return response.data;
  }

  /**
   * @endpoint GET /pricing/date-rates/:id
   * @summary Get date-specific rate by ID
   *
   * @swagger_request Path param: id; Query param: tenantId (required)
   * @swagger_response DateRateResponseDto (200, 404)
   *
   * @function_input id: string (from @Param), tenantId: string (from @Query)
   * @function_output Promise<DateRateResponseDto>
   *
   * @nats_pattern pricing.dateRate.getById
   * @nats_request { tenantId, id }
   * @nats_response NatsResponse<DateRate>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Retrieves single date-specific rate by ID
   */
  @Get(':id')
  @ApiOperation({
    summary: 'Get date-specific rate by ID',
    description: 'Retrieve a specific date-specific rate by its ID',
  })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiResponse({
    status: 200,
    description: 'Date-specific rate details',
    type: DateRateResponseDto,
    schema: {
      example: {
        id: '550e8400-e29b-41d4-a716-446655440099',
        tenantId: '550e8400-e29b-41d4-a716-446655440000',
        hotelId: '550e8400-e29b-41d4-a716-446655440002',
        roomTypeId: '550e8400-e29b-41d4-a716-446655440001',
        date: '2025-12-25',
        rate: 250,
        currency: 'USD',
        notes: 'Christmas Day',
        isActive: true,
        createdAt: '2025-10-05T10:30:00Z',
        updatedAt: '2025-10-05T10:30:00Z',
      },
    },
  })
  @ApiResponse({ status: 404, description: 'Date-specific rate not found' })
  async findById(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
  ): Promise<DateRateResponseDto> {
    this.logger.log(`Getting date-specific rate ${id}`);

    const response = await this.pricingService.getDateRateById(tenantId, id);
    handleNatsResponse(response, 'Failed to get date-specific rate', HttpStatus.NOT_FOUND);

    return response.data;
  }

  /**
   * @endpoint POST /pricing/date-rates
   * @summary Create date-specific rate
   *
   * @swagger_request CreateDateRateDto
   * @swagger_response DateRateResponseDto (201, 409)
   *
   * @function_input createDto: CreateDateRateDto (from @Body)
   * @function_output Promise<DateRateResponseDto>
   *
   * @nats_pattern pricing.dateRate.create
   * @nats_request CreateDateRateDto
   * @nats_response NatsResponse<DateRate>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Creates date-specific rate override; returns 409 if rate already exists for date; includes rate, currency, notes
   */
  @Post()
  @ApiOperation({
    summary: 'Create date-specific rate',
    description: 'Create a new date-specific rate for a room type on a specific date',
  })
  @ApiResponse({
    status: 201,
    description: 'Date-specific rate created successfully',
    type: DateRateResponseDto,
    schema: {
      example: {
        id: '550e8400-e29b-41d4-a716-446655440099',
        tenantId: '550e8400-e29b-41d4-a716-446655440000',
        hotelId: '550e8400-e29b-41d4-a716-446655440002',
        roomTypeId: '550e8400-e29b-41d4-a716-446655440001',
        date: '2025-12-25',
        rate: 250,
        currency: 'USD',
        notes: 'Christmas Day',
        isActive: true,
        createdAt: '2025-10-05T10:30:00Z',
        updatedAt: '2025-10-05T10:30:00Z',
      },
    },
  })
  @ApiResponse({ status: 409, description: 'Rate already exists for this date' })
  async create(@Body() createDto: CreateDateRateDto): Promise<DateRateResponseDto> {
    this.logger.log(`Creating date-specific rate for ${createDto.date}`);

    const response = await this.pricingService.createDateRate(createDto);
    handleNatsResponse(response, 'Failed to create date-specific rate', HttpStatus.CONFLICT);

    return response.data;
  }

  /**
   * @endpoint POST /pricing/date-rates/bulk
   * @summary Bulk create date-specific rates
   *
   * @swagger_request BulkCreateDateRatesDto
   * @swagger_response BulkCreateResponseDto (201)
   *
   * @function_input bulkCreateDto: BulkCreateDateRatesDto (from @Body)
   * @function_output Promise<BulkCreateResponseDto>
   *
   * @nats_pattern pricing.dateRate.bulkCreate
   * @nats_request BulkCreateDateRatesDto
   * @nats_response NatsResponse<BulkCreateResponse>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Bulk creates multiple date rates; skips duplicates; returns count and created dates
   */
  @Post('bulk')
  @ApiOperation({
    summary: 'Bulk create date-specific rates',
    description: 'Create multiple date-specific rates at once. Skips duplicates.',
  })
  @ApiResponse({
    status: 201,
    description: 'Bulk create result',
    type: BulkCreateResponseDto,
    schema: {
      example: {
        created: 3,
        dates: ['2025-12-24', '2025-12-25', '2025-12-31'],
      },
    },
  })
  async bulkCreate(@Body() bulkCreateDto: BulkCreateDateRatesDto): Promise<BulkCreateResponseDto> {
    this.logger.log(`Bulk creating ${bulkCreateDto.rates.length} date-specific rates`);

    const response = await this.pricingService.bulkCreateDateRates(bulkCreateDto);
    handleNatsResponse(response, 'Failed to bulk create date-specific rates');

    return response.data;
  }

  /**
   * @endpoint PUT /pricing/date-rates/:id
   * @summary Update date-specific rate
   *
   * @swagger_request Path param: id; Query param: tenantId (required); Body: UpdateDateRateDto
   * @swagger_response DateRateResponseDto (200, 404)
   *
   * @function_input id: string (from @Param), tenantId: string (from @Query), updateDto: UpdateDateRateDto (from @Body)
   * @function_output Promise<DateRateResponseDto>
   *
   * @nats_pattern pricing.dateRate.update
   * @nats_request { tenantId, id, ...updateDto }
   * @nats_response NatsResponse<DateRate>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Updates date-specific rate; partial update supported
   */
  @Put(':id')
  @ApiOperation({
    summary: 'Update date-specific rate',
    description: 'Update an existing date-specific rate',
  })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiResponse({
    status: 200,
    description: 'Date-specific rate updated successfully',
    type: DateRateResponseDto,
    schema: {
      example: {
        id: '550e8400-e29b-41d4-a716-446655440099',
        tenantId: '550e8400-e29b-41d4-a716-446655440000',
        hotelId: '550e8400-e29b-41d4-a716-446655440002',
        roomTypeId: '550e8400-e29b-41d4-a716-446655440001',
        date: '2025-12-25',
        rate: 275,
        currency: 'USD',
        notes: 'Christmas Day - Updated',
        isActive: true,
        createdAt: '2025-10-05T10:30:00Z',
        updatedAt: '2025-10-05T11:00:00Z',
      },
    },
  })
  @ApiResponse({ status: 404, description: 'Date-specific rate not found' })
  async update(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Body() updateDto: UpdateDateRateDto,
  ): Promise<DateRateResponseDto> {
    this.logger.log(`Updating date-specific rate ${id}`);

    const response = await this.pricingService.updateDateRate(tenantId, id, updateDto);
    handleNatsResponse(response, 'Failed to update date-specific rate', HttpStatus.NOT_FOUND);

    return response.data;
  }

  /**
   * @endpoint DELETE /pricing/date-rates/:id
   * @summary Delete date-specific rate
   *
   * @swagger_request Path param: id; Query param: tenantId (required)
   * @swagger_response { message: string } (200, 404)
   *
   * @function_input id: string (from @Param), tenantId: string (from @Query)
   * @function_output Promise<{ message: string }>
   *
   * @nats_pattern pricing.dateRate.delete
   * @nats_request { tenantId, id }
   * @nats_response NatsResponse<void>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Deletes date-specific rate; returns success message
   */
  @Delete(':id')
  @ApiOperation({
    summary: 'Delete date-specific rate',
    description: 'Delete a date-specific rate',
  })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiResponse({
    status: 200,
    description: 'Date-specific rate deleted successfully',
    schema: {
      example: {
        message: 'Date-specific rate deleted successfully',
      },
    },
  })
  @ApiResponse({ status: 404, description: 'Date-specific rate not found' })
  async delete(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
  ): Promise<{ message: string }> {
    this.logger.log(`Deleting date-specific rate ${id}`);

    const response = await this.pricingService.deleteDateRate(tenantId, id);
    handleNatsResponse(response, 'Failed to delete date-specific rate', HttpStatus.NOT_FOUND);

    return { message: 'Date-specific rate deleted successfully' };
  }
}
