import { Injectable, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class TenantsService {
  constructor(
    @Inject('USER_SERVICE') private readonly userClient: ClientProxy,
    @Inject('CRM_SERVICE') private readonly crmClient: ClientProxy,
  ) {}

  async getAllTenants(filters?: {
    country?: string;
    city?: string;
    status?: string;
    type?: string;
  }) {
    return firstValueFrom(
      this.userClient.send('tenants.findAll', { filters }),
    );
  }

  async getTenantById(id: string) {
    return firstValueFrom(
      this.userClient.send('tenants.findById', { id }),
    );
  }

  async createTenant(createTenantDto: any) {
    return firstValueFrom(
      this.userClient.send('tenants.create', createTenantDto),
    );
  }

  async updateTenant(id: string, updateTenantDto: any) {
    return firstValueFrom(
      this.userClient.send('tenants.update', { id, ...updateTenantDto }),
    );
  }

  async deleteTenant(id: string) {
    return firstValueFrom(
      this.userClient.send('tenants.delete', { id }),
    );
  }

  async updateTenantSettings(id: string, settings: any) {
    return firstValueFrom(
      this.userClient.send('tenants.updateSettings', { id, settings }),
    );
  }

  async getTenantSettings(id: string) {
    return firstValueFrom(
      this.userClient.send('tenants.getSettings', { id }),
    );
  }
}