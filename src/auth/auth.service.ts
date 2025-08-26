import { Injectable, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom, Observable } from 'rxjs';
import { NATS_SERVICE } from '../config/services';
import { AuthUserDto, PolicyDto, UserRoleDto } from './dto/auth-user.dto';

// NATS Response Interface
export interface NatsResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    vi: string;
    en: string;
  };
}

// Auth Response Interfaces
export interface LoginResponse {
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: string;
    tenantId?: string;
    hotelId?: string;
  };
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface RefreshTokenResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface ValidationResponse {
  isValid: boolean;
  userId: string;
  permissions: string[];
  tenantId?: string;
  hotelId?: string;
}

export interface PolicyResponse {
  success: boolean;
  message: string;
  policy?: {
    sub: string;
    obj: string;
    act: string;
    tenantId?: string;
    hotelId?: string;
  };
}

export interface UserRoleResponse {
  success: boolean;
  message: string;
  userRole?: {
    userId: string;
    role: string;
    tenantId?: string;
    hotelId?: string;
  };
}

export interface UserPoliciesResponse {
  policies: Array<{
    sub: string;
    obj: string;
    act: string;
    tenant: string;
    hotel: string;
  }>;
  roles: Array<{
    user: string;
    role: string;
  }>;
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(NATS_SERVICE) private readonly natsClient: ClientProxy,
  ) {}

  // Login with proper NATS pattern
  login(authUserDto: AuthUserDto): Observable<NatsResponse<LoginResponse>> {
    return this.natsClient.send<NatsResponse<LoginResponse>, AuthUserDto>(
      'auth.login',
      authUserDto,
    );
  }

  // Refresh token with proper NATS pattern
  refreshToken(refreshToken: string): Observable<NatsResponse<RefreshTokenResponse>> {
    return this.natsClient.send<
      NatsResponse<RefreshTokenResponse>,
      { refreshToken: string }
    >('auth.refresh', { refreshToken });
  }

  // Validate permission with proper NATS pattern
  validatePermission(
    userId: string,
    resource: string,
    action: string,
    tenantId?: string,
    hotelId?: string,
  ): Observable<NatsResponse<ValidationResponse>> {
    return this.natsClient.send<
      NatsResponse<ValidationResponse>,
      {
        userId: string;
        resource: string;
        action: string;
        tenantId?: string;
        hotelId?: string;
      }
    >('auth.validate', {
      userId,
      resource,
      action,
      tenantId,
      hotelId,
    });
  }

  // Add policy with proper NATS pattern
  addPolicy(policyDto: PolicyDto): Observable<NatsResponse<PolicyResponse>> {
    return this.natsClient.send<NatsResponse<PolicyResponse>, PolicyDto>(
      'auth.policy.add',
      policyDto,
    );
  }

  // Remove policy with proper NATS pattern
  removePolicy(policyDto: PolicyDto): Observable<NatsResponse<PolicyResponse>> {
    return this.natsClient.send<NatsResponse<PolicyResponse>, PolicyDto>(
      'auth.policy.remove',
      policyDto,
    );
  }

  // Add role for user with proper NATS pattern
  addRoleForUser(userRoleDto: UserRoleDto): Observable<NatsResponse<UserRoleResponse>> {
    return this.natsClient.send<NatsResponse<UserRoleResponse>, UserRoleDto>(
      'auth.role.add',
      userRoleDto,
    );
  }

  // Remove role for user with proper NATS pattern
  removeRoleForUser(userRoleDto: UserRoleDto): Observable<NatsResponse<UserRoleResponse>> {
    return this.natsClient.send<NatsResponse<UserRoleResponse>, UserRoleDto>(
      'auth.role.remove',
      userRoleDto,
    );
  }

  // Get user policies with proper NATS pattern
  getUserPolicies(
    userId: string,
    userRoles: string[],
    format?: string,
  ): Observable<NatsResponse<UserPoliciesResponse | string>> {
    return this.natsClient.send<
      NatsResponse<UserPoliciesResponse | string>,
      {
        userId: string;
        userRoles: string[];
        format?: string;
      }
    >('auth.policies.get', {
      userId,
      userRoles,
      format,
    });
  }

  // Get roles for user
  getUserRoles(userId: string): Observable<NatsResponse<{ roles: string[] }>> {
    return this.natsClient.send<
      NatsResponse<{ roles: string[] }>,
      { userId: string }
    >('auth.roles.get', { userId });
  }

  // Get all policies
  getAllPolicies(tenantId?: string): Observable<NatsResponse<{ policies: PolicyDto[] }>> {
    return this.natsClient.send<
      NatsResponse<{ policies: PolicyDto[] }>,
      { tenantId?: string }
    >('auth.policies.getAll', { tenantId });
  }

  // Get all roles
  getAllRoles(tenantId?: string): Observable<NatsResponse<{ roles: string[] }>> {
    return this.natsClient.send<
      NatsResponse<{ roles: string[] }>,
      { tenantId?: string }
    >('auth.roles.getAll', { tenantId });
  }

  // Verify token
  verifyToken(token: string): Observable<NatsResponse<ValidationResponse>> {
    return this.natsClient.send<
      NatsResponse<ValidationResponse>,
      { token: string }
    >('auth.token.verify', { token });
  }

  // Logout user
  logout(token: string): Observable<NatsResponse<{ success: boolean; message: string }>> {
    return this.natsClient.send<
      NatsResponse<{ success: boolean; message: string }>,
      { token: string }
    >('auth.logout', { token });
  }

  // Change password
  changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ): Observable<NatsResponse<{ success: boolean; message: string }>> {
    return this.natsClient.send<
      NatsResponse<{ success: boolean; message: string }>,
      {
        userId: string;
        currentPassword: string;
        newPassword: string;
      }
    >('auth.password.change', {
      userId,
      currentPassword,
      newPassword,
    });
  }

  // Reset password
  resetPassword(email: string): Observable<NatsResponse<{ success: boolean; message: string }>> {
    return this.natsClient.send<
      NatsResponse<{ success: boolean; message: string }>,
      { email: string }
    >('auth.password.reset', { email });
  }
}