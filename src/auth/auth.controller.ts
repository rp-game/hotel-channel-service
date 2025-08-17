import { Body, Controller, Post, HttpCode, HttpStatus, Get, Query, Delete, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiBody, ApiBearerAuth } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Public } from './decorators/public.decorator';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource } from '../casbin/interfaces/casbin.constants';
import { CasbinAction } from '../casbin/interfaces/casbin.constants';
import { AuthUserDto } from './dto/auth-user.dto';

@ApiTags('auth')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Resource('auth')
  @Action('login')
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Authenticate a user and get access token' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'User authenticated successfully'
  })
  @ApiResponse({ 
    status: HttpStatus.UNAUTHORIZED, 
    description: 'Invalid credentials' 
  })
  async login(@Body() authUserDto: AuthUserDto) {
    return this.authService.login(authUserDto);
  }

  @Resource('auth')
  @Action('refresh')
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Refresh access token using refresh token' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Token refreshed successfully'
  })
  @ApiResponse({ 
    status: HttpStatus.UNAUTHORIZED, 
    description: 'Invalid or expired refresh token' 
  })
  async refreshToken(@Body() { refreshToken }: { refreshToken: string }) {
    return this.authService.refreshToken(refreshToken);
  }

  @Get('validate-permission')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Validate if a user has permission to access a resource' })
  @ApiQuery({ name: 'userId', required: true, description: 'User ID' })
  @ApiQuery({ name: 'resource', required: true, description: 'Resource name' })
  @ApiQuery({ name: 'action', required: true, description: 'Action name' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID' })
  @Resource(CasbinResource.PERMISSION)
  @Action(CasbinAction.READ)
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Permission validated successfully'
  })
  async validatePermission(
    @Query('userId') userId: string,
    @Query('resource') resource: string,
    @Query('action') action: string,
    @Query('tenantId') tenantId?: string,
  ) {
    return this.authService.validatePermission(userId, resource, action, tenantId);
  }

  @Post('policy')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add a new policy' })
  @Resource(CasbinResource.POLICY)
  @Action(CasbinAction.CREATE)
  @ApiResponse({ 
    status: HttpStatus.CREATED, 
    description: 'Policy added successfully'
  })
  async addPolicy(@Body() policyDto: any) {
    return this.authService.addPolicy(policyDto);
  }

  @Delete('policy')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Remove a policy' })
  @Resource(CasbinResource.POLICY)
  @Action(CasbinAction.DELETE)
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Policy removed successfully'
  })
  async removePolicy(@Body() policyDto: any) {
    return this.authService.removePolicy(policyDto);
  }

  @Post('role')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add a role for a user' })
  @Resource(CasbinResource.ROLE)
  @Action(CasbinAction.ASSIGN)
  @ApiResponse({ 
    status: HttpStatus.CREATED, 
    description: 'Role added successfully'
  })
  async addRoleForUser(@Body() userRoleDto: any) {
    return this.authService.addRoleForUser(userRoleDto);
  }

  @Delete('role')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Remove a role from a user' })
  @Resource(CasbinResource.ROLE)
  @Action(CasbinAction.UNASSIGN)
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Role removed successfully'
  })
  async removeRoleForUser(@Body() userRoleDto: any) {
    return this.authService.removeRoleForUser(userRoleDto);
  }

  @Get('user-policies')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get all policies and roles for current user' })
  @ApiQuery({ name: 'format', required: false, description: 'Response format (json or csv)', enum: ['json', 'csv'] })
  @Resource(CasbinResource.POLICY)
  @Action(CasbinAction.READ)
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'User policies Retrieved successfully'
  })
  async getUserPolicies(@Req() req: any, @Query('format') format?: string) {
    const userId = req.user?.sub || req.user?.id;
    const userRoles = req.user?.roles || [];
    
    if (!userId) {
      throw new Error('User ID not found in token');
    }
    
    console.log(`Auth Controller: Getting policies for user ${userId} with roles:`, userRoles);
    
    return this.authService.getUserPolicies(userId, userRoles, format);
  }
}
