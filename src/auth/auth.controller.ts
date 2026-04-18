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
import { ChangePasswordDto, ChangePasswordResponseDto } from '@hotel/contracts/user';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { firstValueFrom } from 'rxjs';

@ApiTags('auth')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /**
   * @endpoint POST /auth/login
   * @summary Authenticate a user and get access token
   *
   * @swagger_request AuthUserDto
   * @swagger_response LoginResponseDto (200, 401)
   *
   * @function_input authUserDto: AuthUserDto (from @Body)
   * @function_output Promise<LoginResponse>
   *
   * @nats_pattern auth.login
   * @nats_request AuthUserDto
   * @nats_response NatsResponse<LoginResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Uses firstValueFrom + handleNatsResponse; returns accessToken, refreshToken, user data
   */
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
  async login(@Body() authUserDto: AuthUserDto, @Req() req: any): Promise<LoginResponse> {
    const enrichedDto = {
      ...authUserDto,
      ipAddress: req.ip || req.connection?.remoteAddress || '',
      userAgent: req.headers?.['user-agent'] || '',
    };
    const response = await firstValueFrom(this.authService.login(enrichedDto));
    return handleNatsResponse(response, 'Login failed', HttpStatus.UNAUTHORIZED);
  }

  /**
   * @endpoint POST /auth/refresh
   * @summary Refresh access token using refresh token
   *
   * @swagger_request RefreshTokenRequestDto
   * @swagger_response RefreshTokenResponseDto (200, 401)
   *
   * @function_input refreshTokenRequest: RefreshTokenRequestDto (from @Body)
   * @function_output Promise<RefreshTokenResponse>
   *
   * @nats_pattern auth.refresh
   * @nats_request { refreshToken: string }
   * @nats_response NatsResponse<RefreshTokenResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Extracts refreshToken from body; uses firstValueFrom + handleNatsResponse
   */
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

  /**
   * @endpoint GET /auth/validate-permission
   * @summary Validate if a user has permission to access a resource
   *
   * @swagger_request Query params: userId (required), resource (required), action (required), tenantId?
   * @swagger_response ValidationResponse (200) - no type specified in decorator
   *
   * @function_input userId: string, resource: string, action: string, tenantId?: string (from @Query)
   * @function_output Promise<ValidationResponse>
   *
   * @nats_pattern auth.validate
   * @nats_request { userId, resource, action, tenantId, hotelId }
   * @nats_response NatsResponse<ValidationResponse>
   *
   * @contract_match PARTIAL
   * @mismatch_details No explicit response DTO type in @ApiResponse; hotelId parameter not in @ApiQuery but sent to NATS
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes hotelId is undefined (not in query params) but sent to NATS anyway; uses firstValueFrom + handleNatsResponse
   */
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

  /**
   * @endpoint POST /auth/policy
   * @summary Add a new policy
   *
   * @swagger_request AuthPolicyDto
   * @swagger_response PolicyResponseDto (201)
   *
   * @function_input policyDto: AuthPolicyDto (from @Body)
   * @function_output Promise<PolicyResponse>
   *
   * @nats_pattern auth.policy.add
   * @nats_request AuthPolicyDto
   * @nats_response NatsResponse<PolicyResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Clean pass-through; uses firstValueFrom + handleNatsResponse
   */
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

  /**
   * @endpoint DELETE /auth/policy
   * @summary Remove a policy
   *
   * @swagger_request AuthPolicyDto
   * @swagger_response PolicyResponseDto (200)
   *
   * @function_input policyDto: AuthPolicyDto (from @Body)
   * @function_output Promise<PolicyResponse>
   *
   * @nats_pattern auth.policy.remove
   * @nats_request AuthPolicyDto
   * @nats_response NatsResponse<PolicyResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Clean pass-through; uses firstValueFrom + handleNatsResponse
   */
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

  /**
   * @endpoint POST /auth/role
   * @summary Add a role for a user
   *
   * @swagger_request AuthUserRoleDto
   * @swagger_response UserRoleResponseDto (201)
   *
   * @function_input userRoleDto: AuthUserRoleDto (from @Body)
   * @function_output Promise<UserRoleResponse>
   *
   * @nats_pattern auth.role.add
   * @nats_request AuthUserRoleDto
   * @nats_response NatsResponse<UserRoleResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Clean pass-through; uses firstValueFrom + handleNatsResponse
   */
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

  /**
   * @endpoint DELETE /auth/role
   * @summary Remove a role from a user
   *
   * @swagger_request AuthUserRoleDto
   * @swagger_response UserRoleResponseDto (200)
   *
   * @function_input userRoleDto: AuthUserRoleDto (from @Body)
   * @function_output Promise<UserRoleResponse>
   *
   * @nats_pattern auth.role.remove
   * @nats_request AuthUserRoleDto
   * @nats_response NatsResponse<UserRoleResponse>
   *
   * @contract_match YES
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Clean pass-through; uses firstValueFrom + handleNatsResponse
   */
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

  /**
   * @endpoint GET /auth/user-policies
   * @summary Get all policies and roles for current user
   *
   * @swagger_request Query param: format? (json | csv)
   * @swagger_response No explicit DTO (200)
   *
   * @function_input format?: string (from @Query), req: any
   * @function_output Promise<{ userId, data?, policies?, roles }>
   *
   * @nats_pattern none
   * @nats_request none
   * @nats_response none
   *
   * @contract_match PARTIAL
   * @mismatch_details No NATS call - reads CSV file directly from file system (src/casbin/model/policy.csv); format=csv returns file content, format=json returns empty policies array; no explicit response DTO
   * @deep_verify yes
   * @verified_date 2026-02-05
   * @notes Reads local policy.csv file; extracts userId from JWT token (req.user.sub || req.user.id); returns different structure based on format parameter
   */
  @Resource('auth')
  @Action('change-password')
  @Post('change-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Change password for current authenticated user' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Password changed successfully', type: ChangePasswordResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid current password or validation error' })
  async changePassword(@Body() dto: ChangePasswordDto, @Req() req: any): Promise<ChangePasswordResponseDto> {
    const userId = req.user?.sub || req.user?.id;
    if (!userId) {
      throw new HttpException('User not authenticated', HttpStatus.UNAUTHORIZED);
    }
    const response = await firstValueFrom(this.authService.changePassword(userId, dto.currentPassword, dto.newPassword));
    return handleNatsResponse(response, 'Failed to change password', HttpStatus.BAD_REQUEST);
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
