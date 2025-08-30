import { Body, Controller, Delete, Get, Param, Patch, Post, Put, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBearerAuth } from '@nestjs/swagger';
import { TenantsService } from './tenants.service';
import { Resource } from '../auth/decorators/resource.decorator';
import { Action } from '../auth/decorators/action.decorator';
import { CreateTenantDto, UpdateTenantDto, TenantResponseDto } from '../tenants/dto/tenants-request.dto';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { firstValueFrom } from 'rxjs';

@ApiTags('tenants')
@ApiBearerAuth('JWT-auth')
@Controller('tenants')
export class TenantsController {
  constructor(private readonly tenantsService: TenantsService) {}

  @Get()
  @Resource('tenant')
  @Action('read')
  @ApiOperation({ summary: 'Get all tenants' })
  @ApiResponse({ status: 200, description: 'Return all tenants', type: [TenantResponseDto] })
  async findAll() {
    const response = await firstValueFrom(this.tenantsService.findAll());
    return handleNatsResponse(response, 'Failed to get tenants', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get(':id')
  @Resource('tenant')
  @Action('read')
  @ApiOperation({ summary: 'Get a tenant by ID' })
  @ApiParam({ name: 'id', description: 'Tenant ID' })
  @ApiResponse({ status: 200, description: 'Return the tenant', type: TenantResponseDto })
  @ApiResponse({ status: 404, description: 'Tenant not found' })
  async findOne(@Param('id') id: string) {
    const response = await firstValueFrom(this.tenantsService.findOne(id));
    return handleNatsResponse(response, 'Failed to get tenant', HttpStatus.NOT_FOUND);
  }

  @Post()
  @Resource('tenant')
  @Action('create')
  @ApiOperation({ summary: 'Create a new tenant' })
  @ApiResponse({ status: 201, description: 'Tenant created successfully', type: TenantResponseDto })
  async create(@Body() createTenantDto: CreateTenantDto) {
    const response = await firstValueFrom(this.tenantsService.create(createTenantDto));
    return handleNatsResponse(response, 'Failed to create tenant', HttpStatus.BAD_REQUEST);
  }

  @Patch(':id')
  @Resource('tenant')
  @Action('update')
  @ApiOperation({ summary: 'Update a tenant (partial)' })
  @ApiParam({ name: 'id', description: 'Tenant ID' })
  @ApiResponse({ status: 200, description: 'Tenant updated successfully', type: TenantResponseDto })
  @ApiResponse({ status: 404, description: 'Tenant not found' })
  async update(@Param('id') id: string, @Body() updateTenantDto: UpdateTenantDto) {
    const response = await firstValueFrom(this.tenantsService.update(id, updateTenantDto));
    return handleNatsResponse(response, 'Failed to update tenant', HttpStatus.BAD_REQUEST);
  }

  @Put(':id')
  @Resource('tenant')
  @Action('update')
  @ApiOperation({ summary: 'Update a tenant (full)' })
  @ApiParam({ name: 'id', description: 'Tenant ID' })
  @ApiResponse({ status: 200, description: 'Tenant updated successfully', type: TenantResponseDto })
  @ApiResponse({ status: 404, description: 'Tenant not found' })
  async updateFull(@Param('id') id: string, @Body() updateTenantDto: UpdateTenantDto) {
    const response = await firstValueFrom(this.tenantsService.update(id, updateTenantDto));
    return handleNatsResponse(response, 'Failed to update tenant', HttpStatus.BAD_REQUEST);
  }

  @Delete(':id')
  @Resource('tenant')
  @Action('delete')
  @ApiOperation({ summary: 'Delete a tenant' })
  @ApiParam({ name: 'id', description: 'Tenant ID' })
  @ApiResponse({ status: 200, description: 'Tenant deleted successfully' })
  @ApiResponse({ status: 404, description: 'Tenant not found' })
  async remove(@Param('id') id: string) {
    const response = await firstValueFrom(this.tenantsService.remove(id));
    return handleNatsResponse(response, 'Failed to delete tenant', HttpStatus.BAD_REQUEST);
  }
}
