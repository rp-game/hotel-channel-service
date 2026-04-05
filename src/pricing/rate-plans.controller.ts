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
  ParseFloatPipe,
  Request,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiParam, ApiBody } from '@nestjs/swagger';
import { firstValueFrom } from 'rxjs';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard as CasbinGuard } from '../casbin/guards/casbin-authorization.guard';
import { handleNatsResponse } from '../common/utils/nats-response.util';
// Import contract classes directly for Swagger (needs direct import, not re-export)
import {
  CreateRatePlanRequest,
  CreateRatePlanResponse,
  CreateRatePlanNatsResponse,
  UpdateRatePlanDto,
  UpdateRatePlanRequest,
  UpdateRatePlanNatsResponse,
  ListRatePlansRequest,
  ListRatePlansResponse,
  ListRatePlansNatsResponse,
  GetRatePlanRequest,
  GetRatePlanNatsResponse,
  DeleteRatePlanRequest,
  DeleteRatePlanNatsResponse,
  CalculateRatePlanPriceRequest,
  CalculateRatePlanPriceResponse,
  CalculateRatePlanPriceNatsResponse,
  GetChannelMappingsRequest,
  GetChannelMappingsNatsResponse,
  ChannelRateMappingResponse,
  AddChannelMappingRequest,
  AddChannelMappingNatsResponse,
  CreateChannelMappingDto,
  RemoveChannelMappingRequest,
  RemoveChannelMappingNatsResponse,
  GetRatePlanHistoryRequest,
  GetRatePlanHistoryNatsResponse,
  GetRatePlanHistoryResponseDto,
} from '@hotel/contracts/pricing';

@ApiTags('Pricing - Rate Plans')
@Controller('pricing/rate-plans')
@UseGuards(JwtAuthGuard, CasbinGuard)
export class RatePlansController {
  private readonly logger = new (require('@nestjs/common').Logger)(RatePlansController.name);

  constructor(
    @Inject('PRICING_SERVICE') private readonly pricingClient: ClientProxy,
    @Inject('BOOKING_SERVICE') private readonly bookingClient: ClientProxy,
  ) {}

  private async getActiveAllotmentRatePlanIds(
    tenantId: string, hotelId: string,
    partnerId: string, partnerType: string,
    checkInDate?: string, checkOutDate?: string,
  ): Promise<string[]> {
    try {
      const res = await firstValueFrom(
        this.bookingClient.send('allotment.find_all', {
          tenantId, hotelId, partnerId, partnerType, status: 'ACTIVE', limit: 100, page: 1,
        }),
      );
      const allotments: any[] = res?.data?.allotments ?? [];
      return allotments
        .filter(a => {
          if (!checkInDate || !checkOutDate) return true;
          return a.startDate <= checkInDate && a.endDate >= checkOutDate;
        })
        .map((a: any) => a.ratePlanId)
        .filter(Boolean);
    } catch {
      return [];
    }
  }

  /**
   * @endpoint GET /pricing/rate-plans
   * @summary Get all rate plans for a hotel
   * @deep_verify yes
   *
   * @swagger_request Query params: tenantId (required), hotelId (required)
   * @swagger_response ListRatePlansResponse (200, 400, 500)
   *
   * @function_input tenantId: string, hotelId: string (from @Query)
   * @function_output Promise<ListRatePlansResponse>
   *
   * @nats_pattern pricing.rate-plan.list
   * @nats_request ListRatePlansRequest { tenantId, hotelId }
   * @nats_response ListRatePlansNatsResponse (NatsResponse<ListRatePlansResponse>)
   *
   * @contract_match YES
   * @verified_date 2026-02-12
   * @last_fixed 2026-02-12
   * @contract_centralization Contracts centralized in @hotel/contracts; ListRatePlansRequest/Response classes with @ApiProperty
   * @notes Returns all rate plans; includes BASE and DERIVED types; DERIVED plans reference parent with derivation type/value
   */
  @Get()
  @ApiOperation({ summary: 'Get all rate plans for a hotel' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: true, description: 'Hotel ID' })
  @ApiQuery({ name: 'corporateAccountId', required: false, description: 'Filter: include corporate plans for this account (plus public plans). If omitted, only public plans returned.' })
  @ApiQuery({ name: 'includeAllCorporate', required: false, type: Boolean, description: 'If true, include ALL plans (corporate + public). For admin/management views only.' })
  @ApiQuery({ name: 'checkInDate', required: false, description: 'Check-in date (YYYY-MM-DD) — filters out expired and blacked-out rate plans' })
  @ApiQuery({ name: 'checkOutDate', required: false, description: 'Check-out date (YYYY-MM-DD) — used with checkInDate for blackout overlap check' })
  @ApiQuery({ name: 'partnerId', required: false, description: 'Partner ID (CA or TA) — used to fetch active allotments and show allotment rate plans' })
  @ApiQuery({ name: 'partnerType', required: false, description: 'Partner type: CORPORATE or TRAVEL_AGENT' })
  @ApiResponse({
    status: 200,
    description: 'Rate plans retrieved successfully',
    type: ListRatePlansResponse,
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
            corporateAccountId: null,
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
            corporateAccountId: null,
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
    @Query('corporateAccountId') corporateAccountId?: string,
    @Query('includeAllCorporate') includeAllCorporate?: string,
    @Query('checkInDate') checkInDate?: string,
    @Query('checkOutDate') checkOutDate?: string,
    @Query('accountId') accountId?: string,
    @Query('accountType') accountType?: string,
    @Query('partnerId') partnerId?: string,
    @Query('partnerType') partnerType?: string,
  ): Promise<ListRatePlansResponse> {
    this.logger.log(`Getting rate plans for hotel: ${hotelId}`);

    if (!tenantId || (!hotelId && !corporateAccountId)) {
      throw new HttpException('tenantId and hotelId are required', HttpStatus.BAD_REQUEST);
    }

    const natsPayload: ListRatePlansRequest = { tenantId, hotelId: hotelId || '' };
    if (corporateAccountId) natsPayload.corporateAccountId = corporateAccountId;
    if (includeAllCorporate === 'true') natsPayload.includeAllCorporate = true;
    if (checkInDate) natsPayload.checkInDate = checkInDate;
    if (checkOutDate) natsPayload.checkOutDate = checkOutDate;
    if (accountId) (natsPayload as any).accountId = accountId;
    if (accountType) (natsPayload as any).accountType = accountType;

    // Allotment rate plan orchestration: fetch active allotment ratePlanIds for the partner
    if (partnerId && hotelId && includeAllCorporate !== 'true') {
      const allotmentRatePlanIds = await this.getActiveAllotmentRatePlanIds(
        tenantId, hotelId, partnerId, partnerType || 'CORPORATE', checkInDate, checkOutDate,
      );
      natsPayload.allotmentRatePlanIds = allotmentRatePlanIds;
    }

    const response = await firstValueFrom(
      this.pricingClient.send<ListRatePlansNatsResponse, ListRatePlansRequest>('pricing.rate-plan.list', natsPayload),
    );

    return handleNatsResponse(response, 'Failed to get rate plans', HttpStatus.INTERNAL_SERVER_ERROR) as any;
  }

  /**
   * @endpoint GET /pricing/rate-plans/history
   * @summary Get rate plan change history (audit trail)
   */
  @Get('history')
  @ApiOperation({ summary: 'Get rate plan change history' })
  @ApiQuery({ name: 'tenantId', required: true })
  @ApiQuery({ name: 'hotelId', required: true })
  @ApiQuery({ name: 'ratePlanId', required: false })
  @ApiQuery({ name: 'action', required: false, description: 'CREATED | UPDATED | DELETED' })
  @ApiQuery({ name: 'startDate', required: false, description: 'YYYY-MM-DD' })
  @ApiQuery({ name: 'endDate', required: false, description: 'YYYY-MM-DD' })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiResponse({ status: 200, description: 'Rate plan history list', type: GetRatePlanHistoryResponseDto })
  async getRatePlanHistory(
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Query('ratePlanId') ratePlanId: string,
    @Query('action') action: string,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Query('page') page: string,
    @Query('limit') limit: string,
  ): Promise<GetRatePlanHistoryResponseDto> {
    const response = await firstValueFrom(
      this.pricingClient.send<GetRatePlanHistoryNatsResponse, GetRatePlanHistoryRequest>(
        'pricing.rate-plan.history',
        {
          tenantId,
          hotelId,
          ratePlanId: ratePlanId || undefined,
          action: action || undefined,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
          page: page ? parseInt(page) : 1,
          limit: limit ? parseInt(limit) : 50,
        },
      ),
    );
    return handleNatsResponse(response, 'Failed to get rate plan history', HttpStatus.INTERNAL_SERVER_ERROR) as any;
  }

  /**
   * @endpoint POST /pricing/rate-plans
   * @summary Create a new rate plan
   * @deep_verify yes
   *
   * @swagger_request CreateRatePlanRequest (with @ApiBody decorator)
   * @swagger_response CreateRatePlanResponse (201, 400)
   *
   * @function_input dto: CreateRatePlanRequest (from @Body)
   * @function_output Promise<CreateRatePlanResponse>
   *
   * @nats_pattern pricing.rate-plan.create
   * @nats_request CreateRatePlanRequest { tenantId, hotelId, name, type, parentRatePlanId?, derivationType?, derivationValue?, description? }
   * @nats_response CreateRatePlanNatsResponse (NatsResponse<CreateRatePlanResponse>)
   *
   * @contract_match YES
   * @verified_date 2026-02-12
   * @last_fixed 2026-02-12
   * @contract_centralization Contracts centralized in @hotel/contracts; CreateRatePlanRequest/Response classes with @ApiProperty; @ApiBody decorator added
   * @notes Creates BASE or DERIVED rate plan; DERIVED plans require parent, derivation type (PERCENTAGE/AMOUNT), and value
   */
  @Post()
  @ApiOperation({ summary: 'Create a new rate plan' })
  @ApiBody({ type: CreateRatePlanRequest, description: 'Rate plan creation data' })
  @ApiResponse({
    status: 201,
    description: 'Rate plan created successfully',
    type: CreateRatePlanResponse,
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
  async create(@Body() dto: CreateRatePlanRequest, @Request() req: any): Promise<CreateRatePlanResponse> {
    this.logger.log(`Creating rate plan: ${dto.name}`);

    // Extract user info from JWT payload (not from request body)
    const user = req.user;
    const natsPayload: CreateRatePlanRequest = {
      ...dto,
      performedById: user?.sub, // JWT subject = userId
      performedByName: user?.email, // JWT email
    };

    const response = await firstValueFrom(
      this.pricingClient.send<CreateRatePlanNatsResponse, CreateRatePlanRequest>('pricing.rate-plan.create', natsPayload),
    );

    return handleNatsResponse(response, 'Failed to create rate plan', HttpStatus.BAD_REQUEST) as any;
  }

  /**
   * @endpoint GET /pricing/rate-plans/:id
   * @summary Get rate plan by ID with details
   * @deep_verify yes
   *
   * @swagger_request Path param: id
   * @swagger_response CreateRatePlanResponse (200, 404)
   *
   * @function_input id: string (from @Param)
   * @function_output Promise<CreateRatePlanResponse>
   *
   * @nats_pattern pricing.rate-plan.get
   * @nats_request GetRatePlanRequest { id }
   * @nats_response GetRatePlanNatsResponse (NatsResponse<CreateRatePlanResponse>)
   *
   * @contract_match YES
   * @verified_date 2026-02-12
   * @contract_centralization Contracts centralized in @hotel/contracts; GetRatePlanRequest class with @ApiProperty
   * @notes Retrieves rate plan with channel mappings; includes BASE/DERIVED configuration
   */
  @Get(':id')
  @ApiOperation({ summary: 'Get rate plan by ID with details' })
  @ApiParam({ name: 'id', description: 'Rate plan ID' })
  @ApiResponse({
    status: 200,
    description: 'Rate plan retrieved successfully',
    type: CreateRatePlanResponse,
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
  async findById(@Param('id') id: string): Promise<CreateRatePlanResponse> {
    this.logger.log(`Getting rate plan: ${id}`);

    const response = await firstValueFrom(
      this.pricingClient.send<GetRatePlanNatsResponse, GetRatePlanRequest>('pricing.rate-plan.get', { id }),
    );

    return handleNatsResponse(response, 'Failed to get rate plan', HttpStatus.NOT_FOUND) as any;
  }

  /**
   * @endpoint PUT /pricing/rate-plans/:id
   * @summary Update a rate plan
   * @deep_verify yes
   *
   * @swagger_request Path param: id; Body: UpdateRatePlanDto (with @ApiBody decorator)
   * @swagger_response CreateRatePlanResponse (200, 400, 404)
   *
   * @function_input id: string (from @Param), dto: UpdateRatePlanDto (from @Body)
   * @function_output Promise<CreateRatePlanResponse>
   *
   * @nats_pattern pricing.rate-plan.update
   * @nats_request UpdateRatePlanRequest { id, dto: UpdateRatePlanDto }
   * @nats_response UpdateRatePlanNatsResponse (NatsResponse<CreateRatePlanResponse>)
   *
   * @contract_match YES
   * @verified_date 2026-02-12
   * @last_fixed 2026-02-12
   * @contract_centralization Contracts centralized in @hotel/contracts; UpdateRatePlanDto class with @ApiProperty; @ApiBody decorator added
   * @notes Updates rate plan; can modify name, derivation value, description, active status
   */
  @Put(':id')
  @ApiOperation({ summary: 'Update a rate plan' })
  @ApiParam({ name: 'id', description: 'Rate plan ID' })
  @ApiBody({ type: UpdateRatePlanDto, description: 'Rate plan update data' })
  @ApiResponse({
    status: 200,
    description: 'Rate plan updated successfully',
    type: CreateRatePlanResponse,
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
    @Request() req: any,
  ): Promise<CreateRatePlanResponse> {
    this.logger.log(`Updating rate plan: ${id}`);

    // Extract user info from JWT payload (not from request body)
    const user = req.user;
    const natsPayload: UpdateRatePlanRequest = {
      id,
      dto,
      performedById: user?.sub, // JWT subject = userId
      performedByName: user?.email, // JWT email
    };

    const response = await firstValueFrom(
      this.pricingClient.send<UpdateRatePlanNatsResponse, UpdateRatePlanRequest>('pricing.rate-plan.update', natsPayload),
    );

    return handleNatsResponse(response, 'Failed to update rate plan', HttpStatus.BAD_REQUEST) as any;
  }

  /**
   * @endpoint DELETE /pricing/rate-plans/:id
   * @summary Delete rate plan (soft delete)
   * @deep_verify yes
   *
   * @swagger_request Path param: id
   * @swagger_response { message: string } (200, 400, 404)
   *
   * @function_input id: string (from @Param)
   * @function_output Promise<{ message: string }>
   *
   * @nats_pattern pricing.rate-plan.delete
   * @nats_request DeleteRatePlanRequest { id }
   * @nats_response DeleteRatePlanNatsResponse (NatsResponse<void>)
   *
   * @contract_match YES
   * @verified_date 2026-02-12
   * @contract_centralization Contracts centralized in @hotel/contracts; DeleteRatePlanRequest class with @ApiProperty
   * @notes Soft deletes rate plan; returns 400 if plan is in use
   */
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

  /**
   * @endpoint GET /pricing/rate-plans/:id/channel-mappings
   * @summary Get all channel mappings for a rate plan
   * @deep_verify yes
   *
   * @swagger_request Path param: id
   * @swagger_response Array of ChannelRateMappingResponse (200)
   *
   * @function_input id: string (from @Param)
   * @function_output Promise<ChannelRateMappingResponse[]>
   *
   * @nats_pattern pricing.rate-plan.get-channel-mappings
   * @nats_request GetChannelMappingsRequest { ratePlanId }
   * @nats_response GetChannelMappingsNatsResponse (NatsResponse<ChannelRateMappingResponse[]>)
   *
   * @contract_match YES
   * @verified_date 2026-02-12
   * @contract_centralization Contracts centralized in @hotel/contracts; GetChannelMappingsRequest and ChannelRateMappingResponse classes with @ApiProperty
   * @notes Returns OTA channel mappings (Booking.com, Expedia, etc.) with external rate plan IDs
   */
  @Get(':id/channel-mappings')
  @ApiOperation({ summary: 'Get all channel mappings for a rate plan' })
  @ApiParam({ name: 'id', description: 'Rate plan ID' })
  @ApiResponse({
    status: 200,
    description: 'Channel mappings retrieved successfully',
    type: [ChannelRateMappingResponse],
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
  async getChannelMappings(@Param('id') id: string): Promise<ChannelRateMappingResponse[]> {
    this.logger.log(`Getting channel mappings for rate plan: ${id}`);

    const response = await firstValueFrom(
      this.pricingClient.send<GetChannelMappingsNatsResponse, GetChannelMappingsRequest>('pricing.rate-plan.get-channel-mappings', { ratePlanId: id }),
    );

    return handleNatsResponse(response, 'Failed to get channel mappings', HttpStatus.INTERNAL_SERVER_ERROR) as any;
  }

  /**
   * @endpoint POST /pricing/rate-plans/:id/channel-mappings
   * @summary Add channel mapping to rate plan
   * @deep_verify yes
   *
   * @swagger_request Path param: id; Body: CreateChannelMappingDto
   * @swagger_response ChannelRateMappingResponse (201, 400)
   *
   * @function_input id: string (from @Param), dto: CreateChannelMappingDto (from @Body)
   * @function_output Promise<ChannelRateMappingResponse>
   *
   * @nats_pattern pricing.rate-plan.add-channel-mapping
   * @nats_request AddChannelMappingRequest { ratePlanId, dto: CreateChannelMappingDto }
   * @nats_response AddChannelMappingNatsResponse (NatsResponse<ChannelRateMappingResponse>)
   *
   * @contract_match YES
   * @verified_date 2026-02-12
   * @last_fixed 2026-02-12
   * @contract_centralization Contracts centralized in @hotel/contracts; CreateChannelMappingDto and ChannelRateMappingResponse classes with @ApiProperty; NATS handler response structure fixed
   * @notes Creates channel mapping for OTA; links rate plan to external channel rate plan ID
   */
  @Post(':id/channel-mappings')
  @ApiOperation({ summary: 'Add channel mapping to rate plan' })
  @ApiParam({ name: 'id', description: 'Rate plan ID' })
  @ApiResponse({
    status: 201,
    description: 'Channel mapping created successfully',
    type: ChannelRateMappingResponse,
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
  ): Promise<ChannelRateMappingResponse> {
    this.logger.log(`Adding channel mapping to rate plan: ${id}`);

    const response = await firstValueFrom(
      this.pricingClient.send<AddChannelMappingNatsResponse, AddChannelMappingRequest>('pricing.rate-plan.add-channel-mapping', { ratePlanId: id, dto: dto as any }),
    );

    return handleNatsResponse(response, 'Failed to add channel mapping', HttpStatus.BAD_REQUEST) as any;
  }

  /**
   * @endpoint DELETE /pricing/rate-plans/channel-mappings/:mappingId
   * @summary Remove channel mapping
   * @deep_verify yes
   *
   * @swagger_request Path param: mappingId
   * @swagger_response { message: string } (200, 404)
   *
   * @function_input mappingId: string (from @Param)
   * @function_output Promise<{ message: string }>
   *
   * @nats_pattern pricing.rate-plan.remove-channel-mapping
   * @nats_request RemoveChannelMappingRequest { mappingId }
   * @nats_response RemoveChannelMappingNatsResponse (NatsResponse<void>)
   *
   * @contract_match YES
   * @verified_date 2026-02-12
   * @contract_centralization Contracts centralized in @hotel/contracts; RemoveChannelMappingRequest class with @ApiProperty
   * @notes Removes channel mapping; disconnects rate plan from OTA channel
   */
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

  /**
   * @endpoint GET /pricing/rate-plans/:id/calculate-price
   * @summary Calculate derived price for a rate plan
   * @deep_verify yes
   *
   * @swagger_request Path param: id; Query param: basePrice (required, number)
   * @swagger_response CalculateRatePlanPriceResponse (200, 400, 404)
   *
   * @function_input id: string (from @Param), basePrice: number (from @Query with ParseFloatPipe)
   * @function_output Promise<CalculateRatePlanPriceResponse>
   *
   * @nats_pattern pricing.rate-plan.calculate-price
   * @nats_request CalculateRatePlanPriceRequest { ratePlanId, basePrice }
   * @nats_response CalculateRatePlanPriceNatsResponse (NatsResponse<CalculateRatePlanPriceResponse>)
   *
   * @contract_match YES
   * @verified_date 2026-02-12
   * @last_fixed 2026-02-12
   * @contract_centralization Contracts centralized in @hotel/contracts; CalculateRatePlanPriceRequest/Response classes with @ApiProperty; NATS handler response structure fixed (removed double-wrap)
   * @notes Calculates DERIVED rate from base price; applies PERCENTAGE or AMOUNT derivation; basePrice must be positive; returns ratePlanId, basePrice, calculatedPrice, derivationType, derivationValue, currency
   */
  @Get(':id/calculate-price')
  @ApiOperation({ summary: 'Calculate derived price for a rate plan' })
  @ApiParam({ name: 'id', description: 'Rate plan ID' })
  @ApiQuery({ name: 'basePrice', required: true, type: Number, description: 'Base price to calculate from' })
  @ApiResponse({
    status: 200,
    description: 'Price calculated successfully',
    type: CalculateRatePlanPriceResponse,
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
  ): Promise<CalculateRatePlanPriceResponse> {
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
