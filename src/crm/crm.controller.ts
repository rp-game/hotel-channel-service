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
  UseGuards,
  HttpCode,
  HttpStatus,
  ParseUUIDPipe,
  BadRequestException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { IsString, IsUUID, IsOptional, IsBoolean, IsDateString } from 'class-validator';
import { ClientProxy } from '@nestjs/microservices';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBody, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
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
  CreateLoyaltyTransactionDto,
} from './dto/crm.dto';

// Import new Query DTOs
import {
  ListCustomersQueryDto,
  SearchCustomersQueryDto,
  ListInteractionsQueryDto,
  ListLoyaltyProgramsQueryDto,
  ListLoyaltyMembersQueryDto,
  ListLoyaltyTransactionsQueryDto,
  ListEmailCampaignsQueryDto,
  ListSMSCampaignsQueryDto,
  ListAutomationRulesQueryDto,
  ListFeedbackQueryDto,
  ListNPSResponsesQueryDto,
  ListCustomerSegmentsQueryDto,
  ListSegmentMembersQueryDto,
  GetCustomerBookingsQueryDto,
  GetCustomerInteractionsQueryDto,
  GetCustomerAnalyticsQueryDto,
  ExportCustomerAnalyticsQueryDto,
  ListLoyaltyCampaignsQueryDto,
  GetLoyaltyAnalyticsQueryDto,
  GetGuestPreferencesQueryDto,
  ManageLoyaltyCampaignQueryDto,
} from './dto/crm-query.dto';

// Import new Request DTOs
import {
  CreateEmailCampaignDto,
  CreateSMSCampaignDto,
  CreateAutomationRuleDto,
  RespondToFeedbackDto,
  CreateCustomerSegmentDto,
  UpdateCustomerSegmentDto,
  CreateLoyaltyCampaignDto,
  UpdateLoyaltyCampaignDto,
  SendPointsExpirationNotificationDto,
  SaveGuestPreferencesDto,
} from './dto/crm-request.dto';

// Import new Response DTOs
import {
  CustomerStatsDto,
  CustomersListResponseDto,
  CustomerResponseDto,
  InteractionsListResponseDto,
  InteractionResponseDto,
  LoyaltyProgramStatsDto,
  LoyaltyProgramsListResponseDto,
  LoyaltyProgramResponseDto,
  LoyaltyTiersListResponseDto,
  LoyaltyMemberStatsDto,
  LoyaltyMembersListResponseDto,
  LoyaltyMemberResponseDto,
  LoyaltyTransactionsListResponseDto,
  LoyaltyTransactionResponseDto,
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
  GuestPreferencesResponseDto,
  CrmOperationResponseDto,
} from './dto/crm-response.dto';

@ApiTags('CRM')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('crm/tenants/:tenantId')
export class CrmController implements OnModuleInit {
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
  @Permissions('crm.customer.create')
  @ApiOperation({ summary: 'Create a new customer' })
  @ApiResponse({ status: 201, description: 'Customer created successfully.', type: CustomerResponseDto })
  async createCustomer(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() createCustomerDto: CreateCustomerDto,
  ): Promise<CustomerResponseDto> {
    if (createCustomerDto.tenantId !== tenantId) throw new BadRequestException('Tenant ID mismatch');
    const result = await firstValueFrom(
      this.client.send<CustomerResponseDto, CreateCustomerDto>('crm.customer.create', createCustomerDto)
    );
    return handleNatsResponse(result, 'Error creating customer', HttpStatus.BAD_REQUEST);
  }

  @Get('customers/stats')
  @Permissions('crm.customer.read_stats')
  @ApiOperation({ summary: 'Get customer statistics for the tenant' })
  @ApiResponse({ status: 200, description: 'Customer statistics.', type: CustomerStatsDto })
  async getCustomerStats(@Param('tenantId', ParseUUIDPipe) tenantId: string): Promise<CustomerStatsDto> {
    const result = await firstValueFrom(
      this.client.send<CustomerStatsDto, { tenantId: string }>('crm.customer.stats', { tenantId })
    );
    return handleNatsResponse(result, 'Error getting customer statistics', HttpStatus.BAD_REQUEST);
  }

  @Get('loyalty-tiers')
  @Permissions('crm.loyalty_tier.list')
  @ApiOperation({ summary: 'Get all loyalty tiers for the tenant' })
  @ApiResponse({ status: 200, description: 'List of loyalty tiers.', type: LoyaltyTiersListResponseDto })
  async getLoyaltyTiers(@Param('tenantId', ParseUUIDPipe) tenantId: string): Promise<LoyaltyTiersListResponseDto> {
    const result = await firstValueFrom(
      this.client.send<LoyaltyTiersListResponseDto, { tenantId: string }>('crm.loyalty_tier.findAll', { tenantId })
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
      this.client.send<CustomersListResponseDto, { tenantId: string; q?: string; phone?: string; email?: string; limit?: number }>(
        'crm.customer.search',
        { 
          tenantId,
          q: query.q,
          phone: query.phone, 
          email: query.email,
          limit: query.limit
        }
      )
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
      this.client.send<CustomersListResponseDto, { tenantId: string } & ListCustomersQueryDto>(
        'crm.customer.findAll', 
        { tenantId, ...query }
      )
    );
    return handleNatsResponse(result, 'Error getting customers list', HttpStatus.BAD_REQUEST);
  }

  @Get('customers/:customerId')
  @Permissions('crm.customer.read')
  @ApiOperation({ summary: 'Get a specific customer by ID' })
  @ApiResponse({ status: 200, description: 'Customer details.', type: CustomerResponseDto })
  async findOneCustomer(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('customerId', ParseUUIDPipe) customerId: string,
  ): Promise<CustomerResponseDto> {
    const result = await firstValueFrom(
      this.client.send<CustomerResponseDto, { tenantId: string; customerId: string }>('crm.customer.findOne', { tenantId, customerId })
    );
    return handleNatsResponse(result, 'Customer not found', HttpStatus.NOT_FOUND);
  }

  @Patch('customers/:customerId')
  @Permissions('crm.customer.update')
  @ApiOperation({ summary: 'Update a customer' })
  @ApiResponse({ status: 200, description: 'Customer updated successfully.', type: CustomerResponseDto })
  async updateCustomer(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('customerId', ParseUUIDPipe) customerId: string,
    @Body() updateCustomerDto: UpdateCustomerDto,
  ): Promise<CustomerResponseDto> {
    if (updateCustomerDto.tenantId && updateCustomerDto.tenantId !== tenantId)
      throw new BadRequestException('Tenant ID mismatch');
    const result = await firstValueFrom(
      this.client.send<CustomerResponseDto, { customerId: string; tenantId: string; updateDto: UpdateCustomerDto }>('crm.customer.update', {
        customerId,
        tenantId,
        updateDto: updateCustomerDto,
      })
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
      this.client.send<void, { tenantId: string; customerId: string }>('crm.customer.remove', { tenantId, customerId })
    );
    return handleNatsResponse(result, 'Error deleting customer', HttpStatus.BAD_REQUEST);
  }

  // --- Interactions --- (Example, expand for all entities)
  @Post('interactions')
  @Permissions('crm.interaction.create')
  @ApiOperation({ summary: 'Create a new interaction' })
  async createInteraction(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() createInteractionDto: CreateInteractionDto,
  ) {
    if (createInteractionDto.tenantId !== tenantId) throw new BadRequestException('Tenant ID mismatch');
    const result = await firstValueFrom(
      this.client.send<InteractionResponseDto, CreateInteractionDto>('crm.interaction.create', createInteractionDto)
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
      this.client.send<InteractionsListResponseDto, { tenantId: string } & ListInteractionsQueryDto>('crm.interaction.findAll', { tenantId, ...query })
    );
    return handleNatsResponse(result, 'Error getting interactions list', HttpStatus.BAD_REQUEST);
  }

  @Get('interactions/:interactionId')
  @Permissions('crm.interaction.read')
  @ApiOperation({ summary: 'Get an interaction by ID' })
  async findOneInteraction(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('interactionId', ParseUUIDPipe) interactionId: string,
  ) {
    const result = await firstValueFrom(
      this.client.send<InteractionResponseDto, { tenantId: string; interactionId: string }>('crm.interaction.findOne', { tenantId, interactionId })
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
      this.client.send<InteractionResponseDto, { interactionId: string; tenantId: string; updateDto: UpdateInteractionDto }>('crm.interaction.update', { interactionId, tenantId, updateDto: updateInteractionDto })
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
      this.client.send<void, { tenantId: string; interactionId: string }>('crm.interaction.remove', { tenantId, interactionId })
    );
    return handleNatsResponse(result, 'Error deleting interaction', HttpStatus.BAD_REQUEST);
  }

  // --- Loyalty Programs ---
  @Post('loyalty-programs')
  @Permissions('crm.loyalty_program.create')
  @ApiOperation({ summary: 'Create a loyalty program' })
  async createLoyaltyProgram(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() createDto: CreateLoyaltyProgramDto,
  ) {
    if (createDto.tenantId !== tenantId) throw new BadRequestException('Tenant ID mismatch');
    const result = await firstValueFrom(
      this.client.send<LoyaltyProgramResponseDto, CreateLoyaltyProgramDto>('crm.loyalty_program.create', createDto)
    );
    return handleNatsResponse(result, 'Error creating loyalty program', HttpStatus.BAD_REQUEST);
  }

  @Get('loyalty-programs/stats')
  @Permissions('crm.loyalty_program.read_stats')
  @ApiOperation({ summary: 'Get loyalty programs statistics for the tenant' })
  @ApiResponse({ status: 200, description: 'Loyalty programs statistics.' })
  async getLoyaltyProgramsStats(@Param('tenantId', ParseUUIDPipe) tenantId: string) {
    const result = await firstValueFrom(
      this.client.send<LoyaltyProgramStatsDto, { tenantId: string }>('crm.loyalty_program.stats', { tenantId })
    );
    return handleNatsResponse(result, 'Error getting loyalty program statistics', HttpStatus.BAD_REQUEST);
  }

  @Get('loyalty-programs')
  @Permissions('crm.loyalty_program.list')
  @ApiOperation({ summary: 'List loyalty programs' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number for pagination' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of items per page' })
  async findAllLoyaltyPrograms(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    const result = await firstValueFrom(
      this.client.send<LoyaltyProgramsListResponseDto, { tenantId: string; page?: number; limit?: number }>('crm.loyalty_program.findAll', { tenantId, page, limit })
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
      this.client.send<LoyaltyProgramResponseDto, { tenantId: string; programId: string }>('crm.loyalty_program.findOne', { tenantId, programId })
    );
    return handleNatsResponse(result, 'Loyalty program not found', HttpStatus.NOT_FOUND);
  }

  @Patch('loyalty-programs/:programId')
  @Permissions('crm.loyalty_program.update')
  @ApiOperation({ summary: 'Update a loyalty program' })
  async updateLoyaltyProgram(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('programId', ParseUUIDPipe) programId: string,
    @Body() updateDto: UpdateLoyaltyProgramDto,
  ) {
    if (updateDto.tenantId && updateDto.tenantId !== tenantId) throw new BadRequestException('Tenant ID mismatch');
    const result = await firstValueFrom(
      this.client.send<LoyaltyProgramResponseDto, { programId: string; tenantId: string; updateDto: UpdateLoyaltyProgramDto }>('crm.loyalty_program.update', { programId, tenantId, updateDto: updateDto })
    );
    return handleNatsResponse(result, 'Error updating loyalty program', HttpStatus.BAD_REQUEST);
  }

  @Delete('loyalty-programs/:programId')
  @Permissions('crm.loyalty_program.delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a loyalty program' })
  async removeLoyaltyProgram(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('programId', ParseUUIDPipe) programId: string,
  ) {
    const result = await firstValueFrom(
      this.client.send<void, { tenantId: string; programId: string }>('crm.loyalty_program.remove', { tenantId, programId })
    );
    return handleNatsResponse(result, 'Error deleting loyalty program', HttpStatus.BAD_REQUEST);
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
      this.client.send<any, { programId: string; tenantId: string; createTierDto: CreateLoyaltyTierDto }>('crm.loyalty_program.tier.add', { programId, tenantId, createTierDto: createDto })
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
      this.client.send<any, { programId: string; tierId: string; tenantId: string; updateTierDto: UpdateLoyaltyTierDto }>('crm.loyalty_program.tier.update', {
        programId,
        tierId,
        tenantId,
        updateTierDto: updateDto,
      })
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
      this.client.send<void, { tenantId: string; programId: string; tierId: string }>('crm.loyalty_program.tier.remove', { tenantId, programId, tierId })
    );
    return handleNatsResponse(result, 'Error deleting loyalty tier', HttpStatus.BAD_REQUEST);
  }

  // --- Loyalty Members ---
  @Post('loyalty-members')
  @Permissions('crm.loyalty_member.create')
  @ApiOperation({ summary: 'Enroll a customer into a loyalty program' })
  @ApiBody({ type: CreateLoyaltyMemberDto })
  @ApiResponse({ status: 201, description: 'Loyalty member enrolled successfully.' })
  async enrollLoyaltyMember(
    // Renamed from createLoyaltyMember
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() createLoyaltyMemberDto: CreateLoyaltyMemberDto, // DTO name updated for clarity
  ) {
    // Set tenantId from URL parameter if not provided
    if (!createLoyaltyMemberDto.tenantId) {
      createLoyaltyMemberDto.tenantId = tenantId;
    }

    // Validate tenantId matches URL parameter
    if (createLoyaltyMemberDto.tenantId !== tenantId) {
      throw new BadRequestException('Tenant ID mismatch in API Gateway for loyalty member enrollment.');
    }

    // Generate membershipId if not provided
    if (!createLoyaltyMemberDto.membershipId) {
      const timestamp = Date.now();
      createLoyaltyMemberDto.membershipId = `MEMBER-${timestamp}`;
    }

    // Set joinDate to current date if not provided
    if (!createLoyaltyMemberDto.joinDate) {
      createLoyaltyMemberDto.joinDate = new Date().toISOString();
    }

    const result = await firstValueFrom(
      this.client.send<LoyaltyMemberResponseDto, CreateLoyaltyMemberDto>('crm.loyalty_member.enroll', createLoyaltyMemberDto)
    );
    return handleNatsResponse(result, 'Error enrolling loyalty member', HttpStatus.BAD_REQUEST);
  }

  @Get('loyalty-members/stats')
  @Permissions('crm.loyalty_member.read_stats')
  @ApiOperation({ summary: 'Get loyalty members statistics for the tenant' })
  @ApiResponse({ status: 200, description: 'Loyalty members statistics.' })
  async getLoyaltyMembersStats(@Param('tenantId', ParseUUIDPipe) tenantId: string) {
    const result = await firstValueFrom(
      this.client.send<LoyaltyMemberStatsDto, { tenantId: string }>('crm.loyalty_member.stats', { tenantId })
    );
    return handleNatsResponse(result, 'Error getting loyalty member statistics', HttpStatus.BAD_REQUEST);
  }

  @Get('loyalty-members')
  @Permissions('crm.loyalty_member.list_all_for_tenant') // Updated permission
  @ApiOperation({ summary: 'List all loyalty members for the tenant' }) // Updated summary
  @ApiQuery({ name: 'programId', required: false, description: 'Filter by loyalty program ID', type: String })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number for pagination' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of items per page' })
  @ApiResponse({ status: 200, description: 'List of loyalty members.' })
  async findAllLoyaltyMembersForTenant(
    // Renamed from findAllLoyaltyMembers
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query() query: ListLoyaltyMembersQueryDto,
  ): Promise<LoyaltyMembersListResponseDto> {
    const result = await firstValueFrom(
      this.client.send<LoyaltyMembersListResponseDto, { tenantId: string } & ListLoyaltyMembersQueryDto>('crm.loyalty_member.findAllByTenant', {
        tenantId,
        ...query,
      })
    );
    return handleNatsResponse(result, 'Error getting loyalty members list', HttpStatus.BAD_REQUEST);
  }

  @Get('loyalty-members/:memberId')
  @Permissions('crm.loyalty_member.read')
  @ApiOperation({ summary: 'Get a specific loyalty member by ID' })
  @ApiParam({ name: 'memberId', description: 'Loyalty Member ID', type: String })
  @ApiResponse({ status: 200, description: 'Loyalty member details.' })
  async findOneLoyaltyMember(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('memberId', ParseUUIDPipe) memberId: string,
  ) {
    const result = await firstValueFrom(
      this.client.send<LoyaltyMemberResponseDto, { tenantId: string; memberId: string }>('crm.loyalty_member.findOneById', { tenantId, memberId })
    );
    return handleNatsResponse(result, 'Loyalty member not found', HttpStatus.NOT_FOUND);
  }

  @Get('loyalty-members/membership/:membershipId') // New method
  @Permissions('crm.loyalty_member.read_by_membership_id')
  @ApiOperation({ summary: 'Get a loyalty member by their unique Membership ID' })
  @ApiParam({ name: 'membershipId', description: 'Unique Membership ID', type: String })
  @ApiResponse({ status: 200, description: 'Loyalty member details.' })
  async findLoyaltyMemberByMembershipId(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('membershipId') membershipId: string,
  ) {
    const result = await firstValueFrom(
      this.client.send<LoyaltyMemberResponseDto, { tenantId: string; membershipId: string }>('crm.loyalty_member.findByMembershipId', { tenantId, membershipId })
    );
    return handleNatsResponse(result, 'Loyalty member not found', HttpStatus.NOT_FOUND);
  }

  // This defines a route like /crm/tenants/:tenantId/customers/:customerId/loyalty-members
  @Get('customers/:customerId/loyalty-members') // New method
  @Permissions('crm.loyalty_member.list_for_customer')
  @ApiOperation({ summary: 'List loyalty memberships for a specific customer' })
  @ApiParam({ name: 'customerId', description: 'Customer ID', type: String })
  @ApiQuery({ name: 'programId', required: false, description: 'Filter by loyalty program ID', type: String })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number for pagination' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of items per page' })
  @ApiResponse({ status: 200, description: 'List of customer loyalty memberships.' })
  async findAllLoyaltyMembersForCustomer(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('customerId', ParseUUIDPipe) customerId: string,
    @Query('programId') programId?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    const result = await firstValueFrom(
      this.client.send<LoyaltyMembersListResponseDto, { tenantId: string; customerId: string; programId?: string; page?: number; limit?: number }>('crm.loyalty_member.findAllByCustomer', { tenantId, customerId, programId, page, limit })
    );
    return handleNatsResponse(result, 'Error getting customer loyalty memberships', HttpStatus.BAD_REQUEST);
  }

  @Patch('loyalty-members/:memberId')
  @Permissions('crm.loyalty_member.update')
  @ApiOperation({ summary: 'Update a loyalty member' })
  @ApiParam({ name: 'memberId', description: 'Loyalty Member ID', type: String })
  @ApiBody({ type: UpdateLoyaltyMemberDto })
  @ApiResponse({ status: 200, description: 'Loyalty member updated successfully.' })
  async updateLoyaltyMember(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('memberId', ParseUUIDPipe) memberId: string,
    @Body() updateLoyaltyMemberDto: UpdateLoyaltyMemberDto, // DTO name updated for clarity
  ) {
    if (updateLoyaltyMemberDto.tenantId && updateLoyaltyMemberDto.tenantId !== tenantId) {
      throw new BadRequestException('Tenant ID mismatch in API Gateway for loyalty member update.');
    }
    const result = await firstValueFrom(
      this.client.send<LoyaltyMemberResponseDto, { memberId: string; tenantId: string; updateDto: UpdateLoyaltyMemberDto }>('crm.loyalty_member.updateDetails', {
        memberId,
        tenantId,
        updateDto: updateLoyaltyMemberDto,
      })
    );
    return handleNatsResponse(result, 'Error updating loyalty member', HttpStatus.BAD_REQUEST);
  }

  @Delete('loyalty-members/:memberId')
  @Permissions('crm.loyalty_member.delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove a loyalty member' })
  @ApiParam({ name: 'memberId', description: 'Loyalty Member ID', type: String })
  @ApiResponse({ status: 204, description: 'Loyalty member removed successfully.' })
  async removeLoyaltyMember(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('memberId', ParseUUIDPipe) memberId: string,
  ) {
    const result = await firstValueFrom(
      this.client.send<void, { tenantId: string; memberId: string }>('crm.loyalty_member.removeMember', { tenantId, memberId })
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
      this.client.send<LoyaltyTransactionResponseDto, CreateLoyaltyTransactionDto>('crm.loyalty_transaction.create', createDto)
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
      this.client.send<LoyaltyTransactionsListResponseDto, { tenantId: string } & ListLoyaltyTransactionsQueryDto>('crm.loyalty_transaction.findAllByTenant', {
        tenantId,
        ...query,
      })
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
      this.client.send<LoyaltyTransactionResponseDto, { tenantId: string; transactionId: string }>('crm.loyalty_transaction.findOneById', { tenantId, transactionId })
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
      this.client.send<LoyaltyTransactionsListResponseDto, { tenantId: string; customerId: string; page?: number; limit?: number }>('crm.loyalty_transaction.findAllByCustomer', { tenantId, customerId, page, limit })
    );
    return handleNatsResponse(result, 'No loyalty member found for this customer. The customer is not enrolled in any loyalty program.', HttpStatus.NOT_FOUND);
  }

  // === MARKETING ENDPOINTS ===

  // Email Marketing
  @Get('marketing/stats')
  @Permissions('crm.marketing.read_stats')
  @ApiOperation({ summary: 'Get marketing statistics' })
  async getMarketingStats(@Param('tenantId', ParseUUIDPipe) tenantId: string) {
    const result = await firstValueFrom(
      this.client.send<MarketingStatsDto, { tenantId: string }>('crm.marketing.stats', { tenantId })
    );
    return handleNatsResponse(result, 'Error getting marketing statistics', HttpStatus.BAD_REQUEST);
  }

  @Get('marketing/email-campaigns')
  @Permissions('crm.marketing.list_email_campaigns')
  @ApiOperation({ summary: 'List email campaigns' })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'createdFrom', required: false })
  @ApiQuery({ name: 'createdTo', required: false })
  async getEmailCampaigns(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('status') status?: string,
    @Query('createdFrom') createdFrom?: string,
    @Query('createdTo') createdTo?: string,
  ) {
    const result = await firstValueFrom(
      this.client.send<EmailCampaignsListResponseDto, { tenantId: string; status?: string; createdFrom?: string; createdTo?: string }>('crm.email_marketing.campaigns.findAll', {
        tenantId,
        status,
        createdFrom,
        createdTo,
      })
    );
    return handleNatsResponse(result, 'Error getting email campaigns', HttpStatus.BAD_REQUEST);
  }

  @Post('marketing/email-campaigns')
  @Permissions('crm.marketing.create_email_campaign')
  @ApiOperation({ summary: 'Create email campaign' })
  async createEmailCampaign(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() createDto: CreateEmailCampaignDto,
  ): Promise<CrmOperationResponseDto> {
    const result = await firstValueFrom(
      this.client.send<CrmOperationResponseDto, { tenantId: string } & CreateEmailCampaignDto>('crm.email_marketing.campaigns.create', {
        tenantId,
        ...createDto,
      })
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
  async getSmsCampaigns(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('status') status?: string,
    @Query('createdFrom') createdFrom?: string,
    @Query('createdTo') createdTo?: string,
  ) {
    const result = await firstValueFrom(
      this.client.send<SMSCampaignsListResponseDto, { tenantId: string; status?: string; createdFrom?: string; createdTo?: string }>('crm.sms_marketing.campaigns.findAll', {
        tenantId,
        status,
        createdFrom,
        createdTo,
      })
    );
    return handleNatsResponse(result, 'Error getting SMS campaigns', HttpStatus.BAD_REQUEST);
  }

  @Post('marketing/sms-campaigns')
  @Permissions('crm.marketing.create_sms_campaign')
  @ApiOperation({ summary: 'Create SMS campaign' })
  async createSmsCampaign(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() createDto: CreateSMSCampaignDto,
  ): Promise<CrmOperationResponseDto> {
    const result = await firstValueFrom(
      this.client.send<CrmOperationResponseDto, { tenantId: string } & CreateSMSCampaignDto>('crm.sms_marketing.campaigns.create', {
        tenantId,
        ...createDto,
      })
    );
    return handleNatsResponse(result, 'Error creating SMS campaign', HttpStatus.BAD_REQUEST);
  }

  // Marketing Automation
  @Get('marketing/automation-rules')
  @Permissions('crm.marketing.list_automation_rules')
  @ApiOperation({ summary: 'List automation rules' })
  async getAutomationRules(@Param('tenantId', ParseUUIDPipe) tenantId: string) {
    const result = await firstValueFrom(
      this.client.send<AutomationRulesListResponseDto, { tenantId: string }>('crm.marketing.automation.findAll', { tenantId })
    );
    return handleNatsResponse(result, 'Error getting automation rules', HttpStatus.BAD_REQUEST);
  }

  @Post('marketing/automation-rules')
  @Permissions('crm.marketing.create_automation_rule')
  @ApiOperation({ summary: 'Create automation rule' })
  async createAutomationRule(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() createDto: CreateAutomationRuleDto,
  ): Promise<CrmOperationResponseDto> {
    const result = await firstValueFrom(
      this.client.send<CrmOperationResponseDto, { tenantId: string } & CreateAutomationRuleDto>('crm.marketing.automation.create', {
        tenantId,
        ...createDto,
      })
    );
    return handleNatsResponse(result, 'Error creating automation rule', HttpStatus.BAD_REQUEST);
  }

  // === FEEDBACK ENDPOINTS ===

  @Get('feedback/stats')
  @Permissions('crm.feedback.read_stats')
  @ApiOperation({ summary: 'Get feedback statistics' })
  async getFeedbackStats(@Param('tenantId', ParseUUIDPipe) tenantId: string) {
    const result = await firstValueFrom(
      this.client.send<FeedbackStatsDto, { tenantId: string }>('crm.feedback.stats', { tenantId })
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
  async getFeedback(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('status') status?: string,
    @Query('category') category?: string,
    @Query('priority') priority?: string,
    @Query('createdFrom') createdFrom?: string,
    @Query('createdTo') createdTo?: string,
  ) {
    const result = await firstValueFrom(
      this.client.send<FeedbackListResponseDto, { tenantId: string; status?: string; category?: string; priority?: string; createdFrom?: string; createdTo?: string }>('crm.feedback.findAll', {
        tenantId,
        status,
        category,
        priority,
        createdFrom,
        createdTo,
      })
    );
    return handleNatsResponse(result, 'Error getting feedback list', HttpStatus.BAD_REQUEST);
  }

  @Patch('feedback/:feedbackId/respond')
  @Permissions('crm.feedback.respond')
  @ApiOperation({ summary: 'Respond to feedback' })
  async respondToFeedback(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('feedbackId', ParseUUIDPipe) feedbackId: string,
    @Body() responseDto: RespondToFeedbackDto,
  ): Promise<CrmOperationResponseDto> {
    const result = await firstValueFrom(
      this.client.send<CrmOperationResponseDto, { tenantId: string; feedbackId: string } & RespondToFeedbackDto>('crm.feedback.respond', {
        tenantId,
        feedbackId,
        ...responseDto,
      })
    );
    return handleNatsResponse(result, 'Error responding to feedback', HttpStatus.BAD_REQUEST);
  }

  @Get('nps-responses')
  @Permissions('crm.feedback.list_nps')
  @ApiOperation({ summary: 'List NPS responses' })
  @ApiQuery({ name: 'createdFrom', required: false })
  @ApiQuery({ name: 'createdTo', required: false })
  async getNpsResponses(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('createdFrom') createdFrom?: string,
    @Query('createdTo') createdTo?: string,
  ) {
    const result = await firstValueFrom(
      this.client.send<NPSResponsesListResponseDto, { tenantId: string; createdFrom?: string; createdTo?: string }>('crm.feedback.nps.findAll', {
        tenantId,
        createdFrom,
        createdTo,
      })
    );
    return handleNatsResponse(result, 'Error getting NPS responses', HttpStatus.BAD_REQUEST);
  }

  // === SEGMENTATION ENDPOINTS ===

  @Get('customer-segments/stats')
  @Permissions('crm.segmentation.read_stats')
  @ApiOperation({ summary: 'Get segmentation statistics' })
  async getSegmentationStats(@Param('tenantId', ParseUUIDPipe) tenantId: string) {
    const result = await firstValueFrom(
      this.client.send<CustomerSegmentationStatsDto, { tenantId: string }>('crm.segmentation.stats', { tenantId })
    );
    return handleNatsResponse(result, 'Error getting segmentation statistics', HttpStatus.BAD_REQUEST);
  }

  @Get('customer-segments')
  @Permissions('crm.segmentation.list_segments')
  @ApiOperation({ summary: 'List customer segments' })
  @ApiQuery({ name: 'type', required: false })
  @ApiQuery({ name: 'status', required: false })
  async getCustomerSegments(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('type') type?: string,
    @Query('status') status?: string,
  ) {
    const result = await firstValueFrom(
      this.client.send<CustomerSegmentsListResponseDto, { tenantId: string; type?: string; status?: string }>('crm.segmentation.segments.findAll', {
        tenantId,
        type,
        status,
      })
    );
    return handleNatsResponse(result, 'Error getting customer segments', HttpStatus.BAD_REQUEST);
  }

  @Post('customer-segments')
  @Permissions('crm.segmentation.create_segment')
  @ApiOperation({ summary: 'Create customer segment' })
  async createCustomerSegment(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() createDto: CreateCustomerSegmentDto,
  ): Promise<CrmOperationResponseDto> {
    const result = await firstValueFrom(
      this.client.send<CrmOperationResponseDto, { tenantId: string } & CreateCustomerSegmentDto>('crm.segmentation.segments.create', {
        tenantId,
        ...createDto,
      })
    );
    return handleNatsResponse(result, 'Error creating customer segment', HttpStatus.BAD_REQUEST);
  }

  @Patch('customer-segments/:segmentId')
  @Permissions('crm.segmentation.update_segment')
  @ApiOperation({ summary: 'Update customer segment' })
  async updateCustomerSegment(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('segmentId', ParseUUIDPipe) segmentId: string,
    @Body() updateDto: UpdateCustomerSegmentDto,
  ): Promise<CrmOperationResponseDto> {
    const result = await firstValueFrom(
      this.client.send<CrmOperationResponseDto, { tenantId: string; segmentId: string } & UpdateCustomerSegmentDto>('crm.segmentation.segments.update', {
        tenantId,
        segmentId,
        ...updateDto,
      })
    );
    return handleNatsResponse(result, 'Error updating customer segment', HttpStatus.BAD_REQUEST);
  }

  @Post('customer-segments/:segmentId/recalculate')
  @Permissions('crm.segmentation.recalculate_segment')
  @ApiOperation({ summary: 'Recalculate customer segment' })
  async recalculateSegment(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('segmentId', ParseUUIDPipe) segmentId: string,
  ) {
    const result = await firstValueFrom(
      this.client.send<any, { tenantId: string; segmentId: string }>('crm.segmentation.segments.recalculate', {
        tenantId,
        segmentId,
      })
    );
    return handleNatsResponse(result, 'Error recalculating customer segment', HttpStatus.BAD_REQUEST);
  }

  @Get('customer-segments/:segmentId/members')
  @Permissions('crm.segmentation.list_segment_members')
  @ApiOperation({ summary: 'List segment members' })
  async getSegmentMembers(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('segmentId', ParseUUIDPipe) segmentId: string,
  ) {
    const result = await firstValueFrom(
      this.client.send<SegmentMembersListResponseDto, { tenantId: string; segmentId: string }>('crm.segmentation.segments.members', {
        tenantId,
        segmentId,
      })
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
  ) {
    const result = await firstValueFrom(
      this.client.send<CustomerBookingsResponseDto, { tenantId: string; customerId: string }>('crm.customer.bookings', { tenantId, customerId })
    );
    return handleNatsResponse(result, 'Error getting customer bookings', HttpStatus.BAD_REQUEST);
  }

  @Get('customers/:customerId/interactions')
  @Permissions('crm.customer.read_interactions')
  @ApiOperation({ summary: 'Get customer interactions' })
  async getCustomerInteractions(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('customerId', ParseUUIDPipe) customerId: string,
  ) {
    const result = await firstValueFrom(
      this.client.send<CustomerInteractionsResponseDto, { tenantId: string; customerId: string }>('crm.customer.interactions', { tenantId, customerId })
    );
    return handleNatsResponse(result, 'Error getting customer interactions', HttpStatus.BAD_REQUEST);
  }

  // === ANALYTICS ENDPOINTS ===

  @Get('customer-analytics')
  @Permissions('crm.analytics.read_customer_analytics')
  @ApiOperation({ summary: 'Get comprehensive customer analytics' })
  @ApiQuery({ name: 'startDate', required: false })
  @ApiQuery({ name: 'endDate', required: false })
  @ApiQuery({ name: 'segment', required: false })
  async getCustomerAnalytics(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('segment') segment?: string,
  ) {
    const result = await firstValueFrom(
      this.client.send<CustomerAnalyticsDto, { tenantId: string; startDate?: string; endDate?: string; segment?: string }>('crm.analytics.customer_analytics', {
        tenantId,
        startDate,
        endDate,
        segment,
      })
    );
    return handleNatsResponse(result, 'Error getting customer analytics', HttpStatus.BAD_REQUEST);
  }

  @Get('customer-analytics/export')
  @Permissions('crm.analytics.export_customer_analytics')
  @ApiOperation({ summary: 'Export customer analytics data' })
  @ApiQuery({ name: 'format', required: true, enum: ['csv', 'excel', 'pdf'] })
  @ApiQuery({ name: 'startDate', required: false })
  @ApiQuery({ name: 'endDate', required: false })
  async exportCustomerAnalytics(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('format') format: 'csv' | 'excel' | 'pdf',
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const result = await firstValueFrom(
      this.client.send<any, { tenantId: string; format: string; startDate?: string; endDate?: string }>('crm.analytics.export_customer_analytics', {
        tenantId,
        format,
        startDate,
        endDate,
      })
    );
    return handleNatsResponse(result, 'Error exporting customer analytics', HttpStatus.BAD_REQUEST);
  }

  // === LOYALTY CAMPAIGN ENDPOINTS ===

  @Get('loyalty-campaigns')
  @Permissions('crm.loyalty.list_campaigns')
  @ApiOperation({ summary: 'List loyalty campaigns' })
  @ApiQuery({ name: 'status', required: false })
  async getLoyaltyCampaigns(@Param('tenantId', ParseUUIDPipe) tenantId: string, @Query('status') status?: string) {
    const result = await firstValueFrom(
      this.client.send<LoyaltyCampaignsListResponseDto, { tenantId: string; status?: string }>('crm.loyalty.campaigns.findAll', {
        tenantId,
        status,
      })
    );
    return handleNatsResponse(result, 'Error getting loyalty campaigns', HttpStatus.BAD_REQUEST);
  }

  @Get('loyalty-campaigns/stats')
  @Permissions('crm.loyalty.read_campaign_stats')
  @ApiOperation({ summary: 'Get loyalty campaign statistics' })
  async getLoyaltyCampaignStats(@Param('tenantId', ParseUUIDPipe) tenantId: string) {
    const result = await firstValueFrom(
      this.client.send<LoyaltyCampaignStatsDto, { tenantId: string }>('crm.loyalty.campaigns.stats', { tenantId })
    );
    return handleNatsResponse(result, 'Error getting loyalty campaign statistics', HttpStatus.BAD_REQUEST);
  }

  @Post('loyalty-campaigns')
  @Permissions('crm.loyalty.create_campaign')
  @ApiOperation({ summary: 'Create loyalty campaign' })
  async createLoyaltyCampaign(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() createDto: CreateLoyaltyCampaignDto,
  ): Promise<CrmOperationResponseDto> {
    const result = await firstValueFrom(
      this.client.send<CrmOperationResponseDto, { tenantId: string } & CreateLoyaltyCampaignDto>('crm.loyalty.campaigns.create', {
        tenantId,
        ...createDto,
      })
    );
    return handleNatsResponse(result, 'Error creating loyalty campaign', HttpStatus.BAD_REQUEST);
  }

  @Patch('loyalty-campaigns/:campaignId')
  @Permissions('crm.loyalty.update_campaign')
  @ApiOperation({ summary: 'Update loyalty campaign' })
  async updateLoyaltyCampaign(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('campaignId', ParseUUIDPipe) campaignId: string,
    @Body() updateDto: UpdateLoyaltyCampaignDto,
  ): Promise<CrmOperationResponseDto> {
    const result = await firstValueFrom(
      this.client.send<CrmOperationResponseDto, { tenantId: string; campaignId: string } & UpdateLoyaltyCampaignDto>('crm.loyalty.campaigns.update', {
        tenantId,
        campaignId,
        ...updateDto,
      })
    );
    return handleNatsResponse(result, 'Error updating loyalty campaign', HttpStatus.BAD_REQUEST);
  }

  @Patch('loyalty-campaigns/:campaignId/:action')
  @Permissions('crm.loyalty.manage_campaign_status')
  @ApiOperation({ summary: 'Manage loyalty campaign status' })
  @ApiParam({ name: 'action', enum: ['start', 'pause', 'stop'] })
  async manageLoyaltyCampaignStatus(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('campaignId', ParseUUIDPipe) campaignId: string,
    @Param('action') action: 'start' | 'pause' | 'stop',
  ) {
    const result = await firstValueFrom(
      this.client.send<any, { tenantId: string; campaignId: string; action: string }>('crm.loyalty.campaigns.manage_status', {
        tenantId,
        campaignId,
        action,
      })
    );
    return handleNatsResponse(result, 'Error managing loyalty campaign status', HttpStatus.BAD_REQUEST);
  }

  @Get('loyalty-analytics')
  @Permissions('crm.loyalty.read_analytics')
  @ApiOperation({ summary: 'Get loyalty program analytics' })
  @ApiQuery({ name: 'startDate', required: false })
  @ApiQuery({ name: 'endDate', required: false })
  @ApiQuery({ name: 'programId', required: false })
  async getLoyaltyAnalytics(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('programId') programId?: string,
  ) {
    const result = await firstValueFrom(
      this.client.send<LoyaltyAnalyticsDto, { tenantId: string; startDate?: string; endDate?: string; programId?: string }>('crm.loyalty.analytics', {
        tenantId,
        startDate,
        endDate,
        programId,
      })
    );
    return handleNatsResponse(result, 'Error getting loyalty analytics', HttpStatus.BAD_REQUEST);
  }

  @Get('points-expiration')
  @Permissions('crm.loyalty.read_points_expiration')
  @ApiOperation({ summary: 'Get points expiration overview (legacy endpoint - redirects to stats)' })
  @ApiQuery({ name: 'programId', required: false })
  @ApiQuery({ name: 'daysFilter', required: false })
  async getPointsExpiration(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('programId') programId?: string,
    @Query('daysFilter') daysFilter?: string,
  ) {
    // Legacy endpoint - redirect to comprehensive stats
    const result = await firstValueFrom(
      this.client.send<PointsExpirationStatsDto, { tenantId: string }>('crm.loyalty.points_expiration.stats', { tenantId })
    );
    return handleNatsResponse(result, 'Error getting points expiration overview', HttpStatus.BAD_REQUEST);
  }

  @Get('points-expiration/stats')
  @Permissions('crm.loyalty.read_points_expiration_stats')
  @ApiOperation({ summary: 'Get points expiration statistics' })
  async getPointsExpirationStats(@Param('tenantId', ParseUUIDPipe) tenantId: string) {
    const result = await firstValueFrom(
      this.client.send<PointsExpirationStatsDto, { tenantId: string }>('crm.loyalty.points_expiration.stats', { tenantId })
    );
    return handleNatsResponse(result, 'Error getting points expiration statistics', HttpStatus.BAD_REQUEST);
  }

  @Post('points-expiration/notify')
  @Permissions('crm.loyalty.send_expiration_notifications')
  @ApiOperation({ summary: 'Send points expiration notifications' })
  async sendPointsExpirationNotifications(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() notificationDto: SendPointsExpirationNotificationDto,
  ): Promise<PointsExpirationNotificationResponseDto> {
    const result = await firstValueFrom(
      this.client.send<PointsExpirationNotificationResponseDto, { tenantId: string } & SendPointsExpirationNotificationDto>('crm.loyalty.points_expiration.notify', {
        tenantId,
        ...notificationDto,
      })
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
      this.client.send<GuestPreferencesResponseDto, { tenantId: string; hotelId?: string; email: string }>('crm.guest.preferences.find', {
        tenantId,
        hotelId,
        email,
      })
    );
    return handleNatsResponse(result, 'Guest preferences not found', HttpStatus.NOT_FOUND);
  }

  @Post('guest-preferences')
  @Permissions('crm.guest.create_preferences')
  @ApiOperation({ summary: 'Create or update guest preferences' })
  @ApiResponse({ status: 201, description: 'Guest preferences saved successfully' })
  async saveGuestPreferences(@Body() preferencesData: SaveGuestPreferencesDto): Promise<GuestPreferencesResponseDto> {
    if (!preferencesData.tenantId || !preferencesData.email) {
      throw new BadRequestException('tenantId and email are required');
    }

    const result = await firstValueFrom(
      this.client.send<GuestPreferencesResponseDto, SaveGuestPreferencesDto>('crm.guest.preferences.save', preferencesData)
    );
    return handleNatsResponse(result, 'Error saving guest preferences', HttpStatus.BAD_REQUEST);
  }
}
