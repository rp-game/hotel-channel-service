import { Controller, Post, Body, Delete, Get, UseGuards, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiParam, ApiQuery } from '@nestjs/swagger';
import { CasbinService } from './casbin.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from './guards/casbin-authorization.guard';
import { Resource } from './decorators/resource.decorator';
import { Action } from './decorators/action.decorator';
import { CasbinResource, CasbinAction } from './interfaces/casbin.constants';
import { CasbinPolicyDto } from './dto/policy.dto';
import { CasbinUserRoleDto } from './dto/user-role.dto';

@ApiTags('casbin')
@ApiBearerAuth('JWT-auth')
@Controller('casbin')
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Resource(CasbinResource.POLICY)
@Action(CasbinAction.READ)
export class CasbinController {
  constructor(private readonly casbinService: CasbinService) {}

  /**
   * @endpoint POST /casbin/policy
   * @summary Add a new policy
   *
   * @swagger_request Body: CasbinPolicyDto
   * @swagger_response 201 (no schema)
   *
   * @function_input policyDto: CasbinPolicyDto (from @Body)
   * @function_output Promise<{ success: boolean }>
   *
   * @nats_pattern none (local service)
   * @nats_request none
   * @nats_response none
   *
   * @contract_match PARTIAL
   * @mismatch_details OpenAPI spec does not define response schema. Function returns inline { success: boolean } object.
   * @verified_date 2026-02-05
   * @notes Uses local Casbin enforcer, not NATS messaging
   */
  @Post('policy')
  @Resource('policy')
  @Action('create')
  @ApiOperation({ summary: 'Add a new policy' })
  async addPolicy(@Body() policyDto: CasbinPolicyDto) {
    const { sub, obj, act, tenant } = policyDto;
    const result = await this.casbinService.addPolicy(sub, obj, act, tenant);
    return { success: result };
  }

  /**
   * @endpoint DELETE /casbin/policy
   * @summary Remove a policy
   *
   * @swagger_request Body: CasbinPolicyDto
   * @swagger_response 200 (no schema)
   *
   * @function_input policyDto: CasbinPolicyDto (from @Body)
   * @function_output Promise<{ success: boolean }>
   *
   * @nats_pattern none (local service)
   * @nats_request none
   * @nats_response none
   *
   * @contract_match PARTIAL
   * @mismatch_details OpenAPI spec does not define response schema. Function returns inline { success: boolean } object.
   * @verified_date 2026-02-05
   * @notes Uses local Casbin enforcer, not NATS messaging
   */
  @Delete('policy')
  @Resource('policy')
  @Action('delete')
  @ApiOperation({ summary: 'Remove a policy' })
  async removePolicy(@Body() policyDto: CasbinPolicyDto) {
    const { sub, obj, act, tenant } = policyDto;
    const result = await this.casbinService.removePolicy(sub, obj, act, tenant);
    return { success: result };
  }

  /**
   * @endpoint POST /casbin/role
   * @summary Add a role to a user
   *
   * @swagger_request Body: CasbinUserRoleDto
   * @swagger_response 201 (no schema)
   *
   * @function_input userRoleDto: CasbinUserRoleDto (from @Body)
   * @function_output Promise<{ success: boolean }>
   *
   * @nats_pattern none (local service)
   * @nats_request none
   * @nats_response none
   *
   * @contract_match PARTIAL
   * @mismatch_details OpenAPI spec does not define response schema. Function returns inline { success: boolean } object.
   * @verified_date 2026-02-05
   * @notes Uses local Casbin enforcer addGroupingPolicy method
   */
  @Post('role')
  @Resource('role')
  @Action('create')
  @ApiOperation({ summary: 'Add a role to a user' })
  async addRoleForUser(@Body() userRoleDto: CasbinUserRoleDto) {
    const { user, role } = userRoleDto;
    const result = await this.casbinService.addRoleForUser(user, role);
    return { success: result };
  }

  /**
   * @endpoint DELETE /casbin/role
   * @summary Remove a role from a user
   *
   * @swagger_request Body: CasbinUserRoleDto
   * @swagger_response 200 (no schema)
   *
   * @function_input userRoleDto: CasbinUserRoleDto (from @Body)
   * @function_output Promise<{ success: boolean }>
   *
   * @nats_pattern none (local service)
   * @nats_request none
   * @nats_response none
   *
   * @contract_match PARTIAL
   * @mismatch_details OpenAPI spec does not define response schema. Function returns inline { success: boolean } object.
   * @verified_date 2026-02-05
   * @notes Uses local Casbin enforcer removeGroupingPolicy method
   */
  @Delete('role')
  @Resource('role')
  @Action('delete')
  @ApiOperation({ summary: 'Remove a role from a user' })
  async removeRoleForUser(@Body() userRoleDto: CasbinUserRoleDto) {
    const { user, role } = userRoleDto;
    const result = await this.casbinService.removeRoleForUser(user, role);
    return { success: result };
  }

  /**
   * @endpoint GET /casbin/roles/:user
   * @summary Get all roles for a user
   *
   * @swagger_request Path param: user (required), Query params: page?, limit?
   * @swagger_response 200 (no schema)
   *
   * @function_input user: string (from @Param), page?: number, limit?: number (from @Query)
   * @function_output Promise<{ roles: string[] }>
   *
   * @nats_pattern none (local service)
   * @nats_request none
   * @nats_response none
   *
   * @contract_match PARTIAL
   * @mismatch_details OpenAPI spec does not define response schema. Function returns inline { roles: string[] } object.
   * @verified_date 2026-02-05
   * @notes Uses local Casbin enforcer with pagination support
   */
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

  /**
   * @endpoint GET /casbin/users/:role
   * @summary Get all users for a role
   *
   * @swagger_request Path param: role (required), Query params: page?, limit?
   * @swagger_response 200 (no schema)
   *
   * @function_input role: string (from @Param), page?: number, limit?: number (from @Query)
   * @function_output Promise<{ users: string[] }>
   *
   * @nats_pattern none (local service)
   * @nats_request none
   * @nats_response none
   *
   * @contract_match PARTIAL
   * @mismatch_details OpenAPI spec does not define response schema. Function returns inline { users: string[] } object.
   * @verified_date 2026-02-05
   * @notes Uses local Casbin enforcer with pagination support
   */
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

  /**
   * @endpoint GET /casbin/policies
   * @summary Get all policies
   *
   * @swagger_request Query params: page?, limit?
   * @swagger_response 200 (no schema)
   *
   * @function_input page?: number, limit?: number (from @Query)
   * @function_output Promise<{ policies: string[][] }>
   *
   * @nats_pattern none (local service)
   * @nats_request none
   * @nats_response none
   *
   * @contract_match PARTIAL
   * @mismatch_details OpenAPI spec does not define response schema. Function returns inline { policies: string[][] } object.
   * @verified_date 2026-02-05
   * @notes Uses local Casbin enforcer with pagination support
   */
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

  /**
   * @endpoint GET /casbin/policies/user/:user
   * @summary Get all policies for a user
   *
   * @swagger_request Path param: user (required), Query params: page?, limit?
   * @swagger_response 200 (no schema)
   *
   * @function_input user: string (from @Param), page?: number, limit?: number (from @Query)
   * @function_output Promise<{ policies: string[][] }>
   *
   * @nats_pattern none (local service)
   * @nats_request none
   * @nats_response none
   *
   * @contract_match PARTIAL
   * @mismatch_details OpenAPI spec does not define response schema. Function returns inline { policies: string[][] } object.
   * @verified_date 2026-02-05
   * @notes Uses local Casbin enforcer getFilteredPolicy with pagination
   */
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

  /**
   * @endpoint GET /casbin/policies/tenant/:tenant
   * @summary Get all policies for a tenant
   *
   * @swagger_request Path param: tenant (required), Query params: page?, limit?
   * @swagger_response 200 (no schema)
   *
   * @function_input tenant: string (from @Param), page?: number, limit?: number (from @Query)
   * @function_output Promise<{ policies: string[][] }>
   *
   * @nats_pattern none (local service)
   * @nats_request none
   * @nats_response none
   *
   * @contract_match PARTIAL
   * @mismatch_details OpenAPI spec does not define response schema. Function returns inline { policies: string[][] } object.
   * @verified_date 2026-02-05
   * @notes Uses local Casbin enforcer getFilteredPolicy with pagination
   */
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


  /**
   * @endpoint GET /casbin/check-permission
   * @summary Check if a subject has permission to perform an action on an object
   *
   * @swagger_request Query params: sub (required), obj (required), act (required), tenant?
   * @swagger_response 200 (no schema)
   *
   * @function_input sub: string, obj: string, act: string, tenant?: string (all from @Query)
   * @function_output Promise<{ allowed: boolean }>
   *
   * @nats_pattern none (local service)
   * @nats_request none
   * @nats_response none
   *
   * @contract_match PARTIAL
   * @mismatch_details OpenAPI spec does not define response schema. Function returns inline { allowed: boolean } object.
   * @verified_date 2026-02-05
   * @notes Uses local Casbin enforcer.enforce method for permission check
   */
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
