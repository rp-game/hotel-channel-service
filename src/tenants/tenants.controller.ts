import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TenantsService } from './tenants.service';

export interface CreateTenantDto {
  name: string;
  type: 'HOTEL' | 'HOTEL_CHAIN' | 'INDEPENDENT';
  contactEmail: string;
  contactPhone: string;
  address: string;
  city: string;
  country: string;
  subscriptionPlan: 'BASIC' | 'PREMIUM' | 'ENTERPRISE';
  status: 'ACTIVE' | 'INACTIVE' | 'PENDING' | 'SUSPENDED';
}

export interface UpdateTenantDto extends Partial<CreateTenantDto> {}

@Controller('tenants')
@UseGuards(JwtAuthGuard)
export class TenantsController {
  constructor(private readonly tenantsService: TenantsService) {}

  @Get()
  async getAllTenants(
    @Query('country') country?: string,
    @Query('city') city?: string,
    @Query('status') status?: string,
    @Query('type') type?: string,
  ) {
    return this.tenantsService.getAllTenants({
      country,
      city,
      status,
      type,
    });
  }

  @Get(':id')
  async getTenantById(@Param('id') id: string) {
    return this.tenantsService.getTenantById(id);
  }

  @Post()
  async createTenant(@Body() createTenantDto: CreateTenantDto) {
    return this.tenantsService.createTenant(createTenantDto);
  }

  @Patch(':id')
  async updateTenant(
    @Param('id') id: string,
    @Body() updateTenantDto: UpdateTenantDto,
  ) {
    return this.tenantsService.updateTenant(id, updateTenantDto);
  }

  @Delete(':id')
  async deleteTenant(@Param('id') id: string) {
    return this.tenantsService.deleteTenant(id);
  }

  @Post(':id/settings')
  async updateTenantSettings(
    @Param('id') id: string,
    @Body() settings: any,
  ) {
    return this.tenantsService.updateTenantSettings(id, settings);
  }

  @Get(':id/settings')
  async getTenantSettings(@Param('id') id: string) {
    return this.tenantsService.getTenantSettings(id);
  }
}