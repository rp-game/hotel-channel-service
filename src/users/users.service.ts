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
        this.natsClient.send('user.update', { id, ...updateUserDto })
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
        this.natsClient.send('user.delete', { id })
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
        status: params.status,
      };
      
      const response = await firstValueFrom(
        this.natsClient.send('users.staff.findByHotel', payload)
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
