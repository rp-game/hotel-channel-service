import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiParam, ApiBearerAuth } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource } from '../casbin/interfaces/casbin.constants';
import { CasbinAction } from '../casbin/interfaces/casbin.constants';
import { Public } from '../auth/decorators/public.decorator';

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
  @Resource(CasbinResource.USER)
  @Action(CasbinAction.LIST)
  @ApiResponse({ status: 200, description: 'Return staff members' })
  async getStaff(
    @Query('hotelId') hotelId?: string,
    @Query('roles') roles?: string,
    @Query('status') status?: string
  ) {
    return this.usersService.getStaff({ hotelId, roles, status });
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
    return this.usersService.findAll({ tenantId, page, limit });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a user by ID' })
  @ApiParam({ name: 'id', description: 'User ID' })
  @Resource(CasbinResource.USER)
  @Action(CasbinAction.READ)
  @ApiResponse({ status: 200, description: 'Return the user' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async findOne(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new user' })
  @Resource(CasbinResource.USER)
  @Action(CasbinAction.CREATE)
  @ApiResponse({ status: 201, description: 'User created successfully' })
  async create(@Body() createUserDto: any) {
    return this.usersService.create(createUserDto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a user' })
  @ApiParam({ name: 'id', description: 'User ID' })
  @Resource(CasbinResource.USER)
  @Action(CasbinAction.UPDATE)
  @ApiResponse({ status: 200, description: 'User updated successfully' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async update(@Param('id') id: string, @Body() updateUserDto: any) {
    return this.usersService.update(id, updateUserDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a user' })
  @ApiParam({ name: 'id', description: 'User ID' })
  @Resource(CasbinResource.USER)
  @Action(CasbinAction.DELETE)
  @ApiResponse({ status: 200, description: 'User deleted successfully' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async remove(@Param('id') id: string) {
    return this.usersService.remove(id);
  }

}
