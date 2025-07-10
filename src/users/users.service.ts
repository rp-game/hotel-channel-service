import { Injectable, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { ServiceResponse } from '../common/interfaces/service-response.interface';
import { NATS_SERVICE } from '../config/services';

@Injectable()
export class UsersService {
  constructor(
    @Inject(NATS_SERVICE) private readonly natsClient: ClientProxy,
  ) {}

  async findAll(params: { tenantId?: string; page?: number; limit?: number }): Promise<ServiceResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send('user.findAll', params)
      );
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: 500,
        error: error.message || 'Internal Server Error',
      };
    }
  }

  async findOne(id: string): Promise<ServiceResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send('user.findOne', { id })
      );
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: 500,
        error: error.message || 'Internal Server Error',
      };
    }
  }

  async create(createUserDto: any): Promise<ServiceResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send('user.create', createUserDto)
      );
      return {
        statusCode: 201,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: 500,
        error: error.message || 'Internal Server Error',
      };
    }
  }

  async update(id: string, updateUserDto: any): Promise<ServiceResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send('user.update', { id, updateUserDto })
      );
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: 500,
        error: error.message || 'Internal Server Error',
      };
    }
  }

  async remove(id: string): Promise<ServiceResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send('user.remove', { id })
      );
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: 500,
        error: error.message || 'Internal Server Error',
      };
    }
  }

  async getStaff(params: { hotelId?: string; roles?: string; status?: string }): Promise<ServiceResponse> {
    try {
      const payload = {
        hotelId: params.hotelId,
        roles: params.roles ? params.roles.split(',') : undefined,
        staffStatus: params.status,
      };
      
      const response = await firstValueFrom(
        this.natsClient.send('user.staff.findAll', payload)
      );
      
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: 500,
        error: error.message || 'Internal Server Error',
      };
    }
  }

  async getUserStats(params: { tenantId?: string; hotelId?: string }): Promise<ServiceResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send('user.stats', params)
      );
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: 500,
        error: error.message || 'Internal Server Error',
      };
    }
  }

  async searchUsers(params: { query: string; tenantId?: string; role?: string; limit?: number }): Promise<ServiceResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send('user.search', params)
      );
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: 500,
        error: error.message || 'Internal Server Error',
      };
    }
  }

  async assignRoles(params: { userId: string; roles: string[] }): Promise<ServiceResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send('user.roles.assign', params)
      );
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: 500,
        error: error.message || 'Internal Server Error',
      };
    }
  }

  async activateUser(params: { id: string }): Promise<ServiceResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send('user.activate', params)
      );
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: 500,
        error: error.message || 'Internal Server Error',
      };
    }
  }

  async deactivateUser(params: { id: string }): Promise<ServiceResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send('user.deactivate', params)
      );
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: 500,
        error: error.message || 'Internal Server Error',
      };
    }
  }

  async createStaff(createStaffDto: any): Promise<ServiceResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send('user.staff.create', createStaffDto)
      );
      return {
        statusCode: 201,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: 500,
        error: error.message || 'Internal Server Error',
      };
    }
  }

  async findStaffById(params: { id: string }): Promise<ServiceResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send('user.staff.findOne', params)
      );
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: 500,
        error: error.message || 'Internal Server Error',
      };
    }
  }

  async updateStaffStatus(params: { id: string; status: string }): Promise<ServiceResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send('user.staff.updateStatus', params)
      );
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: 500,
        error: error.message || 'Internal Server Error',
      };
    }
  }

  async assignStaffToHotel(params: { id: string; hotelId: string }): Promise<ServiceResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send('user.staff.assignHotel', params)
      );
      return {
        statusCode: 200,
        data: response,
      };
    } catch (error) {
      return {
        statusCode: 500,
        error: error.message || 'Internal Server Error',
      };
    }
  }
}
