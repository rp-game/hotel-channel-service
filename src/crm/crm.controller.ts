import {
  Controller,
  Inject,
  OnModuleInit,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  Req,
  Res,
  UseGuards,
  UsePipes,
  HttpCode,
  HttpStatus,
  ParseUUIDPipe,
  BadRequestException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';
import { handleNatsResponse, NatsResponse } from '../common/utils/nats-response.util';
import { ClientProxy } from '@nestjs/microservices';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBody, ApiBearerAuth, ApiQuery, ApiProduces } from '@nestjs/swagger';
import { firstValueFrom } from 'rxjs';
import { NATS_SERVICE } from '../config/services';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Permissions } from '../casbin/decorators/permissions.decorator';

// Import proper DTOs
import {
  CreateCustomerDto,
  UpdateCustomerDto,
  CreateInteractionDto,
  UpdateInteractionDto,
  CreateLoyaltyProgramDto,
  UpdateLoyaltyProgramDto,
  CreateLoyaltyTierDto,
  UpdateLoyaltyTierDto,
  CreateLoyaltyMemberDto,
  UpdateLoyaltyMemberDto,
  EnrollLoyaltyMemberDto,
  CreateLoyaltyTransactionDto,
} from './dto/crm.dto';

// Import new Query DTOs
import {
  ListCustomersQueryDto,
  CustomerStatsQueryDto,
  SearchCustomersQueryDto,
  ListInteractionsQueryDto,
  ListLoyaltyMembersQueryDto,
  ListLoyaltyTransactionsQueryDto,
} from './dto/crm-query.dto';

// Import new Request DTOs
import {
  CreateEmailCampaignDto,
  CreateSMSCampaignDto,
  CreateAutomationRuleDto,
  CreateCustomerSegmentDto,
  UpdateCustomerSegmentDto,
  CreateLoyaltyCampaignDto,
  UpdateLoyaltyCampaignDto,
  SendPointsExpirationNotificationDto,
  SaveGuestPreferencesDto,
  UpdateCustomerStatsRequestDto,
  GetCustomerInteractionsQueryDto,
  RespondToFeedbackDto,
} from './dto/crm-request.dto';
import {
  RecalculateCustomerBookingStatsNatsRequest,
  RecalculateCustomerBookingStatsNatsResponse,
  RecalculateAllCustomerBookingStatsNatsRequest,
  RecalculateAllCustomerBookingStatsNatsResponse
} from '@hotel/contracts/crm/nats';
import {
  FindAllTransactionsByProgramRequest,
  LoyaltyTransactionDto as ContractLoyaltyTransactionDto,
  LoyaltyTransactionsListResponse,
} from '@hotel/contracts/loyalty';

// Import new Response DTOs
import {
  CustomerStatsDto,
  CustomersListResponseDto,
  InteractionsListResponseDto,
  LoyaltyProgramStatsDto,
  LoyaltyProgramsListResponseDto,
  LoyaltyTiersListResponseDto,
  LoyaltyMemberStatsDto,
  LoyaltyMembersListResponseDto,
  LoyaltyMemberDto,
  LoyaltyTransactionsListResponseDto,
  MarketingStatsDto,
  EmailCampaignsListResponseDto,
  SMSCampaignsListResponseDto,
  AutomationRulesListResponseDto,
  FeedbackStatsDto,
  FeedbackListResponseDto,
  NPSResponsesListResponseDto,
  CustomerSegmentationStatsDto,
  CustomerSegmentsListResponseDto,
  SegmentMembersListResponseDto,
  CustomerBookingsResponseDto,
  CustomerInteractionsResponseDto,
  CustomerAnalyticsDto,
  LoyaltyAnalyticsDto,
  LoyaltyCampaignsListResponseDto,
  LoyaltyCampaignStatsDto,
  PointsExpirationStatsDto,
  PointsExpirationNotificationResponseDto,
  InteractionDto,
  LoyaltyProgramDto,
  LoyaltyTierDto,
  CustomerDto,
  LoyaltyTransactionDto,
  EmailCampaignDto,
  SMSCampaignDto,
  AutomationRuleDto,
  CustomerSegmentDto,
  LoyaltyCampaignDto,
  GuestPreferencesDto,
  MessageResponseDto,
} from './dto/crm-response.dto';

// Import analytics DTOs
import { CustomerAnalyticsResponseDto } from './dto/customer-analytics-response.dto';

// Import tier analytics DTOs
import {
  TierDistributionDto,
  RecentTierChangeDto,
  MemberNearAdvancementDto,
} from './dto/tier-analytics.dto';

// Import export DTOs
import { ExportCustomersRequestDto, ExportCustomersResponseDto, ExportJobStatusDto } from './dto/export.dto';

@ApiTags('CRM')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('crm/tenants/:tenantId')
export class CrmController implements OnModuleInit {
  private readonly logger = new Logger(CrmController.name);

  constructor(@Inject(NATS_SERVICE) private readonly client: ClientProxy) {}

  async onModuleInit() {
    try {
      await this.client.connect();
      console.log('NATS client connected successfully in CrmController');
    } catch (err) {
      console.error('Failed to connect NATS client in CrmController', err);
    }
  }

  // --- Customers --- (Example, expand for all entities)
  @Post('customers')
  @HttpCode(HttpStatus.CREATED)
  @UsePipes()
  @Permissions('crm.customer.create')
  @ApiOperation({ summary: 'Create a new customer' })
  @ApiResponse({ status: 201, description: 'Customer created successfully.', type: CustomerDto })
  async createCustomer(
    @Req() req: any,
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() createCustomerDto: CreateCustomerDto,
  ): Promise<CustomerDto> {
    // Logic: JWT tenantId > Body tenantId > URL param tenantId
    const jwtTenantId = req.user?.tenantId;
    const resolvedTenantId = jwtTenantId || createCustomerDto.tenantId || tenantId;

    if (!resolvedTenantId) {
      throw new BadRequestException('Tenant ID is required (from JWT, body, or URL)');
    }

    // Set tenantId in DTO from resolved source
    createCustomerDto.tenantId = resolvedTenantId;

    const result = await firstValueFrom(
      this.client.send<NatsResponse<CustomerDto>, CreateCustomerDto>('crm.customer.create', createCustomerDto),
    );
    return handleNatsResponse(result, 'Error creating customer', HttpStatus.BAD_REQUEST);
  }

  @Get('customers/stats')
  @Permissions('crm.customer.read_stats')
  @ApiOperation({ summary: 'Get customer statistics for the tenant' })
  @ApiResponse({ status: 200, description: 'Customer statistics.', type: CustomerStatsDto })
  async getCustomerStats(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query() query: CustomerStatsQueryDto,
  ): Promise<CustomerStatsDto> {
    const result = await firstValueFrom(
      this.client.send<
        NatsResponse<CustomerStatsDto>,
        { tenantId: string; startDate?: string; endDate?: string; includeDetails?: boolean }
      >('crm.customer.stats', {
        tenantId,
        startDate: query.startDate,
        endDate: query.endDate,
        includeDetails: query.includeDetails,
      }),
    );
    return handleNatsResponse(result, 'Error getting customer statistics', HttpStatus.BAD_REQUEST);
  }

  @Get('loyalty-tiers')
  @Permissions('crm.loyalty_tier.list')
  @ApiOperation({ summary: 'Get all loyalty tiers for the tenant' })
  @ApiResponse({ status: 200, description: 'List of loyalty tiers.', type: LoyaltyTiersListResponseDto })
  async getLoyaltyTiers(@Param('tenantId', ParseUUIDPipe) tenantId: string): Promise<LoyaltyTiersListResponseDto> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<LoyaltyTiersListResponseDto>, { tenantId: string }>('crm.loyalty_tier.findAll', {
        tenantId,
      }),
    );
    return handleNatsResponse(result, 'Error getting loyalty tiers', HttpStatus.BAD_REQUEST);
  }

  @Get('customers/search')
  @Permissions('crm.customer.search')
  @ApiOperation({ summary: 'Search customers by general term, phone, or email' })
  @ApiQuery({
    name: 'q',
    required: false,
    type: String,
    description: 'General search term for customer name or phone (min 3 characters)',
  })
  @ApiQuery({ name: 'phone', required: false, type: String, description: 'Search by exact phone number' })
  @ApiQuery({ name: 'email', required: false, type: String, description: 'Search by exact email address' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Maximum number of results to return' })
  @ApiResponse({ status: 200, description: 'Search results.', type: CustomersListResponseDto })
  @ApiResponse({ status: 400, description: 'Bad request - missing or invalid search parameters.' })
  @ApiResponse({ status: 404, description: 'No customers found matching search criteria.' })
  async searchCustomers(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query() query: SearchCustomersQueryDto,
  ): Promise<CustomersListResponseDto> {
    if (!query.q && !query.phone && !query.email) {
      throw new BadRequestException('At least one search parameter (q, phone, or email) is required');
    }

    const result = await firstValueFrom(
      this.client.send<
        NatsResponse<CustomersListResponseDto>,
        { tenantId: string; q?: string; phone?: string; email?: string; limit?: number }
      >('crm.customer.search', {
        tenantId,
        q: query.q,
        phone: query.phone,
        email: query.email,
        limit: query.limit,
      }),
    );

    return handleNatsResponse(result, 'No customers found matching search criteria.', HttpStatus.NOT_FOUND);
  }

  @Get('customers')
  @Permissions('crm.customer.list')
  @ApiOperation({ summary: 'List all customers for the tenant' })
  @ApiResponse({ status: 200, description: 'List of customers.', type: CustomersListResponseDto })
  async findAllCustomers(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query() query: ListCustomersQueryDto,
  ): Promise<CustomersListResponseDto> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<CustomersListResponseDto>, { tenantId: string } & ListCustomersQueryDto>(
        'crm.customer.findAll',
        {
          tenantId,
          ...query,
        },
      ),
    );
    return handleNatsResponse(result, 'Error getting customers list', HttpStatus.BAD_REQUEST);
  }

  @Get('customers/:customerId')
  @Permissions('crm.customer.read')
  @ApiOperation({ summary: 'Get a specific customer by ID' })
  @ApiResponse({ status: 200, description: 'Customer details.', type: CustomerDto })
  async findOneCustomer(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('customerId', ParseUUIDPipe) customerId: string,
  ): Promise<CustomerDto> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<CustomerDto>, { tenantId: string; customerId: string }>('crm.customer.findOne', {
        tenantId,
        customerId,
      }),
    );
    return handleNatsResponse(result, 'Customer not found', HttpStatus.NOT_FOUND);
  }

  @Patch('customers/:customerId')
  @Permissions('crm.customer.update')
  @ApiOperation({ summary: 'Update a customer' })
  @ApiResponse({ status: 200, description: 'Customer updated successfully.', type: CustomerDto })
  async updateCustomer(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('customerId', ParseUUIDPipe) customerId: string,
    @Body() updateCustomerDto: UpdateCustomerDto,
  ): Promise<CustomerDto> {
    if (updateCustomerDto.tenantId && updateCustomerDto.tenantId !== tenantId)
      throw new BadRequestException('Tenant ID mismatch');
    const result = await firstValueFrom(
      this.client.send<
        NatsResponse<CustomerDto>,
        { customerId: string; tenantId: string; updateDto: UpdateCustomerDto }
      >('crm.customer.update', {
        customerId,
        tenantId,
        updateDto: updateCustomerDto,
      }),
    );
    return handleNatsResponse(result, 'Error updating customer', HttpStatus.BAD_REQUEST);
  }

  @Delete('customers/:customerId')
  @Permissions('crm.customer.delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a customer' })
  @ApiResponse({ status: 204, description: 'Customer deleted successfully.' })
  async removeCustomer(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('customerId', ParseUUIDPipe) customerId: string,
  ): Promise<void> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<void>, { tenantId: string; customerId: string }>('crm.customer.remove', {
        tenantId,
        customerId,
      }),
    );
    return handleNatsResponse(result, 'Error deleting customer', HttpStatus.BAD_REQUEST);
  }

  @Patch('customers/:customerId/stats')
  @Permissions('crm.customer.update_stats')
  @ApiOperation({ summary: 'Update customer statistics (Admin only)' })
  @ApiResponse({
    status: 200,
    description: 'Customer statistics updated successfully',
    schema: {
      properties: {
        success: { type: 'boolean' },
        message: { type: 'string' },
        updatedAt: { type: 'string', format: 'date-time' },
        auditId: { type: 'string' },
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Bad request - validation failed' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  @ApiResponse({ status: 404, description: 'Customer not found' })
  async updateCustomerStats(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('customerId', ParseUUIDPipe) customerId: string,
    @Body() updateStatsDto: UpdateCustomerStatsRequestDto,
    @Req() request: any,
  ): Promise<{ success: boolean; message: string; updatedAt: string; auditId: string }> {
    // Extract user context for audit logging
    const userId = request.user?.id || 'system';
    const userAgent = request.headers['user-agent'] || '';
    const ipAddress = request.ip || request.connection?.remoteAddress || '';

    const result = await firstValueFrom(
      this.client.send<
        NatsResponse<{ success: boolean; auditId: string }>,
        {
          tenantId: string;
          customerId: string;
          bookingAmount: string;
          lastBookingDate?: string;
          reason?: string;
          notes?: string;
          auditContext: {
            userId: string;
            ipAddress: string;
            userAgent: string;
            timestamp: string;
          };
        }
      >('crm.customer.updateStats', {
        tenantId,
        customerId,
        bookingAmount: updateStatsDto.bookingAmount,
        lastBookingDate: updateStatsDto.lastBookingDate,
        reason: updateStatsDto.reason,
        notes: updateStatsDto.notes,
        auditContext: {
          userId,
          ipAddress,
          userAgent,
          timestamp: new Date().toISOString(),
        },
      }),
    );

    const responseData = handleNatsResponse(result, 'Error updating customer statistics', HttpStatus.BAD_REQUEST);

    return {
      success: true,
      message: 'Customer statistics updated successfully',
      updatedAt: new Date().toISOString(),
      auditId: responseData.auditId,
    };
  }

  @Post('customers/:customerId/recalculate-booking-stats')
  @Permissions('crm.customer.update_stats')
  @ApiOperation({
    summary: 'Recalculate customer booking statistics from booking service',
    description:
      'Queries the booking service to get actual booking data and updates customer statistics. Used for data correction and periodic sync verification.',
  })
  @ApiResponse({
    status: 200,
    description: 'Booking statistics recalculated successfully',
    schema: {
      type: 'object',
      properties: {
        totalBookings: { type: 'number' },
        totalSpent: { type: 'number' },
        lastBookingDate: { type: 'string', format: 'date-time', nullable: true },
        membershipLevel: { type: 'string' },
        previousTotalBookings: { type: 'number' },
        previousTotalSpent: { type: 'number' },
        previousMembershipLevel: { type: 'string' },
      },
    },
  })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  @ApiResponse({ status: 404, description: 'Customer not found' })
  @ApiResponse({ status: 500, description: 'Failed to recalculate booking stats' })
  async recalculateBookingStats(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('customerId', ParseUUIDPipe) customerId: string,
    @Req() request: any,
  ) {
    const userId = request.user?.id;

    const payload: RecalculateCustomerBookingStatsNatsRequest = {
      tenantId,
      customerId,
      userId,
    };

    const result = await firstValueFrom(
      this.client.send<RecalculateCustomerBookingStatsNatsResponse, RecalculateCustomerBookingStatsNatsRequest>(
        'crm.customer.recalculateBookingStats',
        payload
      ),
    );

    return handleNatsResponse(
      result,
      'Failed to recalculate booking stats',
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }

  @Post('customers/recalculate-all-booking-stats')
  @Permissions('crm.customer.update_stats')
  @ApiOperation({
    summary: 'Recalculate booking statistics for all customers in tenant',
    description:
      'Bulk recalculation of booking stats for all customers. Useful for data migration or fixing sync issues.',
  })
  @ApiResponse({
    status: 200,
    description: 'Bulk recalculation completed',
    schema: {
      type: 'object',
      properties: {
        totalProcessed: { type: 'number' },
        successful: { type: 'number' },
        failed: { type: 'number' },
        results: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              customerId: { type: 'string' },
              email: { type: 'string' },
              success: { type: 'boolean' },
              error: { type: 'string' },
            },
          },
        },
      },
    },
  })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async recalculateAllBookingStats(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Req() request: any,
  ) {
    const userId = request.user?.id;

    const payload: RecalculateAllCustomerBookingStatsNatsRequest = {
      tenantId,
      userId,
    };

    const result = await firstValueFrom(
      this.client.send<RecalculateAllCustomerBookingStatsNatsResponse, RecalculateAllCustomerBookingStatsNatsRequest>(
        'crm.customer.recalculateAllBookingStats',
        payload
      ),
    );

    return handleNatsResponse(
      result,
      'Failed to recalculate all booking stats',
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }

  // --- Customer Export ---
  @Post('customers/export')
  @HttpCode(HttpStatus.ACCEPTED)
  @Permissions('crm.customer.export')
  @ApiOperation({ summary: 'Export customers data with streaming support' })
  @ApiResponse({
    status: 202,
    description: 'Export job created successfully. Use jobId to track progress.',
    type: ExportCustomersResponseDto,
  })
  async exportCustomers(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() exportRequest: ExportCustomersRequestDto,
  ): Promise<ExportCustomersResponseDto> {
    // Validate chunk size limits
    if (exportRequest.chunkSize && (exportRequest.chunkSize > 10000 || exportRequest.chunkSize < 100)) {
      throw new BadRequestException('Chunk size must be between 100 and 10000');
    }

    const result = await firstValueFrom(
      this.client.send<NatsResponse<ExportCustomersResponseDto>, { tenantId: string } & ExportCustomersRequestDto>(
        'crm.customer.export',
        {
          tenantId,
          ...exportRequest,
        },
      ),
    );
    return handleNatsResponse(result, 'Error initiating customer export', HttpStatus.BAD_REQUEST);
  }

  @Get('customers/export/:jobId/status')
  @Permissions('crm.customer.export')
  @ApiOperation({ summary: 'Get export job status and progress' })
  @ApiResponse({
    status: 200,
    description: 'Export job status retrieved successfully.',
    type: ExportJobStatusDto,
  })
  async getExportJobStatus(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('jobId') jobId: string,
  ): Promise<ExportJobStatusDto> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<ExportJobStatusDto>, { tenantId: string; jobId: string }>(
        'crm.customer.export.status',
        { tenantId, jobId },
      ),
    );
    return handleNatsResponse(result, 'Error getting export job status', HttpStatus.NOT_FOUND);
  }

  @Get('customers/export/:jobId/download')
  @Permissions('crm.customer.export')
  @ApiOperation({ summary: 'Download completed export file' })
  @ApiResponse({
    status: 200,
    description: 'Export file download',
    content: {
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': {},
      'text/csv': {}
    }
  })
  async downloadExportFile(@Param('tenantId', ParseUUIDPipe) tenantId: string, @Param('jobId') jobId: string): Promise<{ buffer: Buffer; filename: string; mimeType: string }> {
    const result = await firstValueFrom(
      this.client.send<
        NatsResponse<{ buffer: Buffer; filename: string; mimeType: string }>,
        { tenantId: string; jobId: string }
      >('crm.customer.export.download', { tenantId, jobId }),
    );
    const fileData = handleNatsResponse(result, 'Error downloading export file', HttpStatus.NOT_FOUND);

    // Return file as response with proper headers
    return {
      buffer: fileData.buffer,
      filename: fileData.filename,
      mimeType: fileData.mimeType,
    };
  }

  // --- Interactions --- (Example, expand for all entities)
  @Post('interactions')
  @Permissions('crm.interaction.create')
  @ApiOperation({ summary: 'Create a new interaction' })
  @ApiResponse({ status: 201, description: 'Interaction created successfully.', type: InteractionDto })
  async createInteraction(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() createInteractionDto: CreateInteractionDto,
  ) {
    if (createInteractionDto.tenantId !== tenantId) throw new BadRequestException('Tenant ID mismatch');
    const result = await firstValueFrom(
      this.client.send<NatsResponse<InteractionDto>, CreateInteractionDto>(
        'crm.interaction.create',
        createInteractionDto,
      ),
    );
    return handleNatsResponse(result, 'Error creating interaction', HttpStatus.BAD_REQUEST);
  }

  @Get('interactions')
  @Permissions('crm.interaction.list')
  @ApiOperation({ summary: 'List interactions' })
  @ApiResponse({ status: 200, description: 'List of interactions.', type: InteractionsListResponseDto })
  async findAllInteractions(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query() query: ListInteractionsQueryDto,
  ): Promise<InteractionsListResponseDto> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<InteractionsListResponseDto>, { tenantId: string } & ListInteractionsQueryDto>(
        'crm.interaction.findAll',
        { tenantId, ...query },
      ),
    );
    return handleNatsResponse(result, 'Error getting interactions list', HttpStatus.BAD_REQUEST);
  }

  @Get('interactions/:interactionId')
  @Permissions('crm.interaction.read')
  @ApiOperation({ summary: 'Get an interaction by ID' })
  @ApiResponse({ status: 200, description: 'Interaction details.', type: InteractionDto })
  async findOneInteraction(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('interactionId', ParseUUIDPipe) interactionId: string,
  ) {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<InteractionDto>, { tenantId: string; interactionId: string }>(
        'crm.interaction.findOne',
        {
          tenantId,
          interactionId,
        },
      ),
    );
    return handleNatsResponse(result, 'Interaction not found', HttpStatus.NOT_FOUND);
  }

  @Patch('interactions/:interactionId')
  @Permissions('crm.interaction.update')
  @ApiOperation({ summary: 'Update an interaction' })
  async updateInteraction(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('interactionId', ParseUUIDPipe) interactionId: string,
    @Body() updateInteractionDto: UpdateInteractionDto,
  ) {
    if (updateInteractionDto.tenantId && updateInteractionDto.tenantId !== tenantId)
      throw new BadRequestException('Tenant ID mismatch');
    const result = await firstValueFrom(
      this.client.send<
        NatsResponse<InteractionDto>,
        { interactionId: string; tenantId: string; updateDto: UpdateInteractionDto }
      >('crm.interaction.update', { interactionId, tenantId, updateDto: updateInteractionDto }),
    );
    return handleNatsResponse(result, 'Error updating interaction', HttpStatus.BAD_REQUEST);
  }

  @Delete('interactions/:interactionId')
  @Permissions('crm.interaction.delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an interaction' })
  async removeInteraction(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('interactionId', ParseUUIDPipe) interactionId: string,
  ) {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<void>, { tenantId: string; interactionId: string }>('crm.interaction.remove', {
        tenantId,
        interactionId,
      }),
    );
    return handleNatsResponse(result, 'Error deleting interaction', HttpStatus.BAD_REQUEST);
  }

  // --- Loyalty Programs ---
  @Post('loyalty-programs')
  @Permissions('crm.loyalty_program.create')
  @ApiOperation({ summary: 'Create a loyalty program' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiBody({ type: CreateLoyaltyProgramDto })
  @ApiResponse({ 
    status: 201, 
    description: 'Loyalty program created successfully',
    type: LoyaltyProgramDto 
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Insufficient permissions' })
  async createLoyaltyProgram(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() createDto: CreateLoyaltyProgramDto,
  ): Promise<LoyaltyProgramDto> {
    if (createDto.tenantId !== tenantId) throw new BadRequestException('Tenant ID mismatch');
    const result = await firstValueFrom(
      this.client.send<NatsResponse<LoyaltyProgramDto>, CreateLoyaltyProgramDto>(
        'crm.loyalty_program.create',
        createDto,
      ),
    );
    return handleNatsResponse(result, 'Error creating loyalty program', HttpStatus.BAD_REQUEST);
  }

  @Get('loyalty-programs/stats')
  @Permissions('crm.loyalty_program.read_stats')
  @ApiOperation({ summary: 'Get loyalty programs statistics for the tenant' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiResponse({ 
    status: 200, 
    description: 'Loyalty programs statistics retrieved successfully',
    type: LoyaltyProgramStatsDto 
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Insufficient permissions' })
  async getLoyaltyProgramsStats(
    @Param('tenantId', ParseUUIDPipe) tenantId: string
  ): Promise<LoyaltyProgramStatsDto> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<LoyaltyProgramStatsDto>, { tenantId: string }>('crm.loyalty_program.stats', {
        tenantId,
      }),
    );
    return handleNatsResponse(result, 'Error getting loyalty program statistics', HttpStatus.BAD_REQUEST);
  }

  @Get('loyalty-programs')
  @Permissions('crm.loyalty_program.list')
  @ApiOperation({ summary: 'List loyalty programs' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number for pagination' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of items per page' })
  @ApiResponse({ status: 200, description: 'Loyalty programs list retrieved successfully', type: LoyaltyProgramsListResponseDto })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Insufficient permissions' })
  async findAllLoyaltyPrograms(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ): Promise<LoyaltyProgramsListResponseDto> {
    const result = await firstValueFrom(
      this.client.send<
        NatsResponse<LoyaltyProgramsListResponseDto>,
        { tenantId: string; page?: number; limit?: number }
      >('crm.loyalty_program.findAll', { tenantId, page, limit }),
    );
    return handleNatsResponse(result, 'Error getting loyalty programs list', HttpStatus.BAD_REQUEST);
  }

  @Get('loyalty-programs/:programId')
  @Permissions('crm.loyalty_program.read')
  @ApiOperation({ summary: 'Get a loyalty program by ID' })
  async findOneLoyaltyProgram(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('programId', ParseUUIDPipe) programId: string,
  ) {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<LoyaltyProgramDto>, { tenantId: string; programId: string }>(
        'crm.loyalty_program.findOne',
        { tenantId, programId },
      ),
    );
    return handleNatsResponse(result, 'Loyalty program not found', HttpStatus.NOT_FOUND);
  }

  @Patch('loyalty-programs/:programId')
  @Permissions('crm.loyalty_program.update')
  @ApiOperation({ summary: 'Update a loyalty program' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiParam({ name: 'programId', description: 'Loyalty program ID' })
  @ApiBody({ type: UpdateLoyaltyProgramDto })
  @ApiResponse({ 
    status: 200, 
    description: 'Loyalty program updated successfully',
    type: LoyaltyProgramDto 
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Insufficient permissions' })
  async updateLoyaltyProgram(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('programId', ParseUUIDPipe) programId: string,
    @Body() updateDto: UpdateLoyaltyProgramDto,
  ): Promise<LoyaltyProgramDto> {
    if (updateDto.tenantId && updateDto.tenantId !== tenantId) throw new BadRequestException('Tenant ID mismatch');
    const result = await firstValueFrom(
      this.client.send<
        NatsResponse<LoyaltyProgramDto>,
        { programId: string; tenantId: string; updateDto: UpdateLoyaltyProgramDto }
      >('crm.loyalty_program.update', { programId, tenantId, updateDto: updateDto }),
    );
    return handleNatsResponse(result, 'Error updating loyalty program', HttpStatus.BAD_REQUEST);
  }

  @Delete('loyalty-programs/:programId')
  @Permissions('crm.loyalty_program.delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a loyalty program' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiParam({ name: 'programId', description: 'Loyalty program ID' })
  @ApiResponse({ 
    status: 204, 
    description: 'Loyalty program deleted successfully' 
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Insufficient permissions' })
  async removeLoyaltyProgram(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('programId', ParseUUIDPipe) programId: string,
  ): Promise<void> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<void>, { tenantId: string; programId: string }>('crm.loyalty_program.remove', {
        tenantId,
        programId,
      }),
    );
    return handleNatsResponse(result, 'Error deleting loyalty program', HttpStatus.BAD_REQUEST);
  }

  @Get('loyalty-programs/:programId/tiers')
  @Permissions('crm.loyalty_program.read')
  @ApiOperation({ summary: 'Get loyalty tiers for a specific program' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiParam({ name: 'programId', description: 'Loyalty program ID' })
  @ApiResponse({ 
    status: 200, 
    description: 'Loyalty tiers retrieved successfully',
    type: LoyaltyTiersListResponseDto 
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Insufficient permissions' })
  async getProgramTiers(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('programId', ParseUUIDPipe) programId: string,
  ): Promise<LoyaltyTiersListResponseDto> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<LoyaltyTiersListResponseDto>, { tenantId: string; programId: string }>(
        'crm.loyalty_program.tiers',
        { tenantId, programId },
      ),
    );
    return handleNatsResponse(result, 'Error getting loyalty program tiers', HttpStatus.BAD_REQUEST);
  }

  @Post('loyalty-programs/calculate-points')
  @Permissions('crm.loyalty_program.calculate_points')
  @ApiOperation({ summary: 'Calculate loyalty points for a booking amount' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiBody({ 
    schema: {
      type: 'object',
      properties: {
        programId: { type: 'string', description: 'Loyalty program ID' },
        bookingAmount: { type: 'number', description: 'Booking amount in smallest currency unit' },
        tierCode: { type: 'string', description: 'Optional tier code for multiplier', nullable: true },
        nightsStayed: { type: 'number', description: 'Optional number of nights stayed', nullable: true },
      },
      required: ['programId', 'bookingAmount'],
    }
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Points calculated successfully',
    schema: {
      type: 'object',
      properties: {
        pointsEarned: { type: 'number' },
        basePoints: { type: 'number' },
        tierMultiplier: { type: 'number' },
        pointsCapped: { type: 'boolean', nullable: true },
        calculationDetails: { 
          type: 'object',
          properties: {
            bookingAmount: { type: 'number' },
            earnRate: { type: 'number' },
            minSpendForEarning: { type: 'number' },
            maxPointsPerTransaction: { type: 'number', nullable: true },
            tierMultiplier: { type: 'number' },
            formula: { type: 'string' },
          }
        }
      }
    }
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Insufficient permissions' })
  async calculatePoints(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() calculateDto: { programId: string; bookingAmount: number; tierCode?: string; nightsStayed?: number },
  ): Promise<any> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<any>, { tenantId: string; programId: string; bookingAmount: number; tierCode?: string; nightsStayed?: number }>(
        'crm.loyalty_program.calculatePoints',
        { tenantId, ...calculateDto },
      ),
    );
    return handleNatsResponse(result, 'Error calculating loyalty points', HttpStatus.BAD_REQUEST);
  }

  // --- Loyalty Tiers (nested under programs) ---
  @Post('loyalty-programs/:programId/tiers')
  @Permissions('crm.loyalty_tier.create') // or crm.loyalty_program.update_tiers
  @ApiOperation({ summary: 'Add a tier to a loyalty program' })
  async addLoyaltyTier(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('programId', ParseUUIDPipe) programId: string,
    @Body() createDto: CreateLoyaltyTierDto,
  ) {
    const result = await firstValueFrom(
      this.client.send<
        NatsResponse<LoyaltyTierDto>,
        { programId: string; tenantId: string; createTierDto: CreateLoyaltyTierDto }
      >('crm.loyalty_program.tier.add', { programId, tenantId, createTierDto: createDto }),
    );
    return handleNatsResponse(result, 'Error adding loyalty tier', HttpStatus.BAD_REQUEST);
  }

  @Patch('loyalty-programs/:programId/tiers/:tierId')
  @Permissions('crm.loyalty_tier.update') // or crm.loyalty_program.update_tiers
  @ApiOperation({ summary: 'Update a tier in a loyalty program' })
  async updateLoyaltyTier(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('programId', ParseUUIDPipe) programId: string,
    @Param('tierId', ParseUUIDPipe) tierId: string,
    @Body() updateDto: UpdateLoyaltyTierDto,
  ) {
    const result = await firstValueFrom(
      this.client.send<
        NatsResponse<LoyaltyTierDto>,
        { programId: string; tierId: string; tenantId: string; updateTierDto: UpdateLoyaltyTierDto }
      >('crm.loyalty_program.tier.update', {
        programId,
        tierId,
        tenantId,
        updateTierDto: updateDto,
      }),
    );
    return handleNatsResponse(result, 'Error updating loyalty tier', HttpStatus.BAD_REQUEST);
  }

  @Delete('loyalty-programs/:programId/tiers/:tierId')
  @Permissions('crm.loyalty_tier.delete') // or crm.loyalty_program.update_tiers
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove a tier from a loyalty program' })
  async removeLoyaltyTier(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('programId', ParseUUIDPipe) programId: string,
    @Param('tierId', ParseUUIDPipe) tierId: string,
  ) {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<void>, { tenantId: string; programId: string; tierId: string }>(
        'crm.loyalty_program.tier.remove',
        { tenantId, programId, tierId },
      ),
    );
    return handleNatsResponse(result, 'Error deleting loyalty tier', HttpStatus.BAD_REQUEST);
  }

  // --- Loyalty Members ---
  @Post('loyalty-members')
  @HttpCode(HttpStatus.CREATED)
  @Permissions('crm.loyalty_member.create')
  @ApiOperation({ summary: 'Enroll into a loyalty program (simple enrollment)' })
  @ApiBody({ type: EnrollLoyaltyMemberDto })
  @ApiResponse({
    status: 201,
    description: 'Loyalty member enrolled successfully.',
    type: LoyaltyMemberDto,
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Insufficient permissions' })
  async enrollLoyaltyMember(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() enrollDto: EnrollLoyaltyMemberDto,
    @Req() req: { user?: { email?: string } },
  ): Promise<LoyaltyMemberDto> {
    let customerId = enrollDto.customerId;

    // If no customerId provided, try to find or create customer
    if (!customerId) {
      let customerEmail = enrollDto.customerEmail;
      let customerFirstName = enrollDto.customerFirstName;
      let customerLastName = enrollDto.customerLastName;

      // If no customer details provided, use JWT token information
      if (!customerEmail && req.user?.email) {
        customerEmail = req.user.email;
        // Extract names from email if not provided
        if (!customerFirstName || !customerLastName) {
          const emailParts = req.user.email.split('@')[0].split('.');
          customerFirstName = customerFirstName || emailParts[0] || 'Guest';
          customerLastName = customerLastName || emailParts[1] || 'User';
        }
      }

      if (!customerEmail) {
        throw new BadRequestException('Customer ID, customer email, or valid JWT token with email is required');
      }

      // Try to find existing customer by email first
      try {
        const existingCustomerResult = await firstValueFrom(
          this.client.send<NatsResponse<CustomerDto>, { tenantId: string; email: string }>('crm.customer.findByEmail', {
            tenantId,
            email: customerEmail,
          }),
        );

        const existingCustomer = handleNatsResponse(existingCustomerResult, '', HttpStatus.NOT_FOUND);
        if (existingCustomer && existingCustomer.id) {
          // findByEmail returns CustomerDto directly
          customerId = existingCustomer.id;
        } else {
          throw new Error('Customer not found');
        }
      } catch (_error) {
        // Customer not found, create a new one
        const createCustomerDto: CreateCustomerDto = {
          tenantId,
          firstName: customerFirstName || 'Guest',
          lastName: customerLastName || 'User',
          email: customerEmail,
        };

        const customerResult = await firstValueFrom(
          this.client.send<NatsResponse<CustomerDto>, CreateCustomerDto>('crm.customer.create', createCustomerDto),
        );

        const newCustomer = handleNatsResponse(customerResult, 'Error creating customer', HttpStatus.BAD_REQUEST);
        if (!newCustomer || !newCustomer.id) {
          throw new BadRequestException('Failed to create customer - invalid response structure');
        }
        customerId = newCustomer.id;
      }
    }

    // Now enroll in loyalty program
    const createLoyaltyMemberDto: CreateLoyaltyMemberDto = {
      tenantId,
      customerId,
      programId: enrollDto.programId,
      membershipId: `MEMBER-${Date.now()}`,
      joinDate: new Date().toISOString(),
      isActive: true,
    };

    const result = await firstValueFrom(
      this.client.send<NatsResponse<LoyaltyMemberDto>, CreateLoyaltyMemberDto>(
        'crm.loyalty_member.enroll',
        createLoyaltyMemberDto,
      ),
    );

    const loyaltyMember = handleNatsResponse(result, 'Error enrolling loyalty member', HttpStatus.BAD_REQUEST);

    if (!loyaltyMember || !loyaltyMember.id) {
      throw new BadRequestException('Failed to enroll loyalty member - invalid response structure');
    }

    // Award initial points if specified
    if (enrollDto.initialPoints && enrollDto.initialPoints > 0) {
      const pointsDto: CreateLoyaltyTransactionDto = {
        tenantId,
        memberId: loyaltyMember.id,
        transactionType: 'EARN_POINTS',
        pointsEarned: enrollDto.initialPoints,
        description: 'Welcome bonus points',
        transactionDate: new Date(),
      };

      try {
        await firstValueFrom(
          this.client.send<NatsResponse<void>, CreateLoyaltyTransactionDto>(
            'crm.loyalty_transaction.create',
            pointsDto,
          ),
        );
      } catch (pointsError) {
        // Log error but don't fail the enrollment
        console.error('Failed to award initial points:', pointsError);
      }
    }

    return loyaltyMember;
  }

  @Get('loyalty-members/stats')
  @Permissions('crm.loyalty_member.read_stats')
  @ApiOperation({ summary: 'Get loyalty members statistics for the tenant' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiResponse({
    status: 200,
    description: 'Loyalty members statistics.',
    type: LoyaltyMemberStatsDto,
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Insufficient permissions' })
  async getLoyaltyMembersStats(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
  ): Promise<LoyaltyMemberStatsDto> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<LoyaltyMemberStatsDto>, { tenantId: string }>('crm.loyalty_member.stats', {
        tenantId,
      }),
    );
    return handleNatsResponse(result, 'Error getting loyalty member statistics', HttpStatus.BAD_REQUEST);
  }

  @Get('loyalty-members')
  @Permissions('crm.loyalty_member.list_all_for_tenant') // Updated permission
  @ApiOperation({ summary: 'List all loyalty members for the tenant' }) // Updated summary
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiQuery({ name: 'search', required: false, type: String, description: 'Search by name, email, or membership ID' })
  @ApiQuery({ name: 'programId', required: false, description: 'Filter by loyalty program ID', type: String })
  @ApiQuery({ name: 'isActive', required: false, type: String, description: 'Filter by active status (true/false)' })
  @ApiQuery({ name: 'tierId', required: false, type: String, description: 'Filter by tier ID' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number for pagination' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of items per page' })
  @ApiResponse({
    status: 200,
    description: 'List of loyalty members.',
    type: LoyaltyMembersListResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Insufficient permissions' })
  async findAllLoyaltyMembersForTenant(
    // Renamed from findAllLoyaltyMembers
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query() query: ListLoyaltyMembersQueryDto,
  ): Promise<LoyaltyMembersListResponseDto> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<LoyaltyMembersListResponseDto>, { tenantId: string } & ListLoyaltyMembersQueryDto>(
        'crm.loyalty_member.findAllByTenant',
        {
          tenantId,
          ...query,
        },
      ),
    );
    return handleNatsResponse(result, 'Error getting loyalty members list', HttpStatus.BAD_REQUEST);
  }

  @Get('loyalty-members/:memberId')
  @Permissions('crm.loyalty_member.read')
  @ApiOperation({ summary: 'Get a specific loyalty member by ID' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiParam({ name: 'memberId', description: 'Loyalty Member ID', type: String })
  @ApiResponse({
    status: 200,
    description: 'Loyalty member details.',
    type: LoyaltyMemberDto,
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Insufficient permissions' })
  @ApiResponse({ status: 404, description: 'Loyalty member not found' })
  async findOneLoyaltyMember(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('memberId', ParseUUIDPipe) memberId: string,
  ): Promise<LoyaltyMemberDto> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<LoyaltyMemberDto>, { tenantId: string; memberId: string }>(
        'crm.loyalty_member.findOneById',
        { tenantId, memberId },
      ),
    );
    return handleNatsResponse(result, 'Loyalty member not found', HttpStatus.NOT_FOUND);
  }

  @Get('loyalty-members/membership/:membershipId') // New method
  @Permissions('crm.loyalty_member.read_by_membership_id')
  @ApiOperation({ summary: 'Get a loyalty member by their unique Membership ID' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiParam({ name: 'membershipId', description: 'Unique Membership ID', type: String })
  @ApiResponse({
    status: 200,
    description: 'Loyalty member details.',
    type: LoyaltyMemberDto,
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Insufficient permissions' })
  @ApiResponse({ status: 404, description: 'Loyalty member not found' })
  async findLoyaltyMemberByMembershipId(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('membershipId') membershipId: string,
  ): Promise<LoyaltyMemberDto> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<LoyaltyMemberDto>, { tenantId: string; membershipId: string }>(
        'crm.loyalty_member.findByMembershipId',
        { tenantId, membershipId },
      ),
    );
    return handleNatsResponse(result, 'Loyalty member not found', HttpStatus.NOT_FOUND);
  }

  // This defines a route like /crm/tenants/:tenantId/customers/:customerId/loyalty-members
  @Get('customers/:customerId/loyalty-members') // New method
  @Permissions('crm.loyalty_member.list_for_customer')
  @ApiOperation({ summary: 'List loyalty memberships for a specific customer' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiParam({ name: 'customerId', description: 'Customer ID', type: String })
  @ApiQuery({ name: 'programId', required: false, description: 'Filter by loyalty program ID', type: String })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number for pagination' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of items per page' })
  @ApiResponse({
    status: 200,
    description: 'List of customer loyalty memberships.',
    type: LoyaltyMembersListResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Insufficient permissions' })
  async findAllLoyaltyMembersForCustomer(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('customerId', ParseUUIDPipe) customerId: string,
    @Query('programId') programId?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ): Promise<LoyaltyMembersListResponseDto> {
    const result = await firstValueFrom(
      this.client.send<
        NatsResponse<LoyaltyMembersListResponseDto>,
        { tenantId: string; customerId: string; programId?: string; page?: number; limit?: number }
      >('crm.loyalty_member.findAllByCustomer', { tenantId, customerId, programId, page, limit }),
    );
    return handleNatsResponse(result, 'Error getting customer loyalty memberships', HttpStatus.BAD_REQUEST);
  }

  @Patch('loyalty-members/:memberId')
  @Permissions('crm.loyalty_member.update')
  @ApiOperation({ summary: 'Update a loyalty member' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiParam({ name: 'memberId', description: 'Loyalty Member ID', type: String })
  @ApiBody({ type: UpdateLoyaltyMemberDto })
  @ApiResponse({
    status: 200,
    description: 'Loyalty member updated successfully.',
    type: LoyaltyMemberDto,
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Insufficient permissions' })
  async updateLoyaltyMember(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('memberId', ParseUUIDPipe) memberId: string,
    @Body() updateLoyaltyMemberDto: UpdateLoyaltyMemberDto, // DTO name updated for clarity
  ): Promise<LoyaltyMemberDto> {
    if (updateLoyaltyMemberDto.tenantId && updateLoyaltyMemberDto.tenantId !== tenantId) {
      throw new BadRequestException('Tenant ID mismatch in API Gateway for loyalty member update.');
    }
    const result = await firstValueFrom(
      this.client.send<
        NatsResponse<LoyaltyMemberDto>,
        { memberId: string; tenantId: string; updateDto: UpdateLoyaltyMemberDto }
      >('crm.loyalty_member.updateDetails', {
        memberId,
        tenantId,
        updateDto: updateLoyaltyMemberDto,
      }),
    );
    return handleNatsResponse(result, 'Error updating loyalty member', HttpStatus.BAD_REQUEST);
  }

  @Delete('loyalty-members/:memberId')
  @Permissions('crm.loyalty_member.delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove a loyalty member' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiParam({ name: 'memberId', description: 'Loyalty Member ID', type: String })
  @ApiResponse({ status: 204, description: 'Loyalty member removed successfully.' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Insufficient permissions' })
  @ApiResponse({ status: 404, description: 'Loyalty member not found' })
  async removeLoyaltyMember(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('memberId', ParseUUIDPipe) memberId: string,
  ): Promise<void> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<void>, { tenantId: string; memberId: string }>('crm.loyalty_member.removeMember', {
        tenantId,
        memberId,
      }),
    );
    return handleNatsResponse(result, 'Error removing loyalty member', HttpStatus.BAD_REQUEST);
  }

  // --- Loyalty Transactions ---
  @Post('loyalty-transactions')
  @Permissions('crm.loyalty_transaction.create')
  @ApiOperation({ summary: 'Create a loyalty transaction' })
  @ApiBody({ type: CreateLoyaltyTransactionDto })
  @ApiResponse({ status: 201, description: 'Loyalty transaction created successfully.' })
  @ApiResponse({ status: 400, description: 'Bad Request.' })
  async createLoyaltyTransaction(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() createDto: CreateLoyaltyTransactionDto,
  ) {
    if (createDto.tenantId !== tenantId) {
      throw new BadRequestException('Tenant ID mismatch in API Gateway for loyalty transaction creation.');
    }
    // Ensure all required fields for the NATS payload are present in createDto as per crm-service handler
    const result = await firstValueFrom(
      this.client.send<NatsResponse<LoyaltyTransactionDto>, CreateLoyaltyTransactionDto>(
        'crm.loyalty_transaction.create',
        createDto,
      ),
    );
    return handleNatsResponse(result, 'Error creating loyalty transaction', HttpStatus.BAD_REQUEST);
  }

  @Get('loyalty-transactions')
  @Permissions('crm.loyalty_transaction.list_all_for_tenant') // More specific permission
  @ApiOperation({ summary: 'List all loyalty transactions for the tenant' })
  @ApiQuery({
    name: 'type',
    required: false,
    description: 'Filter by transaction type (e.g., EARN_POINTS, REDEEM_POINTS)',
    type: String,
  }) // Assuming type is string here, adjust if enum object used
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number for pagination' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of items per page' })
  @ApiResponse({ status: 200, description: 'List of loyalty transactions for the tenant.' })
  async findAllLoyaltyTransactionsForTenant(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query() query: ListLoyaltyTransactionsQueryDto,
  ): Promise<LoyaltyTransactionsListResponseDto> {
    const result = await firstValueFrom(
      this.client.send<
        NatsResponse<LoyaltyTransactionsListResponseDto>,
        { tenantId: string } & ListLoyaltyTransactionsQueryDto
      >('crm.loyalty_transaction.findAllByTenant', {
        tenantId,
        ...query,
      }),
    );
    return handleNatsResponse(result, 'Error getting loyalty transactions list', HttpStatus.BAD_REQUEST);
  }

  @Get('loyalty-transactions/:transactionId')
  @Permissions('crm.loyalty_transaction.read')
  @ApiOperation({ summary: 'Get a specific loyalty transaction by ID' })
  @ApiParam({ name: 'transactionId', description: 'Loyalty Transaction ID', type: String })
  @ApiResponse({ status: 200, description: 'Loyalty transaction details.' })
  @ApiResponse({ status: 404, description: 'Loyalty transaction not found.' })
  async findOneLoyaltyTransaction(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('transactionId', ParseUUIDPipe) transactionId: string,
  ) {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<LoyaltyTransactionDto>, { tenantId: string; transactionId: string }>(
        'crm.loyalty_transaction.findOneById',
        { tenantId, transactionId },
      ),
    );
    return handleNatsResponse(result, 'Loyalty transaction not found', HttpStatus.NOT_FOUND);
  }

  // Route to get transactions for a specific loyalty member (customer)
  // Path: /crm/tenants/:tenantId/customers/:customerId/loyalty-transactions
  @Get('customers/:customerId/loyalty-transactions')
  @Permissions('crm.loyalty_transaction.list_for_member') // Or crm.customer.read_loyalty_transactions
  @ApiOperation({ summary: 'List all loyalty transactions for a specific customer (loyalty member)' })
  @ApiParam({ name: 'customerId', description: 'Customer ID (who is the loyalty member)', type: String })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number for pagination' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of items per page' })
  @ApiResponse({ status: 200, description: 'List of loyalty transactions for the customer.' })
  @ApiResponse({ status: 404, description: 'Customer or loyalty member not found.' })
  async findAllLoyaltyTransactionsForCustomer(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('customerId', ParseUUIDPipe) customerId: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    // Use the new NATS pattern that finds loyalty member by customerId
    const result = await firstValueFrom(
      this.client.send<
        NatsResponse<LoyaltyTransactionsListResponseDto>,
        { tenantId: string; customerId: string; page?: number; limit?: number }
      >('crm.loyalty_transaction.findAllByCustomer', { tenantId, customerId, page, limit }),
    );
    return handleNatsResponse(
      result,
      'No loyalty member found for this customer. The customer is not enrolled in any loyalty program.',
      HttpStatus.NOT_FOUND,
    );
  }

  // Route to get transactions for a specific loyalty program
  // Path: /crm/tenants/:tenantId/loyalty-programs/:programId/transactions
  @Get('loyalty-programs/:programId/transactions')
  @Permissions('crm.loyalty_transaction.list_for_program')
  @ApiOperation({ summary: 'List all loyalty transactions for a specific loyalty program' })
  @ApiParam({ name: 'programId', description: 'Loyalty Program ID', type: String })
  @ApiQuery({ name: 'type', required: false, type: String, description: 'Filter by transaction type (e.g., EARN_POINTS, REDEEM_POINTS)' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number for pagination' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of items per page' })
  @ApiResponse({ status: 200, description: 'List of loyalty transactions for the program.' })
  @ApiResponse({ status: 404, description: 'Loyalty program not found.' })
  async findAllLoyaltyTransactionsForProgram(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('programId', ParseUUIDPipe) programId: string,
    @Query('type') type?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    const request: FindAllTransactionsByProgramRequest = {
      tenantId,
      programId,
      type: type as any, // Type assertion for string to LoyaltyTransactionType
      page,
      limit
    };
    const result = await firstValueFrom(
      this.client.send<
        NatsResponse<LoyaltyTransactionsListResponse>,
        FindAllTransactionsByProgramRequest
      >('crm.loyalty_transaction.findAllByProgram', request),
    );
    return handleNatsResponse(
      result,
      'Error getting loyalty program transactions',
      HttpStatus.BAD_REQUEST,
    );
  }

  // === MARKETING ENDPOINTS ===

  // Email Marketing
  @Get('marketing/stats')
  @Permissions('crm.marketing.read_stats')
  @ApiOperation({ summary: 'Get marketing statistics with optional date filtering' })
  @ApiResponse({ status: 200, description: 'Marketing statistics.', type: MarketingStatsDto })
  @ApiQuery({ name: 'startDate', required: false, type: String, description: 'Start date for filtering (ISO string)' })
  @ApiQuery({ name: 'endDate', required: false, type: String, description: 'End date for filtering (ISO string)' })
  @ApiQuery({
    name: 'campaignType',
    required: false,
    enum: ['email', 'sms', 'all'],
    description: 'Filter by campaign type',
  })
  @ApiQuery({
    name: 'includeHistorical',
    required: false,
    type: Boolean,
    description: 'Include historical performance data',
  })
  async getMarketingStats(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('campaignType') campaignType?: 'email' | 'sms' | 'all',
    @Query('includeHistorical') includeHistorical?: boolean,
  ) {
    const queryParams = {
      tenantId,
      ...(startDate && { startDate }),
      ...(endDate && { endDate }),
      ...(campaignType && { campaignType }),
      ...(includeHistorical !== undefined && { includeHistorical }),
    };

    const result = await firstValueFrom(
      this.client.send<NatsResponse<MarketingStatsDto>, typeof queryParams>('crm.marketing.stats', queryParams),
    );
    return handleNatsResponse(result, 'Error getting marketing statistics', HttpStatus.BAD_REQUEST);
  }

  @Get('marketing/email-campaigns')
  @Permissions('crm.marketing.list_email_campaigns')
  @ApiOperation({ summary: 'List email campaigns' })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'createdFrom', required: false })
  @ApiQuery({ name: 'createdTo', required: false })
  @ApiResponse({
    status: 200,
    description: 'Email campaigns list retrieved successfully',
    type: EmailCampaignsListResponseDto
  })
  async getEmailCampaigns(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('status') status?: string,
    @Query('createdFrom') createdFrom?: string,
    @Query('createdTo') createdTo?: string,
  ) {
    const result = await firstValueFrom(
      this.client.send<
        NatsResponse<EmailCampaignsListResponseDto>,
        { tenantId: string; status?: string; createdFrom?: string; createdTo?: string }
      >('crm.email_marketing.campaigns.findAll', {
        tenantId,
        status,
        createdFrom,
        createdTo,
      }),
    );
    return handleNatsResponse(result, 'Error getting email campaigns', HttpStatus.BAD_REQUEST);
  }

  @Post('marketing/email-campaigns')
  @Permissions('crm.marketing.create_email_campaign')
  @ApiOperation({ summary: 'Create email campaign' })
  @ApiResponse({
    status: 201,
    description: 'Email campaign created successfully',
    type: EmailCampaignDto
  })
  async createEmailCampaign(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() createDto: CreateEmailCampaignDto,
  ): Promise<EmailCampaignDto> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<EmailCampaignDto>, { tenantId: string } & CreateEmailCampaignDto>(
        'crm.email_marketing.campaigns.create',
        {
          tenantId,
          ...createDto,
        },
      ),
    );
    return handleNatsResponse(result, 'Error creating email campaign', HttpStatus.BAD_REQUEST);
  }

  // SMS Marketing
  @Get('marketing/sms-campaigns')
  @Permissions('crm.marketing.list_sms_campaigns')
  @ApiOperation({ summary: 'List SMS campaigns' })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'createdFrom', required: false })
  @ApiQuery({ name: 'createdTo', required: false })
  @ApiResponse({
    status: 200,
    description: 'SMS campaigns list retrieved successfully',
    type: SMSCampaignsListResponseDto
  })
  async getSmsCampaigns(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('status') status?: string,
    @Query('createdFrom') createdFrom?: string,
    @Query('createdTo') createdTo?: string,
  ) {
    const result = await firstValueFrom(
      this.client.send<
        NatsResponse<SMSCampaignsListResponseDto>,
        { tenantId: string; status?: string; createdFrom?: string; createdTo?: string }
      >('crm.sms_marketing.campaigns.findAll', {
        tenantId,
        status,
        createdFrom,
        createdTo,
      }),
    );
    return handleNatsResponse(result, 'Error getting SMS campaigns', HttpStatus.BAD_REQUEST);
  }

  @Post('marketing/sms-campaigns')
  @Permissions('crm.marketing.create_sms_campaign')
  @ApiOperation({ summary: 'Create SMS campaign' })
  @ApiResponse({
    status: 201,
    description: 'SMS campaign created successfully',
    type: SMSCampaignDto
  })
  async createSmsCampaign(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() createDto: CreateSMSCampaignDto,
  ): Promise<SMSCampaignDto> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<SMSCampaignDto>, { tenantId: string } & CreateSMSCampaignDto>(
        'crm.sms_marketing.campaigns.create',
        {
          tenantId,
          ...createDto,
        },
      ),
    );
    return handleNatsResponse(result, 'Error creating SMS campaign', HttpStatus.BAD_REQUEST);
  }

  // Marketing Automation
  @Get('marketing/automation-rules')
  @Permissions('crm.marketing.list_automation_rules')
  @ApiOperation({ summary: 'List automation rules' })
  @ApiResponse({
    status: 200,
    description: 'Automation rules list retrieved successfully',
    type: AutomationRulesListResponseDto
  })
  async getAutomationRules(@Param('tenantId', ParseUUIDPipe) tenantId: string) {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<AutomationRulesListResponseDto>, { tenantId: string }>(
        'crm.marketing.automation.findAll',
        {
          tenantId,
        },
      ),
    );
    return handleNatsResponse(result, 'Error getting automation rules', HttpStatus.BAD_REQUEST);
  }

  @Post('marketing/automation-rules')
  @Permissions('crm.marketing.create_automation_rule')
  @ApiOperation({ summary: 'Create automation rule' })
  @ApiResponse({
    status: 201,
    description: 'Automation rule created successfully',
    type: AutomationRuleDto
  })
  async createAutomationRule(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() createDto: CreateAutomationRuleDto,
  ): Promise<AutomationRuleDto> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<AutomationRuleDto>, { tenantId: string } & CreateAutomationRuleDto>(
        'crm.marketing.automation.create',
        {
          tenantId,
          ...createDto,
        },
      ),
    );
    return handleNatsResponse(result, 'Error creating automation rule', HttpStatus.BAD_REQUEST);
  }

  // === FEEDBACK ENDPOINTS ===

  @Get('feedback/stats')
  @Permissions('crm.feedback.read_stats')
  @ApiOperation({ summary: 'Get feedback statistics' })
  @ApiResponse({
    status: 200,
    description: 'Feedback statistics retrieved successfully',
    type: FeedbackStatsDto,
  })
  async getFeedbackStats(@Param('tenantId', ParseUUIDPipe) tenantId: string) {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<FeedbackStatsDto>, { tenantId: string }>('crm.feedback.stats', { tenantId }),
    );
    return handleNatsResponse(result, 'Error getting feedback statistics', HttpStatus.BAD_REQUEST);
  }

  @Get('feedback')
  @Permissions('crm.feedback.list')
  @ApiOperation({ summary: 'List customer feedback' })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'category', required: false })
  @ApiQuery({ name: 'priority', required: false })
  @ApiQuery({ name: 'createdFrom', required: false })
  @ApiQuery({ name: 'createdTo', required: false })
  @ApiResponse({
    status: 200,
    description: 'Feedback list retrieved successfully',
    type: FeedbackListResponseDto,
  })
  async getFeedback(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('status') status?: string,
    @Query('category') category?: string,
    @Query('priority') priority?: string,
    @Query('createdFrom') createdFrom?: string,
    @Query('createdTo') createdTo?: string,
  ) {
    const result = await firstValueFrom(
      this.client.send<
        NatsResponse<FeedbackListResponseDto>,
        {
          tenantId: string;
          status?: string;
          category?: string;
          priority?: string;
          createdFrom?: string;
          createdTo?: string;
        }
      >('crm.feedback.findAll', {
        tenantId,
        status,
        category,
        priority,
        createdFrom,
        createdTo,
      }),
    );
    return handleNatsResponse(result, 'Error getting feedback list', HttpStatus.BAD_REQUEST);
  }

  @Patch('feedback/:feedbackId/respond')
  @Permissions('crm.feedback.respond')
  @ApiOperation({ summary: 'Respond to feedback' })
  @ApiResponse({
    status: 200,
    description: 'Feedback response recorded successfully',
    type: RespondToFeedbackDto,
  })
  async respondToFeedback(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('feedbackId', ParseUUIDPipe) feedbackId: string,
    @Body() responseDto: RespondToFeedbackDto,
  ): Promise<RespondToFeedbackDto> {
    const result = await firstValueFrom(
      this.client.send<
        NatsResponse<RespondToFeedbackDto>,
        { tenantId: string; feedbackId: string } & RespondToFeedbackDto
      >('crm.feedback.respond', {
        tenantId,
        feedbackId,
        ...responseDto,
      }),
    );
    return handleNatsResponse(result, 'Error responding to feedback', HttpStatus.BAD_REQUEST);
  }

  @Get('nps-responses')
  @Permissions('crm.feedback.list_nps')
  @ApiOperation({ summary: 'List NPS responses' })
  @ApiQuery({ name: 'createdFrom', required: false })
  @ApiQuery({ name: 'createdTo', required: false })
  @ApiResponse({
    status: 200,
    description: 'NPS responses retrieved successfully',
    type: NPSResponsesListResponseDto,
  })
  async getNpsResponses(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('createdFrom') createdFrom?: string,
    @Query('createdTo') createdTo?: string,
  ) {
    const result = await firstValueFrom(
      this.client.send<
        NatsResponse<NPSResponsesListResponseDto>,
        { tenantId: string; createdFrom?: string; createdTo?: string }
      >('crm.feedback.nps.findAll', {
        tenantId,
        createdFrom,
        createdTo,
      }),
    );
    return handleNatsResponse(result, 'Error getting NPS responses', HttpStatus.BAD_REQUEST);
  }

  // === SEGMENTATION ENDPOINTS ===

  @Get('customer-segments/stats')
  @Permissions('crm.segmentation.read_stats')
  @ApiOperation({ summary: 'Get segmentation statistics' })
  @ApiResponse({
    status: 200,
    description: 'Segmentation statistics',
    type: CustomerSegmentationStatsDto
  })
  async getSegmentationStats(@Param('tenantId', ParseUUIDPipe) tenantId: string) {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<CustomerSegmentationStatsDto>, { tenantId: string }>('crm.segmentation.stats', {
        tenantId,
      }),
    );
    return handleNatsResponse(result, 'Error getting segmentation statistics', HttpStatus.BAD_REQUEST);
  }

  @Get('customer-segments')
  @Permissions('crm.segmentation.list_segments')
  @ApiOperation({ summary: 'List customer segments' })
  @ApiQuery({ name: 'type', required: false })
  @ApiQuery({ name: 'status', required: false })
  @ApiResponse({
    status: 200,
    description: 'List of customer segments',
    type: CustomerSegmentsListResponseDto
  })
  async getCustomerSegments(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('type') type?: string,
    @Query('status') status?: string,
  ): Promise<CustomerSegmentsListResponseDto> {
    const result = await firstValueFrom(
      this.client.send<
        NatsResponse<CustomerSegmentsListResponseDto>,
        { tenantId: string; type?: string; status?: string }
      >('crm.segmentation.segments.findAll', {
        tenantId,
        type,
        status,
      }),
    );
    return handleNatsResponse(result, 'Error getting customer segments', HttpStatus.BAD_REQUEST);
  }

  @Post('customer-segments')
  @Permissions('crm.segmentation.create_segment')
  @ApiOperation({ summary: 'Create customer segment' })
  @ApiResponse({
    status: 201,
    description: 'Segment created',
    type: CustomerSegmentDto
  })
  async createCustomerSegment(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() createDto: CreateCustomerSegmentDto,
  ): Promise<CustomerSegmentDto> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<CustomerSegmentDto>, { tenantId: string } & CreateCustomerSegmentDto>(
        'crm.segmentation.segments.create',
        {
          tenantId,
          ...createDto,
        },
      ),
    );
    return handleNatsResponse(result, 'Error creating customer segment', HttpStatus.BAD_REQUEST);
  }

  @Patch('customer-segments/:segmentId')
  @Permissions('crm.segmentation.update_segment')
  @ApiOperation({ summary: 'Update customer segment' })
  @ApiResponse({
    status: 200,
    description: 'Segment updated',
    type: CustomerSegmentDto
  })
  async updateCustomerSegment(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('segmentId', ParseUUIDPipe) segmentId: string,
    @Body() updateDto: UpdateCustomerSegmentDto,
  ): Promise<CustomerSegmentDto> {
    const result = await firstValueFrom(
      this.client.send<
        NatsResponse<CustomerSegmentDto>,
        { tenantId: string; segmentId: string } & UpdateCustomerSegmentDto
      >('crm.segmentation.segments.update', {
        tenantId,
        segmentId,
        ...updateDto,
      }),
    );
    return handleNatsResponse(result, 'Error updating customer segment', HttpStatus.BAD_REQUEST);
  }

  @Post('customer-segments/:segmentId/recalculate')
  @Permissions('crm.segmentation.recalculate_segment')
  @ApiOperation({ summary: 'Recalculate customer segment' })
  @ApiParam({ name: 'tenantId', required: true })
  @ApiParam({ name: 'segmentId', required: true })
  @ApiResponse({
    status: 200,
    description: 'Segment recalculated successfully',
    type: MessageResponseDto
  })
  async recalculateSegment(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('segmentId', ParseUUIDPipe) segmentId: string,
  ) {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<{ message: string }>, { tenantId: string; segmentId: string }>(
        'crm.segmentation.segments.recalculate',
        {
          tenantId,
          segmentId,
        },
      ),
    );
    return handleNatsResponse(result, 'Error recalculating customer segment', HttpStatus.BAD_REQUEST);
  }

  @Get('customer-segments/:segmentId/members')
  @Permissions('crm.segmentation.list_segment_members')
  @ApiOperation({ summary: 'List segment members' })
  @ApiResponse({
    status: 200,
    description: 'Segment members',
    type: SegmentMembersListResponseDto
  })
  async getSegmentMembers(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('segmentId', ParseUUIDPipe) segmentId: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    const result = await firstValueFrom(
      this.client.send<
        NatsResponse<SegmentMembersListResponseDto>,
        { tenantId: string; segmentId: string; page?: number; limit?: number }
      >('crm.segmentation.segments.members', {
        tenantId,
        segmentId,
        page,
        limit,
      }),
    );
    return handleNatsResponse(result, 'Error getting segment members', HttpStatus.BAD_REQUEST);
  }

  // === ADDITIONAL CUSTOMER ENDPOINTS ===

  @Get('customers/:customerId/bookings')
  @Permissions('crm.customer.read_bookings')
  @ApiOperation({ summary: 'Get customer bookings' })
  async getCustomerBookings(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('customerId', ParseUUIDPipe) customerId: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    const result = await firstValueFrom(
      this.client.send<
        NatsResponse<CustomerBookingsResponseDto>,
        { tenantId: string; customerId: string; page?: number; limit?: number }
      >('booking.customer.bookings', {
        tenantId,
        customerId,
        page,
        limit,
      }),
    );
    return handleNatsResponse(result, 'Error getting customer bookings', HttpStatus.BAD_REQUEST);
  }

  @Get('customers/:customerId/interactions')
  @Permissions('crm.customer.read_interactions')
  @ApiOperation({
    summary: 'Get customer interactions with filtering and pagination',
    description:
      'Retrieve customer interactions with support for filtering by type, status, priority, date range, and pagination',
  })
  @ApiResponse({
    status: 200,
    description: 'Customer interactions retrieved successfully.',
    type: CustomerInteractionsResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Bad Request - Invalid parameters' })
  @ApiResponse({ status: 404, description: 'Customer not found' })
  async getCustomerInteractions(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('customerId', ParseUUIDPipe) customerId: string,
    @Query() query: GetCustomerInteractionsQueryDto,
  ): Promise<CustomerInteractionsResponseDto> {
    const result = await firstValueFrom(
      this.client.send<
        NatsResponse<CustomerInteractionsResponseDto>,
        {
          tenantId: string;
          customerId: string;
          filters: GetCustomerInteractionsQueryDto;
        }
      >('crm.customer.interactions', { tenantId, customerId, filters: query }),
    );
    return handleNatsResponse(result, 'Error getting customer interactions', HttpStatus.BAD_REQUEST);
  }

  // === ANALYTICS ENDPOINTS ===

  @Get('customer-analytics')
  @HttpCode(HttpStatus.OK)
  @Permissions('crm.analytics.read_customer_analytics')
  @ApiOperation({ summary: 'Get comprehensive customer analytics' })
  @ApiQuery({
    name: 'startDate',
    required: false,
    description: 'Start date (YYYY-MM-DD)',
  })
  @ApiQuery({
    name: 'endDate',
    required: false,
    description: 'End date (YYYY-MM-DD)',
  })
  @ApiQuery({
    name: 'segment',
    required: false,
    enum: ['vip', 'frequent', 'corporate', 'leisure', 'all'],
    description: 'Customer segment filter',
  })
  @ApiResponse({
    status: 200,
    description: 'Customer analytics retrieved successfully',
    type: CustomerAnalyticsResponseDto,
  })
  async getCustomerAnalytics(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('segment') segment?: string,
  ) {
    const result = await firstValueFrom(
      this.client.send<
        NatsResponse<CustomerAnalyticsResponseDto>,
        { tenantId: string; startDate?: string; endDate?: string; segment?: string }
      >('crm.analytics.customer_analytics', {
        tenantId,
        startDate,
        endDate,
        segment,
      }),
    );
    return handleNatsResponse(result, 'Error getting customer analytics', HttpStatus.BAD_REQUEST);
  }

  @Get('customer-analytics/export')
  @HttpCode(HttpStatus.OK)
  @Permissions('crm.analytics.export_customer_analytics')
  @ApiOperation({ summary: 'Export customer analytics data' })
  @ApiQuery({
    name: 'format',
    required: true,
    enum: ['csv', 'excel', 'pdf'],
    description: 'Export file format',
  })
  @ApiQuery({
    name: 'startDate',
    required: false,
    description: 'Start date (YYYY-MM-DD)',
  })
  @ApiQuery({
    name: 'endDate',
    required: false,
    description: 'End date (YYYY-MM-DD)',
  })
  @ApiQuery({
    name: 'segment',
    required: false,
    description: 'Customer segment filter',
  })
  @ApiQuery({
    name: 'preserveDecimals',
    required: false,
    type: Boolean,
    description: 'Preserve decimal precision in export',
  })
  @ApiQuery({
    name: 'dateFormat',
    required: false,
    enum: ['iso', 'display'],
    description: 'Date format in export file',
  })
  @ApiQuery({
    name: 'includeCharts',
    required: false,
    type: Boolean,
    description: 'Include chart visualizations (PDF only)',
  })
  @ApiQuery({
    name: 'maxRows',
    required: false,
    type: Number,
    description: 'Maximum number of rows to export',
  })
  @ApiProduces(
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  )
  @ApiProduces('text/csv')
  @ApiProduces('application/pdf')
  @ApiResponse({
    status: 200,
    description: 'Analytics data exported successfully',
  })
  async exportCustomerAnalytics(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('format') format: 'csv' | 'excel' | 'pdf',
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('segment') segment?: string,
    @Query('preserveDecimals') preserveDecimals?: boolean,
    @Query('dateFormat') dateFormat?: 'iso' | 'display',
    @Query('includeCharts') includeCharts?: boolean,
    @Query('maxRows') maxRows?: number,
    @Res() res?: Response,
  ) {
    try {
      const result = await firstValueFrom(
        this.client.send<
          NatsResponse<{
            buffer: string;
            filename: string;
            mimeType: string;
            size: number;
          }>,
          {
            tenantId: string;
            format: string;
            startDate?: string;
            endDate?: string;
            segment?: string;
            preserveDecimals?: boolean;
            dateFormat?: string;
            includeCharts?: boolean;
            maxRows?: number;
          }
        >('crm.analytics.export_customer_analytics', {
          tenantId,
          format,
          startDate,
          endDate,
          segment,
          preserveDecimals: preserveDecimals ?? true,
          dateFormat: dateFormat ?? 'iso',
          includeCharts: includeCharts ?? false,
          maxRows: maxRows ? parseInt(maxRows.toString()) : undefined,
        }),
      );

      const response = handleNatsResponse(result, 'Error exporting customer analytics', HttpStatus.BAD_REQUEST);

      if (!response.buffer) {
        throw new BadRequestException('Export failed: No file generated');
      }

      // Convert base64 buffer back to Buffer
      const fileBuffer = Buffer.from(response.buffer, 'base64');

      // Set response headers for file download
      if (res) {
        res.setHeader('Content-Type', response.mimeType);
        res.setHeader('Content-Disposition', `attachment; filename="${response.filename}"`);
        res.setHeader('Content-Length', response.size.toString());
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Pragma', 'no-cache');

        // Send the file buffer
        res.send(fileBuffer);
      }
    } catch (error) {
      this.logger.error('Export customer analytics failed:', error);
      throw new InternalServerErrorException(`Export failed: ${error.message}`);
    }
  }

  // === LOYALTY CAMPAIGN ENDPOINTS ===

  @Get('loyalty-campaigns')
  @Permissions('crm.loyalty.list_campaigns')
  @ApiOperation({ summary: 'List loyalty campaigns' })
  @ApiQuery({ name: 'status', required: false, enum: ['DRAFT', 'SCHEDULED', 'ACTIVE', 'PAUSED', 'COMPLETED', 'CANCELLED'], description: 'Filter by campaign status' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Items per page (default: 10)' })
  @ApiResponse({ status: 200, description: 'Loyalty campaigns retrieved successfully', type: LoyaltyCampaignsListResponseDto })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getLoyaltyCampaigns(@Param('tenantId', ParseUUIDPipe) tenantId: string, @Query('status') status?: string) {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<LoyaltyCampaignsListResponseDto>, { tenantId: string; status?: string }>(
        'crm.loyalty.campaigns.findAll',
        {
          tenantId,
          status,
        },
      ),
    );
    return handleNatsResponse(result, 'Error getting loyalty campaigns', HttpStatus.BAD_REQUEST);
  }

  @Get('loyalty-campaigns/stats')
  @Permissions('crm.loyalty.read_campaign_stats')
  @ApiOperation({ summary: 'Get loyalty campaign statistics' })
  @ApiResponse({ status: 200, description: 'Campaign statistics retrieved successfully', type: LoyaltyCampaignStatsDto })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getLoyaltyCampaignStats(@Param('tenantId', ParseUUIDPipe) tenantId: string) {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<LoyaltyCampaignStatsDto>, { tenantId: string }>('crm.loyalty.campaigns.stats', {
        tenantId,
      }),
    );
    return handleNatsResponse(result, 'Error getting loyalty campaign statistics', HttpStatus.BAD_REQUEST);
  }

  @Post('loyalty-campaigns')
  @Permissions('crm.loyalty.create_campaign')
  @ApiOperation({ summary: 'Create loyalty campaign' })
  @ApiBody({ type: CreateLoyaltyCampaignDto, description: 'Campaign details' })
  @ApiResponse({ status: 201, description: 'Campaign created successfully', type: LoyaltyCampaignDto })
  @ApiResponse({ status: 400, description: 'Bad request - Validation failed' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async createLoyaltyCampaign(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() createDto: CreateLoyaltyCampaignDto,
  ): Promise<LoyaltyCampaignDto> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<LoyaltyCampaignDto>, { tenantId: string } & CreateLoyaltyCampaignDto>(
        'crm.loyalty.campaigns.create',
        {
          tenantId,
          ...createDto,
        },
      ),
    );
    return handleNatsResponse(result, 'Error creating loyalty campaign', HttpStatus.BAD_REQUEST);
  }

  @Patch('loyalty-campaigns/:campaignId')
  @Permissions('crm.loyalty.update_campaign')
  @ApiOperation({ summary: 'Update loyalty campaign' })
  @ApiParam({ name: 'campaignId', type: 'string', format: 'uuid', description: 'Campaign ID' })
  @ApiBody({ type: UpdateLoyaltyCampaignDto, description: 'Campaign updates' })
  @ApiResponse({ status: 200, description: 'Campaign updated successfully', type: LoyaltyCampaignDto })
  @ApiResponse({ status: 400, description: 'Bad request - Validation failed' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Campaign not found' })
  async updateLoyaltyCampaign(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('campaignId', ParseUUIDPipe) campaignId: string,
    @Body() updateDto: UpdateLoyaltyCampaignDto,
  ): Promise<LoyaltyCampaignDto> {
    const result = await firstValueFrom(
      this.client.send<
        NatsResponse<LoyaltyCampaignDto>,
        { tenantId: string; campaignId: string } & UpdateLoyaltyCampaignDto
      >('crm.loyalty.campaigns.update', {
        tenantId,
        campaignId,
        ...updateDto,
      }),
    );
    return handleNatsResponse(result, 'Error updating loyalty campaign', HttpStatus.BAD_REQUEST);
  }

  @Patch('loyalty-campaigns/:campaignId/:action')
  @Permissions('crm.loyalty.manage_campaign_status')
  @ApiOperation({ summary: 'Manage loyalty campaign status' })
  @ApiParam({ name: 'campaignId', type: 'string', format: 'uuid', description: 'Campaign ID' })
  @ApiParam({ name: 'action', enum: ['start', 'pause', 'stop'], description: 'Action to perform' })
  @ApiResponse({ status: 200, description: 'Campaign status updated successfully', type: LoyaltyCampaignDto })
  @ApiResponse({ status: 400, description: 'Bad request - Invalid action or state' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Campaign not found' })
  async manageLoyaltyCampaignStatus(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('campaignId', ParseUUIDPipe) campaignId: string,
    @Param('action') action: 'start' | 'pause' | 'stop',
  ) {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<LoyaltyCampaignDto>, { tenantId: string; campaignId: string; action: string }>(
        'crm.loyalty.campaigns.manage_status',
        {
          tenantId,
          campaignId,
          action,
        },
      ),
    );
    return handleNatsResponse(result, 'Error managing loyalty campaign status', HttpStatus.BAD_REQUEST);
  }

  @Get('loyalty-analytics')
  @Permissions('crm.loyalty.read_analytics')
  @ApiOperation({ summary: 'Get loyalty program analytics' })
  @ApiQuery({ name: 'startDate', required: false })
  @ApiQuery({ name: 'endDate', required: false })
  @ApiQuery({ name: 'programId', required: false })
  @ApiResponse({
    status: 200,
    description: 'Loyalty analytics retrieved successfully',
    type: LoyaltyAnalyticsDto,
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getLoyaltyAnalytics(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('programId') programId?: string,
  ) {
    const result = await firstValueFrom(
      this.client.send<
        NatsResponse<LoyaltyAnalyticsDto>,
        { tenantId: string; startDate?: string; endDate?: string; programId?: string }
      >('crm.loyalty.analytics', {
        tenantId,
        startDate,
        endDate,
        programId,
      }),
    );
    return handleNatsResponse(result, 'Error getting loyalty analytics', HttpStatus.BAD_REQUEST);
  }

  @Get('loyalty-programs/:programId/analytics/tier-distribution')
  @Permissions('crm.loyalty.read_analytics')
  @ApiOperation({ summary: 'Get tier distribution for a specific loyalty program' })
  @ApiResponse({
    status: 200,
    description: 'Tier distribution retrieved successfully',
    type: [TierDistributionDto],
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getTierDistribution(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('programId') programId: string,
  ) {
    const result = await firstValueFrom(
      this.client.send<
        NatsResponse<TierDistributionDto[]>,
        { tenantId: string; programId: string }
      >('crm.loyalty.tier_distribution', {
        tenantId,
        programId,
      }),
    );
    return handleNatsResponse(result, 'Error getting tier distribution', HttpStatus.BAD_REQUEST);
  }

  @Get('loyalty-programs/:programId/analytics/recent-tier-changes')
  @Permissions('crm.loyalty.read_analytics')
  @ApiOperation({ summary: 'Get recent tier changes for a loyalty program' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of results to return (default: 10)' })
  @ApiResponse({
    status: 200,
    description: 'Recent tier changes retrieved successfully',
    type: [RecentTierChangeDto],
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getRecentTierChanges(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('programId') programId: string,
    @Query('limit') limit?: number,
  ) {
    const result = await firstValueFrom(
      this.client.send<
        NatsResponse<RecentTierChangeDto[]>,
        { tenantId: string; programId: string; limit?: number }
      >('crm.loyalty.tier_changes', {
        tenantId,
        programId,
        limit: limit || 10,
      }),
    );
    return handleNatsResponse(result, 'Error getting recent tier changes', HttpStatus.BAD_REQUEST);
  }

  @Get('loyalty-programs/:programId/analytics/near-advancement')
  @Permissions('crm.loyalty.read_analytics')
  @ApiOperation({ summary: 'Get members near tier advancement' })
  @ApiQuery({ name: 'threshold', required: false, type: Number, description: 'Progress threshold percentage (default: 90)' })
  @ApiResponse({
    status: 200,
    description: 'Members near advancement retrieved successfully',
    type: [MemberNearAdvancementDto],
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getMembersNearAdvancement(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('programId') programId: string,
    @Query('threshold') threshold?: number,
  ) {
    const result = await firstValueFrom(
      this.client.send<
        NatsResponse<MemberNearAdvancementDto[]>,
        { tenantId: string; programId: string; threshold?: number }
      >('crm.loyalty.near_advancement', {
        tenantId,
        programId,
        threshold: threshold || 90,
      }),
    );
    return handleNatsResponse(result, 'Error getting members near advancement', HttpStatus.BAD_REQUEST);
  }

  @Get('points-expiration')
  @Permissions('crm.loyalty.read_points_expiration')
  @ApiOperation({ summary: 'Get points expiration overview (legacy endpoint - redirects to stats)' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiQuery({ name: 'programId', required: false, description: 'Filter by loyalty program ID' })
  @ApiQuery({ name: 'daysFilter', required: false, description: 'Filter by days until expiration' })
  @ApiResponse({ status: 200, description: 'Points expiration overview retrieved successfully', type: PointsExpirationStatsDto })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Insufficient permissions' })
  async getPointsExpiration(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('programId') programId?: string,
    @Query('daysFilter') daysFilter?: string,
  ) {
    // Legacy endpoint - redirect to comprehensive stats
    const result = await firstValueFrom(
      this.client.send<NatsResponse<PointsExpirationStatsDto>, { tenantId: string }>(
        'crm.loyalty.points_expiration.stats',
        {
          tenantId,
        },
      ),
    );
    return handleNatsResponse(result, 'Error getting points expiration overview', HttpStatus.BAD_REQUEST);
  }

  @Get('points-expiration/stats')
  @Permissions('crm.loyalty.read_points_expiration_stats')
  @ApiOperation({ summary: 'Get points expiration statistics' })
  async getPointsExpirationStats(@Param('tenantId', ParseUUIDPipe) tenantId: string) {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<PointsExpirationStatsDto>, { tenantId: string }>(
        'crm.loyalty.points_expiration.stats',
        {
          tenantId,
        },
      ),
    );
    return handleNatsResponse(result, 'Error getting points expiration statistics', HttpStatus.BAD_REQUEST);
  }

  @Post('points-expiration/notify')
  @Permissions('crm.loyalty.send_expiration_notifications')
  @ApiOperation({ summary: 'Send points expiration notifications' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiBody({ type: SendPointsExpirationNotificationDto })
  @ApiResponse({ status: 200, description: 'Points expiration notifications sent successfully', type: PointsExpirationNotificationResponseDto })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Insufficient permissions' })
  async sendPointsExpirationNotifications(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() notificationDto: SendPointsExpirationNotificationDto,
  ): Promise<PointsExpirationNotificationResponseDto> {
    const result = await firstValueFrom(
      this.client.send<
        PointsExpirationNotificationResponseDto,
        { tenantId: string } & SendPointsExpirationNotificationDto
      >('crm.loyalty.points_expiration.notify', {
        tenantId,
        ...notificationDto,
      }),
    );
    return handleNatsResponse(result, 'Error sending points expiration notifications', HttpStatus.BAD_REQUEST);
  }
}

// Add additional CRM controller for guest preferences outside of tenant scope
@ApiTags('CRM')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('crm')
export class CrmGuestController implements OnModuleInit {
  constructor(@Inject(NATS_SERVICE) private readonly client: ClientProxy) {}

  async onModuleInit() {
    try {
      await this.client.connect();
      console.log('NATS client connected successfully in CrmGuestController');
    } catch (err) {
      console.error('Failed to connect NATS client in CrmGuestController', err);
    }
  }

  @Get('guest-preferences')
  @Permissions('crm.guest.read_preferences')
  @ApiOperation({ summary: 'Get guest preferences by email' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID' })
  @ApiQuery({ name: 'email', required: true, description: 'Guest email address' })
  @ApiResponse({ status: 200, description: 'Guest preferences data' })
  async getGuestPreferences(
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId?: string,
    @Query('email') email?: string,
  ) {
    if (!tenantId || !email) {
      throw new BadRequestException('tenantId and email are required parameters');
    }

    const result = await firstValueFrom(
      this.client.send<NatsResponse<GuestPreferencesDto>, { tenantId: string; hotelId?: string; email: string }>(
        'crm.guest.preferences.find',
        {
          tenantId,
          hotelId,
          email,
        },
      ),
    );
    return handleNatsResponse(result, 'Guest preferences not found', HttpStatus.NOT_FOUND);
  }

  @Post('guest-preferences')
  @Permissions('crm.guest.create_preferences')
  @ApiOperation({ summary: 'Create or update guest preferences' })
  @ApiResponse({ status: 201, description: 'Guest preferences saved successfully' })
  async saveGuestPreferences(@Body() preferencesData: SaveGuestPreferencesDto): Promise<GuestPreferencesDto> {
    if (!preferencesData.tenantId || !preferencesData.email) {
      throw new BadRequestException('tenantId and email are required');
    }

    const result = await firstValueFrom(
      this.client.send<NatsResponse<GuestPreferencesDto>, SaveGuestPreferencesDto>(
        'crm.guest.preferences.save',
        preferencesData,
      ),
    );
    return handleNatsResponse(result, 'Error saving guest preferences', HttpStatus.BAD_REQUEST);
  }
}
