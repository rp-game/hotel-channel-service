import { Body, Controller, Post, HttpCode, HttpStatus, Get, Query, Delete, UseGuards, Req, HttpException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { AuthService, LoginResponse, RefreshTokenResponse, PolicyResponse, UserRoleResponse } from './auth.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource } from '../casbin/interfaces/casbin.constants';
import { CasbinAction } from '../casbin/interfaces/casbin.constants';
import {
  AuthUserDto,
  AuthPolicyDto,
  AuthUserRoleDto,
  LoginResponseDto,
  RefreshTokenResponseDto,
  PolicyResponseDto,
  UserRoleResponseDto,
  RefreshTokenRequestDto,
} from './dto/auth-user.dto';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { firstValueFrom } from 'rxjs';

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
    description: 'User authenticated successfully',
    type: LoginResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Invalid credentials',
  })
  async login(@Body() authUserDto: AuthUserDto): Promise<LoginResponse> {
    const response = await firstValueFrom(this.authService.login(authUserDto));
    return handleNatsResponse(response, 'Login failed', HttpStatus.UNAUTHORIZED);
  }

  @Resource('auth')
  @Action('refresh')
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Refresh access token using refresh token' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Token refreshed successfully',
    type: RefreshTokenResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Invalid or expired refresh token',
  })
  async refreshToken(@Body() refreshTokenRequest: RefreshTokenRequestDto): Promise<RefreshTokenResponse> {
    const { refreshToken } = refreshTokenRequest;
    const response = await firstValueFrom(this.authService.refreshToken(refreshToken));
    return handleNatsResponse(response, 'Token refresh failed', HttpStatus.UNAUTHORIZED);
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
    description: 'Permission validated successfully',
  })
  async validatePermission(
    @Query('userId') userId: string,
    @Query('resource') resource: string,
    @Query('action') action: string,
    @Query('tenantId') tenantId?: string,
  ) {
    const response = await firstValueFrom(this.authService.validatePermission(userId, resource, action, tenantId));
    return handleNatsResponse(response, 'Permission validation failed', HttpStatus.FORBIDDEN);
  }

  @Post('policy')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add a new policy' })
  @Resource(CasbinResource.POLICY)
  @Action(CasbinAction.CREATE)
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Policy added successfully',
    type: PolicyResponseDto,
  })
  async addPolicy(@Body() policyDto: AuthPolicyDto): Promise<PolicyResponse> {
    const response = await firstValueFrom(this.authService.addPolicy(policyDto));
    return handleNatsResponse(response, 'Failed to add policy', HttpStatus.BAD_REQUEST);
  }

  @Delete('policy')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Remove a policy' })
  @Resource(CasbinResource.POLICY)
  @Action(CasbinAction.DELETE)
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Policy removed successfully',
    type: PolicyResponseDto,
  })
  async removePolicy(@Body() policyDto: AuthPolicyDto): Promise<PolicyResponse> {
    const response = await firstValueFrom(this.authService.removePolicy(policyDto));
    return handleNatsResponse(response, 'Failed to remove policy', HttpStatus.BAD_REQUEST);
  }

  @Post('role')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add a role for a user' })
  @Resource(CasbinResource.ROLE)
  @Action(CasbinAction.ASSIGN)
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Role added successfully',
    type: UserRoleResponseDto,
  })
  async addRoleForUser(@Body() userRoleDto: AuthUserRoleDto): Promise<UserRoleResponse> {
    const response = await firstValueFrom(this.authService.addRoleForUser(userRoleDto));
    return handleNatsResponse(response, 'Failed to add role for user', HttpStatus.BAD_REQUEST);
  }

  @Delete('role')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Remove a role from a user' })
  @Resource(CasbinResource.ROLE)
  @Action(CasbinAction.UNASSIGN)
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Role removed successfully',
    type: UserRoleResponseDto,
  })
  async removeRoleForUser(@Body() userRoleDto: AuthUserRoleDto): Promise<UserRoleResponse> {
    const response = await firstValueFrom(this.authService.removeRoleForUser(userRoleDto));
    return handleNatsResponse(response, 'Failed to remove role for user', HttpStatus.BAD_REQUEST);
  }

  @Get('user-policies')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get all policies and roles for current user' })
  @ApiQuery({ name: 'format', required: false, description: 'Response format (json or csv)', enum: ['json', 'csv'] })
  @Resource(CasbinResource.POLICY)
  @Action(CasbinAction.READ)
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'User policies Retrieved successfully',
  })
  async getUserPolicies(@Req() req: any, @Query('format') format?: string) {
    const userId = req.user?.sub || req.user?.id;
    const userRoles = req.user?.roles || [];

    if (!userId) {
      throw new Error('User ID not found in token');
    }

    console.log(`Auth Controller: Getting policies for user ${userId} with roles:`, userRoles);

    if (format === 'csv') {
      try {
        // Read policy.csv file directly from the API Gateway
        const fs = await import('fs');
        const path = await import('path');
        const policyPath = path.join(process.cwd(), 'src/casbin/model/policy.csv');
        const csvContent = fs.readFileSync(policyPath, 'utf8');
        
        console.log(`Auth Controller: Returning CSV policies, length: ${csvContent.length}`);
        
        // Return the CSV content directly as data
        return {
          userId,
          data: csvContent,
          roles: userRoles,
        };
      } catch (error) {
        console.error('Auth Controller: Failed to read policy.csv:', error);
        throw new HttpException('Failed to read policies', HttpStatus.INTERNAL_SERVER_ERROR);
      }
    }

    // For non-CSV format, return empty policies (JSON format)
    return {
      userId,
      policies: [],
      roles: userRoles,
    };
  }
}
