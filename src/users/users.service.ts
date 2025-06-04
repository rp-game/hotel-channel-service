import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom, map } from 'rxjs';
import { AxiosResponse } from 'axios';
import { ServiceResponse } from '../common/interfaces/service-response.interface';

@Injectable()
export class UsersService {
  private userServiceUrl: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.userServiceUrl = this.configService.get<string>('USER_SERVICE_URL') || 'http://localhost:3002';
  }

  async findAll(params: { tenantId?: string; page?: number; limit?: number }): Promise<ServiceResponse> {
    try {
      const queryParams = new URLSearchParams();
      if (params.tenantId) {
        queryParams.append('tenantId', params.tenantId);
      }
      if (params.page) {
        queryParams.append('page', params.page.toString());
      }
      if (params.limit) {
        queryParams.append('limit', params.limit.toString());
      }
      
      const queryString = queryParams.toString();
      const url = `${this.userServiceUrl}/users${queryString ? `?${queryString}` : ''}`;
      
      const response = await firstValueFrom(
        this.httpService.get<any>(url)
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

  async findOne(id: string): Promise<ServiceResponse> {
    try {
      const response = await firstValueFrom(
        this.httpService.get<any>(`${this.userServiceUrl}/users/${id}`)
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

  async create(createUserDto: any): Promise<ServiceResponse> {
    try {
      const response = await firstValueFrom(
        this.httpService.post<any>(`${this.userServiceUrl}/users`, createUserDto)
          .pipe(map((response: AxiosResponse) => response.data))
      );
      return {
        statusCode: 201,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: error.response?.status || 500,
        error: error.response?.data?.message || 'Internal Server Error',
      };
    }
  }

  async update(id: string, updateUserDto: any): Promise<ServiceResponse> {
    try {
      const response = await firstValueFrom(
        this.httpService.patch<any>(`${this.userServiceUrl}/users/${id}`, updateUserDto)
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

  async remove(id: string): Promise<ServiceResponse> {
    try {
      const response = await firstValueFrom(
        this.httpService.delete<any>(`${this.userServiceUrl}/users/${id}`)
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
