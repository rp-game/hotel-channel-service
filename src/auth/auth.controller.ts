import { Body, Controller, Post, HttpCode, HttpStatus, Get, Query, Delete, UseGuards, Req, HttpException } from '@nestjs/common';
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
import { handleNatsResponseAsync } from '../common/utils/nats-response.util';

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
    const response = await this.authService.login(authUserDto);
    
    // Handle legacy HTTP-based auth service response
    if (response.statusCode && response.statusCode !== 200) {
      throw new HttpException(
        response.error || 'Authentication failed',
        response.statusCode
      );
    }
    
    return response.data || response;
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
    const response = await this.authService.refreshToken(refreshToken);
    
    // Handle legacy HTTP-based auth service response
    if (response.statusCode && response.statusCode !== 200) {
      throw new HttpException(
        response.error || 'Token refresh failed',
        response.statusCode
      );
    }
    
    return response.data || response;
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
    const response = await this.authService.validatePermission(userId, resource, action, tenantId);
    
    // Handle legacy HTTP-based auth service response
    if (response.statusCode && response.statusCode !== 200) {
      throw new HttpException(
        response.error || 'Permission validation failed',
        response.statusCode
      );
    }
    
    return response.data || response;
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
    const response = await this.authService.addPolicy(policyDto);
    
    // Handle legacy HTTP-based auth service response
    if (response.statusCode && response.statusCode !== 201) {
      throw new HttpException(
        response.error || 'Failed to add policy',
        response.statusCode
      );
    }
    
    return response.data || response;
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
    const response = await this.authService.removePolicy(policyDto);
    
    // Handle legacy HTTP-based auth service response
    if (response.statusCode && response.statusCode !== 200) {
      throw new HttpException(
        response.error || 'Failed to remove policy',
        response.statusCode
      );
    }
    
    return response.data || response;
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
    const response = await this.authService.addRoleForUser(userRoleDto);
    
    // Handle legacy HTTP-based auth service response
    if (response.statusCode && response.statusCode !== 201) {
      throw new HttpException(
        response.error || 'Failed to add role for user',
        response.statusCode
      );
    }
    
    return response.data || response;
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
    const response = await this.authService.removeRoleForUser(userRoleDto);
    
    // Handle legacy HTTP-based auth service response
    if (response.statusCode && response.statusCode !== 200) {
      throw new HttpException(
        response.error || 'Failed to remove role for user',
        response.statusCode
      );
    }
    
    return response.data || response;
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
    
    const response = await this.authService.getUserPolicies(userId, userRoles, format);
    
    // Handle legacy HTTP-based auth service response
    if (response.statusCode && response.statusCode !== 200) {
      throw new HttpException(
        response.error || 'Failed to get user policies',
        response.statusCode
      );
    }
    
    return response.data || response;
  }
}
