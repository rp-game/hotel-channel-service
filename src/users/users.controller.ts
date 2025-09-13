import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiParam, ApiBearerAuth } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource } from '../casbin/interfaces/casbin.constants';
import { CasbinAction } from '../casbin/interfaces/casbin.constants';
import { Public } from '../auth/decorators/public.decorator';
import { CreateUserDto, UpdateUserDto, CreateUserStaffDto } from './dto/users-request.dto';
import {
  CreateUserResponseDto,
  UpdateUserResponseDto,
  GetUserResponseDto,
  UserListResponseDto,
  CreateStaffResponseDto,
  StaffResponseDto,
  StaffListResponseDto,
  DeleteUserResponseDto
} from './dto/users-response.dto';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { firstValueFrom } from 'rxjs';

@ApiTags('users')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('staff')
  @ApiOperation({ summary: 'Get staff members' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Filter staff by hotel ID' })
  @ApiQuery({ name: 'roles', required: false, description: 'Filter staff by roles (comma-separated)' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter staff by status' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number for pagination' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of items per page' })
  @Resource(CasbinResource.USER)
  @Action(CasbinAction.LIST)
  @ApiResponse({ status: 200, description: 'Return staff members' })
  async getStaff(
    @Query('hotelId') hotelId?: string,
    @Query('roles') roles?: string,
    @Query('status') status?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number
  ) {
    const response = await firstValueFrom(this.usersService.getStaff({ hotelId, roles, status, page, limit }));
    return handleNatsResponse(response, 'Failed to get staff', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get()
  @ApiOperation({ summary: 'Get all users' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Filter users by tenant ID' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number for pagination' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of items per page' })
  @Resource(CasbinResource.USER)
  @Action(CasbinAction.LIST)
  @ApiResponse({ status: 200, description: 'Return all users' })
  async findAll(
    @Query('tenantId') tenantId?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number
  ) {
    const response = await firstValueFrom(this.usersService.findAll({ tenantId, page, limit }));
    return handleNatsResponse(response, 'Failed to get users', HttpStatus.INTERNAL_SERVER_ERROR);
  }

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

  @Post()
  @ApiOperation({ summary: 'Create a new user' })
  @Resource(CasbinResource.USER)
  @Action(CasbinAction.CREATE)
  @ApiResponse({ status: 201, description: 'User created successfully', type: CreateUserResponseDto })
  async create(@Body() createUserDto: CreateUserDto) {
    const response = await firstValueFrom(this.usersService.create(createUserDto));
    return handleNatsResponse(response, 'Failed to create user', HttpStatus.BAD_REQUEST);
  }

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
  @Get('stats/overview')
  @ApiOperation({ summary: 'Get user statistics' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Filter by tenant ID' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Filter by hotel ID' })
  @Resource(CasbinResource.USER)
  @Action(CasbinAction.READ)
  @ApiResponse({ status: 200, description: 'Return user statistics' })
  async getUserStats(
    @Query('tenantId') tenantId?: string,
    @Query('hotelId') hotelId?: string
  ) {
    return this.usersService.getUserStats({ tenantId, hotelId });
  }

  // Search users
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
  @Patch(':id/activate')
  @ApiOperation({ summary: 'Activate a user' })
  @ApiParam({ name: 'id', description: 'User ID' })
  @Resource(CasbinResource.USER)
  @Action(CasbinAction.UPDATE)
  @ApiResponse({ status: 200, description: 'User activated successfully', type: UpdateUserResponseDto })
  async activateUser(@Param('id') id: string) {
    return this.usersService.activateUser({ id });
  }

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
  @Post('staff')
  @ApiOperation({ summary: 'Create a new staff member' })
  @Resource(CasbinResource.STAFF)
  @Action(CasbinAction.CREATE)
  @ApiResponse({ status: 201, description: 'Staff member created successfully', type: CreateStaffResponseDto })
  async createStaff(@Body() createStaffDto: CreateUserStaffDto) {
    return this.usersService.createStaff(createStaffDto);
  }

  @Get('staff/:id')
  @ApiOperation({ summary: 'Get a staff member by ID' })
  @ApiParam({ name: 'id', description: 'Staff ID' })
  @Resource(CasbinResource.STAFF)
  @Action(CasbinAction.READ)
  @ApiResponse({ status: 200, description: 'Return the staff member' })
  async findStaffById(@Param('id') id: string) {
    return this.usersService.findStaffById({ id });
  }

  @Patch('staff/:id/status')
  @ApiOperation({ summary: 'Update staff status' })
  @ApiParam({ name: 'id', description: 'Staff ID' })
  @Resource(CasbinResource.STAFF)
  @Action(CasbinAction.UPDATE)
  @ApiResponse({ status: 200, description: 'Staff status updated successfully', type: StaffResponseDto })
  async updateStaffStatus(
    @Param('id') id: string,
    @Body() body: { status: string }
  ) {
    return this.usersService.updateStaffStatus({ id, status: body.status });
  }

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
