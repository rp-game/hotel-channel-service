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
  HttpStatus
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TenantsService } from './tenants.service';
import {
  CreateTenantDto,
  UpdateTenantDto,
  UpdateTenantSettingsDto
} from './dto/tenants-request.dto';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { firstValueFrom } from 'rxjs';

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
    const response = await firstValueFrom(this.tenantsService.getAllTenants({
      country,
      city,
      status,
      type,
    }));
    return handleNatsResponse(response, 'Failed to get tenants', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get(':id')
  async getTenantById(@Param('id') id: string) {
    const response = await firstValueFrom(this.tenantsService.getTenantById(id));
    return handleNatsResponse(response, 'Failed to get tenant', HttpStatus.NOT_FOUND);
  }

  @Post()
  async createTenant(@Body() createTenantDto: CreateTenantDto) {
    const response = await firstValueFrom(this.tenantsService.createTenant(createTenantDto));
    return handleNatsResponse(response, 'Failed to create tenant', HttpStatus.BAD_REQUEST);
  }

  @Patch(':id')
  async updateTenant(
    @Param('id') id: string,
    @Body() updateTenantDto: UpdateTenantDto,
  ) {
    const response = await firstValueFrom(this.tenantsService.updateTenant(id, updateTenantDto));
    return handleNatsResponse(response, 'Failed to update tenant', HttpStatus.BAD_REQUEST);
  }

  @Delete(':id')
  async deleteTenant(@Param('id') id: string) {
    const response = await firstValueFrom(this.tenantsService.deleteTenant(id));
    return handleNatsResponse(response, 'Failed to delete tenant', HttpStatus.BAD_REQUEST);
  }

  @Post(':id/settings')
  async updateTenantSettings(
    @Param('id') id: string,
    @Body() settings: UpdateTenantSettingsDto,
  ) {
    const response = await firstValueFrom(this.tenantsService.updateTenantSettings(id, settings));
    return handleNatsResponse(response, 'Failed to update tenant settings', HttpStatus.BAD_REQUEST);
  }

  @Get(':id/settings')
  async getTenantSettings(@Param('id') id: string) {
    const response = await firstValueFrom(this.tenantsService.getTenantSettings(id));
    return handleNatsResponse(response, 'Failed to get tenant settings', HttpStatus.INTERNAL_SERVER_ERROR);
  }
}