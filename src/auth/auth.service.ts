import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom, map } from 'rxjs';
import { AxiosResponse } from 'axios';
import { ServiceResponse } from '../common/interfaces/service-response.interface';
import { AuthUserDto } from './dto/auth-user.dto';

@Injectable()
export class AuthService {
  private authServiceUrl: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.authServiceUrl = this.configService.get<string>('AUTH_SERVICE_URL') || 'http://localhost:3001';
  }

  async login(authUserDto: AuthUserDto): Promise<ServiceResponse> {
    try {
      const response = await firstValueFrom(
        this.httpService.post<any>(`${this.authServiceUrl}/auth/login`, authUserDto)
          .pipe(map((response: AxiosResponse) => response.data))
      );
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: error.response?.status || 500,
        error: error.response?.data?.message || 'Internal Server Error',
      };
    }
  }

  async refreshToken(refreshToken: string): Promise<ServiceResponse> {
    try {
      const response = await firstValueFrom(
        this.httpService.post<any>(`${this.authServiceUrl}/auth/refresh`, { refreshToken })
          .pipe(map((response: AxiosResponse) => response.data))
      );
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: error.response?.status || 500,
        error: error.response?.data?.message || 'Internal Server Error',
      };
    }
  }

  async validatePermission(userId: string, resource: string, action: string, tenantId?: string): Promise<ServiceResponse> {
    try {
      const queryParams = new URLSearchParams();
      queryParams.append('userId', userId);
      queryParams.append('resource', resource);
      queryParams.append('action', action);
      
      if (tenantId) {
        queryParams.append('tenantId', tenantId);
      }

      const response = await firstValueFrom(
        this.httpService.get<any>(`${this.authServiceUrl}/auth/validate-permission?${queryParams.toString()}`)
          .pipe(map((response: AxiosResponse) => response.data))
      );
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: error.response?.status || 500,
        error: error.response?.data?.message || 'Internal Server Error',
      };
    }
  }

  async addPolicy(policyDto: any): Promise<ServiceResponse> {
    try {
      const response = await firstValueFrom(
        this.httpService.post<any>(`${this.authServiceUrl}/casbin/policy`, policyDto)
          .pipe(map((response: AxiosResponse) => response.data))
      );
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: error.response?.status || 500,
        error: error.response?.data?.message || 'Internal Server Error',
      };
    }
  }

  async removePolicy(policyDto: any): Promise<ServiceResponse> {
    try {
      // Using axios directly for DELETE with body
      const response = await firstValueFrom(
        this.httpService.delete<any>(`${this.authServiceUrl}/casbin/policy`, { data: policyDto })
          .pipe(map((response: AxiosResponse) => response.data))
      );
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: error.response?.status || 500,
        error: error.response?.data?.message || 'Internal Server Error',
      };
    }
  }

  async addRoleForUser(userRoleDto: any): Promise<ServiceResponse> {
    try {
      const response = await firstValueFrom(
        this.httpService.post<any>(`${this.authServiceUrl}/casbin/role`, userRoleDto)
          .pipe(map((response: AxiosResponse) => response.data))
      );
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: error.response?.status || 500,
        error: error.response?.data?.message || 'Internal Server Error',
      };
    }
  }

  async removeRoleForUser(userRoleDto: any): Promise<ServiceResponse> {
    try {
      const response = await firstValueFrom(
        this.httpService.delete<any>(`${this.authServiceUrl}/casbin/role`, { data: userRoleDto })
          .pipe(map((response: AxiosResponse) => response.data))
      );
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: error.response?.status || 500,
        error: error.response?.data?.message || 'Internal Server Error',
      };
    }
  }
}
