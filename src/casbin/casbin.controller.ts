import { Controller, Post, Body, Delete, Get, UseGuards, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiParam, ApiQuery } from '@nestjs/swagger';
import { CasbinService } from './casbin.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Resource } from '../auth/decorators/resource.decorator';
import { Action } from '../auth/decorators/action.decorator';
import { CasbinPolicyDto } from './dto/policy.dto';
import { CasbinUserRoleDto } from './dto/user-role.dto';

@ApiTags('casbin')
@ApiBearerAuth('JWT-auth')
@Controller('casbin')
@UseGuards(JwtAuthGuard)
export class CasbinController {
  constructor(private readonly casbinService: CasbinService) {}

  @Post('policy')
  @Resource('policy')
  @Action('create')
  @ApiOperation({ summary: 'Add a new policy' })
  async addPolicy(@Body() policyDto: CasbinPolicyDto) {
    const { sub, obj, act, tenant } = policyDto;
    const result = await this.casbinService.addPolicy(sub, obj, act, tenant);
    return { success: result };
  }

  @Delete('policy')
  @Resource('policy')
  @Action('delete')
  @ApiOperation({ summary: 'Remove a policy' })
  async removePolicy(@Body() policyDto: CasbinPolicyDto) {
    const { sub, obj, act, tenant } = policyDto;
    const result = await this.casbinService.removePolicy(sub, obj, act, tenant);
    return { success: result };
  }

  @Post('role')
  @Resource('role')
  @Action('create')
  @ApiOperation({ summary: 'Add a role to a user' })
  async addRoleForUser(@Body() userRoleDto: CasbinUserRoleDto) {
    const { user, role } = userRoleDto;
    const result = await this.casbinService.addRoleForUser(user, role);
    return { success: result };
  }

  @Delete('role')
  @Resource('role')
  @Action('delete')
  @ApiOperation({ summary: 'Remove a role from a user' })
  async removeRoleForUser(@Body() userRoleDto: CasbinUserRoleDto) {
    const { user, role } = userRoleDto;
    const result = await this.casbinService.removeRoleForUser(user, role);
    return { success: result };
  }

  @Get('roles/:user')
  @Resource('role')
  @Action('read')
  @ApiOperation({ summary: 'Get all roles for a user' })
  @ApiParam({ name: 'user', description: 'User ID' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number for pagination' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of items per page' })
  async getRolesForUser(@Param('user') user: string, @Query('page') page?: number, @Query('limit') limit?: number) {
    const roles = await this.casbinService.getRolesForUser(user, { page, limit });
    return { roles };
  }

  @Get('users/:role')
  @Resource('role')
  @Action('read')
  @ApiOperation({ summary: 'Get all users for a role' })
  @ApiParam({ name: 'role', description: 'Role name' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number for pagination' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of items per page' })
  async getUsersForRole(@Param('role') role: string, @Query('page') page?: number, @Query('limit') limit?: number) {
    const users = await this.casbinService.getUsersForRole(role, { page, limit });
    return { users };
  }

  @Get('policies')
  @Resource('policy')
  @Action('read')
  @ApiOperation({ summary: 'Get all policies' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number for pagination' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of items per page' })
  async getAllPolicies(@Query('page') page?: number, @Query('limit') limit?: number) {
    const policies = await this.casbinService.getAllPolicies({ page, limit });
    return { policies };
  }

  @Get('policies/user/:user')
  @Resource('policy')
  @Action('read')
  @ApiOperation({ summary: 'Get all policies for a user' })
  @ApiParam({ name: 'user', description: 'User ID' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number for pagination' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of items per page' })
  async getPoliciesForUser(@Param('user') user: string, @Query('page') page?: number, @Query('limit') limit?: number) {
    const policies = await this.casbinService.getPoliciesForUser(user, { page, limit });
    return { policies };
  }

  @Get('policies/tenant/:tenant')
  @Resource('policy')
  @Action('read')
  @ApiOperation({ summary: 'Get all policies for a tenant' })
  @ApiParam({ name: 'tenant', description: 'Tenant ID' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number for pagination' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of items per page' })
  async getPoliciesForTenant(@Param('tenant') tenant: string, @Query('page') page?: number, @Query('limit') limit?: number) {
    const policies = await this.casbinService.getPoliciesForTenant(tenant, { page, limit });
    return { policies };
  }


  @Get('check-permission')
  @Resource('permission')
  @Action('read')
  @ApiOperation({ summary: 'Check if a subject has permission to perform an action on an object' })
  @ApiQuery({ name: 'sub', description: 'Subject (user or role)' })
  @ApiQuery({ name: 'obj', description: 'Object (resource)' })
  @ApiQuery({ name: 'act', description: 'Action (operation)' })
  @ApiQuery({ name: 'tenant', description: 'Tenant ID', required: false })
  async checkPermission(
    @Query('sub') sub: string,
    @Query('obj') obj: string,
    @Query('act') act: string,
    @Query('tenant') tenant?: string,
  ) {
    const allowed = await this.casbinService.checkPermission(sub, obj, act, tenant);
    return { allowed };
  }
}
