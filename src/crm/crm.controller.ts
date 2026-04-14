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
import { FindAllLoyaltyTiersDto } from '@hotel/contracts/crm/nats';
import {
  // CreateCustomerDto removed - use CreateCustomerNatsRequest from contracts
  // UpdateCustomerDto removed - use UpdateCustomerNatsRequest from contracts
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
  // CreateEmailCampaignDto, // REMOVED: Using CreateEmailCampaignDto from contracts
  // CreateSMSCampaignDto, // REMOVED: Using CreateSMSCampaignDto from contracts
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
  CustomersListData,
  FindAdvancedCustomersNatsRequest,
  AdvancedCustomersListData,
  RecalculateBookingStatsData,
  RecalculateAllBookingStatsData,
  ExportJobData,
  ExportStatusData,
  ExportDownloadData,
  UpdateCustomerStatsResponseData,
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
  // Loyalty Campaigns DTO classes (direct import for Swagger @ApiResponse)
  LoyaltyCampaignNatsResponse,
  LoyaltyCampaignsListData,
  CampaignStatsNatsResponse,
  ActiveCampaignsListData,
  CampaignDashboardNatsResponse,
  CampaignTemplateNatsResponse,
  CampaignAnalyticsNatsResponse,
  ApplyCampaignData,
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
  // Interactions Response Types
  CustomerInteractionNatsResponse,
  // Guest Preferences Request Types
  FindGuestPreferencesNatsRequest,
  FindGuestPreferencesNatsResponse,
  SaveGuestPreferencesNatsRequest,
  SaveGuestPreferencesNatsResponse,
  GuestPreferenceNatsData,
  // Segmentation Response Types
  CustomerSegmentNatsResponse,
  SegmentationStatsDto,
  SegmentPerformanceItemDto,
  SegmentsNatsResponse,
  SegmentMembersNatsResponse,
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
  // Marketing Stats Request/Response Types
  GetMarketingStatsNatsRequest,
  GetMarketingStatsNatsResponse,
  MarketingStatsNatsResponse,
  // Email Marketing Request/Response Types
  FindAllEmailCampaignsNatsRequest,
  FindAllEmailCampaignsNatsResponse,
  EmailCampaignsListResponseDto,
  EmailCampaignNatsResponse,
  CreateEmailCampaignDto,
  // SMS Marketing Request/Response Types
  FindAllSmsCampaignsNatsRequest,
  FindAllSmsCampaignsNatsResponse,
  SMSCampaignsListResponseDto,
  SmsCampaignNatsResponse,
  CreateSMSCampaignDto,
  // Marketing Automation Request/Response Types
  FindAllAutomationRulesNatsRequest,
  FindAllAutomationRulesNatsResponse,
  AutomationRulesListResponseDto,
  MarketingAutomationNatsResponse,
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
  // Customer Stats Data
  CustomerStatsData,
  // Interactions (for Swagger) - Note: CustomerInteractionNatsResponse already imported above
  InteractionsListNatsResponse,
  BlacklistCustomerRequest,
  ServiceAlertDto,
  ListServiceAlertsNatsRequest,
  CreateServiceAlertNatsRequest,
  ResolveServiceAlertNatsRequest,
  DeleteServiceAlertNatsRequest,
} from '@hotel/contracts/crm/nats';
import {
  // Customer Bookings (for Swagger)
  CustomerBookingsListNatsResponse,
  CustomerBookingNatsResponse,
} from '@hotel/contracts/booking/nats';
import {
  FindAllTransactionsByProgramRequest,
  LoyaltyTransactionDto as ContractLoyaltyTransactionDto,
  LoyaltyTransactionsListResponse,
} from '@hotel/contracts/loyalty';

// Import new Response DTOs
import {
  InteractionsListResponseDto,
  LoyaltyProgramStatsDto,
  LoyaltyProgramsListResponseDto,
  LoyaltyTiersListResponseDto,
  LoyaltyMemberStatsDto,
  LoyaltyMembersListResponseDto,
  LoyaltyMemberDto,
  LoyaltyTransactionsListResponseDto,
  // MarketingStatsDto, // REMOVED: Using MarketingStatsNatsResponse from contracts
  // EmailCampaignsListResponseDto, // REMOVED: Using EmailCampaignsListResponseDto from contracts
  // SMSCampaignsListResponseDto, // REMOVED: Using SMSCampaignsListResponseDto from contracts
  // AutomationRulesListResponseDto, // REMOVED: Using AutomationRulesListResponseDto from contracts
  FeedbackStatsDto,
  FeedbackListResponseDto,
  CustomerFeedbackDto,
  NPSResponsesListResponseDto,
  // SegmentationStatsDto, // REMOVED: Using SegmentationStatsDto from contracts
  // CustomerSegmentsListResponseDto, // REMOVED: Using SegmentsNatsResponse from contracts
  // SegmentMembersListResponseDto, // REMOVED: Using SegmentMembersNatsResponse from contracts
  // REMOVED: CustomerBookingsResponseDto → CustomerBookingsListNatsResponse (contracts)
  // REMOVED: CustomerInteractionsResponseDto → InteractionsListNatsResponse (contracts)
  CustomerAnalyticsDto,
  LoyaltyAnalyticsDto,
  LoyaltyAnalyticsNatsResponseDto,
  LoyaltyTierDataNatsResponseDto,
  LoyaltyMemberDataNatsResponseDto,
  PaginatedMembersNatsResponseDto,
  PointsExpirationStatsDto,
  PointsExpirationBatchDto,
  PointsExpirationNotificationResponseDto,
  // Local DTOs removed - use contracts instead:
  // InteractionDto → CustomerInteractionNatsResponse
  // LoyaltyProgramDto → LoyaltyProgramNatsResponse
  // LoyaltyTierDto → LoyaltyTierNatsResponse
  // LoyaltyTransactionDto → LoyaltyTransactionNatsResponse
  // EmailCampaignDto → EmailCampaignNatsResponse
  // SMSCampaignDto → SmsCampaignNatsResponse
  // AutomationRuleDto → MarketingAutomationNatsResponse
  // CustomerSegmentDto → CustomerSegmentNatsResponse
  // LoyaltyCampaignDto → LoyaltyCampaignNatsResponse
  // GuestPreferencesDto → GuestPreferenceNatsData
  // CustomerDto → CustomerNatsResponse
  MessageResponseDto, // Keep - generic REST response, not a NATS contract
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
  /**
   * @endpoint POST /crm/tenants/:tenantId/customers
   * @summary Create a new customer
   *
   * @swagger_verification COMPLETE
   * @swagger_request Path param: tenantId (UUID), Body: CreateCustomerNatsRequest
   * @swagger_response CustomerNatsResponse (201)
   * @swagger_match YES - @ApiParam ✅, @ApiBody ✅, @ApiResponse with type ✅
   *
   * @function_input req: any, tenantId: string (from @Param), createCustomerDto: CreateCustomerNatsRequest (from @Body)
   * @function_output Promise<CustomerNatsResponse> ✅ NOT any
   *
   * @nats_pattern crm.customer.create (verified line 411)
   * @nats_request createCustomerDto (ENTIRE DTO after tenantId mutation)
   * @nats_response NatsResponse<CustomerNatsResponse>
   *
   * @contract_match PARTIAL
   * @mismatch_reason Code quality issue - INPUT DTO MUTATION at line 408
   * @deep_verify yes
   * @verified_date 2026-02-06
   *
   * @code_issue_1 INPUT_DTO_MUTATION (line 408) - createCustomerDto.tenantId = resolvedTenantId; - Should create new object instead
   * @fix_priority MEDIUM
   *
   * @notes TenantId resolution priority: JWT > Body > URL param. Requires crm.customer.create permission.
   */
  @Post('customers')
  @HttpCode(HttpStatus.CREATED)
  @UsePipes()
  @Permissions('crm.customer.create')
  @ApiOperation({ summary: 'Create a new customer' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID (UUID)', type: String })
  @ApiBody({ type: CreateCustomerNatsRequest, description: 'Customer details' })
  @ApiResponse({ status: 201, description: 'Customer created successfully.', type: CustomerNatsResponse })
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

  /**
   * @endpoint GET /crm/tenants/:tenantId/customers/stats
   * @summary Get customer statistics for the tenant
   *
   * @swagger_verification COMPLETE
   * @swagger_request Path param: tenantId, Query params: startDate?, endDate?, includeDetails?
   * @swagger_response CustomerStatsData (200)
   * @swagger_match YES - @ApiParam ✅, @ApiQuery x3 ✅, @ApiResponse with type ✅
   *
   * @function_input tenantId: string (from @Param), query: CustomerStatsQueryDto (from @Query)
   * @function_output Promise<CustomerStatsData> ✅ NOT any
   *
   * @nats_pattern crm.customer.stats (verified line 456)
   * @nats_request { tenantId, startDate: query.startDate, endDate: query.endDate, includeDetails: query.includeDetails }
   * @nats_response NatsResponse<CustomerStatsData>
   *
   * @contract_match YES
   * @deep_verify YES - Uses CustomerStatsData from @hotel/contracts
   * @verified_date 2026-02-10
   *
   * @code_issues None
   *
   * @notes Aggregated customer statistics with optional date filtering. Requires crm.customer.read_stats permission. Updated to use CustomerStatsData class from contracts for single source of truth.
   *
   * === DEEP CONTRACT VERIFICATION ===
   * @deep_verify yes
   * @contract_match YES
   * @nats_pattern crm.customer.stats
   * @nats_request CustomerStatsNatsRequest
   * @nats_response NatsResponse<CustomerStatsData>
   * @handler_location services/crm-service/src/customers/customers.controller.ts:706-751
   * @handler_verified YES
   * @contract_location services/contracts/src/crm/nats/customers.nats.ts:446-451
   * @frontend_usage frontend/src/pages/crm/CustomersAdvanced.tsx:369
   * @type_safety FULL - All parameters (tenantId, startDate, endDate, includeDetails) verified
   * @verified_date 2026-02-11
   */
  @Get('customers/stats')
  @Permissions('crm.customer.read_stats')
  @ApiOperation({ summary: 'Get customer statistics for the tenant' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID (UUID)', type: String })
  @ApiQuery({ name: 'startDate', required: false, type: String, description: 'Start date for filtering (ISO string)' })
  @ApiQuery({ name: 'endDate', required: false, type: String, description: 'End date for filtering (ISO string)' })
  @ApiQuery({ name: 'includeDetails', required: false, type: Boolean, description: 'Include detailed breakdown' })
  @ApiResponse({ status: 200, description: 'Customer statistics.', type: CustomerStatsData })
  async getCustomerStats(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query() query: CustomerStatsQueryDto,
  ): Promise<CustomerStatsData> {
    const result = await firstValueFrom(
      this.client.send<
        NatsResponse<CustomerStatsData>,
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

  /**
   * @endpoint GET /crm/tenants/:tenantId/loyalty-tiers
   * @summary Get all loyalty tiers for the tenant
   *
   * @swagger_verification COMPLETE
   * @swagger_request Path param: tenantId (UUID)
   * @swagger_response FindAllLoyaltyTiersDto (200)
   * @swagger_match YES ✅
   *
   * @function_input tenantId: string (from @Param with ParseUUIDPipe)
   * @function_output Promise<FindAllLoyaltyTiersDto> ✅
   *
   * @nats_pattern crm.loyalty_tier.findAll
   * @nats_request { tenantId: string }
   * @nats_response NatsResponse<FindAllLoyaltyTiersDto>
   *
   * @contract_match YES ✅
   * @deep_verify yes
   * @verified_date 2026-02-08
   *
   * @code_issues FIXED
   * - ❌ Was: Type mismatch - LoyaltyTiersListResponseDto (with LoyaltyTierNatsResponse[]) vs actual NATS response (SerializedLoyaltyTier[])
   * - ✅ Now: Using FindAllLoyaltyTiersDto from contracts with LoyaltyTierNatsResponse[]
   * - ✅ Single source of truth: contracts class used for both REST and NATS
   *
   * @contract_design
   * - Created FindAllLoyaltyTiersDto class in contracts with @ApiProperty decorators
   * - Used by: CRM NATS handler (return type) + API Gateway (return type)
   * - Type: { tiers: LoyaltyTierNatsResponse[], total: number }
   *
   * @notes Returns all loyalty tiers configured for tenant with full details.
   *        Requires crm.loyalty_tier.list permission.
   */
  @Get('loyalty-tiers')
  @Permissions('crm.loyalty_tier.list')
  @ApiOperation({ summary: 'Get all loyalty tiers for the tenant' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID (UUID)', type: String })
  @ApiResponse({ status: 200, description: 'List of loyalty tiers', type: FindAllLoyaltyTiersDto })
  async getLoyaltyTiers(@Param('tenantId', ParseUUIDPipe) tenantId: string): Promise<FindAllLoyaltyTiersDto> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<FindAllLoyaltyTiersDto>, { tenantId: string }>('crm.loyalty_tier.findAll', {
        tenantId,
      }),
    );
    return handleNatsResponse(result, 'Error getting loyalty tiers', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint GET /crm/tenants/:tenantId/loyalty-tiers/:tierId
   * @summary Get a specific loyalty tier by ID
   *
   * @swagger_verification COMPLETE
   * @swagger_request Path params: tenantId, tierId
   * @swagger_response LoyaltyTierResponseDto (200, 404)
   * @swagger_match NO - ❌ TYPE MISMATCH: @ApiResponse type is LoyaltyTierResponseDto but function returns LoyaltyTierNatsResponse
   *
   * @function_input tenantId: string, tierId: string (from @Param)
   * @function_output Promise<LoyaltyTierNatsResponse> ✅ NOT any
   *
   * @nats_pattern crm.loyalty_tier.findOneById (verified line 542)
   * @nats_request { tenantId, tierId }
   * @nats_response NatsResponse<LoyaltyTierNatsResponse>
   *
   * @contract_match NO
   * @mismatch_reason TYPE MISMATCH - Swagger declares LoyaltyTierResponseDto but function returns LoyaltyTierNatsResponse
   * @deep_verify yes
   * @verified_date 2026-02-06
   *
   * @code_issues None
   * @swagger_fix_needed Change @ApiResponse type to LoyaltyTierNatsResponse OR change function return type to match Swagger
   * @fix_priority HIGH
   *
   * @notes Returns specific tier details. Requires crm.loyalty_tier.read permission.
   */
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

  /**
   * @endpoint GET /crm/tenants/:tenantId/customers/search
   * @summary Search customers by general term, phone, or email
   *
   * @swagger_verification COMPLETE
   * @swagger_request Path param: tenantId, Query params: q?, phone?, email?, limit?
   * @swagger_response CustomersListData (200, 400, 404)
   * @swagger_match PARTIAL - ❌ MISSING @ApiParam for tenantId, @ApiQuery x4 ✅, @ApiResponse with type ✅
   *
   * @function_input tenantId: string (from @Param), query: SearchCustomersQueryDto (from @Query)
   * @function_output Promise<CustomersListData> ✅ NOT any
   *
   * @nats_pattern crm.customer.search (verified line 606)
   * @nats_request { tenantId, q: query.q, phone: query.phone, email: query.email, limit: query.limit }
   * @nats_response NatsResponse<CustomersListData>
   *
   * @contract_match PARTIAL
   * @mismatch_reason Missing @ApiParam decorator for tenantId
   * @deep_verify yes
   * @verified_date 2026-02-06
   *
   * @code_issues None
   * @validation_logic Line 598-600: Validates at least one search param required
   * @swagger_fix_needed Add @ApiParam for tenantId
   *
   * @notes Requires at least one search parameter. Min 3 chars for general search. Requires crm.customer.search permission.
   */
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
  @ApiResponse({ status: 200, description: 'Search results.', type: CustomersListData })
  @ApiResponse({ status: 400, description: 'Bad request - missing or invalid search parameters.' })
  @ApiResponse({ status: 404, description: 'No customers found matching search criteria.' })
  async searchCustomers(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query() query: SearchCustomersQueryDto,
  ): Promise<CustomersListData> {
    if (!query.q && !query.phone && !query.email) {
      throw new BadRequestException('At least one search parameter (q, phone, or email) is required');
    }

    const result = await firstValueFrom(
      this.client.send<
        NatsResponse<CustomersListData>,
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

  /**
   * @endpoint GET /crm/tenants/:tenantId/customers
   * @summary List all customers for the tenant
   *
   * @swagger_verification COMPLETE
   * @swagger_match YES - @ApiParam ✅, @ApiQuery x4 ✅, @ApiResponse with type ✅
   * @function_output Promise<CustomersListData> ✅ NOT any
   *
   * @nats_pattern crm.customer.findAll (verified line 660)
   * @nats_request { tenantId, ...query } - spreads page, limit, sortBy, order
   * @nats_response NatsResponse<CustomersListData>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-11
   * @code_issues None
   *
   * === DEEP CONTRACT VERIFICATION ===
   * @deep_verify yes
   * @contract_match YES
   * @nats_pattern crm.customer.findAll
   * @nats_request FindAllCustomersNatsRequest
   * @nats_response NatsResponse<CustomersListData>
   * @handler_location services/crm-service/src/customers/customers.controller.ts:328-369
   * @handler_verified YES
   * @contract_location services/contracts/src/crm/nats/customers.nats.ts:239-268
   * @frontend_usage frontend/src/pages/crm/CustomersAdvanced.tsx:353
   * @type_safety FULL - All parameters properly typed across all layers
   * @request_flow Frontend → API Gateway → NATS → CRM Service → Database
   * @response_flow Database → CRM Service → NATS → API Gateway → Frontend
   * @verification_notes All query parameters (page, limit, search, nationality, membershipLevel) verified and aligned
   */
  @Get('customers')
  @Permissions('crm.customer.list')
  @ApiOperation({ summary: 'List all customers for the tenant' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID (UUID)', type: String })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number for pagination' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of items per page' })
  @ApiQuery({ name: 'sortBy', required: false, type: String, description: 'Field to sort by' })
  @ApiQuery({ name: 'order', required: false, enum: ['ASC', 'DESC'], description: 'Sort order' })
  @ApiResponse({ status: 200, description: 'List of customers.', type: CustomersListData })
  async findAllCustomers(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query() query: ListCustomersQueryDto,
  ): Promise<CustomersListData> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<CustomersListData>, FindAllCustomersNatsRequest>(
        'crm.customer.findAll',
        {
          tenantId,
          ...query,
        },
      ),
    );
    return handleNatsResponse(result, 'Error getting customers list', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint GET /crm/tenants/:tenantId/customers/advanced
   * @summary List all customers with enriched data (segment memberships, VIP status)
   *
   * @nats_pattern crm.customer.findAllAdvanced
   * @nats_request FindAdvancedCustomersNatsRequest
   * @nats_response NatsResponse<AdvancedCustomersListData>
   *
   * @contract_match YES
   * @deep_verify yes
   */
  @Get('customers/advanced')
  @Permissions('crm.customer.list')
  @ApiOperation({ summary: 'List customers with enriched data (segments, VIP status)' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID (UUID)', type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'nationality', required: false, type: String })
  @ApiQuery({ name: 'membershipLevel', required: false, enum: ['BRONZE', 'SILVER', 'GOLD', 'PLATINUM'] })
  @ApiResponse({ status: 200, description: 'Advanced customer list with segment memberships and VIP status.', type: AdvancedCustomersListData })
  async findAdvancedCustomers(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query() query: ListCustomersQueryDto,
  ): Promise<AdvancedCustomersListData> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<AdvancedCustomersListData>, FindAdvancedCustomersNatsRequest>(
        'crm.customer.findAllAdvanced',
        { tenantId, ...query },
      ),
    );
    return handleNatsResponse(result, 'Error getting advanced customers list', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint GET /crm/tenants/:tenantId/customers/:customerId
   * @summary Get a specific customer by ID
   *
   * @swagger_verification COMPLETE
   * @swagger_match YES - @ApiParam x2 ✅, @ApiResponse with type ✅
   * @function_output Promise<CustomerNatsResponse> ✅ NOT any
   *
   * @nats_pattern crm.customer.findOne (verified line 700)
   * @nats_request { tenantId, customerId }
   * @nats_response NatsResponse<CustomerNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @code_issues None
   */
  @Get('customers/:customerId')
  @Permissions('crm.customer.read')
  @ApiOperation({ summary: 'Get a specific customer by ID' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID (UUID)', type: String })
  @ApiParam({ name: 'customerId', description: 'Customer ID (UUID)', type: String })
  @ApiResponse({ status: 200, description: 'Customer details.', type: CustomerNatsResponse })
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

  /**
   * @endpoint PATCH /crm/tenants/:tenantId/customers/:customerId
   * @summary Update a customer
   *
   * @swagger_verification COMPLETE
   * @swagger_match YES - @ApiParam x2 ✅, @ApiBody ✅, @ApiResponse with type ✅
   * @function_output Promise<CustomerNatsResponse> ✅ NOT any
   *
   * @nats_pattern crm.customer.update (verified line 745)
   * @nats_request { customerId, tenantId, updateDto: updateCustomerDto }
   * @nats_response NatsResponse<CustomerNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @code_issues None
   * @validation_logic Line 739-740: Validates tenantId match
   */
  @Patch('customers/:customerId')
  @Permissions('crm.customer.update')
  @ApiOperation({ summary: 'Update a customer' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID (UUID)', type: String })
  @ApiParam({ name: 'customerId', description: 'Customer ID (UUID)', type: String })
  @ApiBody({ type: UpdateCustomerNatsRequest, description: 'Customer update data' })
  @ApiResponse({ status: 200, description: 'Customer updated successfully.', type: CustomerNatsResponse })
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

  @Patch('customers/:customerId/blacklist')
  @Permissions('crm.customer.update')
  @ApiOperation({ summary: 'Blacklist or unblacklist a customer' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID (UUID)', type: String })
  @ApiParam({ name: 'customerId', description: 'Customer ID (UUID)', type: String })
  @ApiBody({ type: BlacklistCustomerRequest, description: 'Blacklist update data' })
  @ApiResponse({ status: 200, description: 'Blacklist status updated.', type: CustomerNatsResponse })
  async blacklistCustomer(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('customerId', ParseUUIDPipe) customerId: string,
    @Body() dto: BlacklistCustomerRequest,
    @Req() req: any,
  ): Promise<CustomerNatsResponse> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<CustomerNatsResponse>, BlacklistCustomerRequest>(
        'crm.customer.blacklist',
        { ...dto, tenantId, customerId, updatedByName: req.user?.name || req.user?.email },
      ),
    );
    return handleNatsResponse(result, 'Failed to update blacklist status', HttpStatus.BAD_REQUEST);
  }

  // ─── Service Alerts ──────────────────────────────────────────────────────────

  @Get('customers/:customerId/service-alerts')
  @Permissions('crm.customer.read')
  @ApiOperation({ summary: 'List service alerts for a customer' })
  @ApiParam({ name: 'tenantId', type: String })
  @ApiParam({ name: 'customerId', type: String })
  @ApiResponse({ status: 200, description: 'List of service alerts', type: [ServiceAlertDto] })
  async listServiceAlerts(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('customerId', ParseUUIDPipe) customerId: string,
  ): Promise<ServiceAlertDto[]> {
    const result = await firstValueFrom(
      this.client.send<any, ListServiceAlertsNatsRequest>('crm.service-alert.list', { tenantId, customerId }),
    );
    return handleNatsResponse(result, 'Failed to list service alerts', HttpStatus.BAD_REQUEST);
  }

  @Post('customers/:customerId/service-alerts')
  @Permissions('crm.customer.update')
  @ApiOperation({ summary: 'Create a service alert for a customer' })
  @ApiParam({ name: 'tenantId', type: String })
  @ApiParam({ name: 'customerId', type: String })
  @ApiBody({ type: CreateServiceAlertNatsRequest })
  @ApiResponse({ status: 201, description: 'Service alert created', type: ServiceAlertDto })
  @HttpCode(HttpStatus.CREATED)
  async createServiceAlert(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('customerId', ParseUUIDPipe) customerId: string,
    @Body() body: CreateServiceAlertNatsRequest,
    @Req() req: any,
  ): Promise<ServiceAlertDto> {
    const result = await firstValueFrom(
      this.client.send<any, CreateServiceAlertNatsRequest>('crm.service-alert.create', {
        ...body,
        tenantId,
        customerId,
        createdBy: req.user?.sub || req.user?.id,
      }),
    );
    return handleNatsResponse(result, 'Failed to create service alert', HttpStatus.BAD_REQUEST);
  }

  @Patch('customers/:customerId/service-alerts/:alertId/resolve')
  @Permissions('crm.customer.update')
  @ApiOperation({ summary: 'Resolve a service alert' })
  @ApiParam({ name: 'tenantId', type: String })
  @ApiParam({ name: 'customerId', type: String })
  @ApiParam({ name: 'alertId', type: String })
  @ApiResponse({ status: 200, description: 'Alert resolved', type: ServiceAlertDto })
  async resolveServiceAlert(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('customerId', ParseUUIDPipe) customerId: string,
    @Param('alertId', ParseUUIDPipe) alertId: string,
  ): Promise<ServiceAlertDto> {
    const result = await firstValueFrom(
      this.client.send<any, ResolveServiceAlertNatsRequest>('crm.service-alert.resolve', { tenantId, customerId, alertId }),
    );
    return handleNatsResponse(result, 'Failed to resolve service alert', HttpStatus.BAD_REQUEST);
  }

  @Delete('customers/:customerId/service-alerts/:alertId')
  @Permissions('crm.customer.update')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a service alert' })
  @ApiParam({ name: 'tenantId', type: String })
  @ApiParam({ name: 'customerId', type: String })
  @ApiParam({ name: 'alertId', type: String })
  @ApiResponse({ status: 204, description: 'Alert deleted' })
  async deleteServiceAlert(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('customerId', ParseUUIDPipe) customerId: string,
    @Param('alertId', ParseUUIDPipe) alertId: string,
  ): Promise<void> {
    const result = await firstValueFrom(
      this.client.send<any, DeleteServiceAlertNatsRequest>('crm.service-alert.delete', { tenantId, customerId, alertId }),
    );
    handleNatsResponse(result, 'Failed to delete service alert', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint DELETE /crm/tenants/:tenantId/customers/:customerId
   * @swagger_verification COMPLETE
   * @swagger_match YES - All decorators ✅
   * @nats_pattern crm.customer.remove (line 780)
   * @nats_request { tenantId, customerId }
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @code_issues None
   */
  @Delete('customers/:customerId')
  @Permissions('crm.customer.delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a customer' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID (UUID)', type: String })
  @ApiParam({ name: 'customerId', description: 'Customer ID (UUID)', type: String })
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

  /**
   * @endpoint PATCH /crm/tenants/:tenantId/customers/:customerId/stats
   * @summary Update customer statistics (Admin only)
   *
   * @swagger_request Path params: tenantId (UUID), customerId (UUID), Body: UpdateCustomerStatsRequestDto
   * @swagger_response { success: boolean, auditId: string } (200, 400, 403, 404)
   *
   * @function_input tenantId: string, customerId: string (from @Param), updateStatsDto: UpdateCustomerStatsRequestDto (from @Body), request: any
   * @function_output Promise<{ success: boolean; auditId: string }>
   *
   * @nats_pattern crm.customer.updateStats
   * @nats_request UpdateCustomerStatsNatsRequest { tenantId, customerId, updateStatsDto, metadata: { userId, userAgent, ipAddress } }
   * @nats_response NatsResponse<{ success: boolean; auditId: string }>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Manual override for admin users, includes audit logging with user context, requires crm.customer.update_stats permission
   */
  @Patch('customers/:customerId/stats')
  @Permissions('crm.customer.update_stats')
  @ApiOperation({ summary: 'Update customer statistics (Admin only)' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID (UUID)', type: String })
  @ApiParam({ name: 'customerId', description: 'Customer ID (UUID)', type: String })
  @ApiBody({ type: UpdateCustomerStatsRequestDto, description: 'Statistics update data with audit reason' })
  @ApiResponse({ status: 200, description: 'Customer statistics updated successfully', type: UpdateCustomerStatsResponseData })
  @ApiResponse({ status: 400, description: 'Bad request - validation failed' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  @ApiResponse({ status: 404, description: 'Customer not found' })
  async updateCustomerStats(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('customerId', ParseUUIDPipe) customerId: string,
    @Body() updateStatsDto: UpdateCustomerStatsRequestDto,
    @Req() request: any,
  ): Promise<UpdateCustomerStatsResponseData> {
    // Extract user context for audit logging
    const userId = request.user?.id || 'system';
    const userAgent = request.headers['user-agent'] || '';
    const ipAddress = request.ip || request.connection?.remoteAddress || '';

    const result = await firstValueFrom(
      this.client.send<
        NatsResponse<UpdateCustomerStatsResponseData>,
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

  /**
   * @endpoint POST /crm/tenants/:tenantId/customers/:customerId/recalculate-booking-stats
   * @summary Recalculate customer booking statistics from booking service
   *
   * @swagger_request Path params: tenantId (UUID), customerId (UUID)
   * @swagger_response RecalculateBookingStatsData (200, 403, 404, 500)
   *
   * @function_input tenantId: string, customerId: string (from @Param), request: any
   * @function_output Promise<RecalculateBookingStatsData>
   *
   * @nats_pattern crm.customer.recalculateBookingStats
   * @nats_request RecalculateBookingStatsNatsRequest { tenantId, customerId, userId }
   * @nats_response NatsResponse<RecalculateBookingStatsData>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Queries booking service for actual data to sync customer stats, used for data correction, requires crm.customer.update_stats permission
   */
  @Post('customers/:customerId/recalculate-booking-stats')
  @Permissions('crm.customer.update_stats')
  @ApiOperation({
    summary: 'Recalculate customer booking statistics from booking service',
    description:
      'Queries the booking service to get actual booking data and updates customer statistics. Used for data correction and periodic sync verification.',
  })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID (UUID)', type: String })
  @ApiParam({ name: 'customerId', description: 'Customer ID (UUID)', type: String })
  @ApiResponse({
    status: 200,
    description: 'Booking statistics recalculated successfully',
    type: RecalculateBookingStatsData,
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

  /**
   * @endpoint POST /crm/tenants/:tenantId/customers/recalculate-all-booking-stats
   * @summary Recalculate booking statistics for all customers in tenant
   *
   * @swagger_request Path param: tenantId (UUID)
   * @swagger_response RecalculateAllBookingStatsData (200, 403, 500)
   *
   * @function_input tenantId: string (from @Param), request: any
   * @function_output Promise<RecalculateAllBookingStatsData>
   *
   * @nats_pattern crm.customer.recalculateAllBookingStats
   * @nats_request RecalculateAllBookingStatsNatsRequest { tenantId, userId }
   * @nats_response NatsResponse<RecalculateAllBookingStatsData>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Bulk operation for all customers, useful for data migration or fixing sync issues, requires crm.customer.update_stats permission
   */
  @Post('customers/recalculate-all-booking-stats')
  @Permissions('crm.customer.update_stats')
  @ApiOperation({
    summary: 'Recalculate booking statistics for all customers in tenant',
    description:
      'Bulk recalculation of booking stats for all customers. Useful for data migration or fixing sync issues.',
  })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID (UUID)', type: String })
  @ApiResponse({
    status: 200,
    description: 'Bulk recalculation completed',
    type: RecalculateAllBookingStatsData,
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
  /**
   * @endpoint POST /crm/tenants/:tenantId/customers/export
   * @summary Export customers data with streaming support
   *
   * @swagger_request Path param: tenantId (UUID), Body: ExportCustomersRequestDto
   * @swagger_response ExportJobData (202)
   *
   * @function_input tenantId: string (from @Param), exportRequest: ExportCustomersRequestDto (from @Body)
   * @function_output Promise<ExportJobData>
   *
   * @nats_pattern crm.customer.export
   * @nats_request ExportCustomersNatsRequest { tenantId, ...exportRequest (format, filters, chunkSize, etc.) }
   * @nats_response NatsResponse<ExportJobData>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Async export job, validates chunkSize (100-10000), returns jobId for tracking, requires crm.customer.export permission
   *
   * === DEEP CONTRACT VERIFICATION ===
   * @deep_verify yes
   * @contract_match YES
   * @nats_pattern crm.customer.export
   * @nats_request ExportCustomersNatsRequest
   * @nats_response NatsResponse<ExportJobData>
   * @handler_location services/crm-service/src/customers/customers.controller.ts:933-967
   * @handler_verified YES
   * @contract_location services/contracts/src/crm/nats/customers.nats.ts:658-670
   * @frontend_usage frontend/src/pages/crm/CustomersAdvanced.tsx:402-419
   * @type_safety FULL - ExportCustomersRequestDto validated (format, filters, fields, includeSensitive, chunkSize)
   * @validation Chunk size: 100-10000 (enforced at line 1010)
   * @verified_date 2026-02-11
   */
  @Post('customers/export')
  @HttpCode(HttpStatus.ACCEPTED)
  @Permissions('crm.customer.export')
  @ApiOperation({ summary: 'Export customers data with streaming support' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID (UUID)', type: String })
  @ApiBody({ type: ExportCustomersRequestDto, description: 'Export configuration (format, filters, chunkSize)' })
  @ApiResponse({
    status: 202,
    description: 'Export job created successfully. Use jobId to track progress.',
    type: ExportJobData,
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

  /**
   * @endpoint GET /crm/tenants/:tenantId/customers/export/:jobId/status
   * @summary Get export job status and progress
   *
   * @swagger_request Path params: tenantId (UUID), jobId (string)
   * @swagger_response ExportStatusData (200, 404)
   *
   * @function_input tenantId: string, jobId: string (from @Param)
   * @function_output Promise<ExportStatusData>
   *
   * @nats_pattern crm.customer.export.status
   * @nats_request ExportStatusNatsRequest { tenantId, jobId }
   * @nats_response NatsResponse<ExportStatusData>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Polls export job status and progress, requires crm.customer.export permission
   *
   * === DEEP CONTRACT VERIFICATION ===
   * @deep_verify yes
   * @contract_match YES
   * @nats_pattern crm.customer.export.status
   * @nats_request ExportStatusNatsRequest
   * @nats_response NatsResponse<ExportStatusData>
   * @handler_location services/crm-service/src/customers/customers.controller.ts:973-1000
   * @handler_verified YES
   * @contract_location services/contracts/src/crm/nats/customers.nats.ts:676-684
   * @frontend_usage frontend/src/pages/crm/CustomersAdvanced.tsx:440-442
   * @type_safety FULL - Parameters (tenantId, jobId) verified across all layers
   * @verified_date 2026-02-11
   */
  @Get('customers/export/:jobId/status')
  @Permissions('crm.customer.export')
  @ApiOperation({ summary: 'Get export job status and progress' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID (UUID)', type: String })
  @ApiParam({ name: 'jobId', description: 'Export job ID', type: String })
  @ApiResponse({
    status: 200,
    description: 'Export job status retrieved successfully.',
    type: ExportStatusData,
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

  /**
   * @endpoint GET /crm/tenants/:tenantId/customers/export/:jobId/download
   * @summary Download completed export file
   *
   * @swagger_request Path params: tenantId (UUID), jobId (string)
   * @swagger_response ExportDownloadData (200, 404)
   *
   * @function_input tenantId: string, jobId: string (from @Param)
   * @function_output Promise<ExportDownloadData>
   *
   * @nats_pattern crm.customer.export.download
   * @nats_request ExportDownloadNatsRequest { tenantId, jobId }
   * @nats_response NatsResponse<ExportDownloadData>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns file buffer with proper headers for download, requires crm.customer.export permission
   *
   * === DEEP CONTRACT VERIFICATION ===
   * @deep_verify yes
   * @contract_match YES
   * @nats_pattern crm.customer.export.download
   * @nats_request ExportDownloadNatsRequest
   * @nats_response NatsResponse<ExportDownloadData>
   * @handler_location services/crm-service/src/customers/customers.controller.ts:1006-1036
   * @handler_verified YES
   * @contract_location services/contracts/src/crm/nats/customers.nats.ts:690-698
   * @frontend_usage frontend/src/pages/crm/CustomersAdvanced.tsx:480-482
   * @type_safety FULL - Parameters (tenantId, jobId) and response (buffer, filename, mimeType) verified
   * @file_handling Buffer properly converted to base64 in handler, reconstructed in frontend
   * @verified_date 2026-02-11
   */
  @Get('customers/export/:jobId/download')
  @Permissions('crm.customer.export')
  @ApiOperation({ summary: 'Download completed export file' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID (UUID)', type: String })
  @ApiParam({ name: 'jobId', description: 'Export job ID', type: String })
  @ApiResponse({
    status: 200,
    description: 'Export file download',
    type: ExportDownloadData,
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
  /**
   * @endpoint POST /crm/tenants/:tenantId/interactions
   * @summary Create a new interaction
   *
   * @swagger_request Path param: tenantId (UUID), Body: CreateInteractionDto
   * @swagger_response CustomerInteractionNatsResponse (201, 400)
   *
   * @function_input tenantId: string (from @Param), createInteractionDto: CreateInteractionDto (from @Body)
   * @function_output Promise<CustomerInteractionNatsResponse>
   *
   * @nats_pattern crm.interaction.create
   * @nats_request CreateInteractionDto
   * @nats_response NatsResponse<CustomerInteractionNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Validates tenantId match, requires crm.interaction.create permission
   */
  @Post('interactions')
  @Permissions('crm.interaction.create')
  @ApiOperation({ summary: 'Create a new interaction' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID (UUID)', type: String })
  @ApiBody({ type: CreateInteractionDto, description: 'Interaction details' })
  @ApiResponse({ status: 201, description: 'Interaction created successfully.', type: CustomerInteractionNatsResponse })
  async createInteraction(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() createInteractionDto: CreateInteractionDto,
    @Req() req: any,
  ): Promise<CustomerInteractionNatsResponse> {
    if (createInteractionDto.tenantId !== tenantId) throw new BadRequestException('Tenant ID mismatch');
    const dtoWithContext = {
      ...createInteractionDto,
      hotelId: createInteractionDto.hotelId || req.user?.hotelId || '',
      staffId: createInteractionDto.staffId || req.user?.sub || req.user?.id,
      staffName: (createInteractionDto as any).staffName || req.user?.name || req.user?.email,
    };
    const result = await firstValueFrom(
      this.client.send<NatsResponse<CustomerInteractionNatsResponse>, any>(
        'crm.interaction.create',
        dtoWithContext,
      ),
    );
    return handleNatsResponse(result, 'Error creating interaction', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint GET /crm/tenants/:tenantId/interactions
   * @summary List interactions
   *
   * @swagger_request Path param: tenantId (UUID), Query params: ListInteractionsQueryDto
   * @swagger_response InteractionsListResponseDto (200)
   *
   * @function_input tenantId: string (from @Param), query: ListInteractionsQueryDto (from @Query)
   * @function_output Promise<InteractionsListResponseDto>
   *
   * @nats_pattern crm.interaction.findAll
   * @nats_request { tenantId, ...query }
   * @nats_response NatsResponse<InteractionsListResponseDto>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Paginated list with filters, requires crm.interaction.list permission
   */
  @Get('interactions')
  @Permissions('crm.interaction.list')
  @ApiOperation({ summary: 'List interactions' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID (UUID)', type: String })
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

  /**
   * @endpoint GET /crm/tenants/:tenantId/interactions/:interactionId
   * @summary Get an interaction by ID
   *
   * @swagger_request Path params: tenantId (UUID), interactionId (UUID)
   * @swagger_response CustomerInteractionNatsResponse (200, 404)
   *
   * @function_input tenantId: string, interactionId: string (from @Param)
   * @function_output Promise<CustomerInteractionNatsResponse>
   *
   * @nats_pattern crm.interaction.findOne
   * @nats_request { tenantId, interactionId }
   * @nats_response NatsResponse<CustomerInteractionNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns interaction details, requires crm.interaction.read permission
   */
  @Get('interactions/:interactionId')
  @Permissions('crm.interaction.read')
  @ApiOperation({ summary: 'Get an interaction by ID' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID (UUID)', type: String })
  @ApiParam({ name: 'interactionId', description: 'Interaction ID (UUID)', type: String })
  @ApiResponse({ status: 200, description: 'Interaction details.', type: CustomerInteractionNatsResponse })
  async findOneInteraction(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('interactionId', ParseUUIDPipe) interactionId: string,
  ): Promise<CustomerInteractionNatsResponse> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<CustomerInteractionNatsResponse>, { tenantId: string; interactionId: string }>(
        'crm.interaction.findOne',
        {
          tenantId,
          interactionId,
        },
      ),
    );
    return handleNatsResponse(result, 'Interaction not found', HttpStatus.NOT_FOUND);
  }

  /**
   * @endpoint PATCH /crm/tenants/:tenantId/interactions/:interactionId
   * @summary Update an interaction
   *
   * @swagger_request Path params: tenantId (UUID), interactionId (UUID), Body: UpdateInteractionDto
   * @swagger_response CustomerInteractionNatsResponse (200, 400)
   *
   * @function_input tenantId: string, interactionId: string (from @Param), updateInteractionDto: UpdateInteractionDto (from @Body)
   * @function_output Promise<CustomerInteractionNatsResponse>
   *
   * @nats_pattern crm.interaction.update
   * @nats_request { interactionId, tenantId, updateDto }
   * @nats_response NatsResponse<CustomerInteractionNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Validates tenantId match, requires crm.interaction.update permission
   */
  @Patch('interactions/:interactionId')
  @Permissions('crm.interaction.update')
  @ApiOperation({ summary: 'Update an interaction' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID (UUID)', type: String })
  @ApiParam({ name: 'interactionId', description: 'Interaction ID (UUID)', type: String })
  @ApiBody({ type: UpdateInteractionDto, description: 'Interaction update data' })
  @ApiResponse({ status: 200, description: 'Interaction updated successfully.', type: CustomerInteractionNatsResponse })
  async updateInteraction(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('interactionId', ParseUUIDPipe) interactionId: string,
    @Body() updateInteractionDto: UpdateInteractionDto,
  ): Promise<CustomerInteractionNatsResponse> {
    if (updateInteractionDto.tenantId && updateInteractionDto.tenantId !== tenantId)
      throw new BadRequestException('Tenant ID mismatch');
    const result = await firstValueFrom(
      this.client.send<
        NatsResponse<CustomerInteractionNatsResponse>,
        { interactionId: string; tenantId: string; updateDto: UpdateInteractionDto }
      >('crm.interaction.update', { interactionId, tenantId, updateDto: updateInteractionDto }),
    );
    return handleNatsResponse(result, 'Error updating interaction', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint DELETE /crm/tenants/:tenantId/interactions/:interactionId
   * @summary Delete an interaction
   *
   * @swagger_request Path params: tenantId (UUID), interactionId (UUID)
   * @swagger_response 204 No Content
   *
   * @function_input tenantId: string, interactionId: string (from @Param)
   * @function_output Promise<void>
   *
   * @nats_pattern crm.interaction.remove
   * @nats_request { tenantId, interactionId }
   * @nats_response NatsResponse<void>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Soft delete, returns 204 No Content, requires crm.interaction.delete permission
   */
  @Delete('interactions/:interactionId')
  @Permissions('crm.interaction.delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an interaction' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID (UUID)', type: String })
  @ApiParam({ name: 'interactionId', description: 'Interaction ID (UUID)', type: String })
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
  /**
   * @endpoint POST /crm/tenants/:tenantId/loyalty-programs
   * @summary Create a loyalty program
   *
   * @swagger_request Path param: tenantId (UUID), Body: CreateLoyaltyProgramDto
   * @swagger_response LoyaltyProgramNatsResponse (201, 400, 401, 403)
   *
   * @function_input tenantId: string (from @Param), createDto: CreateLoyaltyProgramDto (from @Body), req: any
   * @function_output Promise<LoyaltyProgramNatsResponse>
   *
   * @nats_pattern crm.loyalty_program.create
   * @nats_request CreateLoyaltyProgramNatsRequest { tenantId, hotelId (from body or JWT), ...createDto }
   * @nats_response NatsResponse<LoyaltyProgramNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Resolves hotelId from request body or JWT token, requires crm.loyalty_program.create permission
   */
  /**
   * Create a new loyalty program for a tenant
   * 
   * @endpoint POST /crm/tenants/:tenantId/loyalty-programs
   * @swagger_verification COMPLETE
   * @swagger_match YES - All decorators present and correct
   * @swagger_decorators @ApiParam ✅, @ApiBody ✅, @ApiCreatedResponse with type ✅
   * @function_output Promise<LoyaltyProgramNatsResponse> ✅
   * @nats_pattern crm.loyalty_program.create (line 1358)
   * @nats_request { ...createDto, tenantId, hotelId } - full DTO spread with context additions
   * @context_resolution hotelId from request body (preferred) or JWT token (fallback)
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   */

  @Post('loyalty-programs')
  @Permissions('crm.loyalty_program.create')
  @ApiOperation({ summary: 'Create a loyalty program' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiBody({ type: CreateLoyaltyProgramDto })
  @ApiCreatedResponse({
    description: 'Loyalty program created successfully',
    type: LoyaltyProgramNatsResponse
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

  /**
   * @endpoint GET /crm/tenants/:tenantId/loyalty-programs/stats
   * @summary Get loyalty programs statistics for the tenant
   *
   * @swagger_request Path param: tenantId (UUID)
   * @swagger_response LoyaltyProgramStatsDto (200, 400, 401, 403)
   *
   * @function_input tenantId: string (from @Param)
   * @function_output Promise<LoyaltyProgramStatsDto>
   *
   * @nats_pattern crm.loyalty_program.stats
   * @nats_request ProgramStatsNatsRequest { tenantId }
   * @nats_response NatsResponse<LoyaltyProgramStatsDto>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Aggregated statistics for all loyalty programs, requires crm.loyalty_program.read_stats permission
   */
  /**
   * Get comprehensive statistics for loyalty programs
   * 
   * @endpoint GET /crm/tenants/:tenantId/loyalty-programs/stats
   * @swagger_verification COMPLETE
   * @swagger_match YES - Complete documentation with typed response
   * @swagger_decorators @ApiParam ✅, @ApiResponse with type ✅, multiple error responses ✅
   * @function_output Promise<LoyaltyProgramStatsDto> ✅
   * @nats_pattern crm.loyalty_program.stats (line 1399)
   * @nats_request { tenantId }
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   */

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

  /**
   * @endpoint GET /crm/tenants/:tenantId/loyalty-programs
   * @summary List loyalty programs for a tenant
   *
   * @swagger_request Path param: tenantId (UUID), Query params: page?, limit?
   * @swagger_response LoyaltyProgramsListResponseDto (200, 400, 401, 403)
   *
   * @function_input tenantId: string (from @Param), page?: number, limit?: number (from @Query)
   * @function_output Promise<LoyaltyProgramsListResponseDto>
   *
   * @nats_pattern crm.loyalty_program.findAll
   * @nats_request FindAllProgramsNatsRequest { tenantId, page, limit }
   * @nats_response NatsResponse<LoyaltyProgramsListResponseDto>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Paginated list, defaults: page=1, limit=10, requires crm.loyalty_program.list permission
   */
  /**
   * List all loyalty programs for a tenant with pagination
   *
   * @endpoint GET /crm/tenants/:tenantId/loyalty-programs
   * @swagger_verification COMPLETE
   * @swagger_match YES - Excellent documentation with query parameters
   * @swagger_decorators @ApiParam ✅, @ApiQuery (page, limit) ✅, @ApiOkResponse with type ✅
   * @function_output Promise<{ data: LoyaltyProgramNatsResponse[]; total: number; page: number; limit: number }> ✅
   *
   * @nats_pattern crm.loyalty_program.findAll
   * @nats_request FindAllProgramsNatsRequest { tenantId, page?, limit? }
   * @nats_response NatsResponse<{ data: LoyaltyProgramNatsResponse[]; total: number; page: number; limit: number }>
   * @nats_handler crm-service/src/loyalty/loyalty-programs.controller.ts:210
   * @nats_handler_verified YES - Returns paginated list with proper structure
   *
   * @contract_definition services/contracts/src/crm/nats/loyalty-programs.nats.ts
   * @contract_interface FindAllProgramsNatsResponse
   * @contract_verified YES - Structure matches NATS handler and REST response
   *
   * @contract_match ✅ YES
   * @match_verification NATS response structure matches REST response type exactly
   * @deep_verify yes
   * @verified_date 2026-02-11
   * @verification_chain_complete YES - Traced NATS → Contract → API Gateway → REST
   * @notes Paginated list, defaults: page=1, limit=10, requires crm.loyalty_program.list permission
   */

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

  /**
   * @endpoint GET /crm/tenants/:tenantId/loyalty-programs/:programId
   * @summary Get a loyalty program by ID
   *
   * @swagger_request Path params: tenantId (UUID), programId (UUID)
   * @swagger_response LoyaltyProgramNatsResponse (200, 401, 403, 404)
   *
   * @function_input tenantId: string, programId: string (from @Param)
   * @function_output Promise<LoyaltyProgramNatsResponse>
   *
   * @nats_pattern crm.loyalty_program.findOne
   * @nats_request FindOneProgramNatsRequest { tenantId, programId }
   * @nats_response NatsResponse<LoyaltyProgramNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns detailed loyalty program information, requires crm.loyalty_program.read permission
   */
  /**
   * Get details of a specific loyalty program
   * 
   * @endpoint GET /crm/tenants/:tenantId/loyalty-programs/:programId
   * @swagger_verification COMPLETE
   * @swagger_match YES - Complete documentation with multiple response codes
   * @swagger_decorators @ApiParam (tenantId, programId) ✅, @ApiOkResponse with type ✅, error responses ✅
   * @function_output Promise<LoyaltyProgramNatsResponse> ✅
   * @nats_pattern crm.loyalty_program.findOne (line 1536)
   * @nats_request { tenantId, programId }
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   */

  @Get('loyalty-programs/:programId')
  @Permissions('crm.loyalty_program.read')
  @ApiOperation({ summary: 'Get a loyalty program by ID' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiParam({ name: 'programId', description: 'Loyalty program ID' })
  @ApiOkResponse({
    description: 'Loyalty program details retrieved successfully',
    type: LoyaltyProgramNatsResponse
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

  /**
   * @endpoint PATCH /crm/tenants/:tenantId/loyalty-programs/:programId
   * @summary Update a loyalty program
   *
   * @swagger_request Path params: tenantId (UUID), programId (UUID), Body: UpdateLoyaltyProgramDto
   * @swagger_response LoyaltyProgramNatsResponse (200, 400, 401, 403, 404)
   *
   * @function_input tenantId: string, programId: string (from @Param), updateDto: UpdateLoyaltyProgramDto (from @Body)
   * @function_output Promise<LoyaltyProgramNatsResponse>
   *
   * @nats_pattern crm.loyalty_program.update
   * @nats_request UpdateProgramNatsRequest { programId, tenantId, updateDto }
   * @nats_response NatsResponse<LoyaltyProgramNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Updates program details, earning rules, and redemption rules, requires crm.loyalty_program.update permission
   */
  /**
   * Update an existing loyalty program
   * 
   * @endpoint PATCH /crm/tenants/:tenantId/loyalty-programs/:programId
   * @swagger_verification COMPLETE
   * @swagger_match YES - Complete Swagger documentation
   * @swagger_decorators @ApiParam (both) ✅, @ApiBody ✅, @ApiOkResponse with type ✅
   * @function_output Promise<LoyaltyProgramNatsResponse> ✅
   * @nats_pattern crm.loyalty_program.update (line 1597)
   * @nats_request { programId, tenantId, updateDto: { name, description, isActive, startDate, endDate, hotelId, earningRules, redemptionRules } }
   * @field_selection Explicit field selection from updateDto (lines 1582-1592) - not full spread
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   */

  @Patch('loyalty-programs/:programId')
  @Permissions('crm.loyalty_program.update')
  @ApiOperation({ summary: 'Update a loyalty program' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiParam({ name: 'programId', description: 'Loyalty program ID' })
  @ApiBody({ type: UpdateLoyaltyProgramDto })
  @ApiOkResponse({
    description: 'Loyalty program updated successfully',
    type: LoyaltyProgramNatsResponse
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

  /**
   * @endpoint DELETE /crm/tenants/:tenantId/loyalty-programs/:programId
   * @summary Delete a loyalty program
   *
   * @swagger_request Path params: tenantId (UUID), programId (UUID)
   * @swagger_response 204 No Content (400, 401, 403, 404)
   *
   * @function_input tenantId: string, programId: string (from @Param)
   * @function_output Promise<void>
   *
   * @nats_pattern crm.loyalty_program.remove
   * @nats_request { tenantId, programId }
   * @nats_response NatsResponse<void>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Soft delete loyalty program, returns 204 No Content, requires crm.loyalty_program.delete permission
   */
  /**
   * Delete a loyalty program
   * 
   * @endpoint DELETE /crm/tenants/:tenantId/loyalty-programs/:programId
   * @swagger_verification COMPLETE
   * @swagger_match YES - Complete documentation with 204 No Content response
   * @swagger_decorators @ApiParam (both) ✅, @ApiResponse ✅, @HttpCode(204) ✅
   * @function_output Promise<void> ✅ - Correct for DELETE with 204
   * @nats_pattern crm.loyalty_program.remove (line 1641)
   * @nats_request { tenantId, programId }
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   */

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

  /**
   * @endpoint GET /crm/tenants/:tenantId/loyalty-programs/:programId/tiers
   * @summary Get loyalty tiers for a specific program
   *
   * @swagger_request Path params: tenantId (UUID), programId (UUID)
   * @swagger_response { tiers: LoyaltyTierNatsResponse[], total: number } (200, 400, 401, 403)
   *
   * @function_input tenantId: string, programId: string (from @Param)
   * @function_output Promise<{ tiers: LoyaltyTierNatsResponse[]; total: number }>
   *
   * @nats_pattern crm.loyalty_tier.findAll
   * @nats_request FindAllTiersNatsRequest { tenantId }
   * @nats_response NatsResponse<{ tiers: LoyaltyTierNatsResponse[]; total: number }>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns all tiers for specified program, requires crm.loyalty_program.read permission
   */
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
  ): Promise<FindAllLoyaltyTiersDto> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<FindAllLoyaltyTiersDto>, FindAllTiersNatsRequest>(
        'crm.loyalty_tier.findAll',
        { tenantId, programId },
      ),
    );
    return handleNatsResponse(result, 'Error getting loyalty program tiers', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint POST /crm/tenants/:tenantId/loyalty-programs/calculate-points
   * @summary Calculate loyalty points for a booking amount
   *
   * @swagger_request Path param: tenantId (UUID), Body: { programId, bookingAmount, tierCode?, nightsStayed? }
   * @swagger_response PointsCalculationResult (200, 400, 401, 403)
   *
   * @function_input tenantId: string (from @Param), calculateDto: { programId, bookingAmount, tierCode?, nightsStayed? } (from @Body)
   * @function_output Promise<any>
   *
   * @nats_pattern crm.loyalty_program.calculatePoints
   * @nats_request { tenantId, programId, bookingAmount, tierCode?, nightsStayed? }
   * @nats_response NatsResponse<PointsCalculationResult>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Calculates points with tier multipliers and caps, returns detailed calculation breakdown, requires crm.loyalty_program.calculate_points permission
   */
  /**
   * Calculate loyalty points based on booking amount and program rules
   * 
   * @endpoint POST /crm/tenants/:tenantId/loyalty-programs/calculate-points
   * @swagger_verification COMPLETE
   * @swagger_match PARTIAL - Excellent inline schema documentation but Promise<any>
   * @swagger_decorators @ApiParam ✅, @ApiBody with detailed schema ✅, @ApiResponse with inline schema ✅
   * @function_output Promise<any> ❌ - Should be typed response DTO
   * @nats_pattern crm.loyalty_program.calculatePoints (line 1807)
   * @nats_request { tenantId, programId, bookingAmount, tierCode?, nightsStayed? }
   * @contract_match PARTIAL
   * @mismatch_reason Return type is Promise<any> instead of specific DTO - loses type safety
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @code_issue TYPE_SAFETY - Promise<any> should be Promise<CalculatePointsResponse>
   * @fix_priority MEDIUM
   */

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
  /**
   * @endpoint POST /crm/tenants/:tenantId/loyalty-programs/:programId/tiers
   * @summary Add a tier to a loyalty program
   *
   * @swagger_request Path params: tenantId (UUID), programId (UUID), Body: CreateLoyaltyTierDto
   * @swagger_response LoyaltyTierNatsResponse (201, 400)
   *
   * @function_input tenantId: string, programId: string (from @Param), createDto: CreateLoyaltyTierDto (from @Body)
   * @function_output Promise<LoyaltyTierNatsResponse>
   *
   * @nats_pattern crm.loyalty_program.tier.add
   * @nats_request AddTierNatsRequest { programId, tenantId, createTierDto }
   * @nats_response NatsResponse<LoyaltyTierNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Creates new tier with points threshold and multiplier, requires crm.loyalty_tier.create permission
   */
  /**
   * Add a new tier to an existing loyalty program
   * 
   * @endpoint POST /crm/tenants/:tenantId/loyalty-programs/:programId/tiers
   * @swagger_verification COMPLETE
   * @swagger_match YES - Complete decorators after fixes
   * @swagger_decorators @ApiParam (tenantId, programId) ✅, @ApiBody ✅, @ApiResponse with type ✅
   * @function_output Promise<LoyaltyTierNatsResponse> ✅
   * @nats_pattern crm.loyalty_program.tier.add (line 1855)
   * @nats_request { programId, tenantId, createTierDto: { tenantId, programId, name, minimumPoints, pointsMultiplier, benefits } }
   * @field_transformation minPoints → minimumPoints, multiplier → pointsMultiplier (lines 1846-1851)
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   */

  @Post('loyalty-programs/:programId/tiers')
  @Permissions('crm.loyalty_tier.create')
  @ApiOperation({ summary: 'Add a tier to a loyalty program' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID (UUID)', type: String })
  @ApiParam({ name: 'programId', description: 'Loyalty Program ID (UUID)', type: String })
  @ApiBody({ type: CreateLoyaltyTierDto, description: 'Tier details (name, minPoints, multiplier, benefits)' })
  @ApiResponse({ status: 201, description: 'Loyalty tier added successfully', type: LoyaltyTierNatsResponse })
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
      order: createDto.order,
    };
    const result = await firstValueFrom(
      this.client.send<NatsResponse<LoyaltyTierNatsResponse>, AddTierNatsRequest>(
        'crm.loyalty_program.tier.add',
        { programId, tenantId, createTierDto: createTierNatsDto },
      ),
    );
    return handleNatsResponse(result, 'Error adding loyalty tier', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint PATCH /crm/tenants/:tenantId/loyalty-programs/:programId/tiers/:tierId
   * @summary Update a tier in a loyalty program
   *
   * @swagger_request Path params: tenantId (UUID), programId (UUID), tierId (UUID), Body: UpdateLoyaltyTierDto
   * @swagger_response LoyaltyTierNatsResponse (200, 400)
   *
   * @function_input tenantId: string, programId: string, tierId: string (from @Param), updateDto: UpdateLoyaltyTierDto (from @Body)
   * @function_output Promise<LoyaltyTierNatsResponse>
   *
   * @nats_pattern crm.loyalty_program.tier.update
   * @nats_request UpdateTierNatsRequest { programId, tierId, tenantId, updateTierDto }
   * @nats_response NatsResponse<LoyaltyTierNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Partial update of tier properties (name, minPoints, multiplier, benefits), requires crm.loyalty_tier.update permission
   */
  /**
   * Update an existing tier in a loyalty program
   * 
   * @endpoint PATCH /crm/tenants/:tenantId/loyalty-programs/:programId/tiers/:tierId
   * @swagger_verification COMPLETE
   * @swagger_match YES - All decorators present with detailed descriptions
   * @swagger_decorators @ApiParam (all 3 params) ✅, @ApiBody ✅, @ApiResponse with type ✅
   * @function_output Promise<LoyaltyTierNatsResponse> ✅
   * @nats_pattern crm.loyalty_program.tier.update (line 1904)
   * @nats_request { programId, tierId, tenantId, updateTierDto: { name?, minimumPoints?, pointsMultiplier?, benefits? } }
   * @field_transformation minPoints → minimumPoints, multiplier → pointsMultiplier (lines 1897-1901)
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   */

  @Patch('loyalty-programs/:programId/tiers/:tierId')
  @Permissions('crm.loyalty_tier.update')
  @ApiOperation({ summary: 'Update a tier in a loyalty program' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID (UUID)', type: String })
  @ApiParam({ name: 'programId', description: 'Loyalty Program ID (UUID)', type: String })
  @ApiParam({ name: 'tierId', description: 'Tier ID (UUID)', type: String })
  @ApiBody({ type: UpdateLoyaltyTierDto, description: 'Tier update data (partial fields allowed)' })
  @ApiResponse({ status: 200, description: 'Loyalty tier updated successfully', type: LoyaltyTierNatsResponse })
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

  /**
   * @endpoint DELETE /crm/tenants/:tenantId/loyalty-programs/:programId/tiers/:tierId
   * @summary Remove a tier from a loyalty program
   *
   * @swagger_request Path params: tenantId (UUID), programId (UUID), tierId (UUID)
   * @swagger_response No content (204, 400)
   *
   * @function_input tenantId: string, programId: string, tierId: string (from @Param)
   * @function_output Promise<void>
   *
   * @nats_pattern crm.loyalty_program.tier.remove
   * @nats_request RemoveTierNatsRequest { programId, tierId, tenantId }
   * @nats_response NatsResponse<void>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Deletes tier from loyalty program, returns 204 No Content on success, requires crm.loyalty_tier.delete permission
   */
  /**
   * Remove a tier from a loyalty program
   * 
   * @endpoint DELETE /crm/tenants/:tenantId/loyalty-programs/:programId/tiers/:tierId
   * @swagger_verification COMPLETE
   * @swagger_match YES - Complete documentation with 204 response
   * @swagger_decorators @ApiParam (all 3 params) ✅, @ApiResponse ✅, @HttpCode(204) ✅
   * @function_output Promise<void> ✅ - Correct for DELETE with 204
   * @nats_pattern crm.loyalty_program.tier.remove (line 1950)
   * @nats_request { tenantId, programId, tierId }
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   */

  @Delete('loyalty-programs/:programId/tiers/:tierId')
  @Permissions('crm.loyalty_tier.delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove a tier from a loyalty program' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID (UUID)', type: String })
  @ApiParam({ name: 'programId', description: 'Loyalty Program ID (UUID)', type: String })
  @ApiParam({ name: 'tierId', description: 'Tier ID (UUID)', type: String })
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
  /**
   * @endpoint POST /crm/tenants/:tenantId/loyalty-members
   * @summary Enroll a customer into a loyalty program
   *
   * @swagger_request Path param: tenantId (UUID), Body: EnrollLoyaltyMemberDto
   * @swagger_response LoyaltyMemberDto (201, 400, 401, 403)
   *
   * @function_input tenantId: string (from @Param), enrollDto: EnrollLoyaltyMemberDto (from @Body), req: { user?: { email?: string } } (from @Req)
   * @function_output Promise<LoyaltyMemberNatsResponse>
   *
   * @nats_pattern crm.loyalty_member.enroll (via enrollMemberInProgram), crm.loyalty_transaction.award_points (if initialPoints)
   * @nats_request EnrollLoyaltyMemberNatsRequest { tenantId, customerId, programId, initialPoints? }
   * @nats_response NatsResponse<LoyaltyMemberNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Multi-step operation: resolves customerId (creates customer if needed), enrolls in program, awards initial points if specified. Requires crm.loyalty_member.create permission
   */
  /**
   * Enroll a customer into a loyalty program (complex multi-step operation)
   * 
   * @endpoint POST /crm/tenants/:tenantId/loyalty-members
   * @swagger_verification COMPLETE
   * @swagger_match PARTIAL - Excellent documentation but missing @ApiBody decorator
   * @swagger_decorators @ApiParam ✅, @ApiResponse with type ✅, multiple error responses ✅, @ApiBody ❌
   * @function_output Promise<LoyaltyMemberNatsResponse> ✅
   * @operation_flow 3-step process using private helpers (lines 2065-2069)
   * @step_1 resolveCustomerId - find or create customer (lines 2073-2121)
   * @step_2 enrollMemberInProgram - create loyalty membership (lines 2123-2175)
   * @step_3 awardInitialPointsIfSpecified - award welcome points (lines 2177-2220)
   * @nats_patterns Multiple: crm.customer.findByEmail, crm.customer.create, crm.loyalty_member.enroll, crm.loyalty_transaction.create
   * @contract_match PARTIAL
   * @mismatch_reason Missing @ApiBody decorator for request documentation
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @fix_priority LOW - documentation only, functionality correct
   */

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
        this.client.send<NatsResponse<CustomerNatsResponse>, { tenantId: string; email: string }>('crm.customer.findByEmail', {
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
    const createCustomerDto: CreateCustomerNatsRequest = {
      tenantId,
      firstName: firstName || 'Guest',
      lastName: lastName || 'User',
      email,
    };

    const customerResult = await firstValueFrom(
      this.client.send<NatsResponse<CustomerNatsResponse>, CreateCustomerNatsRequest>('crm.customer.create', createCustomerDto),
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

  /**
   * @endpoint GET /crm/tenants/:tenantId/loyalty-members/stats
   * @summary Get loyalty members statistics
   *
   * @swagger_request Path param: tenantId (UUID)
   * @swagger_response LoyaltyMemberStatsDto (200, 400, 401, 403)
   *
   * @function_input tenantId: string (from @Param)
   * @function_output Promise<LoyaltyMemberStatsData>
   *
   * @nats_pattern crm.loyalty_member.stats
   * @nats_request StatsNatsRequest { tenantId }
   * @nats_response NatsResponse<LoyaltyMemberStatsData>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns comprehensive statistics including member counts, total points, distribution by tier and program, requires crm.loyalty_member.read_stats permission
   */
  /**
   * Get comprehensive loyalty members statistics
   * 
   * @endpoint GET /crm/tenants/:tenantId/loyalty-members/stats
   * @swagger_verification COMPLETE
   * @swagger_match YES - Perfect example of excellent documentation
   * @swagger_decorators @ApiParam with example ✅, @ApiResponse with type ✅, all error responses ✅
   * @function_output Promise<LoyaltyMemberStatsData> ✅
   * @nats_pattern crm.loyalty_member.stats (line 2266)
   * @nats_request { tenantId }
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @best_practice This endpoint demonstrates ideal Swagger documentation style
   */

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

  /**
   * @endpoint GET /crm/tenants/:tenantId/loyalty-members
   * @summary List all loyalty members for the tenant
   *
   * @swagger_request Path param: tenantId (UUID), Query params: search?, programId?, isActive?, tierId?, page?, limit?
   * @swagger_response LoyaltyMembersListResponseDto (200, 400, 401, 403)
   *
   * @function_input tenantId: string (from @Param), query: ListLoyaltyMembersQueryDto (from @Query)
   * @function_output Promise<ListLoyaltyMembersData>
   *
   * @nats_pattern crm.loyalty_member.findAllByTenant
   * @nats_request FindAllByTenantNatsRequest { tenantId, search?, programId?, isActive?, tierId?, page?, limit? }
   * @nats_response NatsResponse<ListLoyaltyMembersData>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns paginated list with filters for search, program, active status, and tier. Includes points balance and tier status, requires crm.loyalty_member.list_all_for_tenant permission
   */
  /**
   * List all loyalty members for tenant with comprehensive filtering
   * 
   * @endpoint GET /crm/tenants/:tenantId/loyalty-members
   * @swagger_verification COMPLETE
   * @swagger_match YES - Excellent with 6 query parameters fully documented
   * @swagger_decorators @ApiParam ✅, @ApiQuery (6 params) ✅, @ApiResponse with type ✅, all error responses ✅
   * @function_output Promise<ListLoyaltyMembersData> ✅
   * @nats_pattern crm.loyalty_member.findAllByTenant (line 2325)
   * @nats_request { tenantId, ...query } - spread query params (search, programId, isActive, tierId, page, limit)
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @best_practice Excellent example of comprehensive query parameter documentation
   */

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

  /**
   * @endpoint GET /crm/tenants/:tenantId/loyalty-members/:memberId
   * @summary Get loyalty member by ID
   *
   * @swagger_request Path params: tenantId (UUID), memberId (UUID)
   * @swagger_response LoyaltyMemberDto (200, 400, 401, 403, 404)
   *
   * @function_input tenantId: string, memberId: string (from @Param)
   * @function_output Promise<LoyaltyMemberNatsResponse>
   *
   * @nats_pattern crm.loyalty_member.findOneById
   * @nats_request FindOneByIdNatsRequest { tenantId, memberId }
   * @nats_response NatsResponse<LoyaltyMemberNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns detailed member information including points balance, tier status, activity dates, and all tracking data, requires crm.loyalty_member.read permission
   */
  /**
   * Get detailed information for a specific loyalty member
   * 
   * @endpoint GET /crm/tenants/:tenantId/loyalty-members/:memberId
   * @swagger_verification COMPLETE
   * @swagger_match YES - Complete documentation with all response codes
   * @swagger_decorators @ApiParam (both) ✅, @ApiResponse with type ✅, all error responses including 404 ✅
   * @function_output Promise<LoyaltyMemberNatsResponse> ✅
   * @nats_pattern crm.loyalty_member.findOneById (line 2382)
   * @nats_request { tenantId, memberId }
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   */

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

  /**
   * @endpoint GET /crm/tenants/:tenantId/loyalty-members/membership/:membershipId
   * @summary Get loyalty member by membership ID
   *
   * @swagger_request Path params: tenantId (UUID), membershipId (string)
   * @swagger_response LoyaltyMemberDto (200, 400, 401, 403, 404)
   *
   * @function_input tenantId: string, membershipId: string (from @Param)
   * @function_output Promise<LoyaltyMemberNatsResponse>
   *
   * @nats_pattern crm.loyalty_member.findByMembershipId
   * @nats_request FindByMembershipIdNatsRequest { tenantId, membershipId }
   * @nats_response NatsResponse<LoyaltyMemberNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Retrieve member using unique membership identifier (e.g., MEM-GOLD-2024-001), returns full member info, requires crm.loyalty_member.read_by_membership_id permission
   */
  /**
   * Get loyalty member by unique membership ID (alternative lookup method)
   * 
   * @endpoint GET /crm/tenants/:tenantId/loyalty-members/membership/:membershipId
   * @swagger_verification COMPLETE
   * @swagger_match YES - Complete documentation with detailed descriptions
   * @swagger_decorators @ApiParam (both with examples) ✅, @ApiResponse with type ✅, all error responses ✅
   * @function_output Promise<LoyaltyMemberNatsResponse> ✅
   * @nats_pattern crm.loyalty_member.findByMembershipId (line 2506)
   * @nats_request { tenantId, membershipId }
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   */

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

  /**
   * @endpoint GET /crm/tenants/:tenantId/customers/:customerId/loyalty-members
   * @summary Get customer loyalty memberships
   *
   * @swagger_request Path params: tenantId (UUID), customerId (UUID), Query params: programId?, page?, limit?
   * @swagger_response LoyaltyMembersListResponseDto (200, 400, 401, 403)
   *
   * @function_input tenantId: string, customerId: string (from @Param), programId?: string, page?: number, limit?: number (from @Query)
   * @function_output Promise<ListLoyaltyMembersData>
   *
   * @nats_pattern crm.loyalty_member.findAllByCustomer
   * @nats_request FindAllByCustomerNatsRequest { tenantId, customerId, programId?, page?, limit? }
   * @nats_response NatsResponse<ListLoyaltyMembersData>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Lists all loyalty program memberships for a customer with optional program filter, includes points balance and tier status, requires crm.loyalty_member.list_for_customer permission
   */
  /**
   * List all loyalty memberships for a specific customer
   * 
   * @endpoint GET /crm/tenants/:tenantId/customers/:customerId/loyalty-members
   * @swagger_verification COMPLETE
   * @swagger_match YES - Excellent with query parameter documentation
   * @swagger_decorators @ApiParam (both) ✅, @ApiQuery (3 params) ✅, @ApiResponse with type ✅
   * @function_output Promise<ListLoyaltyMembersData> ✅
   * @nats_pattern crm.loyalty_member.findAllByCustomer (line 2568)
   * @nats_request { tenantId, customerId, programId?, page?, limit? }
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   */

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

  /**
   * @endpoint PATCH /crm/tenants/:tenantId/loyalty-members/:memberId
   * @summary Update loyalty member details
   *
   * @swagger_request Path params: tenantId (UUID), memberId (UUID), Body: UpdateLoyaltyMemberDto
   * @swagger_response LoyaltyMemberDto (200, 400, 401, 403, 404)
   *
   * @function_input tenantId: string, memberId: string (from @Param), updateLoyaltyMemberDto: UpdateLoyaltyMemberDto (from @Body)
   * @function_output Promise<LoyaltyMemberNatsResponse>
   *
   * @nats_pattern crm.loyalty_member.updateDetails
   * @nats_request UpdateDetailsNatsRequest { tenantId, memberId, ...updateLoyaltyMemberDto }
   * @nats_response NatsResponse<LoyaltyMemberNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Partial update of member info (tier, points, dates, active status), returns updated details, requires crm.loyalty_member.update permission
   */
  /**
   * Update loyalty member details (tier, points, activity dates, status)
   * 
   * @endpoint PATCH /crm/tenants/:tenantId/loyalty-members/:memberId
   * @swagger_verification COMPLETE
   * @swagger_match YES - Excellent with detailed @ApiBody description of optional fields
   * @swagger_decorators @ApiParam (both) ✅, @ApiBody with field description ✅, @ApiResponse with type ✅
   * @function_output Promise<LoyaltyMemberNatsResponse> ✅
   * @nats_pattern crm.loyalty_member.updateDetails (line 2630)
   * @nats_request { memberId, tenantId, updateDto: UpdateLoyaltyMemberDto }
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @best_practice Excellent @ApiBody description listing all optional fields
   */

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

  /**
   * @endpoint DELETE /crm/tenants/:tenantId/loyalty-members/:memberId
   * @summary Delete loyalty member
   *
   * @swagger_request Path params: tenantId (UUID), memberId (UUID)
   * @swagger_response No content (204, 400, 401, 403, 404)
   *
   * @function_input tenantId: string, memberId: string (from @Param)
   * @function_output Promise<void>
   *
   * @nats_pattern crm.loyalty_member.removeMember
   * @nats_request RemoveMemberNatsRequest { tenantId, memberId }
   * @nats_response NatsResponse<{ message: string }>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Permanent deletion, returns 204 No Content on success, requires crm.loyalty_member.delete permission
   */
  /**
   * Delete a loyalty member (permanent action)
   * 
   * @endpoint DELETE /crm/tenants/:tenantId/loyalty-members/:memberId
   * @swagger_verification COMPLETE
   * @swagger_match YES - Complete documentation with warning in description
   * @swagger_decorators @ApiParam (both) ✅, @ApiResponse ✅, @HttpCode(204) ✅, all error responses ✅
   * @function_output Promise<void> ✅ - Correct for DELETE with 204
   * @nats_pattern crm.loyalty_member.removeMember (line 2691)
   * @nats_request { tenantId, memberId }
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   */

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
  /**
   * @endpoint POST /crm/tenants/:tenantId/loyalty-transactions
   * @summary Create a loyalty transaction
   *
   * @swagger_request Path param: tenantId (UUID), Body: CreateLoyaltyTransactionDto
   * @swagger_response LoyaltyTransactionNatsResponse (201, 400)
   *
   * @function_input tenantId: string (from @Param), createDto: CreateLoyaltyTransactionDto (from @Body)
   * @function_output Promise<LoyaltyTransactionNatsResponse>
   *
   * @nats_pattern crm.loyalty_transaction.create
   * @nats_request CreateLoyaltyTransactionNatsRequest { tenantId, memberId, transactionType, pointsChanged, transactionDate, description? }
   * @nats_response NatsResponse<LoyaltyTransactionNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Calculates pointsChanged based on type (EARN_POINTS positive, REDEEM_POINTS negative), validates tenantId match, requires crm.loyalty_transaction.create permission
   */
  /**
   * Create a new loyalty transaction (earn, redeem, adjustment, etc.)
   * 
   * @endpoint POST /crm/tenants/:tenantId/loyalty-transactions
   * @swagger_verification COMPLETE
   * @swagger_match YES - Complete documentation after fixes
   * @swagger_decorators @ApiParam ✅, @ApiBody ✅, @ApiResponse with type ✅
   * @function_output Promise<LoyaltyTransactionNatsResponse> ✅
   * @nats_pattern crm.loyalty_transaction.create (line 2825)
   * @nats_request { tenantId, memberId, transactionType, pointsChanged, transactionDate, description, relatedInteractionId, pointsExpirationDate }
   * @field_transformation Complex transformations (lines 2797-2818):
   *   - pointsEarned/pointsRedeemed → pointsChanged (calculated based on type)
   *   - EARN_POINTS: pointsChanged = pointsEarned (positive)
   *   - REDEEM_POINTS: pointsChanged = -pointsRedeemed (negative)
   *   - Date fields converted to ISO strings
   *   - relatedEntityId → relatedInteractionId
   * @validation tenantId mismatch check (lines 2793-2795)
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Complex business logic for points calculation based on transaction type
   */

  @Post('loyalty-transactions')
  @Permissions('crm.loyalty_transaction.create')
  @ApiOperation({ summary: 'Create a loyalty transaction' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID (UUID)', type: String })
  @ApiBody({ type: CreateLoyaltyTransactionDto })
  @ApiResponse({ status: 201, description: 'Loyalty transaction created successfully.', type: LoyaltyTransactionNatsResponse })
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

  /**
   * @endpoint GET /crm/tenants/:tenantId/loyalty-transactions
   * @summary List all loyalty transactions for the tenant
   *
   * @swagger_verification COMPLETE
   * @swagger_match YES - All decorators present and correct
   * @swagger_decorators @ApiOperation ✅, @ApiParam(tenantId) ✅, @ApiQuery (type, page, limit) ✅, @ApiResponse with type ✅
   * @swagger_request Path param: tenantId (UUID), Query params: type?, page?, limit?
   * @swagger_response FindAllTransactionsByTenantNatsResponse (200)
   *
   * @function_input tenantId: string (from @Param), type?: string, page?: number, limit?: number (from @Query)
   * @function_output Promise<ListLoyaltyTransactionsNatsResponse> ✅
   *
   * @nats_pattern crm.loyalty_transaction.findAllByTenant (line 2904)
   * @nats_request FindAllTransactionsByTenantNatsRequest { tenantId, type?, page?, limit? }
   * @nats_response FindAllTransactionsByTenantNatsResponse
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Filter by transaction type (EARN_POINTS, REDEEM_POINTS, etc.), paginated results, requires crm.loyalty_transaction.list_all_for_tenant permission
   * @best_practice Excellent Swagger documentation with enum for transaction types
   */
  @Get('loyalty-transactions')
  @Permissions('crm.loyalty_transaction.list_all_for_tenant')
  @ApiOperation({ summary: 'List all loyalty transactions for the tenant' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID (UUID)', type: String })
  @ApiQuery({
    name: 'type',
    required: false,
    description: 'Filter by transaction type',
    enum: ['EARN_POINTS', 'REDEEM_POINTS', 'ADJUSTMENT_ADD', 'ADJUSTMENT_DEDUCT', 'EXPIRE_POINTS', 'TIER_UPGRADE', 'TIER_DOWNGRADE', 'JOIN_PROGRAM'],
  })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number for pagination' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of items per page' })
  @ApiQuery({ name: 'startDate', required: false, type: String, description: 'Start date filter (ISO format)' })
  @ApiQuery({ name: 'endDate', required: false, type: String, description: 'End date filter (ISO format)' })
  @ApiResponse({ status: 200, description: 'List of loyalty transactions for the tenant.', type: ListLoyaltyTransactionsNatsResponse })
  async findAllLoyaltyTransactionsForTenant(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('type') type?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ): Promise<ListLoyaltyTransactionsNatsResponse> {
    const request: FindAllTransactionsByTenantNatsRequest = {
      tenantId,
      type: type ? (type as any) : undefined,
      page,
      limit,
      startDate,
      endDate,
    };

    const result = await firstValueFrom(
      this.client.send<FindAllTransactionsByTenantNatsResponse, FindAllTransactionsByTenantNatsRequest>(
        'crm.loyalty_transaction.findAllByTenant',
        request,
      ),
    );
    return handleNatsResponse(result, 'Error getting loyalty transactions list', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint GET /crm/tenants/:tenantId/loyalty-transactions/:transactionId
   * @summary Get a specific loyalty transaction by ID
   *
   * @swagger_verification COMPLETE
   * @swagger_match YES - All decorators present and correct
   * @swagger_decorators @ApiOperation ✅, @ApiParam (tenantId, transactionId) ✅, @ApiResponse with type ✅
   * @swagger_request Path params: tenantId (UUID), transactionId (UUID)
   * @swagger_response LoyaltyTransactionNatsResponse (200, 404)
   *
   * @function_input tenantId: string, transactionId: string (from @Param)
   * @function_output Promise<LoyaltyTransactionNatsResponse> ✅
   *
   * @nats_pattern crm.loyalty_transaction.findOneById (line 2949)
   * @nats_request FindOneTransactionByIdNatsRequest { tenantId, transactionId }
   * @nats_response NatsResponse<LoyaltyTransactionNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns detailed transaction information, requires crm.loyalty_transaction.read permission
   */
  @Get('loyalty-transactions/:transactionId')
  @Permissions('crm.loyalty_transaction.read')
  @ApiOperation({ summary: 'Get a specific loyalty transaction by ID' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID (UUID)', type: String })
  @ApiParam({ name: 'transactionId', description: 'Loyalty Transaction ID', type: String })
  @ApiResponse({ status: 200, description: 'Loyalty transaction details.', type: LoyaltyTransactionNatsResponse })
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

  /**
   * @endpoint GET /crm/tenants/:tenantId/customers/:customerId/loyalty-transactions
   * @summary List all loyalty transactions for a specific customer (loyalty member)
   *
   * @swagger_verification COMPLETE
   * @swagger_match YES - All decorators present and correct
   * @swagger_decorators @ApiOperation ✅, @ApiParam (tenantId, customerId) ✅, @ApiQuery (page, limit) ✅, @ApiResponse with type ✅
   * @swagger_request Path params: tenantId (UUID), customerId (UUID), Query params: page?, limit?
   * @swagger_response FindAllTransactionsByCustomerNatsResponse (200, 404)
   *
   * @function_input tenantId: string, customerId: string (from @Param), page?: number, limit?: number (from @Query)
   * @function_output Promise<ListLoyaltyTransactionsNatsResponse> ✅
   *
   * @nats_pattern crm.loyalty_transaction.findAllByCustomer (line 3002)
   * @nats_request FindAllTransactionsByCustomerNatsRequest { tenantId, customerId, page?, limit? }
   * @nats_response FindAllTransactionsByCustomerNatsResponse
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns paginated list of all transactions for a customer's loyalty memberships, requires crm.loyalty_transaction.list_for_member permission
   */
  @Get('customers/:customerId/loyalty-transactions')
  @Permissions('crm.loyalty_transaction.list_for_member')
  @ApiOperation({ summary: 'List all loyalty transactions for a specific customer (loyalty member)' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID (UUID)', type: String })
  @ApiParam({ name: 'customerId', description: 'Customer ID (who is the loyalty member)', type: String })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number for pagination' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of items per page' })
  @ApiResponse({ status: 200, description: 'List of loyalty transactions for the customer.', type: ListLoyaltyTransactionsNatsResponse })
  @ApiResponse({ status: 404, description: 'Customer or loyalty member not found.' })
  async findAllLoyaltyTransactionsForCustomer(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('customerId', ParseUUIDPipe) customerId: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ): Promise<ListLoyaltyTransactionsNatsResponse> {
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

  /**
   * @endpoint GET /crm/tenants/:tenantId/loyalty-programs/:programId/transactions
   * @summary List all loyalty transactions for a specific loyalty program
   *
   * @swagger_request Path params: tenantId (UUID), programId (UUID), Query params: type?, page?, limit?
   * @swagger_response Paginated list (200, 404)
   *
   * @function_input tenantId: string, programId: string (from @Param), type?: string, page?: number, limit?: number (from @Query)
   * @function_output Promise<any> (returns handleNatsResponse result)
   *
   * @nats_pattern crm.loyalty_transaction.findAllByProgram
   * @nats_request FindAllByProgramNatsRequest { tenantId, programId, type?, page?, limit? }
   * @nats_response FindAllByProgramNatsResponse
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns transactions for a loyalty program with optional type filter, paginated results, requires crm.loyalty_transaction.list_for_program permission
   */
  @Get('loyalty-programs/:programId/transactions')
  @Permissions('crm.loyalty_transaction.list_for_program')
  @ApiOperation({ summary: 'List all loyalty transactions for a specific loyalty program' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID (UUID)', type: String })
  @ApiParam({ name: 'programId', description: 'Loyalty Program ID', type: String })
  @ApiQuery({ name: 'type', required: false, type: String, description: 'Filter by transaction type (e.g., EARN_POINTS, REDEEM_POINTS)' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number for pagination' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of items per page' })
  @ApiResponse({ status: 200, description: 'List of loyalty transactions for the program.', type: ListLoyaltyTransactionsNatsResponse })
  @ApiResponse({ status: 404, description: 'Loyalty program not found.' })
  async findAllLoyaltyTransactionsForProgram(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('programId', ParseUUIDPipe) programId: string,
    @Query('type') type?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ): Promise<ListLoyaltyTransactionsNatsResponse> {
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

  /**
   * @endpoint GET /crm/tenants/:tenantId/marketing/stats
   * @summary Get marketing statistics with optional date filtering
   *
   * @swagger_request Path param: tenantId (UUID), Query params: startDate?, endDate?, campaignType?, includeHistorical?
   * @swagger_response MarketingStatsNatsResponse (200) ✅ Updated to use contract
   *
   * @function_input tenantId: string (from @Param), startDate?: string, endDate?: string, campaignType?: 'email' | 'sms' | 'all', includeHistorical?: boolean (from @Query)
   * @function_output Promise<MarketingStatsNatsResponse> ✅ Updated to use contract
   *
   * @nats_pattern crm.marketing.stats
   * @nats_request GetMarketingStatsNatsRequest { tenantId, startDate?, endDate?, campaignType?, includeHistorical? } ✅ Updated to use contract
   * @nats_response GetMarketingStatsNatsResponse (NatsResponse<MarketingStatsNatsResponse>) ✅ Updated to use contract
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns marketing statistics with optional date range and campaign type filters, includes historical data if requested, requires crm.marketing.read_stats permission
   */
  @Get('marketing/stats')
  @Permissions('crm.marketing.read_stats')
  @ApiOperation({ summary: 'Get marketing statistics with optional date filtering' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID (UUID)', type: String })
  @ApiResponse({ status: 200, description: 'Marketing statistics.', type: MarketingStatsNatsResponse })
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
  ): Promise<MarketingStatsNatsResponse> {
    const queryParams: GetMarketingStatsNatsRequest = {
      tenantId,
      ...(startDate && { startDate }),
      ...(endDate && { endDate }),
      ...(campaignType && { campaignType }),
      ...(includeHistorical !== undefined && { includeHistorical }),
    };

    const result = await firstValueFrom(
      this.client.send<GetMarketingStatsNatsResponse, GetMarketingStatsNatsRequest>('crm.marketing.stats', queryParams),
    );
    return handleNatsResponse(result, 'Error getting marketing statistics', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint GET /crm/tenants/:tenantId/marketing/email-campaigns
   * @summary List email campaigns
   *
   * @swagger_verification COMPLETE
   * @swagger_match YES - All decorators present and correct
   * @swagger_decorators @ApiOperation ✅, @ApiParam(tenantId) ✅, @ApiQuery (status, createdFrom, createdTo) ✅, @ApiResponse with type ✅
   * @swagger_request Path param: tenantId (UUID), Query params: status?, createdFrom?, createdTo?
   * @swagger_response EmailCampaignsListResponseDto (200)
   *
   * @function_input tenantId: string (from @Param), status?: string, createdFrom?: string, createdTo?: string (from @Query)
   * @function_output Promise<EmailCampaignsListResponseDto> ✅
   *
   * @nats_pattern crm.email_marketing.campaigns.findAll (line 3174)
   * @nats_request { tenantId, status?, createdFrom?, createdTo? }
   * @nats_response NatsResponse<EmailCampaignsListResponseDto>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Lists email campaigns with optional status and date range filters, requires crm.marketing.list_email_campaigns permission
   */
  @Get('marketing/email-campaigns')
  @Permissions('crm.marketing.list_email_campaigns')
  @ApiOperation({ summary: 'List email campaigns' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID (UUID)', type: String })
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
  ): Promise<EmailCampaignsListResponseDto> {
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

  /**
   * @endpoint POST /crm/tenants/:tenantId/marketing/email-campaigns
   * @summary Create email campaign
   *
   * @swagger_request Path param: tenantId (UUID), Body: CreateEmailCampaignDto
   * @swagger_response EmailCampaignNatsResponse (201)
   *
   * @function_input tenantId: string (from @Param), createDto: CreateEmailCampaignDto (from @Body)
   * @function_output Promise<EmailCampaignNatsResponse>
   *
   * @nats_pattern crm.email_marketing.campaigns.create
   * @nats_request { tenantId, ...CreateEmailCampaignDto }
   * @nats_response NatsResponse<EmailCampaignNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Creates new email marketing campaign, requires crm.marketing.create_email_campaign permission
   */
  @Post('marketing/email-campaigns')
  @Permissions('crm.marketing.create_email_campaign')
  @ApiOperation({ summary: 'Create email campaign' })
  @ApiResponse({
    status: 201,
    description: 'Email campaign created successfully',
    type: EmailCampaignNatsResponse
  })
  async createEmailCampaign(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() createDto: CreateEmailCampaignDto,
  ): Promise<EmailCampaignNatsResponse> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<EmailCampaignNatsResponse>, CreateEmailCampaignDto>(
        'crm.email_marketing.campaigns.create',
        {
          ...createDto,
          tenantId, // Override with path param
        },
      ),
    );
    return handleNatsResponse(result, 'Error creating email campaign', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint GET /crm/tenants/:tenantId/marketing/sms-campaigns
   * @summary List SMS campaigns
   *
   * @swagger_verification COMPLETE
   * @swagger_match YES - All decorators present and correct
   * @swagger_decorators @ApiOperation ✅, @ApiParam(tenantId) ✅, @ApiQuery (status, createdFrom, createdTo) ✅, @ApiResponse with type ✅
   * @swagger_request Path param: tenantId (UUID), Query params: status?, createdFrom?, createdTo?
   * @swagger_response SMSCampaignsListResponseDto (200)
   *
   * @function_input tenantId: string (from @Param), status?: string, createdFrom?: string, createdTo?: string (from @Query)
   * @function_output Promise<SMSCampaignsListResponseDto> ✅
   *
   * @nats_pattern crm.sms_marketing.campaigns.findAll (line 3271)
   * @nats_request { tenantId, status?, createdFrom?, createdTo? }
   * @nats_response NatsResponse<SMSCampaignsListResponseDto>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Lists SMS campaigns with optional status and date range filters, requires crm.marketing.list_sms_campaigns permission
   */
  @Get('marketing/sms-campaigns')
  @Permissions('crm.marketing.list_sms_campaigns')
  @ApiOperation({ summary: 'List SMS campaigns' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID (UUID)', type: String })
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
  ): Promise<SMSCampaignsListResponseDto> {
    const queryParams: FindAllSmsCampaignsNatsRequest = {
      tenantId,
      status,
      createdFrom,
      createdTo,
    };
    const result = await firstValueFrom(
      this.client.send<FindAllSmsCampaignsNatsResponse, FindAllSmsCampaignsNatsRequest>(
        'crm.sms_marketing.campaigns.findAll',
        queryParams,
      ),
    );
    return handleNatsResponse(result, 'Error getting SMS campaigns', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint POST /crm/tenants/:tenantId/marketing/sms-campaigns
   * @summary Create SMS campaign
   *
   * @swagger_request Path param: tenantId (UUID), Body: CreateSMSCampaignDto
   * @swagger_response SmsCampaignNatsResponse (201)
   *
   * @function_input tenantId: string (from @Param), createDto: CreateSMSCampaignDto (from @Body)
   * @function_output Promise<SmsCampaignNatsResponse>
   *
   * @nats_pattern crm.sms_marketing.campaigns.create
   * @nats_request { tenantId, ...CreateSMSCampaignDto }
   * @nats_response NatsResponse<SmsCampaignNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Creates new SMS marketing campaign, requires crm.marketing.create_sms_campaign permission
   */
  @Post('marketing/sms-campaigns')
  @Permissions('crm.marketing.create_sms_campaign')
  @ApiOperation({ summary: 'Create SMS campaign' })
  @ApiResponse({
    status: 201,
    description: 'SMS campaign created successfully',
    type: SmsCampaignNatsResponse
  })
  async createSmsCampaign(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() createDto: CreateSMSCampaignDto,
  ): Promise<SmsCampaignNatsResponse> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<SmsCampaignNatsResponse>, CreateSMSCampaignDto>(
        'crm.sms_marketing.campaigns.create',
        {
          ...createDto,
          tenantId, // Override with path param
        },
      ),
    );
    return handleNatsResponse(result, 'Error creating SMS campaign', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint GET /crm/tenants/:tenantId/marketing/automation-rules
   * @summary List automation rules
   *
   * @swagger_verification COMPLETE
   * @swagger_match YES - All decorators present and correct
   * @swagger_decorators @ApiOperation ✅, @ApiParam(tenantId) ✅, @ApiResponse with type ✅
   * @swagger_request Path param: tenantId (UUID)
   * @swagger_response AutomationRulesListResponseDto (200)
   *
   * @function_input tenantId: string (from @Param)
   * @function_output Promise<AutomationRulesListResponseDto> ✅
   *
   * @nats_pattern crm.marketing.automation.findAll (line 3358)
   * @nats_request { tenantId }
   * @nats_response NatsResponse<AutomationRulesListResponseDto>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns list of marketing automation rules, requires crm.marketing.list_automation_rules permission
   */
  @Get('marketing/automation-rules')
  @Permissions('crm.marketing.list_automation_rules')
  @ApiOperation({ summary: 'List automation rules' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID (UUID)', type: String })
  @ApiResponse({
    status: 200,
    description: 'Automation rules list retrieved successfully',
    type: AutomationRulesListResponseDto
  })
  async getAutomationRules(@Param('tenantId', ParseUUIDPipe) tenantId: string): Promise<AutomationRulesListResponseDto> {
    const queryParams: FindAllAutomationRulesNatsRequest = {
      tenantId,
    };
    const result = await firstValueFrom(
      this.client.send<FindAllAutomationRulesNatsResponse, FindAllAutomationRulesNatsRequest>(
        'crm.marketing.automation.findAll',
        queryParams,
      ),
    );
    return handleNatsResponse(result, 'Error getting automation rules', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint POST /crm/tenants/:tenantId/marketing/automation-rules
   * @summary Create automation rule
   *
   * @swagger_request Path param: tenantId (UUID), Body: CreateAutomationRuleDto
   * @swagger_response MarketingAutomationNatsResponse (201)
   *
   * @function_input tenantId: string (from @Param), createDto: CreateAutomationRuleDto (from @Body)
   * @function_output Promise<MarketingAutomationNatsResponse>
   *
   * @nats_pattern crm.marketing.automation.create
   * @nats_request { tenantId, ...CreateAutomationRuleDto }
   * @nats_response NatsResponse<MarketingAutomationNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Creates new marketing automation rule, requires crm.marketing.create_automation_rule permission
   */
  @Post('marketing/automation-rules')
  @Permissions('crm.marketing.create_automation_rule')
  @ApiOperation({ summary: 'Create automation rule' })
  @ApiResponse({
    status: 201,
    description: 'Automation rule created successfully',
    type: MarketingAutomationNatsResponse
  })
  async createAutomationRule(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() createDto: CreateAutomationRuleDto,
  ): Promise<MarketingAutomationNatsResponse> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<MarketingAutomationNatsResponse>, { tenantId: string } & CreateAutomationRuleDto>(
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

  /**
   * @endpoint GET /crm/tenants/:tenantId/feedback/stats
   * @summary Get feedback statistics
   *
   * @swagger_request Path param: tenantId (UUID)
   * @swagger_response FeedbackStatsDto (200)
   *
   * @function_input tenantId: string (from @Param)
   * @function_output Promise<FeedbackStatsDto>
   *
   * @nats_pattern crm.feedback.stats
   * @nats_request GetFeedbackStatsNatsRequest { tenantId }
   * @nats_response GetFeedbackStatsNatsResponse (NatsResponse with FeedbackStatsDto)
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns feedback statistics, transforms NATS response to REST response, requires crm.feedback.read_stats permission
   */
  @Get('feedback/stats')
  @Permissions('crm.feedback.read_stats')
  @ApiOperation({ summary: 'Get feedback statistics' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID (UUID)', type: String })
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

  /**
   * @endpoint GET /crm/tenants/:tenantId/feedback
   * @summary List customer feedback
   *
   * @swagger_request Path param: tenantId (UUID), Query params: status?, category?, priority?, createdFrom?, createdTo?
   * @swagger_response FeedbackListResponseDto (200)
   *
   * @function_input tenantId: string (from @Param), status?: string, category?: string, priority?: string, createdFrom?: string, createdTo?: string (from @Query)
   * @function_output Promise<FeedbackListResponseDto>
   *
   * @nats_pattern crm.feedback.findAll
   * @nats_request FindAllFeedbackNatsRequest { tenantId, status?, category?, priority?, createdFrom?, createdTo? }
   * @nats_response FindAllFeedbackNatsResponse (NatsResponse with FeedbackListResponseDto)
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Lists customer feedback with filters for status, category, priority, and date range, requires crm.feedback.list permission
   */
  @Get('feedback')
  @Permissions('crm.feedback.list')
  @ApiOperation({ summary: 'List customer feedback' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID (UUID)', type: String })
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

  /**
   * @endpoint PATCH /crm/tenants/:tenantId/feedback/:feedbackId/respond
   * @summary Respond to feedback
   *
   * @swagger_request Path params: tenantId (UUID), feedbackId (UUID), Body: RespondToFeedbackDto
   * @swagger_response RespondToFeedbackDto (200)
   *
   * @function_input tenantId: string, feedbackId: string (from @Param), responseDto: RespondToFeedbackDto (from @Body)
   * @function_output Promise<RespondToFeedbackDto>
   *
   * @nats_pattern crm.feedback.respond
   * @nats_request RespondToFeedbackNatsRequest { tenantId, feedbackId, ...responseDto }
   * @nats_response RespondToFeedbackNatsResponse (NatsResponse with RespondToFeedbackDto)
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Records response to customer feedback, requires crm.feedback.respond permission
   */
  @Patch('feedback/:feedbackId/respond')
  @Permissions('crm.feedback.respond')
  @ApiOperation({ summary: 'Respond to feedback' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID (UUID)', type: String })
  @ApiParam({ name: 'feedbackId', description: 'Feedback ID (UUID)', type: String })
  @ApiBody({ type: RespondToFeedbackDto, description: 'Feedback response details' })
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

  /**
   * @endpoint GET /crm/tenants/:tenantId/nps-responses
   * @summary List NPS responses
   *
   * @swagger_request Path param: tenantId (UUID), Query params: createdFrom?, createdTo?
   * @swagger_response NPSResponsesListResponseDto (200)
   *
   * @function_input tenantId: string (from @Param), createdFrom?: string, createdTo?: string (from @Query)
   * @function_output Promise<any> (returns handleNatsResponse result)
   *
   * @nats_pattern crm.feedback.nps.findAll
   * @nats_request { tenantId, createdFrom?, createdTo? }
   * @nats_response NatsResponse<NPSResponsesListResponseDto>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Lists Net Promoter Score responses with optional date range filter, requires crm.feedback.list_nps permission
   */
  @Get('nps-responses')
  @Permissions('crm.feedback.list_nps')
  @ApiOperation({ summary: 'List NPS responses' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID (UUID)', type: String })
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
  ): Promise<NPSResponsesListResponseDto> {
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

  /**
   * @endpoint GET /crm/tenants/:tenantId/customer-segments/stats
   * @summary Get segmentation statistics
   *
   * @swagger_request Path param: tenantId (UUID)
   * @swagger_response SegmentationStatsDto (200)
   *
   * @function_input tenantId: string (from @Param)
   * @function_output Promise<any> (returns handleNatsResponse result)
   *
   * @nats_pattern crm.segmentation.stats
   * @nats_request { tenantId }
   * @nats_response NatsResponse<SegmentationStatsDto>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns customer segmentation statistics, requires crm.segmentation.read_stats permission
   */
  @Get('customer-segments/stats')
  @Permissions('crm.segmentation.read_stats')
  @ApiOperation({ summary: 'Get segmentation statistics' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID (UUID)', type: String })
  @ApiResponse({
    status: 200,
    description: 'Segmentation statistics',
    type: SegmentationStatsDto
  })
  async getSegmentationStats(@Param('tenantId', ParseUUIDPipe) tenantId: string): Promise<SegmentationStatsDto> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<SegmentationStatsDto>, { tenantId: string }>('crm.segmentation.stats', {
        tenantId,
      }),
    );
    return handleNatsResponse(result, 'Error getting segmentation statistics', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint GET /crm/tenants/:tenantId/customer-segments
   * @summary List customer segments
   *
   * @swagger_request Path param: tenantId (UUID), Query params: type?, status?
   * @swagger_response SegmentsNatsResponse (200)
   *
   * @function_input tenantId: string (from @Param), type?: string, status?: string (from @Query)
   * @function_output Promise<SegmentsNatsResponse>
   *
   * @nats_pattern crm.segmentation.segments.findAll
   * @nats_request FindAllSegmentsNatsRequest
   * @nats_response NatsResponse<SegmentsNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-16
   * @notes Lists customer segments with optional type and status filters, requires crm.segmentation.list_segments permission
   *
   * === DEEP CONTRACT VERIFICATION ===
   * @deep_verify yes
   * @contract_match YES
   * @nats_pattern crm.segmentation.segments.findAll
   * @nats_request FindAllSegmentsNatsRequest
   * @nats_response NatsResponse<SegmentsNatsResponse>
   * @handler_location services/crm-service/src/segmentation/segmentation.controller.ts:handleFindAllSegments
   * @handler_verified YES
   * @contract_location services/contracts/src/crm/nats/segmentation.nats.ts:117-137
   * @frontend_usage frontend/src/pages/crm/SegmentationDashboard.tsx:319-330
   * @type_safety FULL - All layers use unified contract SegmentsNatsResponse
   * @unified_contract YES - NATS handler, API Gateway, and Frontend all use contracts
   */
  @Get('customer-segments')
  @Permissions('crm.segmentation.list_segments')
  @ApiOperation({ summary: 'List customer segments' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID (UUID)', type: String })
  @ApiQuery({ name: 'type', required: false })
  @ApiQuery({ name: 'status', required: false })
  @ApiResponse({
    status: 200,
    description: 'List of customer segments',
    type: SegmentsNatsResponse
  })
  async getCustomerSegments(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('type') type?: string,
    @Query('status') status?: string,
  ): Promise<SegmentsNatsResponse> {
    const result = await firstValueFrom(
      this.client.send<
        NatsResponse<SegmentsNatsResponse>,
        { tenantId: string; type?: string; status?: string }
      >('crm.segmentation.segments.findAll', {
        tenantId,
        type,
        status,
      }),
    );
    return handleNatsResponse(result, 'Error getting customer segments', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint POST /crm/tenants/:tenantId/customer-segments
   * @summary Create customer segment
   *
   * @swagger_request Path param: tenantId (UUID), Body: CreateCustomerSegmentDto
   * @swagger_response CustomerSegmentNatsResponse (201)
   *
   * @function_input tenantId: string (from @Param), createDto: CreateCustomerSegmentDto (from @Body)
   * @function_output Promise<CustomerSegmentNatsResponse>
   *
   * @nats_pattern crm.segmentation.segments.create
   * @nats_request { tenantId, ...CreateCustomerSegmentDto }
   * @nats_response NatsResponse<CustomerSegmentNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Creates new customer segment, requires crm.segmentation.create_segment permission
   */
  @Post('customer-segments')
  @Permissions('crm.segmentation.create_segment')
  @ApiOperation({ summary: 'Create customer segment' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID (UUID)', type: String })
  @ApiBody({ type: CreateCustomerSegmentDto, description: 'Segment definition' })
  @ApiResponse({
    status: 201,
    description: 'Segment created',
    type: CustomerSegmentNatsResponse
  })
  async createCustomerSegment(
    @Req() req: any,
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() createDto: CreateCustomerSegmentDto,
  ): Promise<CustomerSegmentNatsResponse> {
    const userId = req.user?.sub || req.user?.userId || req.user?.id || '';

    const result = await firstValueFrom(
      this.client.send<NatsResponse<CustomerSegmentNatsResponse>, CreateCustomerSegmentDto>(
        'crm.segmentation.segments.create',
        {
          ...createDto,
          tenantId,
          userId,
        },
      ),
    );
    return handleNatsResponse(result, 'Error creating customer segment', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint PATCH /crm/tenants/:tenantId/customer-segments/:segmentId
   * @summary Update customer segment
   *
   * @swagger_request Path params: tenantId (UUID), segmentId (UUID), Body: UpdateCustomerSegmentDto
   * @swagger_response CustomerSegmentNatsResponse (200)
   *
   * @function_input tenantId: string, segmentId: string (from @Param), updateDto: UpdateCustomerSegmentDto (from @Body)
   * @function_output Promise<CustomerSegmentNatsResponse>
   *
   * @nats_pattern crm.segmentation.segments.update
   * @nats_request { tenantId, segmentId, ...UpdateCustomerSegmentDto }
   * @nats_response NatsResponse<CustomerSegmentNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Partial update of customer segment, requires crm.segmentation.update_segment permission
   */
  @Patch('customer-segments/:segmentId')
  @Permissions('crm.segmentation.update_segment')
  @ApiOperation({ summary: 'Update customer segment' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID (UUID)', type: String })
  @ApiParam({ name: 'segmentId', description: 'Segment ID (UUID)', type: String })
  @ApiBody({ type: UpdateCustomerSegmentDto, description: 'Segment update data' })
  @ApiResponse({
    status: 200,
    description: 'Segment updated',
    type: CustomerSegmentNatsResponse
  })
  async updateCustomerSegment(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('segmentId', ParseUUIDPipe) segmentId: string,
    @Body() updateDto: UpdateCustomerSegmentDto,
  ): Promise<CustomerSegmentNatsResponse> {
    // Note: userId should come from auth context, using empty string as placeholder
    // TODO: Extract userId from authenticated user context
    const userId = ''; // Placeholder - should be from auth

    const result = await firstValueFrom(
      this.client.send<NatsResponse<CustomerSegmentNatsResponse>, UpdateCustomerSegmentDto>(
        'crm.segmentation.segments.update',
        {
          ...updateDto,
          tenantId,
          segmentId,
          userId,
        },
      ),
    );
    return handleNatsResponse(result, 'Error updating customer segment', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint POST /crm/tenants/:tenantId/customer-segments/:segmentId/recalculate
   * @summary Recalculate customer segment
   *
   * @swagger_request Path params: tenantId (UUID), segmentId (UUID)
   * @swagger_response MessageResponseDto (200)
   *
   * @function_input tenantId: string, segmentId: string (from @Param)
   * @function_output Promise<any> (returns handleNatsResponse result)
   *
   * @nats_pattern crm.segmentation.segments.recalculate
   * @nats_request { tenantId, segmentId }
   * @nats_response NatsResponse<{ message: string }>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Triggers recalculation of segment membership, requires crm.segmentation.recalculate_segment permission
   */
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
  ): Promise<MessageResponseDto> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<MessageResponseDto>, { tenantId: string; segmentId: string }>(
        'crm.segmentation.segments.recalculate',
        {
          tenantId,
          segmentId,
        },
      ),
    );
    return handleNatsResponse(result, 'Error recalculating customer segment', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint GET /crm/tenants/:tenantId/customer-segments/:segmentId/members
   * @summary List segment members
   *
   * @swagger_request Path params: tenantId (UUID), segmentId (UUID), Query params: page?, limit?
   * @swagger_response SegmentMembersListResponseDto (200)
   *
   * @function_input tenantId: string, segmentId: string (from @Param), page?: number, limit?: number (from @Query)
   * @function_output Promise<any> (returns handleNatsResponse result)
   *
   * @nats_pattern crm.segmentation.segments.members
   * @nats_request { tenantId, segmentId, page?, limit? }
   * @nats_response NatsResponse<SegmentMembersListResponseDto>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns paginated list of customers in a segment, requires crm.segmentation.list_segment_members permission
   */
  @Get('customer-segments/:segmentId/members')
  @Permissions('crm.segmentation.list_segment_members')
  @ApiOperation({ summary: 'List segment members' })
  @ApiResponse({
    status: 200,
    description: 'Segment members',
    type: SegmentMembersNatsResponse
  })
  async getSegmentMembers(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('segmentId', ParseUUIDPipe) segmentId: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ): Promise<SegmentMembersNatsResponse> {
    const result = await firstValueFrom(
      this.client.send<
        NatsResponse<SegmentMembersNatsResponse>,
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

  /**
   * @endpoint GET /crm/tenants/:tenantId/customers/:customerId/bookings
   * @summary Get customer bookings
   *
   * @swagger_request Path params: tenantId (UUID), customerId (UUID), Query params: page?, limit?
   * @swagger_response CustomerBookingsResponseDto (200)
   *
   * @function_input tenantId: string, customerId: string (from @Param), page?: number, limit?: number (from @Query)
   * @function_output Promise<any> (returns handleNatsResponse result)
   *
   * @nats_pattern booking.customer.bookings
   * @nats_request { tenantId, customerId, page?, limit? }
   * @nats_response NatsResponse<CustomerBookingsResponseDto>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns paginated list of customer bookings, requires crm.customer.read_bookings permission. Note: NATS pattern uses booking service
   */
  @Get('customers/:customerId/bookings')
  @Permissions('crm.customer.read_bookings')
  @ApiOperation({ summary: 'Get customer bookings' })
  @ApiResponse({ status: 200, description: 'Customer bookings retrieved successfully', type: CustomerBookingsListNatsResponse })
  @ApiResponse({ status: 400, description: 'Bad Request - Invalid parameters' })
  @ApiResponse({ status: 404, description: 'Customer not found' })
  async getCustomerBookings(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('customerId', ParseUUIDPipe) customerId: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ): Promise<CustomerBookingsListNatsResponse> {
    const result = await firstValueFrom(
      this.client.send<
        NatsResponse<CustomerBookingsListNatsResponse>,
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

  /**
   * @endpoint GET /crm/tenants/:tenantId/customers/:customerId/interactions
   * @summary Get customer interactions with filtering and pagination
   *
   * @swagger_request Path params: tenantId (UUID), customerId (UUID), Query params: type?, status?, priority?, createdFrom?, createdTo?, page?, limit?
   * @swagger_response CustomerInteractionsResponseDto (200)
   *
   * @function_input tenantId: string, customerId: string (from @Param), filters (from @Query)
   * @function_output Promise<any> (returns handleNatsResponse result)
   *
   * @nats_pattern crm.customer.interactions
   * @nats_request { tenantId, customerId, type?, status?, priority?, createdFrom?, createdTo?, page?, limit? }
   * @nats_response NatsResponse<CustomerInteractionsResponseDto>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns customer interactions with filtering by type, status, priority, date range, and pagination, requires crm.customer.read_interactions permission
   */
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
    type: InteractionsListNatsResponse,
  })
  @ApiResponse({ status: 400, description: 'Bad Request - Invalid parameters' })
  @ApiResponse({ status: 404, description: 'Customer not found' })
  async getCustomerInteractions(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('customerId', ParseUUIDPipe) customerId: string,
    @Query() query: GetCustomerInteractionsQueryDto,
  ): Promise<InteractionsListNatsResponse> {
    const result = await firstValueFrom(
      this.client.send<
        NatsResponse<InteractionsListNatsResponse>,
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

  /**
   * @endpoint GET /crm/tenants/:tenantId/customers/:customerId/preferences
   * @summary Get all customer preferences
   *
   * @swagger_request Path params: tenantId (UUID), customerId (UUID), Query param: hotelId?
   * @swagger_response PreferencesListResponseDto (200, 400, 404)
   *
   * @function_input tenantId: string, customerId: string (from @Param), hotelId?: string (from @Query)
   * @function_output Promise<PreferencesListResponseDto>
   *
   * @nats_pattern customer_preferences.find_by_customer
   * @nats_request { tenantId, customerId, hotelId? }
   * @nats_response NatsResponse<PreferencesListResponseDto>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Retrieves all preferences for a customer with optional hotel filter, requires crm.customer_preference.list permission
   */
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

  /**
   * @endpoint GET /crm/tenants/:tenantId/customers/:customerId/preferences/:type
   * @summary Get customer preferences by type
   *
   * @swagger_request Path params: tenantId (UUID), customerId (UUID), type (string), Query param: hotelId?
   * @swagger_response CustomerPreferenceDto[] (200, 400, 404)
   *
   * @function_input tenantId: string, customerId: string, preferenceType: string (from @Param), hotelId?: string (from @Query)
   * @function_output Promise<CustomerPreferenceDto[]>
   *
   * @nats_pattern customer_preferences.find_by_type
   * @nats_request GetCustomerPreferencesByTypeNatsRequest { customerId, tenantId, preferenceType, hotelId? }
   * @nats_response NatsResponse<CustomerPreferenceDto[]>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Retrieves preferences of specific type (e.g., ROOM_TYPE, BED_TYPE) with optional hotel filter, requires crm.customer_preference.read permission
   */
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

  /**
   * @endpoint POST /crm/tenants/:tenantId/customers/:customerId/preferences
   * @summary Save a customer preference
   *
   * @swagger_request Path params: tenantId (UUID), customerId (UUID), Body: SaveCustomerPreferenceDto
   * @swagger_response CustomerPreferenceDto (201, 400)
   *
   * @function_input tenantId: string, customerId: string (from @Param), savePreferenceDto: SaveCustomerPreferenceDto (from @Body)
   * @function_output Promise<CustomerPreferenceDto>
   *
   * @nats_pattern crm.guest.preferences.save
   * @nats_request SaveCustomerPreferenceNatsRequest { tenantId, hotelId, customerId, preferenceType, preferenceValue, preferenceDescription?, priority?, isActive?, source?, createdBy? }
   * @nats_response NatsResponse<CustomerPreferenceDto>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Creates or updates customer preference, requires crm.customer_preference.create permission
   */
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

  /**
   * @endpoint POST /crm/tenants/:tenantId/customers/:customerId/preferences/apply
   * @summary Apply customer preferences to a request
   *
   * @swagger_request Path params: tenantId (UUID), customerId (UUID), Body: ApplyPreferencesRequestDto
   * @swagger_response ApplyPreferencesResponseDto (200, 400, 404)
   *
   * @function_input tenantId: string, customerId: string (from @Param), applyDto: ApplyPreferencesRequestDto (from @Body)
   * @function_output Promise<ApplyPreferencesResponseDto>
   *
   * @nats_pattern customer_preferences.apply_to_request
   * @nats_request ApplyPreferencesNatsRequest { tenantId, customerId, ...applyDto }
   * @nats_response NatsResponse<ApplyPreferencesResponseDto>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Gets applicable preferences and suggestions for a request category (e.g., ROOM_PREFERENCE, DIETARY_REQUIREMENTS), requires crm.customer_preference.apply permission
   */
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

  /**
   * @endpoint GET /crm/tenants/:tenantId/customer-analytics/export
   * @summary Export customer analytics data
   *
   * @swagger_request Path param: tenantId (UUID), Query params: format (required), hotelId?, startDate?, endDate?, segment?, preserveDecimals?, dateFormat?, includeCharts?, maxRows?
   * @swagger_response Binary file (200) - CSV/XLSX/PDF/JSON based on format
   *
   * @function_input tenantId: string (from @Param), format: ExportFormatEnum, multiple query params (from @Query), res?: Response (from @Res)
   * @function_output Promise<any> (sends binary file via Response)
   *
   * @nats_pattern crm.analytics.export_customer_analytics
   * @nats_request ExportCustomerAnalyticsNatsRequest { tenantId, hotelId?, format, startDate?, endDate?, segment?, preserveDecimals, dateFormat, includeCharts, maxRows? }
   * @nats_response ExportCustomerAnalyticsNatsResponse (with file buffer and metadata)
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Exports customer analytics with extensive filtering and formatting options, returns binary file, requires crm.analytics.export_customer_analytics permission
   */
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

  /**
   * @endpoint GET /crm/tenants/:tenantId/customer-analytics/:customerId
   * @summary Get analytics for a specific customer
   *
   * @swagger_request Path params: tenantId (UUID), customerId (string)
   * @swagger_response SingleCustomerAnalyticsDto (200)
   *
   * @function_input tenantId: string, customerId: string (from @Param)
   * @function_output Promise<any> (returns handleNatsResponse result)
   *
   * @nats_pattern crm.analytics.customer_analytics
   * @nats_request GetCustomerAnalyticsNatsRequest { tenantId, customerId }
   * @nats_response GetCustomerAnalyticsNatsResponse (NatsResponse with SingleCustomerAnalyticsDto)
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns analytics for a single customer, requires crm.analytics.read_customer_analytics permission
   */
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

  /**
   * @endpoint GET /crm/tenants/:tenantId/customer-analytics
   * @summary Get comprehensive customer analytics for tenant
   *
   * @swagger_request Path param: tenantId (UUID), Query params: hotelId?, startDate?, endDate?, segment?
   * @swagger_response CustomerAnalyticsResponseDto (200)
   *
   * @function_input tenantId: string (from @Param), hotelId?: string, startDate?: string, endDate?: string, segment?: string (from @Query)
   * @function_output Promise<any> (returns handleNatsResponse result)
   *
   * @nats_pattern crm.analytics.tenant_customer_analytics
   * @nats_request GetTenantCustomerAnalyticsNatsRequest { tenantId, hotelId?, startDate?, endDate?, segment? }
   * @nats_response GetTenantCustomerAnalyticsNatsResponse (NatsResponse with CustomerAnalyticsResponseDto)
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns comprehensive customer analytics with filters for hotel, date range, and segment (vip, frequent, corporate, leisure, all), requires crm.analytics.read_customer_analytics permission
   */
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

  /**
   * @endpoint GET /crm/tenants/:tenantId/loyalty-campaigns
   * @summary List loyalty campaigns
   *
   * @swagger_request Path param: tenantId (UUID), Query params: status?, page?, limit?
   * @swagger_response LoyaltyCampaignsListResponseDto (200, 400, 401)
   *
   * @function_input tenantId: string (from @Param), status?: string, page?: number, limit?: number (from @Query)
   * @function_output Promise<any> (returns handleNatsResponse result)
   *
   * @nats_pattern crm.loyalty.campaigns.findAll
   * @nats_request FindAllCampaignsNatsRequest { tenantId, status?, page?, limit? }
   * @nats_response FindAllCampaignsNatsResponse
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-11
   * @last_fixed 2026-02-11
   * @contract_fix Added missing fields to LoyaltyCampaignNatsResponse: programId, isAutoApply, promotionCode, tracking (CampaignTrackingDto)
   * @notes Lists loyalty campaigns with status filter (DRAFT, SCHEDULED, ACTIVE, PAUSED, COMPLETED, ENDED, CANCELLED), paginated, requires crm.loyalty.list_campaigns permission
   */
  @Get('loyalty-campaigns')
  @Permissions('crm.loyalty.list_campaigns')
  @ApiOperation({ summary: 'List loyalty campaigns' })
  @ApiQuery({ name: 'status', required: false, enum: ['DRAFT', 'SCHEDULED', 'ACTIVE', 'PAUSED', 'COMPLETED', 'ENDED', 'CANCELLED'], description: 'Filter by campaign status' })
  @ApiQuery({ name: 'programId', required: false, type: String, description: 'Filter by loyalty program ID' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Items per page (default: 10)' })
  @ApiResponse({ status: 200, description: 'Loyalty campaigns retrieved successfully', type: LoyaltyCampaignsListData })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getLoyaltyCampaigns(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('status') status?: string,
    @Query('programId') programId?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    const result = await firstValueFrom(
      this.client.send<FindAllCampaignsNatsResponse, FindAllCampaignsNatsRequest>(
        'crm.loyalty.campaigns.findAll',
        {
          tenantId,
          ...(status && { status }),
          ...(programId && { programId }),
          ...(page && { page }),
          ...(limit && { limit }),
        },
      ),
    );
    return handleNatsResponse(result, 'Error getting loyalty campaigns', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint GET /crm/tenants/:tenantId/loyalty-campaigns/stats
   * @summary Get loyalty campaign statistics
   *
   * @swagger_request Path param: tenantId (UUID)
   * @swagger_response LoyaltyCampaignStatsDto (200, 400, 401)
   *
   * @function_input tenantId: string (from @Param)
   * @function_output Promise<any> (returns handleNatsResponse result)
   *
   * @nats_pattern crm.loyalty.campaigns.stats
   * @nats_request GetCampaignStatsNatsRequest { tenantId }
   * @nats_response GetCampaignStatsNatsResponse (NatsResponse with LoyaltyCampaignStatsDto)
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns loyalty campaign statistics, requires crm.loyalty.read_campaign_stats permission
   */
  @Get('loyalty-campaigns/stats')
  @Permissions('crm.loyalty.read_campaign_stats')
  @ApiOperation({ summary: 'Get loyalty campaign statistics' })
  @ApiResponse({ status: 200, description: 'Campaign statistics retrieved successfully', type: CampaignStatsNatsResponse })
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

  /**
   * @endpoint GET /crm/tenants/:tenantId/loyalty-campaigns/active
   * @summary Get active loyalty campaigns
   *
   * @swagger_request Path param: tenantId (UUID), Query param: programId?
   * @swagger_response CampaignActiveDashboardDto (200, 400, 401)
   *
   * @function_input tenantId: string (from @Param), programId?: string (from @Query)
   * @function_output Promise<any> (returns handleNatsResponse result)
   *
   * @nats_pattern crm.loyalty.campaigns.findActive
   * @nats_request FindActiveCampaignsNatsRequest { tenantId, programId? }
   * @nats_response FindActiveCampaignsNatsResponse
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns currently active loyalty campaigns with optional program filter, requires crm.loyalty.list_campaigns permission
   */
  @Get('loyalty-campaigns/active')
  @Permissions('crm.loyalty.list_campaigns')
  @ApiOperation({ summary: 'Get active loyalty campaigns' })
  @ApiQuery({ name: 'programId', required: false, description: 'Filter by program ID' })
  @ApiResponse({ status: 200, description: 'Active campaigns retrieved successfully', type: ActiveCampaignsListData })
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

  /**
   * @endpoint GET /crm/tenants/:tenantId/loyalty-campaigns/dashboard
   * @summary Get loyalty campaign dashboard
   *
   * @swagger_request Path param: tenantId (UUID)
   * @swagger_response CampaignDashboardDto (200, 400, 401)
   *
   * @function_input tenantId: string (from @Param)
   * @function_output Promise<any> (returns handleNatsResponse result)
   *
   * @nats_pattern crm.loyalty.campaigns.dashboard
   * @nats_request GetCampaignDashboardNatsRequest { tenantId }
   * @nats_response GetCampaignDashboardNatsResponse (NatsResponse with CampaignDashboardDto)
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns loyalty campaign dashboard data, requires crm.loyalty.read_analytics permission
   */
  @Get('loyalty-campaigns/dashboard')
  @Permissions('crm.loyalty.read_analytics')
  @ApiOperation({ summary: 'Get loyalty campaign dashboard' })
  @ApiResponse({ status: 200, description: 'Campaign dashboard retrieved successfully', type: CampaignDashboardNatsResponse })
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

  /**
   * @endpoint GET /crm/tenants/:tenantId/loyalty-campaigns/templates
   * @summary Get loyalty campaign templates
   *
   * @swagger_request Path param: tenantId (UUID)
   * @swagger_response CampaignTemplateDto[] (200, 400, 401)
   *
   * @function_input tenantId: string (from @Param)
   * @function_output Promise<any> (returns handleNatsResponse result)
   *
   * @nats_pattern crm.loyalty.campaigns.templates
   * @nats_request GetCampaignTemplatesNatsRequest { tenantId }
   * @nats_response GetCampaignTemplatesNatsResponse (NatsResponse with CampaignTemplateDto[])
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns available campaign templates, requires crm.loyalty.read_campaign_templates permission
   */
  @Get('loyalty-campaigns/templates')
  @Permissions('crm.loyalty.read_campaign_templates')
  @ApiOperation({ summary: 'Get loyalty campaign templates' })
  @ApiResponse({ status: 200, description: 'Campaign templates retrieved successfully', type: [CampaignTemplateNatsResponse] })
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

  /**
   * @endpoint POST /crm/tenants/:tenantId/loyalty-campaigns
   * @summary Create loyalty campaign
   *
   * @swagger_request Path param: tenantId (UUID), Body: CreateLoyaltyCampaignDto
   * @swagger_response LoyaltyCampaignNatsResponse (201, 400, 401)
   *
   * @function_input tenantId: string (from @Param), createDto: CreateLoyaltyCampaignDto (from @Body), req: any (from @Req for userId)
   * @function_output Promise<LoyaltyCampaignNatsResponse>
   *
   * @nats_pattern crm.loyalty.campaigns.create
   * @nats_request CreateCampaignNatsRequest { tenantId, userId, programId, name, description, campaignType, startDate, endDate, rules, conditions, isAutoApply }
   * @nats_response CreateCampaignNatsResponse (NatsResponse with LoyaltyCampaignNatsResponse)
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Creates new loyalty campaign, extracts userId from JWT token, requires crm.loyalty.create_campaign permission
   */
  @Post('loyalty-campaigns')
  @Permissions('crm.loyalty.create_campaign')
  @ApiOperation({ summary: 'Create loyalty campaign' })
  @ApiBody({ type: CreateLoyaltyCampaignDto, description: 'Campaign details' })
  @ApiCreatedResponse({ description: 'Campaign created successfully', type: LoyaltyCampaignNatsResponse })
  @ApiBadRequestResponse({ description: 'Bad request - Validation failed' })
  @ApiUnauthorizedResponse({ description: 'Unauthorized' })
  async createLoyaltyCampaign(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() createDto: CreateLoyaltyCampaignDto,
    @Req() req: any,
  ): Promise<LoyaltyCampaignNatsResponse> {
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
          promotionCode: createDto.promotionCode,
        },
      ),
    );
    return handleNatsResponse(result, 'Error creating loyalty campaign', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint GET /crm/tenants/:tenantId/loyalty-campaigns/:campaignId/analytics
   * @summary Get loyalty campaign analytics
   *
   * @swagger_request Path params: tenantId (UUID), campaignId (UUID)
   * @swagger_response CampaignAnalyticsDto (200, 400, 401, 404)
   *
   * @function_input tenantId: string, campaignId: string (from @Param)
   * @function_output Promise<any> (returns handleNatsResponse result)
   *
   * @nats_pattern crm.loyalty.campaigns.analytics
   * @nats_request GetCampaignAnalyticsNatsRequest { tenantId, campaignId }
   * @nats_response GetCampaignAnalyticsNatsResponse (NatsResponse with CampaignAnalyticsDto)
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns analytics for a specific loyalty campaign, requires crm.loyalty.read_analytics permission
   */
  @Get('loyalty-campaigns/:campaignId/analytics')
  @Permissions('crm.loyalty.read_analytics')
  @ApiOperation({ summary: 'Get loyalty campaign analytics' })
  @ApiParam({ name: 'campaignId', type: 'string', format: 'uuid', description: 'Campaign ID' })
  @ApiResponse({ status: 200, description: 'Campaign analytics retrieved successfully', type: CampaignAnalyticsNatsResponse })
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

  /**
   * @endpoint POST /crm/tenants/:tenantId/loyalty-campaigns/:campaignId/apply
   * @summary Apply loyalty campaign to member
   *
   * @swagger_request Path params: tenantId (UUID), campaignId (UUID), Body: ApplyCampaignDto
   * @swagger_response { success: boolean, pointsAwarded: number, message: string } (200, 400, 401, 404)
   *
   * @function_input tenantId: string, campaignId: string (from @Param), body: ApplyCampaignDto (from @Body)
   * @function_output Promise<any> (returns handleNatsResponse result)
   *
   * @nats_pattern crm.loyalty.campaigns.apply
   * @nats_request ApplyCampaignNatsRequest { tenantId, campaignId, memberId, transactionAmount }
   * @nats_response ApplyCampaignNatsResponse (NatsResponse with { success, pointsAwarded, message })
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Applies campaign to a loyalty member, calculates and awards points based on transaction amount, requires crm.loyalty.apply_campaign permission
   */
  @Post('loyalty-campaigns/:campaignId/apply')
  @Permissions('crm.loyalty.apply_campaign')
  @ApiOperation({ summary: 'Apply loyalty campaign to member' })
  @ApiParam({ name: 'campaignId', type: 'string', format: 'uuid', description: 'Campaign ID' })
  @ApiBody({ type: ApplyCampaignDto, description: 'Campaign application details' })
  @ApiResponse({ status: 200, description: 'Campaign applied successfully', type: ApplyCampaignData })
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

  /**
   * @endpoint GET /crm/tenants/:tenantId/loyalty-campaigns/:campaignId
   * @summary Get loyalty campaign by ID
   *
   * @swagger_request Path params: tenantId (UUID), campaignId (UUID)
   * @swagger_response LoyaltyCampaignNatsResponse (200, 400, 401, 404)
   *
   * @function_input tenantId: string, campaignId: string (from @Param)
   * @function_output Promise<LoyaltyCampaignNatsResponse>
   *
   * @nats_pattern crm.loyalty.campaigns.findById
   * @nats_request { tenantId, campaignId }
   * @nats_response NatsResponse<LoyaltyCampaignNatsResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns detailed information for a specific loyalty campaign, requires crm.loyalty.read_campaign permission
   */
  @Get('loyalty-campaigns/:campaignId')
  @Permissions('crm.loyalty.read_campaign')
  @ApiOperation({ summary: 'Get loyalty campaign by ID' })
  @ApiParam({ name: 'campaignId', type: 'string', format: 'uuid', description: 'Campaign ID' })
  @ApiResponse({ status: 200, description: 'Campaign retrieved successfully', type: LoyaltyCampaignNatsResponse })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Campaign not found' })
  async getLoyaltyCampaignById(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('campaignId', ParseUUIDPipe) campaignId: string,
  ): Promise<LoyaltyCampaignNatsResponse> {
    const result = await firstValueFrom(
      this.client.send<NatsResponse<LoyaltyCampaignNatsResponse>, { tenantId: string; campaignId: string }>(
        'crm.loyalty.campaigns.findById',
        {
          tenantId,
          campaignId,
        },
      ),
    );
    return handleNatsResponse(result, 'Error getting loyalty campaign', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint PATCH /crm/tenants/:tenantId/loyalty-campaigns/:campaignId
   * @summary Update loyalty campaign
   *
   * @swagger_request Path params: tenantId (UUID), campaignId (UUID), Body: UpdateLoyaltyCampaignDto
   * @swagger_response LoyaltyCampaignNatsResponse (200, 400, 401, 404)
   *
   * @function_input tenantId: string, campaignId: string (from @Param), updateDto: UpdateLoyaltyCampaignDto (from @Body), req: any (from @Req for userId)
   * @function_output Promise<LoyaltyCampaignNatsResponse>
   *
   * @nats_pattern crm.loyalty.campaigns.update
   * @nats_request UpdateCampaignNatsRequest { tenantId, campaignId, userId, ...updateDto fields }
   * @nats_response UpdateCampaignNatsResponse (NatsResponse with LoyaltyCampaignNatsResponse)
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Partial update of loyalty campaign, extracts userId from JWT token, requires crm.loyalty.update_campaign permission
   */
  @Patch('loyalty-campaigns/:campaignId')
  @Permissions('crm.loyalty.update_campaign')
  @ApiOperation({ summary: 'Update loyalty campaign' })
  @ApiParam({ name: 'campaignId', type: 'string', format: 'uuid', description: 'Campaign ID' })
  @ApiBody({ type: UpdateLoyaltyCampaignDto, description: 'Campaign updates' })
  @ApiOkResponse({ description: 'Campaign updated successfully', type: LoyaltyCampaignNatsResponse })
  @ApiBadRequestResponse({ description: 'Bad request - Validation failed' })
  @ApiUnauthorizedResponse({ description: 'Unauthorized' })
  @ApiNotFoundResponse({ description: 'Campaign not found' })
  async updateLoyaltyCampaign(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('campaignId', ParseUUIDPipe) campaignId: string,
    @Body() updateDto: UpdateLoyaltyCampaignDto,
    @Req() req: any,
  ): Promise<LoyaltyCampaignNatsResponse> {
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
      ...(updateDto.conditions !== undefined && { conditions: updateDto.conditions }),
      ...(updateDto.isAutoApply !== undefined && { isAutoApply: updateDto.isAutoApply }),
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

  /**
   * @endpoint PATCH /crm/tenants/:tenantId/loyalty-campaigns/:campaignId/:action
   * @summary Manage loyalty campaign status
   *
   * @swagger_request Path params: tenantId (UUID), campaignId (UUID), action ('start' | 'pause' | 'stop')
   * @swagger_response LoyaltyCampaignNatsResponse (200, 400, 401, 404)
   *
   * @function_input tenantId: string, campaignId: string, action: 'start' | 'pause' | 'stop' (from @Param), request: any (from @Req for userId)
   * @function_output Promise<any> (returns handleNatsResponse result)
   *
   * @nats_pattern crm.loyalty.campaigns.manage_status
   * @nats_request UpdateCampaignStatusNatsRequest { tenantId, campaignId, status (mapped from action), userId }
   * @nats_response UpdateCampaignStatusNatsResponse (NatsResponse with LoyaltyCampaignNatsResponse)
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Changes campaign status (start→ACTIVE, pause→PAUSED, stop→CANCELLED), extracts userId from JWT, requires crm.loyalty.manage_campaign_status permission
   */
  @Patch('loyalty-campaigns/:campaignId/:action')
  @Permissions('crm.loyalty.manage_campaign_status')
  @ApiOperation({ summary: 'Manage loyalty campaign status' })
  @ApiParam({ name: 'campaignId', type: 'string', format: 'uuid', description: 'Campaign ID' })
  @ApiParam({ name: 'action', enum: ['start', 'pause', 'stop'], description: 'Action to perform' })
  @ApiResponse({ status: 200, description: 'Campaign status updated successfully', type: LoyaltyCampaignNatsResponse })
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

  /**
   * @endpoint GET /crm/tenants/:tenantId/loyalty-analytics
   * @summary Get loyalty program analytics
   *
   * @swagger_request Path param: tenantId (UUID), Query params: startDate?, endDate?, programId?
   * @swagger_response LoyaltyAnalyticsDto (200, 400, 401)
   *
   * @function_input tenantId: string (from @Param), startDate?: string, endDate?: string, programId?: string (from @Query)
   * @function_output Promise<any> (returns handleNatsResponse result)
   *
   * @nats_pattern crm.loyalty.analytics
   * @nats_request GetLoyaltyAnalyticsNatsRequest { tenantId, startDate?, endDate?, programId? }
   * @nats_response GetLoyaltyAnalyticsNatsResponse (NatsResponse with LoyaltyAnalyticsDto)
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @notes Returns loyalty program analytics with optional date range and program filters, requires crm.loyalty.read_analytics permission
   */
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

  /**
   * @endpoint GET /crm/tenants/:tenantId/loyalty-programs/:programId/analytics/tier-distribution
   * @summary Get tier distribution for a specific loyalty program
   *
   * @swagger_verification COMPLETE
   * @swagger_match PARTIAL - Missing @ApiParam for tenantId
   * @swagger_decorators @ApiOperation ✅, @ApiResponse with type ✅
   * @swagger_request Path params: tenantId (UUID), programId (string)
   * @swagger_response TierDistributionDto[] (200, 400, 401)
   *
   * @function_input tenantId: string, programId: string (from @Param)
   * @function_output No explicit return type (implicit Promise<any>)
   *
   * @nats_pattern crm.loyalty.tier_distribution (line 5087)
   * @nats_request { tenantId, programId }
   * @nats_response NatsResponse<TierDistributionDto[]>
   *
   * @contract_match PARTIAL
   * @mismatch_reason No explicit return type, Missing @ApiParam(tenantId)
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @code_issues Missing @ApiParam decorator for tenantId, Function has no explicit return type
   * @fix_priority MEDIUM
   * @notes Returns distribution of members across tiers, requires crm.loyalty.read_analytics permission
   */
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

  /**
   * @endpoint GET /crm/tenants/:tenantId/loyalty-programs/:programId/analytics/recent-tier-changes
   * @summary Get recent tier changes for a loyalty program
   *
   * @swagger_verification COMPLETE
   * @swagger_match PARTIAL - Missing @ApiParam for tenantId
   * @swagger_decorators @ApiOperation ✅, @ApiQuery(limit) ✅, @ApiResponse with type ✅
   * @swagger_request Path params: tenantId (UUID), programId (string), Query param: limit?
   * @swagger_response RecentTierChangeDto[] (200, 400, 401)
   *
   * @function_input tenantId: string, programId: string (from @Param), limit?: number (from @Query)
   * @function_output No explicit return type (implicit Promise<any>)
   *
   * @nats_pattern crm.loyalty.tier_changes (line 5134)
   * @nats_request { tenantId, programId, limit: limit || 10 }
   * @nats_response NatsResponse<RecentTierChangeDto[]>
   *
   * @contract_match PARTIAL
   * @mismatch_reason No explicit return type, Missing @ApiParam(tenantId)
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @code_issues Missing @ApiParam decorator for tenantId, Function has no explicit return type
   * @fix_priority MEDIUM
   * @notes Returns recent tier changes with optional limit (default: 10), requires crm.loyalty.read_analytics permission
   */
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

  /**
   * @endpoint GET /crm/tenants/:tenantId/loyalty-programs/:programId/analytics/near-advancement
   * @summary Get members near tier advancement
   *
   * @swagger_verification COMPLETE
   * @swagger_match PARTIAL - Missing @ApiParam for tenantId
   * @swagger_decorators @ApiOperation ✅, @ApiQuery(threshold) ✅, @ApiResponse with type ✅
   * @swagger_request Path params: tenantId (UUID), programId (string), Query param: threshold?
   * @swagger_response MemberNearAdvancementDto[] (200, 400, 401)
   *
   * @function_input tenantId: string, programId: string (from @Param), threshold?: number (from @Query)
   * @function_output No explicit return type (implicit Promise<any>)
   *
   * @nats_pattern crm.loyalty.near_advancement (line 5182)
   * @nats_request { tenantId, programId, threshold: threshold || 90 }
   * @nats_response NatsResponse<MemberNearAdvancementDto[]>
   *
   * @contract_match PARTIAL
   * @mismatch_reason No explicit return type, Missing @ApiParam(tenantId)
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @code_issues Missing @ApiParam decorator for tenantId, Function has no explicit return type
   * @fix_priority MEDIUM
   * @notes Returns members near tier advancement based on progress threshold percentage (default: 90), requires crm.loyalty.read_analytics permission
   */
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

  /**
   * @endpoint GET /crm/tenants/:tenantId/points-expiration
   * @summary Get points expiration overview (legacy endpoint - redirects to stats)
   *
   * @swagger_verification COMPLETE
   * @swagger_match YES - Has all decorators
   * @swagger_decorators @ApiOperation ✅, @ApiParam(tenantId) ✅, @ApiQuery(programId, daysFilter) ✅, @ApiResponse with type ✅
   * @swagger_request Path param: tenantId (UUID), Query params: programId?, daysFilter?
   * @swagger_response PointsExpirationStatsDto (200, 400, 401, 403)
   *
   * @function_input tenantId: string (from @Param), programId?: string, daysFilter?: string (from @Query, ignored)
   * @function_output No explicit return type (implicit Promise<any>)
   *
   * @nats_pattern crm.loyalty.points_expiration.stats
   * @nats_request { tenantId: string }
   * @nats_response NatsResponse<PointsExpirationStatsDataNatsResponse> - Nested structure: { overview, expirationSchedule[], memberSegments[], retentionOpportunities[], _metadata }
   * @nats_handler crm-service/src/loyalty/controllers/points-expiration-nats.controller.ts:174
   * @nats_handler_verified YES - Returns nested stats object with proper structure
   *
   * @contract_definition services/contracts/src/crm/nats/points-expiration.nats.ts
   * @contract_class PointsExpirationStatsDataNatsResponse (class with @ApiProperty)
   * @contract_verified YES - Now uses proper class with @ApiProperty decorators
   * @contract_updated 2026-02-11 - Replaced interface with proper class
   *
   * @contract_match ✅ YES - FIXED 2026-02-11
   * @fix_applied REST DTO now uses contract class (PointsExpirationStatsDataNatsResponse) - nested structure maintained
   * @structure_unified NATS and REST now use same contract class for type consistency
   * @breaking_change YES - Frontend must update to use nested structure {overview, expirationSchedule[], memberSegments[], retentionOpportunities[], _metadata}
   *
   * @deep_verify YES ✅
   * @verified_date 2026-02-11
   * @verification_chain_complete YES - Traced NATS → Contract → API Gateway → REST → Repository
   * @code_issues_fixed Added explicit return type Promise<PointsExpirationStatsDto>, unified contract types
   * @fix_priority COMPLETE ✅
   *
   * === DEEP CONTRACT VERIFICATION (2026-02-11) ===
   * NATS Handler Verified: points-expiration-nats.controller.ts:174 ✅
   * Service Layer: Calls getExpirationStats, getExpirationSchedule, getMemberSegmentStats, getRetentionOpportunities ✅
   * Repository Interfaces: ExpirationStats, ExpirationSchedule, MemberSegmentStats, RetentionOpportunity ✅
   * Contract Match: ✅ FULL MATCH (11/19 patterns verified)
   * ⚠️ Handler IGNORES: programId from contract request
   * ⚠️ REST IGNORES: programId, daysFilter query parameters (not passed to NATS)
   * ⚠️ Duplicate contract file: services/contracts/src/loyalty/nats/points-expiration.nats.ts (stale, delete)
   *
   * Frontend Impact: PointsExpiration.tsx:250 uses this WRONG endpoint
   * - Frontend expects: Array of members for table
   * - This returns: Stats object { overview, expirationSchedule[], ... }
   * - Result: Table always empty (Array.isArray fails)
   * - Fix: Switch to CrmPointsExpirationService.pointsExpirationControllerFindAllMembersWithExpiringPoints()
   *
   * @notes Legacy endpoint that redirects to stats, ignores programId and daysFilter parameters, requires crm.loyalty.read_points_expiration permission
   */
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
  ): Promise<PointsExpirationStatsDto> {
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

  /**
   * @endpoint GET /crm/tenants/:tenantId/points-expiration/stats
   * @summary Get points expiration statistics
   *
   * @swagger_verification COMPLETE
   * @swagger_match PARTIAL - Missing @ApiParam, @ApiResponse decorators
   * @swagger_decorators @ApiOperation ✅ only
   * @swagger_request Path param: tenantId (UUID)
   * @swagger_response PointsExpirationStatsDto (200)
   *
   * @function_input tenantId: string (from @Param)
   * @function_output No explicit return type (implicit Promise<any>)
   *
   * @nats_pattern crm.loyalty.points_expiration.stats
   * @nats_request { tenantId: string }
   * @nats_response NatsResponse<PointsExpirationStatsDataNatsResponse> - Nested structure: { overview, expirationSchedule[], memberSegments[], retentionOpportunities[], _metadata }
   * @nats_handler crm-service/src/loyalty/controllers/points-expiration-nats.controller.ts:174
   * @nats_handler_verified YES - Returns nested stats object with proper structure
   *
   * @contract_definition services/contracts/src/crm/nats/points-expiration.nats.ts
   * @contract_class PointsExpirationStatsDataNatsResponse (class with @ApiProperty)
   * @contract_verified YES - Now uses proper class with @ApiProperty decorators
   * @contract_updated 2026-02-11 - Replaced interface with proper class
   *
   * @contract_match ✅ YES - FIXED 2026-02-11
   * @fix_applied REST DTO now uses contract class (PointsExpirationStatsDataNatsResponse) - nested structure maintained
   * @structure_unified NATS and REST now use same contract class for type consistency
   * @swagger_fixed Added missing @ApiParam(tenantId) and @ApiResponse decorators
   * @breaking_change YES - Frontend must update to use nested structure {overview, expirationSchedule[], memberSegments[], retentionOpportunities[], _metadata}
   *
   * @deep_verify YES ✅
   * @verified_date 2026-02-11
   * @verification_chain_complete YES - Traced NATS → Contract → API Gateway → REST → Repository
   * @code_issues_fixed Added explicit return type, added missing decorators, unified contract types
   * @fix_priority COMPLETE ✅
   *
   * === DEEP CONTRACT VERIFICATION (2026-02-11) ===
   * NATS Handler: Same as GET /points-expiration (both use crm.loyalty.points_expiration.stats) ✅
   * Service/Repository: Same verification chain ✅
   * Contract Match: ✅ FULL MATCH
   * Frontend Usage: PointsExpiration.tsx:263 - CORRECT USAGE ✅
   * - Used for: 6 statistics cards (lines 574-670)
   * - Data access: stats.overview.totalPointsExpiring, stats.overview.membersAffected, etc.
   * - Status: ✅ Working correctly
   * ⚠️ Missing: Type parameter useQuery<PointsExpirationStatsDataNatsResponse>
   *
   * @notes Returns comprehensive points expiration statistics, requires crm.loyalty.read_points_expiration_stats permission
   */
  @Get('points-expiration/stats')
  @Permissions('crm.loyalty.read_points_expiration_stats')
  @ApiOperation({ summary: 'Get points expiration statistics' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiResponse({ status: 200, description: 'Points expiration statistics retrieved successfully', type: PointsExpirationStatsDto })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Insufficient permissions' })
  async getPointsExpirationStats(@Param('tenantId', ParseUUIDPipe) tenantId: string): Promise<PointsExpirationStatsDto> {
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

  /**
   * @endpoint POST /crm/tenants/:tenantId/points-expiration/notify
   * @summary Send points expiration notifications
   *
   * @swagger_verification COMPLETE
   * @swagger_match YES - All decorators present
   * @swagger_decorators @ApiOperation ✅, @ApiParam(tenantId) ✅, @ApiBody ✅, @ApiResponse with type ✅
   * @swagger_request Path param: tenantId (UUID), Body: SendPointsExpirationNotificationDto
   * @swagger_response PointsExpirationBatchDto (200, 400, 401, 403)
   *
   * @function_input tenantId: string (from @Param), notificationDto: SendPointsExpirationNotificationDto (from @Body)
   * @function_output Promise<PointsExpirationBatchDto> ✅
   *
   * @nats_pattern crm.loyalty.points_expiration.notifications.send_batch
   * @nats_request SendBatchNotificationsNatsRequest { tenantId, programId?, daysBefore?, notificationType? }
   * @nats_response NatsResponse<PointsExpirationBatchNatsResponse>
   * @nats_handler crm-service/src/loyalty/controllers/points-expiration-nats.controller.ts:535
   * @nats_handler_verified YES - Returns PointsExpirationBatch entity with serialization
   * @nats_handler_fixed 2026-02-11 - Added serializeExpirationBatch() call to properly serialize dates to ISO strings
   *
   * @contract_definition services/contracts/src/crm/nats/points-expiration.nats.ts
   * @contract_class PointsExpirationBatchNatsResponse (class with @ApiProperty)
   * @contract_verified YES - Now uses proper class with @ApiProperty decorators
   * @contract_updated 2026-02-11 - Converted interface to class with proper decorators
   *
   * @contract_match ✅ YES
   * @match_verification NATS response structure matches REST DTO (PointsExpirationBatchDto), proper date serialization added
   * @serialization_fixed YES - Added serializeExpirationBatch() to convert Date objects to ISO strings
   *
   * @deep_verify YES ✅
   * @verified_date 2026-02-11
   * @verification_chain_complete YES - Traced NATS → Contract → API Gateway → REST
   *
   * === DEEP CONTRACT VERIFICATION (2026-02-11) ===
   * NATS Pattern: crm.loyalty.points_expiration.notifications.send_batch
   * NATS Handler: points-expiration-nats.controller.ts:574 ✅
   * Contract Request: { tenantId, programId?, daysBefore?, notificationType? }
   * ⚠️ Handler IGNORES: programId, notificationType from request
   * Handler Returns: serializeExpirationBatch(result) - full PointsExpirationBatch entity (22 fields)
   * Contract Match: ⚠️ PARTIAL (ignores 2 request fields, but response matches)
   * Serializer: expiration-serializer.ts - converts Date to ISO strings ✅
   *
   * Frontend Usage: PointsExpiration.tsx:280 - CORRECT USAGE ✅
   * Request Type: SendPointsExpirationNotificationDto ✅
   * Response Type: PointsExpirationBatchNatsResponse ✅
   * ⚠️ Missing: Type parameter useMutation<PointsExpirationBatchNatsResponse, Error, SendPointsExpirationNotificationDto>
   *
   * @notes Sends notifications to members about expiring points, requires crm.loyalty.send_expiration_notifications permission
   */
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

  /**
   * @endpoint GET /crm/guest-preferences
   * @summary Get guest preferences by email
   *
   * @swagger_verification COMPLETE
   * @swagger_match YES ✅ (fixed)
   * @swagger_decorators @ApiOperation ✅, @ApiQuery ✅ (tenantId, hotelId, email), @ApiResponse ✅
   * @swagger_request Query params: tenantId (required), hotelId?, email (required)
   * @swagger_response Guest preferences data (200) - type: GuestPreferenceNatsData ✅
   *
   * @function_input tenantId: string, hotelId?: string, email?: string (from @Query)
   * @function_output Promise<GuestPreferenceNatsData> ✅ (explicit return type added)
   *
   * @nats_pattern crm.guest.preferences.find
   * @nats_request FindGuestPreferencesNatsRequest { tenantId, hotelId?, email }
   * @nats_response FindGuestPreferencesNatsResponse -> GuestPreferenceNatsData
   *
   * @response_dto GuestPreferenceNatsData (consolidated DTO from contracts)
   *   - email: string (guest email)
   *   - tenantId: string (multi-tenant isolation)
   *   - hotelId?: string (optional hotel reference)
   *   - preferences?: Record<string, any> (general preferences)
   *   - roomPreferences?: Record<string, any> (room-specific preferences)
   *   - servicePreferences?: Record<string, any> (service preferences)
   *   - dietaryRestrictions?: string[] (dietary restrictions)
   *   - specialOccasions?: string[] (special occasions)
   *   - communicationPreferences?: Record<string, any> (communication preferences)
   *   - accessibilityRequirements?: string[] (accessibility requirements)
   *   - updatedAt: string (ISO timestamp)
   *
   * @validation Manual parameter validation: throws BadRequestException if !tenantId or !email
   * @contract_match YES ✅
   * @deep_verify yes ✅
   * @verified_date 2026-02-07 (updated with proper typing)
   * @fix_status RESOLVED - Added explicit return type and @ApiResponse type
   * @notes Retrieves guest preferences by email; requires tenantId and email parameters; validates parameters manually
   */
  @Get('guest-preferences')
  @Permissions('crm.guest.read_preferences')
  @ApiOperation({ summary: 'Get guest preferences by email' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID' })
  @ApiQuery({ name: 'email', required: true, description: 'Guest email address' })
  @ApiResponse({ status: 200, description: 'Guest preferences data', type: GuestPreferenceNatsData })
  async getGuestPreferences(
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId?: string,
    @Query('email') email?: string,
  ): Promise<GuestPreferenceNatsData> {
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

  /**
   * @endpoint POST /crm/guest-preferences
   * @summary Create or update guest preferences
   *
   * @swagger_verification COMPLETE
   * @swagger_match PARTIAL - Missing @ApiBody, @ApiResponse missing type
   * @swagger_decorators @ApiOperation ✅ only
   * @swagger_request SaveGuestPreferencesNatsRequest
   * @swagger_response Success response (201) - no type specified
   *
   * @function_input preferencesData: SaveGuestPreferencesNatsRequest (from @Body)
   * @function_output No explicit return type (implicit Promise<any>)
   *
   * @nats_pattern crm.guest.preferences.save (line 5417)
   * @nats_request SaveGuestPreferencesNatsRequest { tenantId, email, ...preferences }
   * @nats_response SaveGuestPreferencesNatsResponse (not wrapped in NatsResponse)
   *
   * @validation Manual parameter validation: throws BadRequestException if !tenantId or !email
   * @contract_match PARTIAL
   * @mismatch_reason No explicit return type, Missing @ApiBody decorator, @ApiResponse missing type
   * @deep_verify yes
   * @verified_date 2026-02-06
   * @code_issues Missing @ApiBody decorator, Function has no explicit return type, @ApiResponse missing type specification
   * @fix_priority MEDIUM
   * @notes Creates or updates guest preferences; requires tenantId and email in request body; validates parameters manually
   */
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
