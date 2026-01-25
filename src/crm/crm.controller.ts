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
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBody,
  ApiBearerAuth,
  ApiQuery,
  ApiProduces,
  ApiOkResponse,
  ApiCreatedResponse,
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiUnauthorizedResponse,
  ApiForbiddenResponse
} from '@nestjs/swagger';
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
  LoyaltyTierResponseDto,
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
  ApplyCampaignDto,
  SendPointsExpirationNotificationDto,
  SaveGuestPreferencesDto,
  UpdateCustomerStatsRequestDto,
  GetCustomerInteractionsQueryDto,
  RespondToFeedbackDto,
  SaveCustomerPreferenceDto,
  ApplyPreferencesToRequestDto,
} from './dto/crm-request.dto';
import {
  RecalculateCustomerBookingStatsNatsRequest,
  RecalculateCustomerBookingStatsNatsResponse,
  RecalculateAllCustomerBookingStatsNatsRequest,
  RecalculateAllCustomerBookingStatsNatsResponse,
  // Customer Request Types
  CreateCustomerNatsRequest,
  UpdateCustomerNatsRequest,
  FindAllCustomersNatsRequest,
  FindOneCustomerNatsRequest,
  RemoveCustomerNatsRequest,
  SearchCustomersNatsRequest,
  UpdateStatsNatsRequest,
  CustomerStatsNatsRequest,
  RecalculateBookingStatsNatsRequest,
  RecalculateAllBookingStatsNatsRequest,
  ExportCustomersNatsRequest,
  ExportStatusNatsRequest,
  ExportDownloadNatsRequest,
  // Customer Response Types
  CustomerNatsResponse,
  RecalculateBookingStatsData,
  RecalculateAllBookingStatsData,
  ExportJobData,
  ExportStatusData,
  ExportDownloadData,
  UpdateStatsNatsResponse,
  RemoveCustomerNatsResponse,
  // Loyalty Members Request Types
  EnrollMemberNatsRequest,
  FindAllByTenantNatsRequest,
  FindOneByIdNatsRequest,
  FindByMembershipIdNatsRequest,
  FindAllByCustomerNatsRequest,
  UpdateDetailsNatsRequest,
  RemoveMemberNatsRequest,
  StatsNatsRequest,
  // Loyalty Members Response Types
  LoyaltyMemberNatsResponse,
  ListLoyaltyMembersData,
  LoyaltyMemberStatsData,
  // Loyalty Programs Request Types
  CreateLoyaltyProgramNatsRequest,
  CreateLoyaltyTierNatsRequest,
  FindAllProgramsNatsRequest,
  FindOneProgramNatsRequest,
  UpdateProgramNatsRequest,
  RemoveProgramNatsRequest,
  ProgramStatsNatsRequest,
  AddTierNatsRequest,
  UpdateTierNatsRequest,
  RemoveTierNatsRequest,
  FindAllTiersNatsRequest,
  FindOneTierByIdNatsRequest,
  FindOneTierByIdNatsResponse,
  // Loyalty Programs Response Types
  LoyaltyProgramNatsResponse,
  LoyaltyTierNatsResponse,
  // Loyalty Transactions Request Types
  CreateLoyaltyTransactionNatsRequest,
  FindAllTransactionsByTenantNatsRequest,
  FindAllByMemberNatsRequest,
  FindOneTransactionNatsRequest,
  FindAllTransactionsByCustomerNatsRequest,
  FindAllByProgramNatsRequest,
  // Loyalty Transactions Response Types
  LoyaltyTransactionNatsResponse,
  ListLoyaltyTransactionsNatsResponse,
  CreateLoyaltyTransactionNatsResponse,
  FindAllTransactionsByTenantNatsResponse,
  FindAllByMemberNatsResponse,
  FindOneTransactionNatsResponse,
  FindAllTransactionsByCustomerNatsResponse,
  FindAllByProgramNatsResponse,
  // Loyalty Campaigns Request Types
  CreateCampaignNatsRequest,
  UpdateCampaignNatsRequest,
  FindAllCampaignsNatsRequest,
  FindActiveCampaignsNatsRequest,
  GetCampaignStatsNatsRequest,
  GetCampaignDashboardNatsRequest,
  FindCampaignByIdNatsRequest,
  GetCampaignAnalyticsNatsRequest,
  ApplyCampaignNatsRequest,
  GetCampaignTemplatesNatsRequest,
  // Loyalty Campaigns Response Types
  FindAllCampaignsNatsResponse,
  FindActiveCampaignsNatsResponse,
  GetCampaignStatsNatsResponse,
  GetCampaignDashboardNatsResponse,
  FindCampaignByIdNatsResponse,
  GetCampaignAnalyticsNatsResponse,
  ApplyCampaignNatsResponse,
  GetCampaignTemplatesNatsResponse,
  CreateCampaignNatsResponse,
  UpdateCampaignNatsResponse,
  ManageCampaignStatusNatsRequest,
  ManageCampaignStatusNatsResponse,
  CampaignStatus,
  // Analytics Request Types
  GetCustomerAnalyticsNatsRequest,
  GetCustomerAnalyticsNatsResponse,
  ExportCustomerAnalyticsNatsRequest,
  ExportCustomerAnalyticsNatsResponse,
  ExportFormatEnum,
  DateFormatEnum,
  // Customer Preferences Request Types
  GetCustomerPreferencesNatsRequest,
  GetCustomerPreferencesNatsResponse,
  GetCustomerPreferencesByTypeNatsRequest,
  GetCustomerPreferencesByTypeNatsResponse,
  ApplyPreferencesToRequestNatsRequest,
  ApplyPreferencesToRequestNatsResponse,
  SaveCustomerPreferenceNatsRequest,
  SaveCustomerPreferenceNatsResponse,
  GetCustomerInteractionsNatsRequest,
  GetCustomerInteractionsNatsResponse,
  // Guest Preferences Request Types
  FindGuestPreferencesNatsRequest,
  FindGuestPreferencesNatsResponse,
  SaveGuestPreferencesNatsRequest,
  SaveGuestPreferencesNatsResponse,
  // Loyalty Analytics Request Types
  GetLoyaltyAnalyticsNatsRequest,
  GetLoyaltyAnalyticsNatsResponse,
  GetLoyaltyTiersNatsRequest,
  GetLoyaltyTiersNatsResponse,
  GetLoyaltyMembersNatsRequest,
  GetLoyaltyMembersNatsResponse,
  PaginatedMembersNatsResponse,
  GetRewardsAnalyticsNatsRequest,
  GetRewardsAnalyticsNatsResponse,
  GetEngagementMetricsNatsRequest,
  GetEngagementMetricsNatsResponse,
  GetLoyaltyTrendsNatsRequest,
  GetLoyaltyTrendsNatsResponse,
  GetProgramPerformanceNatsRequest,
  GetProgramPerformanceNatsResponse,
  GetCustomerSegmentsAnalyticsNatsRequest,
  GetCustomerSegmentsAnalyticsNatsResponse,
  GetPointsExpirationStatsNatsRequest,
  GetPointsExpirationStatsNatsResponse,
  GetTierDistributionNatsRequest,
  GetTierDistributionNatsResponse,
  GetRecentTierChangesNatsRequest,
  GetRecentTierChangesNatsResponse,
  GetMembersNearAdvancementNatsRequest,
  GetMembersNearAdvancementNatsResponse,
  // Feedback Request/Response Types
  FindAllFeedbackNatsRequest,
  FindAllFeedbackNatsResponse,
  FindOneFeedbackNatsRequest,
  FindOneFeedbackNatsResponse,
  RespondToFeedbackNatsRequest,
  RespondToFeedbackNatsResponse,
  GetFeedbackStatsNatsRequest,
  GetFeedbackStatsNatsResponse,
  FeedbackStatus,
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
  CustomerFeedbackDto,
  NPSResponsesListResponseDto,
  CustomerSegmentationStatsDto,
  CustomerSegmentsListResponseDto,
  SegmentMembersListResponseDto,
  CustomerBookingsResponseDto,
  CustomerInteractionsResponseDto,
  CustomerAnalyticsDto,
  LoyaltyAnalyticsDto,
  LoyaltyAnalyticsNatsResponseDto,
  LoyaltyTierDataNatsResponseDto,
  LoyaltyMemberDataNatsResponseDto,
  PaginatedMembersNatsResponseDto,
  LoyaltyCampaignsListResponseDto,
  LoyaltyCampaignStatsDto,
  PointsExpirationStatsDto,
  PointsExpirationBatchDto,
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
  CampaignActiveDashboardDto,
  DashboardCampaignPerformanceDto,
  CampaignDashboardDto,
  CampaignTemplateDto,
  CampaignAnalyticsDto,
  GuestPreferencesDto,
  MessageResponseDto,
} from './dto/crm-response.dto';

// Import analytics DTOs
import { CustomerAnalyticsResponseDto, SingleCustomerAnalyticsDto } from './dto/customer-analytics-response.dto';

// Import customer preferences DTOs
import {
  CustomerPreferenceDto,
  PreferenceSuggestionDto,
  ApplyPreferencesResponseDto,
  PreferencesListResponseDto,
  CustomerInteractionDto,
} from './dto/customer-preferences-response.dto';

// Import tier analytics DTOs
import {
  TierDistributionDto,
  RecentTierChangeDto,
  MemberNearAdvancementDto,
} from './dto/tier-analytics.dto';

// Import export DTOs
import { ExportCustomersRequestDto, ExportCustomersResponseDto, ExportJobStatusDto } from './dto/export.dto';

/**
 * Response wrapper types for API Gateway customer endpoints
 * Aligned with contract response structures
 */
interface CustomersListResponse {
  data: CustomerNatsResponse[];
  total: number;
  page: number;
  limit: number;
}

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
  @ApiResponse({ status: 201, description: 'Customer created successfully.' })
  async createCustomer(
    @Req() req: any,
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() createCustomerDto: CreateCustomerNatsRequest,
  ): Promise<CustomerNatsResponse> {
    // Logic: JWT tenantId > Body tenantId > URL param tenantId
    const jwtTenantId = req.user?.tenantId;
    const resolvedTenantId = jwtTenantId || createCustomerDto.tenantId || tenantId;

    if (!resolvedTenantId) {
      throw new BadRequestException('Tenant ID is required (from JWT, body, or URL)');
    }

    // Set tenantId in DTO from resolved source
    createCustomerDto.tenantId = resolvedTenantId;

    const result = await firstValueFrom(
      this.client.send<NatsResponse<CustomerNatsResponse>, CreateCustomerNatsRequest>('crm.customer.create', createCustomerDto),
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
        CustomerStatsNatsRequest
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

  @Get('loyalty-tiers/:tierId')
  @Permissions('crm.loyalty_tier.read')
  @ApiOperation({ summary: 'Get a specific loyalty tier by ID' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiParam({ name: 'tierId', description: 'Loyalty Tier ID' })
  @ApiResponse({ status: 200, description: 'Loyalty tier details.', type: LoyaltyTierResponseDto })
  @ApiResponse({ status: 404, description: 'Tier not found' })
  async getLoyaltyTierById(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('tierId', ParseUUIDPipe) tierId: string,
  ): Promise<LoyaltyTierNatsResponse> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<LoyaltyTierNatsResponse>, FindOneTierByIdNatsRequest>(
        'crm.loyalty_tier.findOneById',
        {
          tenantId,
          tierId,
        },
      ),
    );
    return handleNatsResponse(result, 'Error getting loyalty tier', HttpStatus.BAD_REQUEST);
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
  @ApiResponse({ status: 200, description: 'Search results.' })
  @ApiResponse({ status: 400, description: 'Bad request - missing or invalid search parameters.' })
  @ApiResponse({ status: 404, description: 'No customers found matching search criteria.' })
  async searchCustomers(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query() query: SearchCustomersQueryDto,
  ): Promise<CustomersListResponse> {
    if (!query.q && !query.phone && !query.email) {
      throw new BadRequestException('At least one search parameter (q, phone, or email) is required');
    }

    const result = await firstValueFrom(
      this.client.send<
        NatsResponse<CustomersListResponse>,
        SearchCustomersNatsRequest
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
  @ApiResponse({ status: 200, description: 'List of customers.' })
  async findAllCustomers(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query() query: ListCustomersQueryDto,
  ): Promise<CustomersListResponse> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<CustomersListResponse>, FindAllCustomersNatsRequest>(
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
  @ApiResponse({ status: 200, description: 'Customer details.' })
  async findOneCustomer(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('customerId', ParseUUIDPipe) customerId: string,
  ): Promise<CustomerNatsResponse> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<CustomerNatsResponse>, FindOneCustomerNatsRequest>('crm.customer.findOne', {
        tenantId,
        customerId,
      }),
    );
    return handleNatsResponse(result, 'Customer not found', HttpStatus.NOT_FOUND);
  }

  @Patch('customers/:customerId')
  @Permissions('crm.customer.update')
  @ApiOperation({ summary: 'Update a customer' })
  @ApiResponse({ status: 200, description: 'Customer updated successfully.' })
  async updateCustomer(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('customerId', ParseUUIDPipe) customerId: string,
    @Body() updateCustomerDto: UpdateCustomerNatsRequest,
  ): Promise<CustomerNatsResponse> {
    if (updateCustomerDto.tenantId && updateCustomerDto.tenantId !== tenantId)
      throw new BadRequestException('Tenant ID mismatch');
    const result = await firstValueFrom(
      this.client.send<
        NatsResponse<CustomerNatsResponse>,
        UpdateCustomerNatsRequest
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
      this.client.send<NatsResponse<{ success: boolean }>, RemoveCustomerNatsRequest>('crm.customer.remove', {
        tenantId,
        customerId,
      }),
    );
    handleNatsResponse(result, 'Error deleting customer', HttpStatus.BAD_REQUEST);
  }

  @Patch('customers/:customerId/stats')
  @Permissions('crm.customer.update_stats')
  @ApiOperation({ summary: 'Update customer statistics (Admin only)' })
  @ApiResponse({
    status: 200,
    description: 'Customer statistics updated successfully',
  })
  @ApiResponse({ status: 400, description: 'Bad request - validation failed' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  @ApiResponse({ status: 404, description: 'Customer not found' })
  async updateCustomerStats(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('customerId', ParseUUIDPipe) customerId: string,
    @Body() updateStatsDto: UpdateCustomerStatsRequestDto,
    @Req() request: any,
  ): Promise<{ success: boolean; auditId: string }> {
    // Extract user context for audit logging
    const userId = request.user?.id || 'system';
    const userAgent = request.headers['user-agent'] || '';
    const ipAddress = request.ip || request.connection?.remoteAddress || '';

    const result = await firstValueFrom(
      this.client.send<
        NatsResponse<{ success: boolean; auditId: string }>,
        UpdateStatsNatsRequest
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

    return handleNatsResponse(result, 'Error updating customer statistics', HttpStatus.BAD_REQUEST);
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
  })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  @ApiResponse({ status: 404, description: 'Customer not found' })
  @ApiResponse({ status: 500, description: 'Failed to recalculate booking stats' })
  async recalculateBookingStats(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('customerId', ParseUUIDPipe) customerId: string,
    @Req() request: any,
  ): Promise<RecalculateBookingStatsData> {
    const userId = request.user?.id;

    const payload: RecalculateBookingStatsNatsRequest = {
      tenantId,
      customerId,
      userId,
    };

    const result = await firstValueFrom(
      this.client.send<NatsResponse<RecalculateBookingStatsData>, RecalculateBookingStatsNatsRequest>(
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
  })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async recalculateAllBookingStats(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Req() request: any,
  ): Promise<RecalculateAllBookingStatsData> {
    const userId = request.user?.id;

    const payload: RecalculateAllBookingStatsNatsRequest = {
      tenantId,
      userId,
    };

    const result = await firstValueFrom(
      this.client.send<NatsResponse<RecalculateAllBookingStatsData>, RecalculateAllBookingStatsNatsRequest>(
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
  })
  async exportCustomers(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() exportRequest: ExportCustomersRequestDto,
  ): Promise<ExportJobData> {
    // Validate chunk size limits
    if (exportRequest.chunkSize && (exportRequest.chunkSize > 10000 || exportRequest.chunkSize < 100)) {
      throw new BadRequestException('Chunk size must be between 100 and 10000');
    }

    const result = await firstValueFrom(
      this.client.send<NatsResponse<ExportJobData>, ExportCustomersNatsRequest>(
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
  })
  async getExportJobStatus(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('jobId') jobId: string,
  ): Promise<ExportStatusData> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<ExportStatusData>, ExportStatusNatsRequest>(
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
  })
  async downloadExportFile(@Param('tenantId', ParseUUIDPipe) tenantId: string, @Param('jobId') jobId: string): Promise<ExportDownloadData> {
    const result = await firstValueFrom(
      this.client.send<
        NatsResponse<ExportDownloadData>,
        ExportDownloadNatsRequest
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
  @ApiResponse({ status: 204, description: 'Interaction deleted successfully' })
  async removeInteraction(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('interactionId', ParseUUIDPipe) interactionId: string,
  ): Promise<void> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<void>, { tenantId: string; interactionId: string }>('crm.interaction.remove', {
        tenantId,
        interactionId,
      }),
    );
    handleNatsResponse(result, 'Error deleting interaction', HttpStatus.BAD_REQUEST);
  }

  // --- Loyalty Programs ---
  @Post('loyalty-programs')
  @Permissions('crm.loyalty_program.create')
  @ApiOperation({ summary: 'Create a loyalty program' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiBody({ type: CreateLoyaltyProgramDto })
  @ApiCreatedResponse({
    description: 'Loyalty program created successfully',
    type: LoyaltyProgramDto
  })
  @ApiBadRequestResponse({ description: 'Bad request - invalid input or duplicate program name' })
  @ApiUnauthorizedResponse({ description: 'Unauthorized' })
  @ApiForbiddenResponse({ description: 'Forbidden - Insufficient permissions' })
  async createLoyaltyProgram(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() createDto: CreateLoyaltyProgramDto,
    @Req() req: any,
  ): Promise<LoyaltyProgramNatsResponse> {
    // Prefer hotelId from request body (frontend context), fallback to JWT token
    const hotelId = createDto.hotelId || req.user?.hotelId;
    const createNatsRequest: CreateLoyaltyProgramNatsRequest = {
      ...createDto,
      tenantId,
      hotelId,
    };
    const result = await firstValueFrom(
      this.client.send<NatsResponse<LoyaltyProgramNatsResponse>, CreateLoyaltyProgramNatsRequest>(
        'crm.loyalty_program.create',
        createNatsRequest,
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
      this.client.send<NatsResponse<LoyaltyProgramStatsDto>, ProgramStatsNatsRequest>('crm.loyalty_program.stats', {
        tenantId,
      }),
    );
    return handleNatsResponse(result, 'Error getting loyalty program statistics', HttpStatus.BAD_REQUEST);
  }

  @Get('loyalty-programs')
  @Permissions('crm.loyalty_program.list')
  @ApiOperation({ summary: 'List loyalty programs for a tenant' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number for pagination (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of items per page (default: 10)' })
  @ApiOkResponse({
    description: 'Loyalty programs list retrieved successfully',
    type: LoyaltyProgramsListResponseDto
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Insufficient permissions' })
  async findAllLoyaltyPrograms(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ): Promise<{ data: LoyaltyProgramNatsResponse[]; total: number; page: number; limit: number }> {
    const result = await firstValueFrom(
      this.client.send<
        NatsResponse<{ data: LoyaltyProgramNatsResponse[]; total: number; page: number; limit: number }>,
        FindAllProgramsNatsRequest
      >('crm.loyalty_program.findAll', { tenantId, page, limit }),
    );
    return handleNatsResponse(result, 'Error getting loyalty programs list', HttpStatus.BAD_REQUEST);
  }

  @Get('loyalty-programs/:programId')
  @Permissions('crm.loyalty_program.read')
  @ApiOperation({ summary: 'Get a loyalty program by ID' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiParam({ name: 'programId', description: 'Loyalty program ID' })
  @ApiOkResponse({
    description: 'Loyalty program details retrieved successfully',
    type: LoyaltyProgramDto
  })
  @ApiNotFoundResponse({ description: 'Loyalty program not found' })
  @ApiUnauthorizedResponse({ description: 'Unauthorized' })
  @ApiForbiddenResponse({ description: 'Forbidden - Insufficient permissions' })
  async findOneLoyaltyProgram(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('programId', ParseUUIDPipe) programId: string,
  ): Promise<LoyaltyProgramNatsResponse> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<LoyaltyProgramNatsResponse>, FindOneProgramNatsRequest>(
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
  @ApiOkResponse({
    description: 'Loyalty program updated successfully',
    type: LoyaltyProgramDto
  })
  @ApiBadRequestResponse({ description: 'Bad request - invalid input' })
  @ApiNotFoundResponse({ description: 'Loyalty program not found' })
  @ApiUnauthorizedResponse({ description: 'Unauthorized' })
  @ApiForbiddenResponse({ description: 'Forbidden - Insufficient permissions' })
  async updateLoyaltyProgram(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('programId', ParseUUIDPipe) programId: string,
    @Body() updateDto: UpdateLoyaltyProgramDto,
  ): Promise<LoyaltyProgramNatsResponse> {
    const updateNatsRequest: UpdateProgramNatsRequest = {
      programId,
      tenantId,
      updateDto: {
        name: updateDto.name,
        description: updateDto.description,
        isActive: updateDto.isActive,
        startDate: updateDto.startDate,
        endDate: updateDto.endDate,
        hotelId: updateDto.hotelId,
        earningRules: updateDto.earningRules,
        redemptionRules: updateDto.redemptionRules,
      },
    };
    const result = await firstValueFrom(
      this.client.send<NatsResponse<LoyaltyProgramNatsResponse>, UpdateProgramNatsRequest>(
        'crm.loyalty_program.update',
        updateNatsRequest,
      ),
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
      this.client.send<NatsResponse<{ message: string }>, RemoveProgramNatsRequest>('crm.loyalty_program.remove', {
        tenantId,
        programId,
      }),
    );
    handleNatsResponse(result, 'Error deleting loyalty program', HttpStatus.BAD_REQUEST);
  }

  @Get('loyalty-programs/:programId/tiers')
  @Permissions('crm.loyalty_program.read')
  @ApiOperation({ summary: 'Get loyalty tiers for a specific program' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiParam({ name: 'programId', description: 'Loyalty program ID' })
  @ApiResponse({
    status: 200,
    description: 'Loyalty tiers retrieved successfully'
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Insufficient permissions' })
  async getProgramTiers(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('programId', ParseUUIDPipe) programId: string,
  ): Promise<{ tiers: LoyaltyTierNatsResponse[]; total: number }> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<{ tiers: LoyaltyTierNatsResponse[]; total: number }>, FindAllTiersNatsRequest>(
        'crm.loyalty_tier.findAll',
        { tenantId },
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
  @Permissions('crm.loyalty_tier.create')
  @ApiOperation({ summary: 'Add a tier to a loyalty program' })
  @ApiResponse({ status: 201, description: 'Loyalty tier added successfully' })
  async addLoyaltyTier(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('programId', ParseUUIDPipe) programId: string,
    @Body() createDto: CreateLoyaltyTierDto,
  ): Promise<LoyaltyTierNatsResponse> {
    const createTierNatsDto: CreateLoyaltyTierNatsRequest = {
      tenantId,
      programId,
      name: createDto.name,
      minimumPoints: createDto.minPoints,
      pointsMultiplier: createDto.multiplier,
      benefits: createDto.benefits,
    };
    const result = await firstValueFrom(
      this.client.send<NatsResponse<LoyaltyTierNatsResponse>, AddTierNatsRequest>(
        'crm.loyalty_program.tier.add',
        { programId, tenantId, createTierDto: createTierNatsDto },
      ),
    );
    return handleNatsResponse(result, 'Error adding loyalty tier', HttpStatus.BAD_REQUEST);
  }

  @Patch('loyalty-programs/:programId/tiers/:tierId')
  @Permissions('crm.loyalty_tier.update')
  @ApiOperation({ summary: 'Update a tier in a loyalty program' })
  @ApiResponse({ status: 200, description: 'Loyalty tier updated successfully' })
  async updateLoyaltyTier(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('programId', ParseUUIDPipe) programId: string,
    @Param('tierId', ParseUUIDPipe) tierId: string,
    @Body() updateDto: UpdateLoyaltyTierDto,
  ): Promise<LoyaltyTierNatsResponse> {
    const updateTierNatsDto: Partial<CreateLoyaltyTierNatsRequest> = {
      name: updateDto.name,
      minimumPoints: updateDto.minPoints,
      pointsMultiplier: updateDto.multiplier,
      benefits: updateDto.benefits,
    };
    const result = await firstValueFrom(
      this.client.send<NatsResponse<LoyaltyTierNatsResponse>, UpdateTierNatsRequest>(
        'crm.loyalty_program.tier.update',
        {
          programId,
          tierId,
          tenantId,
          updateTierDto: updateTierNatsDto,
        },
      ),
    );
    return handleNatsResponse(result, 'Error updating loyalty tier', HttpStatus.BAD_REQUEST);
  }

  @Delete('loyalty-programs/:programId/tiers/:tierId')
  @Permissions('crm.loyalty_tier.delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove a tier from a loyalty program' })
  @ApiResponse({ status: 204, description: 'Loyalty tier removed successfully' })
  async removeLoyaltyTier(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('programId', ParseUUIDPipe) programId: string,
    @Param('tierId', ParseUUIDPipe) tierId: string,
  ): Promise<void> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<{ message: string }>, RemoveTierNatsRequest>(
        'crm.loyalty_program.tier.remove',
        { tenantId, programId, tierId },
      ),
    );
    handleNatsResponse(result, 'Error deleting loyalty tier', HttpStatus.BAD_REQUEST);
  }

  // --- Loyalty Members ---
  @Post('loyalty-members')
  @HttpCode(HttpStatus.CREATED)
  @Permissions('crm.loyalty_member.create')
  @ApiOperation({
    summary: 'Enroll a customer into a loyalty program',
    description: 'Create a new loyalty membership for a customer. Returns full member details including points balance, tier status, and all tracking dates.'
  })
  @ApiParam({
    name: 'tenantId',
    description: 'Tenant ID (UUID)',
    example: 'tenant-123'
  })
  @ApiResponse({
    status: 201,
    description: 'Loyalty member enrolled successfully with full details',
    type: LoyaltyMemberDto
  })
  @ApiResponse({ status: 400, description: 'Bad request - validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized - missing or invalid auth token' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async enrollLoyaltyMember(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() enrollDto: EnrollLoyaltyMemberDto,
    @Req() req: { user?: { email?: string } },
  ): Promise<LoyaltyMemberNatsResponse> {
    const customerId = await this.resolveCustomerId(tenantId, enrollDto, req);
    const loyaltyMember = await this.enrollMemberInProgram(tenantId, customerId, enrollDto);
    await this.awardInitialPointsIfSpecified(tenantId, loyaltyMember.id, enrollDto.initialPoints);
    return loyaltyMember;
  }

  /**
   * Resolve customer ID from enrollment DTO or create new customer
   * @private
   */
  private async resolveCustomerId(
    tenantId: string,
    enrollDto: EnrollLoyaltyMemberDto,
    req: { user?: { email?: string } },
  ): Promise<string> {
    // If customerId provided, use it directly
    if (enrollDto.customerId) {
      return enrollDto.customerId;
    }

    // Determine customer details from DTO or JWT token
    let customerEmail = enrollDto.customerEmail;
    let customerFirstName = enrollDto.customerFirstName;
    let customerLastName = enrollDto.customerLastName;

    // Fallback to JWT token information if no customer details provided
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

    // Try to find existing customer by email
    try {
      const existingCustomerResult = await firstValueFrom(
        this.client.send<NatsResponse<CustomerDto>, { tenantId: string; email: string }>('crm.customer.findByEmail', {
          tenantId,
          email: customerEmail,
        }),
      );

      const existingCustomer = handleNatsResponse(existingCustomerResult, '', HttpStatus.NOT_FOUND);
      if (existingCustomer && existingCustomer.id) {
        return existingCustomer.id;
      }
      throw new Error('Customer not found');
    } catch (_error) {
      // Customer not found, create a new one
      return this.createNewCustomer(tenantId, customerEmail, customerFirstName, customerLastName);
    }
  }

  /**
   * Create a new customer
   * @private
   */
  private async createNewCustomer(
    tenantId: string,
    email: string,
    firstName?: string,
    lastName?: string,
  ): Promise<string> {
    const createCustomerDto: CreateCustomerDto = {
      tenantId,
      firstName: firstName || 'Guest',
      lastName: lastName || 'User',
      email,
    };

    const customerResult = await firstValueFrom(
      this.client.send<NatsResponse<CustomerDto>, CreateCustomerDto>('crm.customer.create', createCustomerDto),
    );

    const newCustomer = handleNatsResponse(customerResult, 'Error creating customer', HttpStatus.BAD_REQUEST);
    if (!newCustomer || !newCustomer.id) {
      throw new BadRequestException('Failed to create customer - invalid response structure');
    }
    return newCustomer.id;
  }

  /**
   * Enroll customer in loyalty program
   * @private
   */
  private async enrollMemberInProgram(
    tenantId: string,
    customerId: string,
    enrollDto: EnrollLoyaltyMemberDto,
  ): Promise<LoyaltyMemberNatsResponse> {
    const enrollRequest: EnrollMemberNatsRequest = {
      tenantId,
      customerId,
      programId: enrollDto.programId,
      membershipId: `MEMBER-${Date.now()}`,
      joinDate: new Date().toISOString(),
      isActive: true,
    };

    const result = await firstValueFrom(
      this.client.send<NatsResponse<LoyaltyMemberNatsResponse>, EnrollMemberNatsRequest>(
        'crm.loyalty_member.enroll',
        enrollRequest,
      ),
    );

    const loyaltyMember = handleNatsResponse(result, 'Error enrolling loyalty member', HttpStatus.BAD_REQUEST);

    if (!loyaltyMember || !loyaltyMember.id) {
      throw new BadRequestException('Failed to enroll loyalty member - invalid response structure');
    }

    return loyaltyMember;
  }

  /**
   * Award initial points to newly enrolled member if specified
   * @private
   */
  private async awardInitialPointsIfSpecified(
    tenantId: string,
    memberId: string,
    initialPoints?: number,
  ): Promise<void> {
    if (!initialPoints || initialPoints <= 0) {
      return;
    }

    const pointsNatsRequest: CreateLoyaltyTransactionNatsRequest = {
      tenantId,
      memberId,
      transactionType: 'EARN_POINTS' as any,
      pointsChanged: initialPoints,
      description: 'Welcome bonus points',
      transactionDate: new Date().toISOString(),
    };

    try {
      await firstValueFrom(
        this.client.send<CreateLoyaltyTransactionNatsResponse, CreateLoyaltyTransactionNatsRequest>(
          'crm.loyalty_transaction.create',
          pointsNatsRequest,
        ),
      );
    } catch (pointsError) {
      // Log error but don't fail the enrollment
      this.logger.error('Failed to award initial points:', pointsError);
    }
  }

  @Get('loyalty-members/stats')
  @Permissions('crm.loyalty_member.read_stats')
  @ApiOperation({
    summary: 'Get loyalty members statistics',
    description: 'Retrieve comprehensive statistics including member counts, total points, and distribution by tier and program'
  })
  @ApiParam({
    name: 'tenantId',
    description: 'Tenant ID (UUID)',
    example: 'tenant-123'
  })
  @ApiResponse({
    status: 200,
    description: 'Statistics retrieved successfully with member distribution breakdown',
    type: LoyaltyMemberStatsDto
  })
  @ApiResponse({ status: 400, description: 'Bad request - validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized - missing or invalid auth token' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async getLoyaltyMembersStats(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
  ): Promise<LoyaltyMemberStatsData> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<LoyaltyMemberStatsData>, StatsNatsRequest>('crm.loyalty_member.stats', {
        tenantId,
      }),
    );
    return handleNatsResponse(result, 'Error getting loyalty member statistics', HttpStatus.BAD_REQUEST);
  }

  @Get('loyalty-members')
  @Permissions('crm.loyalty_member.list_all_for_tenant')
  @ApiOperation({
    summary: 'List all loyalty members for the tenant',
    description: 'Retrieve paginated list of loyalty members with filters. Returns member details including points balance, tier status, and activity dates.'
  })
  @ApiParam({
    name: 'tenantId',
    description: 'Tenant ID (UUID)',
    example: 'tenant-123'
  })
  @ApiQuery({ name: 'search', required: false, type: String, description: 'Search by name, email, or membership ID' })
  @ApiQuery({ name: 'programId', required: false, description: 'Filter by loyalty program ID (UUID)', type: String })
  @ApiQuery({ name: 'isActive', required: false, type: String, description: 'Filter by active status (true/false)', example: 'true' })
  @ApiQuery({ name: 'tierId', required: false, type: String, description: 'Filter by tier ID (UUID)' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number for pagination (default: 1)', example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of items per page (default: 10)', example: 10 })
  @ApiResponse({
    status: 200,
    description: 'Paginated list of loyalty members retrieved successfully',
    type: LoyaltyMembersListResponseDto
  })
  @ApiResponse({ status: 400, description: 'Bad request - validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized - missing or invalid auth token' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async findAllLoyaltyMembersForTenant(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query() query: ListLoyaltyMembersQueryDto,
  ): Promise<ListLoyaltyMembersData> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<ListLoyaltyMembersData>, FindAllByTenantNatsRequest>(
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
  @ApiOperation({
    summary: 'Get loyalty member by ID',
    description: 'Retrieve detailed loyalty member information including points balance, tier status, activity dates, and all tracking data'
  })
  @ApiParam({
    name: 'tenantId',
    description: 'Tenant ID (UUID)',
    example: 'tenant-123'
  })
  @ApiParam({
    name: 'memberId',
    description: 'Loyalty Member ID (UUID)',
    example: 'member-123'
  })
  @ApiResponse({
    status: 200,
    description: 'Loyalty member retrieved successfully with full details',
    type: LoyaltyMemberDto
  })
  @ApiResponse({ status: 400, description: 'Bad request - validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized - missing or invalid auth token' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  @ApiResponse({ status: 404, description: 'Loyalty member not found' })
  async findOneLoyaltyMember(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('memberId', ParseUUIDPipe) memberId: string,
  ): Promise<LoyaltyMemberNatsResponse> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<LoyaltyMemberNatsResponse>, FindOneByIdNatsRequest>(
        'crm.loyalty_member.findOneById',
        { tenantId, memberId },
      ),
    );
    return handleNatsResponse(result, 'Loyalty member not found', HttpStatus.NOT_FOUND);
  }

  @Get('loyalty-members/membership/:membershipId')
  @Permissions('crm.loyalty_member.read_by_membership_id')
  @ApiOperation({
    summary: 'Get loyalty member by membership ID',
    description: 'Retrieve member details using the unique membership identifier. Returns full member information including points and tier status.'
  })
  @ApiParam({
    name: 'tenantId',
    description: 'Tenant ID (UUID)',
    example: 'tenant-123'
  })
  @ApiParam({
    name: 'membershipId',
    description: 'Unique Membership ID',
    example: 'MEM-GOLD-2024-001'
  })
  @ApiResponse({
    status: 200,
    description: 'Loyalty member retrieved by membership ID with full details',
    type: LoyaltyMemberDto
  })
  @ApiResponse({ status: 400, description: 'Bad request - validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized - missing or invalid auth token' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  @ApiResponse({ status: 404, description: 'Loyalty member with this membership ID not found' })
  async findLoyaltyMemberByMembershipId(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('membershipId') membershipId: string,
  ): Promise<LoyaltyMemberNatsResponse> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<LoyaltyMemberNatsResponse>, FindByMembershipIdNatsRequest>(
        'crm.loyalty_member.findByMembershipId',
        { tenantId, membershipId },
      ),
    );
    return handleNatsResponse(result, 'Loyalty member not found', HttpStatus.NOT_FOUND);
  }

  @Get('customers/:customerId/loyalty-members')
  @Permissions('crm.loyalty_member.list_for_customer')
  @ApiOperation({
    summary: 'Get customer loyalty memberships',
    description: 'List all loyalty program memberships for a specific customer. Returns member details including points balance and tier status for each membership.'
  })
  @ApiParam({
    name: 'tenantId',
    description: 'Tenant ID (UUID)',
    example: 'tenant-123'
  })
  @ApiParam({
    name: 'customerId',
    description: 'Customer ID (UUID)',
    example: 'customer-123'
  })
  @ApiQuery({ name: 'programId', required: false, description: 'Filter by loyalty program ID (UUID)', type: String })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number for pagination (default: 1)', example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of items per page (default: 10)', example: 10 })
  @ApiResponse({
    status: 200,
    description: 'Paginated list of customer loyalty memberships retrieved successfully',
    type: LoyaltyMembersListResponseDto
  })
  @ApiResponse({ status: 400, description: 'Bad request - validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized - missing or invalid auth token' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async findAllLoyaltyMembersForCustomer(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('customerId', ParseUUIDPipe) customerId: string,
    @Query('programId') programId?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ): Promise<ListLoyaltyMembersData> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<ListLoyaltyMembersData>, FindAllByCustomerNatsRequest>(
        'crm.loyalty_member.findAllByCustomer',
        { tenantId, customerId, programId, page, limit },
      ),
    );
    return handleNatsResponse(result, 'Error getting customer loyalty memberships', HttpStatus.BAD_REQUEST);
  }

  @Patch('loyalty-members/:memberId')
  @Permissions('crm.loyalty_member.update')
  @ApiOperation({
    summary: 'Update loyalty member details',
    description: 'Update member information such as tier status, points balance, and activity dates. Returns updated member details.'
  })
  @ApiParam({
    name: 'tenantId',
    description: 'Tenant ID (UUID)',
    example: 'tenant-123'
  })
  @ApiParam({
    name: 'memberId',
    description: 'Loyalty Member ID (UUID)',
    example: 'member-123'
  })
  @ApiBody({
    type: UpdateLoyaltyMemberDto,
    description: 'Fields to update (all optional): currentTierId, pointsBalance, tierAchievedDate, tierExpirationDate, lastActivityDate, isActive'
  })
  @ApiResponse({
    status: 200,
    description: 'Loyalty member updated successfully with all changes reflected',
    type: LoyaltyMemberDto
  })
  @ApiResponse({ status: 400, description: 'Bad request - validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized - missing or invalid auth token' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  @ApiResponse({ status: 404, description: 'Loyalty member not found' })
  async updateLoyaltyMember(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('memberId', ParseUUIDPipe) memberId: string,
    @Body() updateLoyaltyMemberDto: UpdateLoyaltyMemberDto,
  ): Promise<LoyaltyMemberNatsResponse> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<LoyaltyMemberNatsResponse>, UpdateDetailsNatsRequest>(
        'crm.loyalty_member.updateDetails',
        {
          memberId,
          tenantId,
          updateDto: updateLoyaltyMemberDto,
        },
      ),
    );
    return handleNatsResponse(result, 'Error updating loyalty member', HttpStatus.BAD_REQUEST);
  }

  @Delete('loyalty-members/:memberId')
  @Permissions('crm.loyalty_member.delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete loyalty member',
    description: 'Remove a loyalty member from the system. This action is permanent and cannot be undone.'
  })
  @ApiParam({
    name: 'tenantId',
    description: 'Tenant ID (UUID)',
    example: 'tenant-123'
  })
  @ApiParam({
    name: 'memberId',
    description: 'Loyalty Member ID (UUID)',
    example: 'member-123'
  })
  @ApiResponse({
    status: 204,
    description: 'Loyalty member deleted successfully'
  })
  @ApiResponse({ status: 400, description: 'Bad request - validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized - missing or invalid auth token' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  @ApiResponse({ status: 404, description: 'Loyalty member not found' })
  async removeLoyaltyMember(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('memberId', ParseUUIDPipe) memberId: string,
  ): Promise<void> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<{ message: string }>, RemoveMemberNatsRequest>(
        'crm.loyalty_member.removeMember',
        {
          tenantId,
          memberId,
        },
      ),
    );
    handleNatsResponse(result, 'Error removing loyalty member', HttpStatus.BAD_REQUEST);
  }

  // --- Loyalty Transactions ---
  @Post('loyalty-transactions')
  @Permissions('crm.loyalty_transaction.create')
  @ApiOperation({ summary: 'Create a loyalty transaction' })
  @ApiBody({ type: CreateLoyaltyTransactionDto })
  @ApiResponse({ status: 201, description: 'Loyalty transaction created successfully.', type: LoyaltyTransactionDto })
  @ApiResponse({ status: 400, description: 'Bad Request.' })
  async createLoyaltyTransaction(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() createDto: CreateLoyaltyTransactionDto,
  ): Promise<LoyaltyTransactionNatsResponse> {
    if (createDto.tenantId !== tenantId) {
      throw new BadRequestException('Tenant ID mismatch in API Gateway for loyalty transaction creation.');
    }

    // Map DTO to contract request type
    // Calculate pointsChanged based on transaction type
    let pointsChanged = 0;
    if (createDto.transactionType === 'EARN_POINTS') {
      pointsChanged = createDto.pointsEarned || 0;
    } else if (createDto.transactionType === 'REDEEM_POINTS') {
      pointsChanged = -(createDto.pointsRedeemed || 0);
    } else {
      pointsChanged = createDto.pointsEarned || 0;
    }

    const natsRequest: CreateLoyaltyTransactionNatsRequest = {
      tenantId: createDto.tenantId,
      memberId: createDto.memberId,
      transactionType: createDto.transactionType as any,
      pointsChanged,
      transactionDate: createDto.transactionDate instanceof Date
        ? createDto.transactionDate.toISOString()
        : String(createDto.transactionDate),
      description: createDto.description,
      relatedInteractionId: createDto.relatedEntityId,
      pointsExpirationDate: createDto.expirationDate instanceof Date
        ? createDto.expirationDate.toISOString()
        : (createDto.expirationDate ? String(createDto.expirationDate) : undefined),
    };

    const result = await firstValueFrom(
      this.client.send<CreateLoyaltyTransactionNatsResponse, CreateLoyaltyTransactionNatsRequest>(
        'crm.loyalty_transaction.create',
        natsRequest,
      ),
    );
    return handleNatsResponse(result, 'Error creating loyalty transaction', HttpStatus.BAD_REQUEST);
  }

  @Get('loyalty-transactions')
  @Permissions('crm.loyalty_transaction.list_all_for_tenant')
  @ApiOperation({ summary: 'List all loyalty transactions for the tenant' })
  @ApiQuery({
    name: 'type',
    required: false,
    description: 'Filter by transaction type',
    enum: ['EARN_POINTS', 'REDEEM_POINTS', 'ADJUSTMENT_ADD', 'ADJUSTMENT_DEDUCT', 'EXPIRE_POINTS', 'TIER_UPGRADE', 'TIER_DOWNGRADE', 'JOIN_PROGRAM'],
  })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number for pagination' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of items per page' })
  @ApiResponse({ status: 200, description: 'List of loyalty transactions for the tenant.' })
  async findAllLoyaltyTransactionsForTenant(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('type') type?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    const request: FindAllTransactionsByTenantNatsRequest = {
      tenantId,
      type: type ? (type as any) : undefined,
      page,
      limit,
    };

    const result = await firstValueFrom(
      this.client.send<FindAllTransactionsByTenantNatsResponse, FindAllTransactionsByTenantNatsRequest>(
        'crm.loyalty_transaction.findAllByTenant',
        request,
      ),
    );
    return handleNatsResponse(result, 'Error getting loyalty transactions list', HttpStatus.BAD_REQUEST);
  }

  @Get('loyalty-transactions/:transactionId')
  @Permissions('crm.loyalty_transaction.read')
  @ApiOperation({ summary: 'Get a specific loyalty transaction by ID' })
  @ApiParam({ name: 'transactionId', description: 'Loyalty Transaction ID', type: String })
  @ApiResponse({ status: 200, description: 'Loyalty transaction details.', type: LoyaltyTransactionDto })
  @ApiResponse({ status: 404, description: 'Loyalty transaction not found.' })
  async findOneLoyaltyTransaction(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('transactionId', ParseUUIDPipe) transactionId: string,
  ): Promise<LoyaltyTransactionNatsResponse> {
    const request: FindOneTransactionNatsRequest = { tenantId, transactionId };

    const result = await firstValueFrom(
      this.client.send<FindOneTransactionNatsResponse, FindOneTransactionNatsRequest>(
        'crm.loyalty_transaction.findOneById',
        request,
      ),
    );
    return handleNatsResponse(result, 'Loyalty transaction not found', HttpStatus.NOT_FOUND);
  }

  // Route to get transactions for a specific loyalty member (customer)
  // Path: /crm/tenants/:tenantId/customers/:customerId/loyalty-transactions
  @Get('customers/:customerId/loyalty-transactions')
  @Permissions('crm.loyalty_transaction.list_for_member')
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
    const request: FindAllTransactionsByCustomerNatsRequest = {
      tenantId,
      customerId,
      page,
      limit,
    };

    const result = await firstValueFrom(
      this.client.send<FindAllTransactionsByCustomerNatsResponse, FindAllTransactionsByCustomerNatsRequest>(
        'crm.loyalty_transaction.findAllByCustomer',
        request,
      ),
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
    const request: FindAllByProgramNatsRequest = {
      tenantId,
      programId,
      type: type ? (type as any) : undefined,
      page,
      limit
    };
    const result = await firstValueFrom(
      this.client.send<FindAllByProgramNatsResponse, FindAllByProgramNatsRequest>(
        'crm.loyalty_transaction.findAllByProgram',
        request,
      ),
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
  async getFeedbackStats(@Param('tenantId', ParseUUIDPipe) tenantId: string): Promise<FeedbackStatsDto> {
    const request: GetFeedbackStatsNatsRequest = { tenantId };
    const result = await firstValueFrom(
      this.client.send<GetFeedbackStatsNatsResponse, GetFeedbackStatsNatsRequest>(
        'crm.feedback.stats',
        request,
      ),
    );

    if (!result.success || !result.data) {
      handleNatsResponse(result, 'Error getting feedback statistics', HttpStatus.BAD_REQUEST);
    }

    // Transform NATS response to REST response
    return result.data!;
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
  ): Promise<FeedbackListResponseDto> {
    const request: FindAllFeedbackNatsRequest = {
      tenantId,
      status,
      category,
      priority,
      createdFrom,
      createdTo,
    };

    const result = await firstValueFrom(
      this.client.send<FindAllFeedbackNatsResponse, FindAllFeedbackNatsRequest>(
        'crm.feedback.findAll',
        request,
      ),
    );

    if (!result.success || !result.data) {
      handleNatsResponse(result, 'Error getting feedback list', HttpStatus.BAD_REQUEST);
    }

    // Transform NATS response to REST response
    const createdAtString = (item: any) => typeof item.createdAt === 'string' ? item.createdAt : item.createdAt.toISOString?.() ?? new Date().toISOString();

    const data = result.data!;
    const transformed: FeedbackListResponseDto = {
      data: (data.data || []).map((item) => {
        const createdAtVal = createdAtString(item);
        return {
          id: item.id,
          tenantId: item.tenantId,
          customerId: item.customerId,
          rating: item.rating || 0,
          comment: item.comment,
          category: item.category,
          feedbackDate: createdAtVal,
          createdAt: createdAtVal,
          response: item.resolutionNotes,
          respondedBy: item.assignedTo,
        };
      }),
      total: data.total,
      page: data.page,
      limit: data.limit,
    };

    return transformed;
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
    const request: RespondToFeedbackNatsRequest = {
      tenantId,
      feedbackId,
      status: FeedbackStatus.IN_PROGRESS,
      resolutionNotes: responseDto.response,
      assignedTo: responseDto.respondedBy,
    };

    const result = await firstValueFrom(
      this.client.send<RespondToFeedbackNatsResponse, RespondToFeedbackNatsRequest>(
        'crm.feedback.respond',
        request,
      ),
    );

    if (!result.success) {
      handleNatsResponse(result, 'Error responding to feedback', HttpStatus.BAD_REQUEST);
    }

    // Return the response DTO that was provided
    return responseDto;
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

  // === CUSTOMER PREFERENCES ENDPOINTS ===

  @Get('customers/:customerId/preferences')
  @Permissions('crm.customer_preference.list')
  @ApiOperation({
    summary: 'Get all customer preferences',
    description: 'Retrieve all preferences for a specific customer',
  })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Optional hotel ID to filter preferences' })
  @ApiResponse({
    status: 200,
    description: 'Customer preferences retrieved successfully.',
    type: PreferencesListResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Bad Request - Invalid parameters' })
  @ApiResponse({ status: 404, description: 'Customer not found' })
  async getCustomerPreferences(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('customerId', ParseUUIDPipe) customerId: string,
    @Query('hotelId') hotelId?: string,
  ): Promise<CustomerPreferenceDto[]> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<CustomerPreferenceDto[]>, GetCustomerPreferencesNatsRequest>(
        'customer_preferences.find_by_customer',
        {
          customerId,
          tenantId,
          hotelId,
        },
      ),
    );
    return handleNatsResponse(result, 'Error getting customer preferences', HttpStatus.BAD_REQUEST);
  }

  @Get('customers/:customerId/preferences/:type')
  @Permissions('crm.customer_preference.read')
  @ApiOperation({
    summary: 'Get customer preferences by type',
    description: 'Retrieve preferences of a specific type for a customer',
  })
  @ApiParam({ name: 'type', description: 'Preference type (e.g., ROOM_TYPE, BED_TYPE)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Optional hotel ID to filter preferences' })
  @ApiResponse({
    status: 200,
    description: 'Customer preferences of specified type retrieved successfully.',
    type: [CustomerPreferenceDto],
  })
  @ApiResponse({ status: 400, description: 'Bad Request - Invalid parameters' })
  @ApiResponse({ status: 404, description: 'Customer or preference type not found' })
  async getCustomerPreferencesByType(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('customerId', ParseUUIDPipe) customerId: string,
    @Param('type') preferenceType: string,
    @Query('hotelId') hotelId?: string,
  ): Promise<CustomerPreferenceDto[]> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<CustomerPreferenceDto[]>, GetCustomerPreferencesByTypeNatsRequest>(
        'customer_preferences.find_by_type',
        {
          customerId,
          tenantId,
          preferenceType,
          hotelId,
        },
      ),
    );
    return handleNatsResponse(result, 'Error getting customer preferences by type', HttpStatus.BAD_REQUEST);
  }

  @Post('customers/:customerId/preferences')
  @HttpCode(HttpStatus.CREATED)
  @Permissions('crm.customer_preference.create')
  @ApiOperation({
    summary: 'Save a customer preference',
    description: 'Create or update a customer preference',
  })
  @ApiBody({
    type: SaveCustomerPreferenceDto,
    description: 'Preference data to save',
  })
  @ApiCreatedResponse({
    description: 'Preference saved successfully.',
    type: CustomerPreferenceDto,
  })
  @ApiResponse({ status: 400, description: 'Bad Request - Invalid preference data' })
  async saveCustomerPreference(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('customerId', ParseUUIDPipe) customerId: string,
    @Body() savePreferenceDto: SaveCustomerPreferenceDto,
  ): Promise<CustomerPreferenceDto> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<CustomerPreferenceDto>, SaveCustomerPreferenceNatsRequest>(
        'crm.guest.preferences.save',
        {
          tenantId,
          hotelId: savePreferenceDto.hotelId,
          customerId,
          preferenceType: savePreferenceDto.preferenceType,
          preferenceValue: savePreferenceDto.preferenceValue,
          preferenceDescription: savePreferenceDto.preferenceDescription,
          priority: savePreferenceDto.priority,
          isActive: savePreferenceDto.isActive,
          source: savePreferenceDto.source,
          createdBy: savePreferenceDto.createdBy,
        },
      ),
    );
    return handleNatsResponse(result, 'Error saving customer preference', HttpStatus.BAD_REQUEST);
  }

  @Post('customers/:customerId/preferences/apply')
  @Permissions('crm.customer_preference.apply')
  @ApiOperation({
    summary: 'Apply customer preferences to a request',
    description:
      'Get applicable preferences and suggestions for a specific request category (e.g., ROOM_PREFERENCE, DIETARY_REQUIREMENTS)',
  })
  @ApiResponse({
    status: 200,
    description: 'Preferences applied successfully with suggestions.',
    type: ApplyPreferencesResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Bad Request - Invalid parameters' })
  @ApiBody({
    type: ApplyPreferencesToRequestDto,
    description: 'Request with preference application criteria',
  })
  async applyPreferencesToRequest(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('customerId', ParseUUIDPipe) customerId: string,
    @Body() applyDto: ApplyPreferencesToRequestDto,
  ): Promise<ApplyPreferencesResponseDto> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<ApplyPreferencesResponseDto>, ApplyPreferencesToRequestNatsRequest>(
        'customer_preferences.apply_to_request',
        {
          customerId,
          tenantId,
          requestCategory: applyDto.requestCategory,
          hotelId: applyDto.hotelId,
        },
      ),
    );
    return handleNatsResponse(result, 'Error applying customer preferences', HttpStatus.BAD_REQUEST);
  }

  // === ANALYTICS ENDPOINTS ===

  @Get('customer-analytics/export')
  @HttpCode(HttpStatus.OK)
  @Permissions('crm.analytics.export_customer_analytics')
  @ApiOperation({ summary: 'Export customer analytics data' })
  @ApiQuery({
    name: 'format',
    required: true,
    enum: ['csv', 'xlsx', 'pdf', 'json'],
    description: 'Export file format',
  })
  @ApiQuery({
    name: 'hotelId',
    required: false,
    description: 'Hotel ID filter',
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
    enum: ['iso', 'us', 'eu', 'custom'],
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
  @ApiProduces('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  @ApiProduces('text/csv')
  @ApiProduces('application/pdf')
  @ApiProduces('application/json')
  @ApiResponse({
    status: 200,
    description: 'Analytics file exported successfully - response body is binary file content',
    schema: {
      type: 'string',
      format: 'binary',
      description: 'Binary file content (CSV, XLSX, PDF, or JSON based on format parameter)',
    },
  })
  async exportCustomerAnalytics(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('format') format: ExportFormatEnum,
    @Query('hotelId') hotelId?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('segment') segment?: string,
    @Query('preserveDecimals') preserveDecimals?: boolean,
    @Query('dateFormat') dateFormat?: DateFormatEnum,
    @Query('includeCharts') includeCharts?: boolean,
    @Query('maxRows') maxRows?: number,
    @Res() res?: Response,
  ) {
    try {
      const result = await firstValueFrom(
        this.client.send<ExportCustomerAnalyticsNatsResponse, ExportCustomerAnalyticsNatsRequest>(
          'crm.analytics.export_customer_analytics',
          {
            tenantId,
            hotelId,
            format,
            startDate,
            endDate,
            segment,
            preserveDecimals: preserveDecimals ?? true,
            dateFormat: dateFormat ?? DateFormatEnum.ISO,
            includeCharts: includeCharts ?? false,
            maxRows: maxRows ? parseInt(maxRows.toString()) : undefined,
          } as ExportCustomerAnalyticsNatsRequest,
        ),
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

  @Get('customer-analytics/:customerId')
  @HttpCode(HttpStatus.OK)
  @Permissions('crm.analytics.read_customer_analytics')
  @ApiOperation({ summary: 'Get analytics for a specific customer' })
  @ApiParam({
    name: 'customerId',
    description: 'Customer ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiResponse({
    status: 200,
    description: 'Customer analytics retrieved successfully',
    type: SingleCustomerAnalyticsDto,
  })
  async getSingleCustomerAnalytics(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('customerId') customerId: string,
  ) {
    const result = await firstValueFrom(
      this.client.send<GetCustomerAnalyticsNatsResponse, GetCustomerAnalyticsNatsRequest>(
        'crm.analytics.customer_analytics',
        {
          tenantId,
          customerId,
        } as GetCustomerAnalyticsNatsRequest,
      ),
    );
    return handleNatsResponse(result, 'Error getting customer analytics', HttpStatus.BAD_REQUEST);
  }

  @Get('customer-analytics')
  @HttpCode(HttpStatus.OK)
  @Permissions('crm.analytics.read_customer_analytics')
  @ApiOperation({ summary: 'Get comprehensive customer analytics for tenant' })
  @ApiQuery({
    name: 'hotelId',
    required: false,
    description: 'Hotel ID filter',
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
    enum: ['vip', 'frequent', 'corporate', 'leisure', 'all'],
    description: 'Customer segment filter',
  })
  @ApiResponse({
    status: 200,
    description: 'Comprehensive customer analytics retrieved successfully',
    type: CustomerAnalyticsResponseDto,
  })
  async getCustomerAnalytics(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('hotelId') hotelId?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('segment') segment?: string,
  ) {
    const result = await firstValueFrom(
      this.client.send<GetCustomerAnalyticsNatsResponse, GetCustomerAnalyticsNatsRequest>(
        'crm.analytics.customer_analytics',
        {
          tenantId,
          hotelId,
          startDate,
          endDate,
          segment,
        } as GetCustomerAnalyticsNatsRequest,
      ),
    );
    return handleNatsResponse(result, 'Error getting customer analytics', HttpStatus.BAD_REQUEST);
  }

  // === LOYALTY CAMPAIGN ENDPOINTS ===

  @Get('loyalty-campaigns')
  @Permissions('crm.loyalty.list_campaigns')
  @ApiOperation({ summary: 'List loyalty campaigns' })
  @ApiQuery({ name: 'status', required: false, enum: ['DRAFT', 'SCHEDULED', 'ACTIVE', 'PAUSED', 'COMPLETED', 'ENDED', 'CANCELLED'], description: 'Filter by campaign status' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Items per page (default: 10)' })
  @ApiResponse({ status: 200, description: 'Loyalty campaigns retrieved successfully', type: LoyaltyCampaignsListResponseDto })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getLoyaltyCampaigns(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('status') status?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    const result = await firstValueFrom(
      this.client.send<FindAllCampaignsNatsResponse, FindAllCampaignsNatsRequest>(
        'crm.loyalty.campaigns.findAll',
        {
          tenantId,
          ...(status && { status }),
          ...(page && { page }),
          ...(limit && { limit }),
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
      this.client.send<GetCampaignStatsNatsResponse, GetCampaignStatsNatsRequest>('crm.loyalty.campaigns.stats', {
        tenantId,
      }),
    );
    return handleNatsResponse(result, 'Error getting loyalty campaign statistics', HttpStatus.BAD_REQUEST);
  }

  @Get('loyalty-campaigns/active')
  @Permissions('crm.loyalty.list_campaigns')
  @ApiOperation({ summary: 'Get active loyalty campaigns' })
  @ApiQuery({ name: 'programId', required: false, description: 'Filter by program ID' })
  @ApiResponse({ status: 200, description: 'Active campaigns retrieved successfully', type: CampaignActiveDashboardDto })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getActiveLoyaltyCampaigns(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('programId') programId?: string,
  ) {
    const result = await firstValueFrom(
      this.client.send<FindActiveCampaignsNatsResponse, FindActiveCampaignsNatsRequest>(
        'crm.loyalty.campaigns.findActive',
        {
          tenantId,
          ...(programId && { programId }),
        },
      ),
    );
    return handleNatsResponse(result, 'Error getting active loyalty campaigns', HttpStatus.BAD_REQUEST);
  }

  @Get('loyalty-campaigns/dashboard')
  @Permissions('crm.loyalty.read_analytics')
  @ApiOperation({ summary: 'Get loyalty campaign dashboard' })
  @ApiResponse({ status: 200, description: 'Campaign dashboard retrieved successfully', type: CampaignDashboardDto })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getLoyaltyCampaignDashboard(@Param('tenantId', ParseUUIDPipe) tenantId: string) {
    const result = await firstValueFrom(
      this.client.send<GetCampaignDashboardNatsResponse, GetCampaignDashboardNatsRequest>('crm.loyalty.campaigns.dashboard', {
        tenantId,
      }),
    );
    return handleNatsResponse(result, 'Error getting loyalty campaign dashboard', HttpStatus.BAD_REQUEST);
  }

  @Get('loyalty-campaigns/templates')
  @Permissions('crm.loyalty.read_campaign_templates')
  @ApiOperation({ summary: 'Get loyalty campaign templates' })
  @ApiResponse({ status: 200, description: 'Campaign templates retrieved successfully', type: [CampaignTemplateDto] })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getLoyaltyCampaignTemplates(@Param('tenantId', ParseUUIDPipe) tenantId: string) {
    const result = await firstValueFrom(
      this.client.send<GetCampaignTemplatesNatsResponse, GetCampaignTemplatesNatsRequest>('crm.loyalty.campaigns.templates', {
        tenantId,
      }),
    );
    return handleNatsResponse(result, 'Error getting loyalty campaign templates', HttpStatus.BAD_REQUEST);
  }

  @Post('loyalty-campaigns')
  @Permissions('crm.loyalty.create_campaign')
  @ApiOperation({ summary: 'Create loyalty campaign' })
  @ApiBody({ type: CreateLoyaltyCampaignDto, description: 'Campaign details' })
  @ApiCreatedResponse({ description: 'Campaign created successfully', type: LoyaltyCampaignDto })
  @ApiBadRequestResponse({ description: 'Bad request - Validation failed' })
  @ApiUnauthorizedResponse({ description: 'Unauthorized' })
  async createLoyaltyCampaign(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() createDto: CreateLoyaltyCampaignDto,
    @Req() req: any,
  ): Promise<LoyaltyCampaignDto> {
    if (!req.user?.sub) {
      throw new BadRequestException('User ID not found in authentication token');
    }

    const result = await firstValueFrom(
      this.client.send<CreateCampaignNatsResponse, CreateCampaignNatsRequest>(
        'crm.loyalty.campaigns.create',
        {
          tenantId,
          userId: req.user.sub,
          programId: createDto.targetProgramId || '',
          name: createDto.name,
          description: createDto.description,
          campaignType: createDto.campaignType,
          startDate: createDto.startDate,
          endDate: createDto.endDate,
          rules: createDto.rules,
          conditions: createDto.conditions,
          isAutoApply: createDto.isAutoApply !== false,
        },
      ),
    );
    return handleNatsResponse(result, 'Error creating loyalty campaign', HttpStatus.BAD_REQUEST);
  }

  @Get('loyalty-campaigns/:campaignId/analytics')
  @Permissions('crm.loyalty.read_analytics')
  @ApiOperation({ summary: 'Get loyalty campaign analytics' })
  @ApiParam({ name: 'campaignId', type: 'string', format: 'uuid', description: 'Campaign ID' })
  @ApiResponse({ status: 200, description: 'Campaign analytics retrieved successfully', type: CampaignAnalyticsDto })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Campaign not found' })
  async getLoyaltyCampaignAnalytics(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('campaignId', ParseUUIDPipe) campaignId: string,
  ) {
    const result = await firstValueFrom(
      this.client.send<GetCampaignAnalyticsNatsResponse, GetCampaignAnalyticsNatsRequest>(
        'crm.loyalty.campaigns.analytics',
        {
          tenantId,
          campaignId,
        },
      ),
    );
    return handleNatsResponse(result, 'Error getting loyalty campaign analytics', HttpStatus.BAD_REQUEST);
  }

  @Post('loyalty-campaigns/:campaignId/apply')
  @Permissions('crm.loyalty.apply_campaign')
  @ApiOperation({ summary: 'Apply loyalty campaign to member' })
  @ApiParam({ name: 'campaignId', type: 'string', format: 'uuid', description: 'Campaign ID' })
  @ApiBody({ type: ApplyCampaignDto, description: 'Campaign application details' })
  @ApiResponse({ status: 200, description: 'Campaign applied successfully', schema: { properties: { success: { type: 'boolean' }, pointsAwarded: { type: 'number' }, message: { type: 'string' } } } })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Campaign or member not found' })
  async applyLoyaltyCampaign(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('campaignId', ParseUUIDPipe) campaignId: string,
    @Body() body: ApplyCampaignDto,
  ) {
    const result = await firstValueFrom(
      this.client.send<ApplyCampaignNatsResponse, ApplyCampaignNatsRequest>(
        'crm.loyalty.campaigns.apply',
        {
          tenantId,
          campaignId,
          memberId: body.memberId,
          transactionAmount: body.transactionAmount,
        },
      ),
    );
    return handleNatsResponse(result, 'Error applying loyalty campaign', HttpStatus.BAD_REQUEST);
  }

  @Get('loyalty-campaigns/:campaignId')
  @Permissions('crm.loyalty.read_campaign')
  @ApiOperation({ summary: 'Get loyalty campaign by ID' })
  @ApiParam({ name: 'campaignId', type: 'string', format: 'uuid', description: 'Campaign ID' })
  @ApiResponse({ status: 200, description: 'Campaign retrieved successfully', type: LoyaltyCampaignDto })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Campaign not found' })
  async getLoyaltyCampaignById(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('campaignId', ParseUUIDPipe) campaignId: string,
  ): Promise<LoyaltyCampaignDto> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<LoyaltyCampaignDto>, { tenantId: string; campaignId: string }>(
        'crm.loyalty.campaigns.findById',
        {
          tenantId,
          campaignId,
        },
      ),
    );
    return handleNatsResponse(result, 'Error getting loyalty campaign', HttpStatus.BAD_REQUEST);
  }

  @Patch('loyalty-campaigns/:campaignId')
  @Permissions('crm.loyalty.update_campaign')
  @ApiOperation({ summary: 'Update loyalty campaign' })
  @ApiParam({ name: 'campaignId', type: 'string', format: 'uuid', description: 'Campaign ID' })
  @ApiBody({ type: UpdateLoyaltyCampaignDto, description: 'Campaign updates' })
  @ApiOkResponse({ description: 'Campaign updated successfully', type: LoyaltyCampaignDto })
  @ApiBadRequestResponse({ description: 'Bad request - Validation failed' })
  @ApiUnauthorizedResponse({ description: 'Unauthorized' })
  @ApiNotFoundResponse({ description: 'Campaign not found' })
  async updateLoyaltyCampaign(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('campaignId', ParseUUIDPipe) campaignId: string,
    @Body() updateDto: UpdateLoyaltyCampaignDto,
    @Req() req: any,
  ): Promise<LoyaltyCampaignDto> {
    if (!req.user?.sub) {
      throw new BadRequestException('User ID not found in authentication token');
    }

    const updatePayload: Partial<CreateCampaignNatsRequest> = {
      ...(updateDto.name !== undefined && { name: updateDto.name }),
      ...(updateDto.description !== undefined && { description: updateDto.description }),
      ...(updateDto.campaignType !== undefined && { campaignType: updateDto.campaignType }),
      ...(updateDto.startDate !== undefined && { startDate: updateDto.startDate }),
      ...(updateDto.endDate !== undefined && { endDate: updateDto.endDate }),
      ...(updateDto.rules !== undefined && { rules: updateDto.rules }),
    };

    const result = await firstValueFrom(
      this.client.send<UpdateCampaignNatsResponse, UpdateCampaignNatsRequest>(
        'crm.loyalty.campaigns.update',
        {
          tenantId,
          campaignId,
          userId: req.user.sub,
          updateDto: updatePayload,
        },
      ),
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
    @Req() request: any,
  ) {
    // Extract userId from JWT token in request
    const userId = request.user?.sub || request.user?.id || request.user?.userId;

    // Map action to CampaignStatus enum (start → ACTIVE, pause → PAUSED, stop → CANCELLED)
    const statusMap: Record<string, CampaignStatus> = {
      start: CampaignStatus.ACTIVE,
      pause: CampaignStatus.PAUSED,
      stop: CampaignStatus.CANCELLED,
    };
    const status = statusMap[action];

    if (!status) {
      throw new BadRequestException(`Invalid action: ${action}. Must be one of: start, pause, stop`);
    }

    const result = await firstValueFrom(
      this.client.send<ManageCampaignStatusNatsResponse, ManageCampaignStatusNatsRequest>(
        'crm.loyalty.campaigns.manage_status',
        {
          tenantId,
          campaignId,
          status,
          userId,
        },
      ),
    );
    return handleNatsResponse(result, 'Error managing loyalty campaign status', HttpStatus.BAD_REQUEST);
  }

  @Get('loyalty-analytics')
  @Permissions('crm.loyalty.read_analytics')
  @ApiOperation({ summary: 'Get loyalty program analytics' })
  @ApiQuery({ name: 'startDate', required: false, description: 'Start date for analytics (ISO format)' })
  @ApiQuery({ name: 'endDate', required: false, description: 'End date for analytics (ISO format)' })
  @ApiQuery({ name: 'programId', required: false, description: 'Loyalty program ID (optional)' })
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
        GetLoyaltyAnalyticsNatsResponse,
        GetLoyaltyAnalyticsNatsRequest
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
  @ApiResponse({ status: 200, description: 'Points expiration notifications sent successfully', type: PointsExpirationBatchDto })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Insufficient permissions' })
  async sendPointsExpirationNotifications(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() notificationDto: SendPointsExpirationNotificationDto,
  ): Promise<PointsExpirationBatchDto> {
    const result = await firstValueFrom(
      this.client.send<
        NatsResponse<PointsExpirationBatchDto>,
        { tenantId: string } & SendPointsExpirationNotificationDto
      >('crm.loyalty.points_expiration.notifications.send_batch', {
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
      this.client.send<
        FindGuestPreferencesNatsResponse,
        FindGuestPreferencesNatsRequest
      >(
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
  async saveGuestPreferences(@Body() preferencesData: SaveGuestPreferencesNatsRequest) {
    if (!preferencesData.tenantId || !preferencesData.email) {
      throw new BadRequestException('tenantId and email are required');
    }

    const result = await firstValueFrom(
      this.client.send<
        SaveGuestPreferencesNatsResponse,
        SaveGuestPreferencesNatsRequest
      >(
        'crm.guest.preferences.save',
        preferencesData,
      ),
    );
    return handleNatsResponse(result, 'Error saving guest preferences', HttpStatus.BAD_REQUEST);
  }
}
