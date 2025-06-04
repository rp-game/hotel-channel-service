import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom, map } from 'rxjs';
import { AxiosResponse } from 'axios';
import { ServiceResponse } from '../common/interfaces/service-response.interface';

@Injectable()
export class TenantsService {
  private userServiceUrl: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.userServiceUrl = this.configService.get<string>('USER_SERVICE_URL') || 'http://localhost:3002';
  }

  async findAll(): Promise<ServiceResponse> {
    try {
      const response = await firstValueFrom(
        this.httpService.get<any>(`${this.userServiceUrl}/tenants`)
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
        this.httpService.get<any>(`${this.userServiceUrl}/tenants/${id}`)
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

  async create(createTenantDto: any): Promise<ServiceResponse> {
    try {
      const response = await firstValueFrom(
        this.httpService.post<any>(`${this.userServiceUrl}/tenants`, createTenantDto)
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

  async update(id: string, updateTenantDto: any): Promise<ServiceResponse> {
    try {
      const response = await firstValueFrom(
        this.httpService.patch<any>(`${this.userServiceUrl}/tenants/${id}`, updateTenantDto)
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
        this.httpService.delete<any>(`${this.userServiceUrl}/tenants/${id}`)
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
