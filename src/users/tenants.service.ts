import { Injectable, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { ServiceResponse } from '../common/interfaces/service-response.interface';
import { NATS_SERVICE } from '../config/services';

@Injectable()
export class TenantsService {
  constructor(
    @Inject(NATS_SERVICE) private readonly natsClient: ClientProxy,
  ) {}

  async findAll(): Promise<ServiceResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send('tenants.findAll', {})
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
        this.natsClient.send('tenants.findById', { id })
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

  async create(createTenantDto: any): Promise<ServiceResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send('tenants.create', createTenantDto)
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

  async update(id: string, updateTenantDto: any): Promise<ServiceResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send('tenants.update', { id, ...updateTenantDto })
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
        this.natsClient.send('tenants.delete', { id })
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
