import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiParam, ApiBody, ApiBearerAuth } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource } from '../casbin/interfaces/casbin.constants';
import { CasbinAction } from '../casbin/interfaces/casbin.constants';
import { Public } from '../auth/decorators/public.decorator';
import { parseOptionalId } from '../common/utils/parse-optional-id.util';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { firstValueFrom } from 'rxjs';

// ============================================================================
// IMPORT FROM CONTRACTS - Single Source of Truth
// ============================================================================
import {
  CreateUserDto,
  UpdateUserDto,
  UserDto,
  UserListResponseDto,
  CreateUserResponseDto,
  UpdateUserResponseDto,
  DeleteUserResponseDto,
  UserStatsResponseDto,
  // Staff DTOs - migrated to contracts 2026-02-13
  CreateStaffDto,
  UpdateStaffStatusDto,
  StaffDto,
  StaffListResponseDto,
  CreateStaffResponseDto,
  StaffResponseDto
} from '@hotel/contracts/user/rest';

@ApiTags('users')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  /**
   * @endpoint GET /users/staff
   * @summary Get staff members
   *
   * @swagger_request Query params: hotelId?, roles? (comma-separated), status?, page?, limit?
   * @swagger_response StaffListResponseDto (200)
   *
   * @function_input hotelId?: string, roles?: string, status?: string, page?: number, limit?: number (from @Query)
   * @function_output Promise<NatsResponse<{ data: UserDto[], total, page, limit }>>
   *
   * @nats_pattern user.staff.findAll
   * @nats_request { hotelId, roles: string[], staffStatus, page: 1, limit: 10 }
   * @nats_response NatsResponse<{ data: UserDto[], total, page, limit }>
   *
   * @contract_match PARTIAL
   * @mismatch_details Field transformations: roles string → split(',') array, status → staffStatus; defaults: page=1, limit=10
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Uses handleNatsResponse for error handling; Observable pattern with firstValueFrom
   */
  @Get('staff')
  @ApiOperation({ summary: 'Get staff members' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Filter staff by hotel ID' })
  @ApiQuery({ name: 'roles', required: false, description: 'Filter staff by roles (comma-separated)' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter staff by status' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number for pagination' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of items per page' })
  @Resource(CasbinResource.USER)
  @Action(CasbinAction.LIST)
  @ApiResponse({ status: 200, description: 'Return staff members', type: StaffListResponseDto })
  async getStaff(
    @Query('hotelId') hotelId?: string,
    @Query('roles') roles?: string,
    @Query('status') status?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number
  ) {
    const response = await firstValueFrom(this.usersService.getStaff({ hotelId: parseOptionalId(hotelId), roles, status, page, limit }));
    return handleNatsResponse(response, 'Failed to get staff', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /users
   * @summary Get all users
   *
   * @swagger_request Query params: tenantId?, page?, limit?
   * @swagger_response UserListResponseDto (200)
   *
   * @function_input tenantId?: string, page?: number, limit?: number (from @Query)
   * @function_output Promise<NatsResponse<{ data: any[], total, page, limit }>>
   *
   * @nats_pattern user.findAll
   * @nats_request { tenantId?, page?, limit? }
   * @nats_response NatsResponse<{ data: any[], total, page, limit }>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Uses handleNatsResponse; Observable pattern with firstValueFrom
   */
  @Get()
  @ApiOperation({ summary: 'Get all users' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Filter users by tenant ID' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number for pagination' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of items per page' })
  @Resource(CasbinResource.USER)
  @Action(CasbinAction.LIST)
  @ApiResponse({ status: 200, description: 'Return all users', type: UserListResponseDto })
  async findAll(
    @Query('tenantId') tenantId?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number
  ) {
    const response = await firstValueFrom(this.usersService.findAll({ tenantId, page, limit }));
    return handleNatsResponse(response, 'Failed to get users', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /users/:id
   * @summary Get a user by ID
   *
   * @swagger_request Path param: id
   * @swagger_response GetUserResponseDto (200, 404)
   *
   * @function_input id: string (from @Param)
   * @function_output Promise<NatsResponse<{ user: any }>>
   *
   * @nats_pattern user.findOne
   * @nats_request { id }
   * @nats_response NatsResponse<{ user: any }>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Retrieves single user by ID; returns 404 if not found; uses handleNatsResponse; Observable pattern with firstValueFrom
   */
  @Get(':id')
  @ApiOperation({ summary: 'Get a user by ID' })
  @ApiParam({ name: 'id', description: 'User ID' })
  @Resource(CasbinResource.USER)
  @Action(CasbinAction.READ)
  @ApiResponse({ status: 200, description: 'Return the user' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async findOne(@Param('id') id: string) {
    const response = await firstValueFrom(this.usersService.findOne(id));
    return handleNatsResponse(response, 'Failed to get user', HttpStatus.NOT_FOUND);
  }

  /**
   * @endpoint POST /users
   * @summary Create a new user
   *
   * @swagger_request CreateUserDto
   * @swagger_response CreateUserResponseDto (201)
   *
   * @function_input createUserDto: CreateUserDto (from @Body)
   * @function_output Promise<NatsResponse<{ user: any }>>
   *
   * @nats_pattern user.create
   * @nats_request CreateUserDto
   * @nats_response NatsResponse<{ user: any }>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Creates new user with validation; uses handleNatsResponse; Observable pattern with firstValueFrom
   */
  @Post()
  @ApiOperation({ summary: 'Create a new user' })
  @Resource(CasbinResource.USER)
  @Action(CasbinAction.CREATE)
  @ApiResponse({ status: 201, description: 'User created successfully', type: CreateUserResponseDto })
  async create(@Body() createUserDto: CreateUserDto) {
    const response = await firstValueFrom(this.usersService.create(createUserDto));
    return handleNatsResponse(response, 'Failed to create user', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint PATCH /users/:id
   * @summary Update a user
   *
   * @swagger_request Path param: id; Body: UpdateUserDto
   * @swagger_response UpdateUserResponseDto (200, 404)
   *
   * @function_input id: string (from @Param), updateUserDto: UpdateUserDto (from @Body)
   * @function_output Promise<{ statusCode: 200 | 500, data?: NatsResponse<{ user: any }>, error?: string }>
   *
   * @nats_pattern user.update
   * @nats_request { id, updateUserDto }
   * @nats_response NatsResponse<{ user: any }>
   *
   * @contract_match PARTIAL
   * @mismatch_details Service wraps response in { statusCode, data/error } instead of using handleNatsResponse; different error handling pattern
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes NATS payload structure: { id, updateUserDto } (not spread); service has try-catch wrapper
   */
  @Patch(':id')
  @ApiOperation({ summary: 'Update a user' })
  @ApiParam({ name: 'id', description: 'User ID' })
  @Resource(CasbinResource.USER)
  @Action(CasbinAction.UPDATE)
  @ApiResponse({ status: 200, description: 'User updated successfully', type: UpdateUserResponseDto })
  @ApiResponse({ status: 404, description: 'User not found' })
  async update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto) {
    return this.usersService.update(id, updateUserDto);
  }

  /**
   * @endpoint DELETE /users/:id
   * @summary Delete a user
   *
   * @swagger_request Path param: id
   * @swagger_response DeleteUserResponseDto (200, 404)
   *
   * @function_input id: string (from @Param)
   * @function_output Promise<{ statusCode: 200 | 500, data?: NatsResponse<{ success: boolean, message: string }>, error?: string }>
   *
   * @nats_pattern user.remove
   * @nats_request { id }
   * @nats_response NatsResponse<{ success: boolean, message: string }>
   *
   * @contract_match PARTIAL
   * @mismatch_details Service wraps response in { statusCode, data/error } instead of using handleNatsResponse; different error handling pattern
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Service has try-catch wrapper; direct return without handleNatsResponse
   */
  @Delete(':id')
  @ApiOperation({ summary: 'Delete a user' })
  @ApiParam({ name: 'id', description: 'User ID' })
  @Resource(CasbinResource.USER)
  @Action(CasbinAction.DELETE)
  @ApiResponse({ status: 200, description: 'User deleted successfully', type: DeleteUserResponseDto })
  @ApiResponse({ status: 404, description: 'User not found' })
  async remove(@Param('id') id: string) {
    return this.usersService.remove(id);
  }

  // User statistics
  /**
   * @endpoint GET /users/stats/overview
   * @summary Get user statistics
   *
   * @swagger_request Query params: tenantId?, hotelId?
   * @swagger_response User statistics data (200)
   *
   * @function_input tenantId?: string, hotelId?: string (from @Query)
   * @function_output Promise<{ statusCode: 200 | 500, data?: NatsResponse<{ totalUsers, activeUsers, staffCount }>, error?: string }>
   *
   * @nats_pattern user.stats
   * @nats_request { tenantId?, hotelId? }
   * @nats_response NatsResponse<{ totalUsers: number, activeUsers: number, staffCount: number }>
   *
   * @contract_match PARTIAL
   * @mismatch_details Service wraps response in { statusCode, data/error }; direct return without handleNatsResponse
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Returns aggregated user statistics; service has try-catch wrapper
   */
  @Get('stats/overview')
  @ApiOperation({ summary: 'Get user statistics' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Filter by tenant ID' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Filter by hotel ID' })
  @Resource(CasbinResource.USER)
  @Action(CasbinAction.READ)
  @ApiResponse({ status: 200, description: 'Return user statistics', type: UserStatsResponseDto })
  async getUserStats(
    @Query('tenantId') tenantId?: string,
    @Query('hotelId') hotelId?: string
  ) {
    return this.usersService.getUserStats({ tenantId, hotelId });
  }

  // Search users
  /**
   * @endpoint GET /users/search/:query
   * @summary Search users
   *
   * @swagger_request Path param: query; Query params: tenantId?, role?, limit?
   * @swagger_response UserListResponseDto (200)
   *
   * @function_input query: string (from @Param), tenantId?: string, role?: string, limit?: number (from @Query)
   * @function_output Promise<{ statusCode: 200 | 500, data?: NatsResponse<{ users: any[], total: number }>, error?: string }>
   *
   * @nats_pattern user.search
   * @nats_request { query, tenantId?, role?, limit? }
   * @nats_response NatsResponse<{ users: any[], total: number }>
   *
   * @contract_match PARTIAL
   * @mismatch_details Service wraps response in { statusCode, data/error }; direct return without handleNatsResponse
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Searches users by query string; service has try-catch wrapper
   */
  @Get('search/:query')
  @ApiOperation({ summary: 'Search users' })
  @ApiParam({ name: 'query', description: 'Search query' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Filter by tenant ID' })
  @ApiQuery({ name: 'role', required: false, description: 'Filter by role' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Limit results' })
  @Resource(CasbinResource.USER)
  @Action(CasbinAction.READ)
  @ApiResponse({ status: 200, description: 'Return search results' })
  async searchUsers(
    @Param('query') query: string,
    @Query('tenantId') tenantId?: string,
    @Query('role') role?: string,
    @Query('limit') limit?: number
  ) {
    return this.usersService.searchUsers({ query, tenantId, role, limit });
  }

  // Role management
  /**
   * @endpoint PATCH /users/:id/roles
   * @summary Assign roles to user
   *
   * @swagger_request Path param: id; Body: { roles: string[] }
   * @swagger_response UpdateUserResponseDto (200)
   *
   * @function_input userId: string (from @Param), body: { roles: string[] } (from @Body)
   * @function_output Promise<{ statusCode: 200 | 500, data?: NatsResponse<{ user: any, assignedRoles: string[] }>, error?: string }>
   *
   * @nats_pattern user.roles.assign
   * @nats_request { userId, roles }
   * @nats_response NatsResponse<{ user: any, assignedRoles: string[] }>
   *
   * @contract_match PARTIAL
   * @mismatch_details NATS pattern was documented as 'user.assignRoles' but actual is 'user.roles.assign'; service wraps response in { statusCode, data/error }
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Assigns array of roles to user; service has try-catch wrapper
   */
  @Patch(':id/roles')
  @ApiOperation({ summary: 'Assign roles to user' })
  @ApiParam({ name: 'id', description: 'User ID' })
  @Resource(CasbinResource.USER)
  @Action(CasbinAction.UPDATE)
  @ApiResponse({ status: 200, description: 'Roles assigned successfully', type: UpdateUserResponseDto })
  async assignRoles(
    @Param('id') userId: string,
    @Body() body: { roles: string[] }
  ) {
    return this.usersService.assignRoles({ userId, roles: body.roles });
  }

  // Activation/Deactivation
  /**
   * @endpoint PATCH /users/:id/activate
   * @summary Activate a user
   *
   * @swagger_request Path param: id
   * @swagger_response UpdateUserResponseDto (200)
   *
   * @function_input id: string (from @Param)
   * @function_output Promise<{ statusCode: 200 | 500, data?: NatsResponse<{ user: any, message: string }>, error?: string }>
   *
   * @nats_pattern user.activate
   * @nats_request { id }
   * @nats_response NatsResponse<{ user: any, message: string }>
   *
   * @contract_match PARTIAL
   * @mismatch_details Service wraps response in { statusCode, data/error }; direct return without handleNatsResponse
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Sets user status to active; service has try-catch wrapper
   */
  @Patch(':id/activate')
  @ApiOperation({ summary: 'Activate a user' })
  @ApiParam({ name: 'id', description: 'User ID' })
  @Resource(CasbinResource.USER)
  @Action(CasbinAction.UPDATE)
  @ApiResponse({ status: 200, description: 'User activated successfully', type: UpdateUserResponseDto })
  async activateUser(@Param('id') id: string) {
    return this.usersService.activateUser({ id });
  }

  /**
   * @endpoint PATCH /users/:id/deactivate
   * @summary Deactivate a user
   *
   * @swagger_request Path param: id
   * @swagger_response UpdateUserResponseDto (200)
   *
   * @function_input id: string (from @Param)
   * @function_output Promise<{ statusCode: 200 | 500, data?: NatsResponse<{ user: any, message: string }>, error?: string }>
   *
   * @nats_pattern user.deactivate
   * @nats_request { id }
   * @nats_response NatsResponse<{ user: any, message: string }>
   *
   * @contract_match PARTIAL
   * @mismatch_details Service wraps response in { statusCode, data/error }; direct return without handleNatsResponse
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Sets user status to inactive; service has try-catch wrapper
   */
  @Patch(':id/deactivate')
  @ApiOperation({ summary: 'Deactivate a user' })
  @ApiParam({ name: 'id', description: 'User ID' })
  @Resource(CasbinResource.USER)
  @Action(CasbinAction.UPDATE)
  @ApiResponse({ status: 200, description: 'User deactivated successfully', type: UpdateUserResponseDto })
  async deactivateUser(@Param('id') id: string) {
    return this.usersService.deactivateUser({ id });
  }

  // Staff specific endpoints
  /**
   * @endpoint POST /users/staff
   * @summary Create a new staff member
   *
   * @swagger_request CreateUserStaffDto
   * @swagger_response CreateStaffResponseDto (201)
   *
   * @function_input createStaffDto: CreateUserStaffDto (from @Body)
   * @function_output Promise<{ statusCode: 201 | 500, data?: NatsResponse<{ staff: any, message: string }>, error?: string }>
   *
   * @nats_pattern user.staff.create
   * @nats_request CreateUserStaffDto
   * @nats_response NatsResponse<{ staff: any, message: string }>
   *
   * @contract_match PARTIAL
   * @mismatch_details NATS pattern was documented as 'user.createStaff' but actual is 'user.staff.create'; service wraps response in { statusCode, data/error }
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Creates new staff member; service has try-catch wrapper with statusCode 201 on success
   */
  @Post('staff')
  @ApiOperation({ summary: 'Create a new staff member' })
  @ApiBody({ type: CreateStaffDto })
  @Resource(CasbinResource.STAFF)
  @Action(CasbinAction.CREATE)
  @ApiResponse({ status: 201, description: 'Staff member created successfully', type: CreateStaffResponseDto })
  async createStaff(@Body() createStaffDto: CreateStaffDto) {
    return this.usersService.createStaff(createStaffDto);
  }

  /**
   * @endpoint GET /users/staff/:id
   * @summary Get a staff member by ID
   *
   * @swagger_request Path param: id
   * @swagger_response StaffResponseDto (200)
   *
   * @function_input id: string (from @Param)
   * @function_output Promise<{ statusCode: 200 | 500, data?: NatsResponse<{ staff: any }>, error?: string }>
   *
   * @nats_pattern user.staff.findOne
   * @nats_request { staffId }
   * @nats_response NatsResponse<{ staff: any }>
   *
   * @contract_match PARTIAL
   * @mismatch_details NATS pattern was documented as 'user.findStaffById' but actual is 'user.staff.findOne'; field transformation: { id } → { staffId }; service wraps response
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Transforms id to staffId for NATS request; service has try-catch wrapper
   */
  @Get('staff/:id')
  @ApiOperation({ summary: 'Get a staff member by ID' })
  @ApiParam({ name: 'id', description: 'Staff ID' })
  @Resource(CasbinResource.STAFF)
  @Action(CasbinAction.READ)
  @ApiResponse({ status: 200, description: 'Return the staff member' })
  async findStaffById(@Param('id') id: string) {
    return this.usersService.findStaffById({ id });
  }

  /**
   * @endpoint PATCH /users/staff/:id/status
   * @summary Update staff status
   *
   * @swagger_request Path param: id; Body: { status: string }
   * @swagger_response StaffResponseDto (200)
   *
   * @function_input id: string (from @Param), body: { status: string } (from @Body)
   * @function_output Promise<{ statusCode: 200 | 500, data?: NatsResponse<{ staff: any, message: string }>, error?: string }>
   *
   * @nats_pattern user.staff.updateStatus
   * @nats_request { id, status }
   * @nats_response NatsResponse<{ staff: any, message: string }>
   *
   * @contract_match PARTIAL
   * @mismatch_details NATS pattern was documented as 'user.updateStaffStatus' but actual is 'user.staff.updateStatus'; service wraps response in { statusCode, data/error }
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Updates staff member status; service has try-catch wrapper
   */
  @Patch('staff/:id/status')
  @ApiOperation({ summary: 'Update staff status' })
  @ApiParam({ name: 'id', description: 'Staff ID' })
  @ApiBody({ type: UpdateStaffStatusDto })
  @Resource(CasbinResource.STAFF)
  @Action(CasbinAction.UPDATE)
  @ApiResponse({ status: 200, description: 'Staff status updated successfully', type: StaffResponseDto })
  async updateStaffStatus(
    @Param('id') id: string,
    @Body() updateStatusDto: UpdateStaffStatusDto
  ) {
    return this.usersService.updateStaffStatus({ id, status: updateStatusDto.status });
  }

  /**
   * @endpoint PATCH /users/staff/:id/hotel
   * @summary Assign staff to hotel
   *
   * @swagger_request Path param: id; Body: { hotelId: string }
   * @swagger_response StaffResponseDto (200)
   *
   * @function_input id: string (from @Param), body: { hotelId: string } (from @Body)
   * @function_output Promise<{ statusCode: 200 | 500, data?: NatsResponse<{ staff: any, message: string }>, error?: string }>
   *
   * @nats_pattern user.staff.assignHotel
   * @nats_request { id, hotelId }
   * @nats_response NatsResponse<{ staff: any, message: string }>
   *
   * @contract_match PARTIAL
   * @mismatch_details NATS pattern was documented as 'user.assignStaffToHotel' but actual is 'user.staff.assignHotel'; service wraps response in { statusCode, data/error }
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Assigns staff member to hotel; service has try-catch wrapper
   */
  @Patch('staff/:id/hotel')
  @ApiOperation({ summary: 'Assign staff to hotel' })
  @ApiParam({ name: 'id', description: 'Staff ID' })
  @Resource(CasbinResource.STAFF)
  @Action(CasbinAction.UPDATE)
  @ApiResponse({ status: 200, description: 'Staff assigned to hotel successfully', type: StaffResponseDto })
  async assignStaffToHotel(
    @Param('id') id: string,
    @Body() body: { hotelId: string }
  ) {
    return this.usersService.assignStaffToHotel({ id, hotelId: body.hotelId });
  }

}
