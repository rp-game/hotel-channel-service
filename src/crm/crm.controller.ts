import { Controller, Inject, OnModuleInit, Get, Post, Patch, Delete, Param, Body, Query, UseGuards, HttpCode, HttpStatus, ParseUUIDPipe, BadRequestException, NotFoundException, ConflictException } from '@nestjs/common';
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

  private async sendRequest<T>(pattern: string, data: any): Promise<T> {
    try {
      const result = await firstValueFrom(this.client.send(pattern, data));
      
      // Use the standardized NATS response handler with custom error messages for specific patterns
      if (pattern === 'crm.loyalty_transaction.findAllByCustomer') {
        return handleNatsResponse(result, 'No loyalty member found for this customer. The customer is not enrolled in any loyalty program.', HttpStatus.NOT_FOUND);
      }
      
      return handleNatsResponse(result, 'Error communicating with CRM service', HttpStatus.BAD_REQUEST);
      
    } catch (error) {
      console.error(`Error sending request for pattern ${pattern}:`, JSON.stringify(error, null, 2));
      throw error;
    }
  }

  // --- Customers --- (Example, expand for all entities)
  @Post('customers')
  @Permissions('crm.customer.create')
  @ApiOperation({ summary: 'Create a new customer' })
  @ApiResponse({ status: 201, description: 'Customer created successfully.', type: CustomerResponseDto })
  async createCustomer(
    @Param('tenantId', ParseUUIDPipe) tenantId: string, 
    @Body() createCustomerDto: CreateCustomerDto
  ): Promise<CustomerResponseDto> {
    if (createCustomerDto.tenantId !== tenantId) throw new BadRequestException('Tenant ID mismatch');
    return this.sendRequest<CustomerResponseDto>('crm.customer.create', createCustomerDto);
  }

  @Get('customers/stats')
  @Permissions('crm.customer.read_stats')
  @ApiOperation({ summary: 'Get customer statistics for the tenant' })
  @ApiResponse({ status: 200, description: 'Customer statistics.', type: CustomerStatsDto })
  async getCustomerStats(@Param('tenantId', ParseUUIDPipe) tenantId: string): Promise<CustomerStatsDto> {
    return this.sendRequest<CustomerStatsDto>('crm.customer.stats', { tenantId });
  }

  @Get('loyalty-tiers')
  @Permissions('crm.loyalty_tier.list')
  @ApiOperation({ summary: 'Get all loyalty tiers for the tenant' })
  @ApiResponse({ status: 200, description: 'List of loyalty tiers.', type: LoyaltyTiersListResponseDto })
  async getLoyaltyTiers(@Param('tenantId', ParseUUIDPipe) tenantId: string): Promise<LoyaltyTiersListResponseDto> {
    return this.sendRequest<LoyaltyTiersListResponseDto>('crm.loyalty_tier.findAll', { tenantId });
  }

  @Get('customers/search')
  @Permissions('crm.customer.search')
  @ApiOperation({ summary: 'Search customers by phone or email' })
  @ApiResponse({ status: 200, description: 'Search results.', type: CustomersListResponseDto })
  async searchCustomers(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query() query: SearchCustomersQueryDto
  ): Promise<CustomersListResponseDto> {
    return this.sendRequest<CustomersListResponseDto>('crm.customer.search', { tenantId, ...query });
  }

  @Get('customers')
  @Permissions('crm.customer.list')
  @ApiOperation({ summary: 'List all customers for the tenant' })
  @ApiResponse({ status: 200, description: 'List of customers.', type: CustomersListResponseDto })
  async findAllCustomers(
    @Param('tenantId', ParseUUIDPipe) tenantId: string, 
    @Query() query: ListCustomersQueryDto
  ): Promise<CustomersListResponseDto> {
    return this.sendRequest<CustomersListResponseDto>('crm.customer.findAll', { tenantId, ...query });
  }

  @Get('customers/:customerId')
  @Permissions('crm.customer.read')
  @ApiOperation({ summary: 'Get a specific customer by ID' })
  @ApiResponse({ status: 200, description: 'Customer details.', type: CustomerResponseDto })
  async findOneCustomer(
    @Param('tenantId', ParseUUIDPipe) tenantId: string, 
    @Param('customerId', ParseUUIDPipe) customerId: string
  ): Promise<CustomerResponseDto> {
    return this.sendRequest<CustomerResponseDto>('crm.customer.findOne', { tenantId, customerId });
  }

  @Patch('customers/:customerId')
  @Permissions('crm.customer.update')
  @ApiOperation({ summary: 'Update a customer' })
  @ApiResponse({ status: 200, description: 'Customer updated successfully.', type: CustomerResponseDto })
  async updateCustomer(
    @Param('tenantId', ParseUUIDPipe) tenantId: string, 
    @Param('customerId', ParseUUIDPipe) customerId: string, 
    @Body() updateCustomerDto: UpdateCustomerDto
  ): Promise<CustomerResponseDto> {
    if (updateCustomerDto.tenantId && updateCustomerDto.tenantId !== tenantId) throw new BadRequestException('Tenant ID mismatch');
    return this.sendRequest<CustomerResponseDto>('crm.customer.update', { customerId, tenantId, updateDto: updateCustomerDto });
  }

  @Delete('customers/:customerId')
  @Permissions('crm.customer.delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a customer' })
  @ApiResponse({ status: 204, description: 'Customer deleted successfully.' })
  async removeCustomer(
    @Param('tenantId', ParseUUIDPipe) tenantId: string, 
    @Param('customerId', ParseUUIDPipe) customerId: string
  ): Promise<void> {
    return this.sendRequest<void>('crm.customer.remove', { tenantId, customerId });
  }

  // --- Interactions --- (Example, expand for all entities)
  @Post('interactions')
  @Permissions('crm.interaction.create')
  @ApiOperation({ summary: 'Create a new interaction' })
  async createInteraction(@Param('tenantId', ParseUUIDPipe) tenantId: string, @Body() createInteractionDto: CreateInteractionDto) {
    if (createInteractionDto.tenantId !== tenantId) throw new BadRequestException('Tenant ID mismatch');
    return this.sendRequest('crm.interaction.create', createInteractionDto);
  }

  @Get('interactions')
  @Permissions('crm.interaction.list')
  @ApiOperation({ summary: 'List interactions' })
  @ApiResponse({ status: 200, description: 'List of interactions.', type: InteractionsListResponseDto })
  async findAllInteractions(
    @Param('tenantId', ParseUUIDPipe) tenantId: string, 
    @Query() query: ListInteractionsQueryDto
  ): Promise<InteractionsListResponseDto> {
    return this.sendRequest<InteractionsListResponseDto>('crm.interaction.findAll', { tenantId, ...query });
  }
  
  @Get('interactions/:interactionId')
  @Permissions('crm.interaction.read')
  @ApiOperation({ summary: 'Get an interaction by ID' })
  async findOneInteraction(@Param('tenantId', ParseUUIDPipe) tenantId: string, @Param('interactionId', ParseUUIDPipe) interactionId: string) {
    return this.sendRequest('crm.interaction.findOne', { tenantId, interactionId });
  }

  @Patch('interactions/:interactionId')
  @Permissions('crm.interaction.update')
  @ApiOperation({ summary: 'Update an interaction' })
  async updateInteraction(
    @Param('tenantId', ParseUUIDPipe) tenantId: string, 
    @Param('interactionId', ParseUUIDPipe) interactionId: string, 
    @Body() updateInteractionDto: UpdateInteractionDto
  ) {
    if (updateInteractionDto.tenantId && updateInteractionDto.tenantId !== tenantId) throw new BadRequestException('Tenant ID mismatch');
    return this.sendRequest('crm.interaction.update', { interactionId, tenantId, updateDto: updateInteractionDto });
  }

  @Delete('interactions/:interactionId')
  @Permissions('crm.interaction.delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an interaction' })
  async removeInteraction(@Param('tenantId', ParseUUIDPipe) tenantId: string, @Param('interactionId', ParseUUIDPipe) interactionId: string) {
    return this.sendRequest('crm.interaction.remove', { tenantId, interactionId });
  }

  // --- Loyalty Programs ---
  @Post('loyalty-programs')
  @Permissions('crm.loyalty_program.create')
  @ApiOperation({ summary: 'Create a loyalty program' })
  async createLoyaltyProgram(@Param('tenantId', ParseUUIDPipe) tenantId: string, @Body() createDto: CreateLoyaltyProgramDto) {
    if (createDto.tenantId !== tenantId) throw new BadRequestException('Tenant ID mismatch');
    return this.sendRequest('crm.loyalty_program.create', createDto);
  }

  @Get('loyalty-programs/stats')
  @Permissions('crm.loyalty_program.read_stats')
  @ApiOperation({ summary: 'Get loyalty programs statistics for the tenant' })
  @ApiResponse({ status: 200, description: 'Loyalty programs statistics.' })
  async getLoyaltyProgramsStats(@Param('tenantId', ParseUUIDPipe) tenantId: string) {
    return this.sendRequest('crm.loyalty_program.stats', { tenantId });
  }

  @Get('loyalty-programs')
  @Permissions('crm.loyalty_program.list')
  @ApiOperation({ summary: 'List loyalty programs' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number for pagination' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of items per page' })
  async findAllLoyaltyPrograms(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number
  ) {
    return this.sendRequest('crm.loyalty_program.findAll', { tenantId, page, limit });
  }

  @Get('loyalty-programs/:programId')
  @Permissions('crm.loyalty_program.read')
  @ApiOperation({ summary: 'Get a loyalty program by ID' })
  async findOneLoyaltyProgram(@Param('tenantId', ParseUUIDPipe) tenantId: string, @Param('programId', ParseUUIDPipe) programId: string) {
    return this.sendRequest('crm.loyalty_program.findOne', { tenantId, programId });
  }

  @Patch('loyalty-programs/:programId')
  @Permissions('crm.loyalty_program.update')
  @ApiOperation({ summary: 'Update a loyalty program' })
  async updateLoyaltyProgram(
    @Param('tenantId', ParseUUIDPipe) tenantId: string, 
    @Param('programId', ParseUUIDPipe) programId: string, 
    @Body() updateDto: UpdateLoyaltyProgramDto
  ) {
    if (updateDto.tenantId && updateDto.tenantId !== tenantId) throw new BadRequestException('Tenant ID mismatch');
    return this.sendRequest('crm.loyalty_program.update', { programId, tenantId, updateDto: updateDto });
  }

  @Delete('loyalty-programs/:programId')
  @Permissions('crm.loyalty_program.delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a loyalty program' })
  async removeLoyaltyProgram(@Param('tenantId', ParseUUIDPipe) tenantId: string, @Param('programId', ParseUUIDPipe) programId: string) {
    return this.sendRequest('crm.loyalty_program.remove', { tenantId, programId });
  }

  // --- Loyalty Tiers (nested under programs) ---
  @Post('loyalty-programs/:programId/tiers')
  @Permissions('crm.loyalty_tier.create') // or crm.loyalty_program.update_tiers
  @ApiOperation({ summary: 'Add a tier to a loyalty program' })
  async addLoyaltyTier(
    @Param('tenantId', ParseUUIDPipe) tenantId: string, 
    @Param('programId', ParseUUIDPipe) programId: string, 
    @Body() createDto: CreateLoyaltyTierDto
  ) {
    return this.sendRequest('crm.loyalty_program.tier.add', { programId, tenantId, createTierDto: createDto });
  }

  @Patch('loyalty-programs/:programId/tiers/:tierId')
  @Permissions('crm.loyalty_tier.update') // or crm.loyalty_program.update_tiers
  @ApiOperation({ summary: 'Update a tier in a loyalty program' })
  async updateLoyaltyTier(
    @Param('tenantId', ParseUUIDPipe) tenantId: string, 
    @Param('programId', ParseUUIDPipe) programId: string, 
    @Param('tierId', ParseUUIDPipe) tierId: string, 
    @Body() updateDto: UpdateLoyaltyTierDto
  ) {
    return this.sendRequest('crm.loyalty_program.tier.update', { programId, tierId, tenantId, updateTierDto: updateDto });
  }

  @Delete('loyalty-programs/:programId/tiers/:tierId')
  @Permissions('crm.loyalty_tier.delete') // or crm.loyalty_program.update_tiers
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove a tier from a loyalty program' })
  async removeLoyaltyTier(
    @Param('tenantId', ParseUUIDPipe) tenantId: string, 
    @Param('programId', ParseUUIDPipe) programId: string, 
    @Param('tierId', ParseUUIDPipe) tierId: string
  ) {
    return this.sendRequest('crm.loyalty_program.tier.remove', { tenantId, programId, tierId });
  }
  
  // --- Loyalty Members ---
  @Post('loyalty-members')
  @Permissions('crm.loyalty_member.create')
  @ApiOperation({ summary: 'Enroll a customer into a loyalty program' })
  @ApiBody({ type: CreateLoyaltyMemberDto })
  @ApiResponse({ status: 201, description: 'Loyalty member enrolled successfully.' })
  async enrollLoyaltyMember( // Renamed from createLoyaltyMember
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

    return this.sendRequest('crm.loyalty_member.enroll', createLoyaltyMemberDto); // Correct NATS pattern
  }

  @Get('loyalty-members/stats')
  @Permissions('crm.loyalty_member.read_stats')
  @ApiOperation({ summary: 'Get loyalty members statistics for the tenant' })
  @ApiResponse({ status: 200, description: 'Loyalty members statistics.' })
  async getLoyaltyMembersStats(@Param('tenantId', ParseUUIDPipe) tenantId: string) {
    return this.sendRequest('crm.loyalty_member.stats', { tenantId });
  }

  @Get('loyalty-members')
  @Permissions('crm.loyalty_member.list_all_for_tenant') // Updated permission
  @ApiOperation({ summary: 'List all loyalty members for the tenant' }) // Updated summary
  @ApiQuery({ name: 'programId', required: false, description: 'Filter by loyalty program ID', type: String })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number for pagination' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of items per page' })
  @ApiResponse({ status: 200, description: 'List of loyalty members.' })
  async findAllLoyaltyMembersForTenant( // Renamed from findAllLoyaltyMembers
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query() query: ListLoyaltyMembersQueryDto
  ): Promise<LoyaltyMembersListResponseDto> {
    return this.sendRequest<LoyaltyMembersListResponseDto>('crm.loyalty_member.findAllByTenant', { tenantId, ...query }); // Correct NATS pattern and payload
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
    return this.sendRequest('crm.loyalty_member.findOneById', { tenantId, memberId }); // Correct NATS pattern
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
    return this.sendRequest('crm.loyalty_member.findByMembershipId', { tenantId, membershipId });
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
    return this.sendRequest('crm.loyalty_member.findAllByCustomer', { tenantId, customerId, programId, page, limit });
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
    return this.sendRequest('crm.loyalty_member.updateDetails', { memberId, tenantId, updateDto: updateLoyaltyMemberDto }); // Correct NATS pattern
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
    return this.sendRequest('crm.loyalty_member.removeMember', { tenantId, memberId }); // Correct NATS pattern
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
    return this.sendRequest('crm.loyalty_transaction.create', createDto);
  }

  @Get('loyalty-transactions')
  @Permissions('crm.loyalty_transaction.list_all_for_tenant') // More specific permission
  @ApiOperation({ summary: 'List all loyalty transactions for the tenant' })
  @ApiQuery({ name: 'type', required: false, description: 'Filter by transaction type (e.g., EARN_POINTS, REDEEM_POINTS)', type: String }) // Assuming type is string here, adjust if enum object used
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number for pagination' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of items per page' })
  @ApiResponse({ status: 200, description: 'List of loyalty transactions for the tenant.' })
  async findAllLoyaltyTransactionsForTenant(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query() query: ListLoyaltyTransactionsQueryDto
  ): Promise<LoyaltyTransactionsListResponseDto> {
    return this.sendRequest<LoyaltyTransactionsListResponseDto>('crm.loyalty_transaction.findAllByTenant', { tenantId, ...query });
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
    return this.sendRequest('crm.loyalty_transaction.findOneById', { tenantId, transactionId });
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
    return this.sendRequest('crm.loyalty_transaction.findAllByCustomer', { tenantId, customerId, page, limit });
  }

  // === MARKETING ENDPOINTS ===
  
  // Email Marketing
  @Get('marketing/stats')
  @Permissions('crm.marketing.read_stats')
  @ApiOperation({ summary: 'Get marketing statistics' })
  async getMarketingStats(@Param('tenantId', ParseUUIDPipe) tenantId: string) {
    return this.sendRequest('crm.marketing.stats', { tenantId });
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
    return this.sendRequest('crm.email_marketing.campaigns.findAll', { 
      tenantId, status, createdFrom, createdTo 
    });
  }

  @Post('marketing/email-campaigns')
  @Permissions('crm.marketing.create_email_campaign')
  @ApiOperation({ summary: 'Create email campaign' })
  async createEmailCampaign(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() createDto: CreateEmailCampaignDto
  ): Promise<CrmOperationResponseDto> {
    return this.sendRequest<CrmOperationResponseDto>('crm.email_marketing.campaigns.create', { 
      tenantId, ...createDto 
    });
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
    return this.sendRequest('crm.sms_marketing.campaigns.findAll', { 
      tenantId, status, createdFrom, createdTo 
    });
  }

  @Post('marketing/sms-campaigns')
  @Permissions('crm.marketing.create_sms_campaign')
  @ApiOperation({ summary: 'Create SMS campaign' })
  async createSmsCampaign(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() createDto: CreateSMSCampaignDto
  ): Promise<CrmOperationResponseDto> {
    return this.sendRequest<CrmOperationResponseDto>('crm.sms_marketing.campaigns.create', { 
      tenantId, ...createDto 
    });
  }

  // Marketing Automation
  @Get('marketing/automation-rules')
  @Permissions('crm.marketing.list_automation_rules')
  @ApiOperation({ summary: 'List automation rules' })
  async getAutomationRules(@Param('tenantId', ParseUUIDPipe) tenantId: string) {
    return this.sendRequest('crm.marketing.automation.findAll', { tenantId });
  }

  @Post('marketing/automation-rules')
  @Permissions('crm.marketing.create_automation_rule')
  @ApiOperation({ summary: 'Create automation rule' })
  async createAutomationRule(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() createDto: CreateAutomationRuleDto
  ): Promise<CrmOperationResponseDto> {
    return this.sendRequest<CrmOperationResponseDto>('crm.marketing.automation.create', { 
      tenantId, ...createDto 
    });
  }

  // === FEEDBACK ENDPOINTS ===
  
  @Get('feedback/stats')
  @Permissions('crm.feedback.read_stats')
  @ApiOperation({ summary: 'Get feedback statistics' })
  async getFeedbackStats(@Param('tenantId', ParseUUIDPipe) tenantId: string) {
    return this.sendRequest('crm.feedback.stats', { tenantId });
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
    return this.sendRequest('crm.feedback.findAll', { 
      tenantId, status, category, priority, createdFrom, createdTo 
    });
  }

  @Patch('feedback/:feedbackId/respond')
  @Permissions('crm.feedback.respond')
  @ApiOperation({ summary: 'Respond to feedback' })
  async respondToFeedback(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('feedbackId', ParseUUIDPipe) feedbackId: string,
    @Body() responseDto: RespondToFeedbackDto
  ): Promise<CrmOperationResponseDto> {
    return this.sendRequest<CrmOperationResponseDto>('crm.feedback.respond', { 
      tenantId, feedbackId, ...responseDto 
    });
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
    return this.sendRequest('crm.feedback.nps.findAll', { 
      tenantId, createdFrom, createdTo 
    });
  }

  // === SEGMENTATION ENDPOINTS ===
  
  @Get('customer-segments/stats')
  @Permissions('crm.segmentation.read_stats')
  @ApiOperation({ summary: 'Get segmentation statistics' })
  async getSegmentationStats(@Param('tenantId', ParseUUIDPipe) tenantId: string) {
    return this.sendRequest('crm.segmentation.stats', { tenantId });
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
    return this.sendRequest('crm.segmentation.segments.findAll', { 
      tenantId, type, status 
    });
  }

  @Post('customer-segments')
  @Permissions('crm.segmentation.create_segment')
  @ApiOperation({ summary: 'Create customer segment' })
  async createCustomerSegment(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() createDto: CreateCustomerSegmentDto
  ): Promise<CrmOperationResponseDto> {
    return this.sendRequest<CrmOperationResponseDto>('crm.segmentation.segments.create', { 
      tenantId, ...createDto 
    });
  }

  @Patch('customer-segments/:segmentId')
  @Permissions('crm.segmentation.update_segment')
  @ApiOperation({ summary: 'Update customer segment' })
  async updateCustomerSegment(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('segmentId', ParseUUIDPipe) segmentId: string,
    @Body() updateDto: UpdateCustomerSegmentDto
  ): Promise<CrmOperationResponseDto> {
    return this.sendRequest<CrmOperationResponseDto>('crm.segmentation.segments.update', { 
      tenantId, segmentId, ...updateDto 
    });
  }

  @Post('customer-segments/:segmentId/recalculate')
  @Permissions('crm.segmentation.recalculate_segment')
  @ApiOperation({ summary: 'Recalculate customer segment' })
  async recalculateSegment(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('segmentId', ParseUUIDPipe) segmentId: string,
  ) {
    return this.sendRequest('crm.segmentation.segments.recalculate', { 
      tenantId, segmentId 
    });
  }

  @Get('customer-segments/:segmentId/members')
  @Permissions('crm.segmentation.list_segment_members')
  @ApiOperation({ summary: 'List segment members' })
  async getSegmentMembers(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('segmentId', ParseUUIDPipe) segmentId: string,
  ) {
    return this.sendRequest('crm.segmentation.segments.members', { 
      tenantId, segmentId 
    });
  }

  // === ADDITIONAL CUSTOMER ENDPOINTS ===
  
  @Get('customers/:customerId/bookings')
  @Permissions('crm.customer.read_bookings')
  @ApiOperation({ summary: 'Get customer bookings' })
  async getCustomerBookings(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('customerId', ParseUUIDPipe) customerId: string,
  ) {
    return this.sendRequest('crm.customer.bookings', { tenantId, customerId });
  }

  @Get('customers/:customerId/interactions')
  @Permissions('crm.customer.read_interactions')
  @ApiOperation({ summary: 'Get customer interactions' })
  async getCustomerInteractions(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('customerId', ParseUUIDPipe) customerId: string,
  ) {
    return this.sendRequest('crm.customer.interactions', { tenantId, customerId });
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
    return this.sendRequest('crm.analytics.customer_analytics', { 
      tenantId, startDate, endDate, segment 
    });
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
    return this.sendRequest('crm.analytics.export_customer_analytics', { 
      tenantId, format, startDate, endDate 
    });
  }

  // === LOYALTY CAMPAIGN ENDPOINTS ===

  @Get('loyalty-campaigns')
  @Permissions('crm.loyalty.list_campaigns')
  @ApiOperation({ summary: 'List loyalty campaigns' })
  @ApiQuery({ name: 'status', required: false })
  async getLoyaltyCampaigns(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('status') status?: string,
  ) {
    return this.sendRequest('crm.loyalty.campaigns.findAll', { 
      tenantId, status 
    });
  }

  @Get('loyalty-campaigns/stats')
  @Permissions('crm.loyalty.read_campaign_stats')
  @ApiOperation({ summary: 'Get loyalty campaign statistics' })
  async getLoyaltyCampaignStats(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
  ) {
    return this.sendRequest('crm.loyalty.campaigns.stats', { tenantId });
  }

  @Post('loyalty-campaigns')
  @Permissions('crm.loyalty.create_campaign')
  @ApiOperation({ summary: 'Create loyalty campaign' })
  async createLoyaltyCampaign(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() createDto: CreateLoyaltyCampaignDto
  ): Promise<CrmOperationResponseDto> {
    return this.sendRequest<CrmOperationResponseDto>('crm.loyalty.campaigns.create', { 
      tenantId, ...createDto 
    });
  }

  @Patch('loyalty-campaigns/:campaignId')
  @Permissions('crm.loyalty.update_campaign')
  @ApiOperation({ summary: 'Update loyalty campaign' })
  async updateLoyaltyCampaign(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('campaignId', ParseUUIDPipe) campaignId: string,
    @Body() updateDto: UpdateLoyaltyCampaignDto
  ): Promise<CrmOperationResponseDto> {
    return this.sendRequest<CrmOperationResponseDto>('crm.loyalty.campaigns.update', { 
      tenantId, campaignId, ...updateDto 
    });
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
    return this.sendRequest('crm.loyalty.campaigns.manage_status', { 
      tenantId, campaignId, action 
    });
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
    return this.sendRequest('crm.loyalty.analytics', { 
      tenantId, startDate, endDate, programId 
    });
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
    return this.sendRequest('crm.loyalty.points_expiration.stats', { 
      tenantId 
    });
  }

  @Get('points-expiration/stats')
  @Permissions('crm.loyalty.read_points_expiration_stats')
  @ApiOperation({ summary: 'Get points expiration statistics' })
  async getPointsExpirationStats(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
  ) {
    return this.sendRequest('crm.loyalty.points_expiration.stats', { tenantId });
  }

  @Post('points-expiration/notify')
  @Permissions('crm.loyalty.send_expiration_notifications')
  @ApiOperation({ summary: 'Send points expiration notifications' })
  async sendPointsExpirationNotifications(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() notificationDto: SendPointsExpirationNotificationDto
  ): Promise<PointsExpirationNotificationResponseDto> {
    return this.sendRequest<PointsExpirationNotificationResponseDto>('crm.loyalty.points_expiration.notify', { 
      tenantId, ...notificationDto 
    });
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

  private async sendRequest(pattern: string, data: any) {
    try {
      const result = await firstValueFrom(this.client.send(pattern, data));
      return handleNatsResponse(result, 'Error communicating with CRM service', HttpStatus.BAD_REQUEST);
    } catch (error) {
      console.error(`Error sending request for pattern ${pattern}:`, error);
      throw error;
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

    return this.sendRequest('crm.guest.preferences.find', { 
      tenantId, 
      hotelId, 
      email 
    });
  }

  @Post('guest-preferences')
  @Permissions('crm.guest.create_preferences')
  @ApiOperation({ summary: 'Create or update guest preferences' })
  @ApiResponse({ status: 201, description: 'Guest preferences saved successfully' })
  async saveGuestPreferences(@Body() preferencesData: SaveGuestPreferencesDto): Promise<GuestPreferencesResponseDto> {
    if (!preferencesData.tenantId || !preferencesData.email) {
      throw new BadRequestException('tenantId and email are required');
    }

    return this.sendRequest('crm.guest.preferences.save', preferencesData);
  }
}

