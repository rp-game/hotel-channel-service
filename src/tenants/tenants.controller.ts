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
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource } from '../casbin/interfaces/casbin.constants';
import { CasbinAction } from '../casbin/interfaces/casbin.constants';
import { TenantsService } from './tenants.service';
import {
  CreateTenantDto,
  UpdateTenantDto,
  UpdateTenantSettingsDto,
  TenantResponseDto
} from './dto/tenants-request.dto';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { firstValueFrom } from 'rxjs';

@ApiTags('tenants')
@ApiBearerAuth('JWT-auth')
@Controller('tenants')
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
export class TenantsController {
  constructor(private readonly tenantsService: TenantsService) {}

  @Get()
  @ApiOperation({ summary: 'Get all tenants with optional filters' })
  @ApiQuery({ name: 'country', required: false, description: 'Filter by country' })
  @ApiQuery({ name: 'city', required: false, description: 'Filter by city' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter by status' })
  @ApiQuery({ name: 'type', required: false, description: 'Filter by tenant type' })
  @ApiResponse({ status: 200, description: 'Return all tenants', type: [TenantResponseDto] })
  @Resource(CasbinResource.TENANT)
  @Action(CasbinAction.READ)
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
  @ApiOperation({ summary: 'Get a tenant by ID' })
  @ApiParam({ name: 'id', description: 'Tenant ID' })
  @ApiResponse({ status: 200, description: 'Return the tenant', type: TenantResponseDto })
  @ApiResponse({ status: 404, description: 'Tenant not found' })
  @Resource(CasbinResource.TENANT)
  @Action(CasbinAction.READ)
  async getTenantById(@Param('id') id: string) {
    const response = await firstValueFrom(this.tenantsService.getTenantById(id));
    return handleNatsResponse(response, 'Failed to get tenant', HttpStatus.NOT_FOUND);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new tenant' })
  @ApiResponse({ status: 201, description: 'Tenant created successfully', type: TenantResponseDto })
  @Resource(CasbinResource.TENANT)
  @Action(CasbinAction.CREATE)
  async createTenant(@Body() createTenantDto: CreateTenantDto) {
    const response = await firstValueFrom(this.tenantsService.createTenant(createTenantDto));
    return handleNatsResponse(response, 'Failed to create tenant', HttpStatus.BAD_REQUEST);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a tenant (partial)' })
  @ApiParam({ name: 'id', description: 'Tenant ID' })
  @ApiResponse({ status: 200, description: 'Tenant updated successfully', type: TenantResponseDto })
  @ApiResponse({ status: 404, description: 'Tenant not found' })
  @Resource(CasbinResource.TENANT)
  @Action(CasbinAction.UPDATE)
  async updateTenant(
    @Param('id') id: string,
    @Body() updateTenantDto: UpdateTenantDto,
  ) {
    const response = await firstValueFrom(this.tenantsService.updateTenant(id, updateTenantDto));
    return handleNatsResponse(response, 'Failed to update tenant', HttpStatus.BAD_REQUEST);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a tenant' })
  @ApiParam({ name: 'id', description: 'Tenant ID' })
  @ApiResponse({ status: 200, description: 'Tenant deleted successfully' })
  @ApiResponse({ status: 404, description: 'Tenant not found' })
  @Resource(CasbinResource.TENANT)
  @Action(CasbinAction.DELETE)
  async deleteTenant(@Param('id') id: string) {
    const response = await firstValueFrom(this.tenantsService.deleteTenant(id));
    return handleNatsResponse(response, 'Failed to delete tenant', HttpStatus.BAD_REQUEST);
  }

  @Post(':id/settings')
  @ApiOperation({ summary: 'Update tenant settings' })
  @ApiParam({ name: 'id', description: 'Tenant ID' })
  @ApiResponse({ status: 200, description: 'Tenant settings updated successfully' })
  @Resource(CasbinResource.TENANT)
  @Action(CasbinAction.UPDATE)
  async updateTenantSettings(
    @Param('id') id: string,
    @Body() settings: UpdateTenantSettingsDto,
  ) {
    const response = await firstValueFrom(this.tenantsService.updateTenantSettings(id, settings));
    return handleNatsResponse(response, 'Failed to update tenant settings', HttpStatus.BAD_REQUEST);
  }

  @Get(':id/settings')
  @ApiOperation({ summary: 'Get tenant settings' })
  @ApiParam({ name: 'id', description: 'Tenant ID' })
  @ApiResponse({ status: 200, description: 'Tenant settings retrieved successfully' })
  @Resource(CasbinResource.TENANT)
  @Action(CasbinAction.READ)
  async getTenantSettings(@Param('id') id: string) {
    const response = await firstValueFrom(this.tenantsService.getTenantSettings(id));
    return handleNatsResponse(response, 'Failed to get tenant settings', HttpStatus.INTERNAL_SERVER_ERROR);
  }
}