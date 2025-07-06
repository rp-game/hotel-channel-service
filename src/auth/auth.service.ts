import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom, map } from 'rxjs';
import { AxiosResponse } from 'axios';
import { ServiceResponse } from '../common/interfaces/service-response.interface';
import { AuthUserDto } from './dto/auth-user.dto';
import * as fs from 'fs';
import * as path from 'path';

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

  async getUserPolicies(userId: string, userRoles: string[], format?: string): Promise<ServiceResponse> {
    try {
      console.log(`Loading policies for user ${userId} with roles:`, userRoles);

      if (format === 'csv') {
        // Return CSV format directly
        const csvContent = this.loadPoliciesAsCSV(userRoles);
        return {
          statusCode: 200,
          data: csvContent,
        };
      } else {
        // Return JSON format (default)
        const policies = this.loadPoliciesFromFile(userRoles);
        const roles = userRoles.map(role => ({ user: userId, role }));

        return {
          statusCode: 200,
          data: {
            policies,
            roles
          },
        };
      }
    } catch (error) {
      console.error('Error getting user policies:', error);
      return {
        statusCode: 500,
        error: 'Failed to load user policies',
      };
    }
  }

  private loadPoliciesFromFile(userRoles: string[]): Array<{sub: string; obj: string; act: string; tenant: string; hotel: string}> {
    try {
      // Try multiple possible paths for policy.csv file
      const possiblePaths = [
        path.join(__dirname, '../casbin/model/policy.csv'),
        path.join(__dirname, '../../src/casbin/model/policy.csv'),
        path.join(process.cwd(), 'src/casbin/model/policy.csv'),
        path.join(process.cwd(), 'dist/casbin/model/policy.csv')
      ];
      
      let policyFilePath = '';
      for (const filePath of possiblePaths) {
        if (fs.existsSync(filePath)) {
          policyFilePath = filePath;
          console.log(`Found policy file at: ${policyFilePath}`);
          break;
        }
      }
      
      if (!policyFilePath) {
        console.error('Policy file not found in any of the expected locations:', possiblePaths);
        return [];
      }
      const policyFileContent = fs.readFileSync(policyFilePath, 'utf8');
      
      const policies: Array<{sub: string; obj: string; act: string; tenant: string; hotel: string}> = [];
      const lines = policyFileContent.split('\n');
      
      for (const line of lines) {
        if (line.trim().startsWith('p,') && !line.trim().startsWith('#')) {
          const parts = line.split(',').map(part => part.trim());
          if (parts.length >= 5) {
            const [, sub, obj, act, tenant, hotel] = parts;
            
            // Check if this policy applies to any of the user's roles
            if (userRoles.includes(sub)) {
              policies.push({
                sub,
                obj,
                act,
                tenant,
                hotel
              });
            }
          }
        }
      }
      
      console.log(`Loaded ${policies.length} policies for roles: ${userRoles.join(', ')}`);
      return policies;
    } catch (error) {
      console.error('Error loading policies from file:', error);
      return [];
    }
  }

  private loadPoliciesAsCSV(userRoles: string[]): string {
    try {
      // Try multiple possible paths for policy.csv file
      const possiblePaths = [
        path.join(__dirname, '../casbin/model/policy.csv'),
        path.join(__dirname, '../../src/casbin/model/policy.csv'),
        path.join(process.cwd(), 'src/casbin/model/policy.csv'),
        path.join(process.cwd(), 'dist/casbin/model/policy.csv')
      ];
      
      let policyFilePath = '';
      for (const filePath of possiblePaths) {
        if (fs.existsSync(filePath)) {
          policyFilePath = filePath;
          console.log(`Found policy file at: ${policyFilePath}`);
          break;
        }
      }
      
      if (!policyFilePath) {
        console.error('Policy file not found in any of the expected locations:', possiblePaths);
        return '';
      }
      
      const policyFileContent = fs.readFileSync(policyFilePath, 'utf8');
      const lines = policyFileContent.split('\n');
      const relevantLines: string[] = [];
      
      for (const line of lines) {
        if (line.trim().startsWith('p,') && !line.trim().startsWith('#')) {
          const parts = line.split(',').map(part => part.trim());
          if (parts.length >= 5) {
            const [, sub] = parts;
            
            // Check if this policy applies to any of the user's roles
            if (userRoles.includes(sub)) {
              relevantLines.push(line);
            }
          }
        }
      }
      
      console.log(`Loaded ${relevantLines.length} CSV policy lines for roles: ${userRoles.join(', ')}`);
      return relevantLines.join('\n');
    } catch (error) {
      console.error('Error loading policies as CSV:', error);
      return '';
    }
  }
}
