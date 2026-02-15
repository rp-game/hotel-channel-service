import { Injectable, Inject } from '@nestjs/common';
import type { NatsResponse } from '@hotel/contracts/common';
import { ClientProxy } from '@nestjs/microservices';
import { Observable, firstValueFrom } from 'rxjs';
import { map } from 'rxjs/operators';
import { NATS_SERVICE } from '../config/services';

// ============================================================================
// IMPORT FROM CONTRACTS - Single Source of Truth
// ============================================================================
import {
  CreateUserDto,
  UpdateUserDto,
  UserDto,
  UserListResponseDto,
  UserStatsResponseDto
} from '@hotel/contracts/user/rest';

// Types from user-service
export { NatsResponse } from '@hotel/contracts/common';

@Injectable()
export class UsersService {
  constructor(@Inject(NATS_SERVICE) private readonly natsClient: ClientProxy) {}

  findAll(params: { tenantId?: string; page?: number; limit?: number }): Observable<
    NatsResponse<{
      data: any[];
      total: number;
      page: number;
      limit: number;
    }>
  > {
    return this.natsClient.send<
      NatsResponse<{
        data: any[];
        total: number;
        page: number;
        limit: number;
      }>,
      { tenantId?: string; page?: number; limit?: number }
    >('user.findAll', params);
  }

  findOne(id: string): Observable<NatsResponse<{ user: any }>> {
    return this.natsClient.send<NatsResponse<{ user: any }>, { id: string }>(
      'user.findOne',
      { id },
    );
  }

  create(createUserDto: CreateUserDto): Observable<NatsResponse<{ user: any }>> {
    return this.natsClient.send<NatsResponse<{ user: any }>, CreateUserDto>(
      'user.create',
      createUserDto,
    );
  }

  async update(id: string, updateUserDto: any) {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<
          NatsResponse<{ user: any }>,
          { id: string; updateUserDto: any }
        >('user.update', { id, updateUserDto }),
      );
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: 500,
        error: (error as Error).message || 'Internal Server Error',
      };
    }
  }

  async remove(id: string) {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<
          NatsResponse<{ success: boolean; message: string }>,
          { id: string }
        >('user.remove', { id }),
      );
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: 500,
        error: (error as Error).message || 'Internal Server Error',
      };
    }
  }

  getStaff(params: {
    hotelId?: string;
    roles?: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Observable<NatsResponse<{ data: UserDto[]; total: number; page: number; limit: number }>> {
    const payload = {
      hotelId: params.hotelId,
      roles: params.roles ? params.roles.split(',') : undefined,
      staffStatus: params.status,
      page: params.page || 1,
      limit: params.limit || 10,
    };

    return this.natsClient.send<
      NatsResponse<{ data: UserDto[]; total: number; page: number; limit: number }>,
      { hotelId?: string; roles?: string[]; staffStatus?: string; page: number; limit: number }
    >('user.staff.findAll', payload);
  }

  async getUserStats(params: { tenantId?: string; hotelId?: string }) {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<
          NatsResponse<{
            totalUsers: number;
            activeUsers: number;
            staffCount: number;
          }>,
          { tenantId?: string; hotelId?: string }
        >('user.stats', params),
      );
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: 500,
        error: (error as Error).message || 'Internal Server Error',
      };
    }
  }

  async searchUsers(params: {
    query: string;
    tenantId?: string;
    role?: string;
    limit?: number;
  }) {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<
          NatsResponse<{ users: any[]; total: number }>,
          { query: string; tenantId?: string; role?: string; limit?: number }
        >('user.search', params),
      );
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: 500,
        error: (error as Error).message || 'Internal Server Error',
      };
    }
  }

  async assignRoles(params: { userId: string; roles: string[] }) {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<
          NatsResponse<{ user: any; assignedRoles: string[] }>,
          { userId: string; roles: string[] }
        >('user.roles.assign', params),
      );
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: 500,
        error: (error as Error).message || 'Internal Server Error',
      };
    }
  }

  async activateUser(params: { id: string }) {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<
          NatsResponse<{ user: any; message: string }>,
          { id: string }
        >('user.activate', params),
      );
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: 500,
        error: (error as Error).message || 'Internal Server Error',
      };
    }
  }

  async deactivateUser(params: { id: string }) {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<
          NatsResponse<{ user: any; message: string }>,
          { id: string }
        >('user.deactivate', params),
      );
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: 500,
        error: (error as Error).message || 'Internal Server Error',
      };
    }
  }

  async createStaff(createStaffDto: any) {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<
          NatsResponse<{ staff: any; message: string }>,
          any
        >('user.staff.create', createStaffDto),
      );
      return {
        statusCode: 201,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: 500,
        error: (error as Error).message || 'Internal Server Error',
      };
    }
  }

  async findStaffById(params: { id: string }) {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<NatsResponse<{ staff: any }>, { staffId: string }>(
          'user.staff.findOne',
          { staffId: params.id },
        ),
      );
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: 500,
        error: (error as Error).message || 'Internal Server Error',
      };
    }
  }

  async updateStaffStatus(params: { id: string; status: string }) {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<
          NatsResponse<{ staff: any; message: string }>,
          { id: string; status: string }
        >('user.staff.updateStatus', params),
      );
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: 500,
        error: (error as Error).message || 'Internal Server Error',
      };
    }
  }

  async assignStaffToHotel(params: { id: string; hotelId: string }) {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<
          NatsResponse<{ staff: any; message: string }>,
          { id: string; hotelId: string }
        >('user.staff.assignHotel', params),
      );
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: 500,
        error: (error as Error).message || 'Internal Server Error',
      };
    }
  }
}
