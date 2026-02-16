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
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBearerAuth, ApiQuery, ApiBody } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource } from '../casbin/interfaces/casbin.constants';
import { CasbinAction } from '../casbin/interfaces/casbin.constants';
import { TenantsService } from './tenants.service';
// Import from contracts instead of local DTO
import {
  CreateTenantRequestDto,
  UpdateTenantRequestDto,
  DeleteTenantRequestDto,
  TenantResponseDto
} from '@hotel/contracts/user/nats';
import { UpdateTenantSettingsDto } from './dto/tenants-request.dto';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { firstValueFrom } from 'rxjs';

@ApiTags('tenants')
@ApiBearerAuth('JWT-auth')
@Controller('tenants')
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
export class TenantsController {
  constructor(private readonly tenantsService: TenantsService) {}

  /**
   * @endpoint GET /tenants
   * @summary Get all tenants with optional filters
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiQuery(country, city, status, type - all optional), @ApiResponse(200, type: [TenantResponseDto])
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input country?: string, city?: string, status?: string, type?: string
   * @function_output Missing explicit return type (should be Promise<TenantResponseDto[]>)
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 21)
   * @nats_pattern tenants.findAll
   * @nats_request { filters: { country?, city?, status?, type? } }
   * @nats_response Observable<NatsResponse<any>>
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type NO - Missing Promise<TenantResponseDto[]>
   * @uses_handleNatsResponse YES (controller line 74) with firstValueFrom wrapper
   * @response_transformation NO - Direct unwrap from NatsResponse
   *
   * @contract_match PARTIAL
   * @mismatch_details 1) Missing explicit return type; 2) Service uses NatsResponse<any> instead of typed response
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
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
  ): Promise<TenantResponseDto[]> {
    const response = await firstValueFrom(this.tenantsService.getAllTenants({
      country,
      city,
      status,
      type,
    }));
    return handleNatsResponse(response, 'Failed to get tenants', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /tenants/:id
   * @summary Get a tenant by ID
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiParam(id), @ApiResponse(200, type: TenantResponseDto), @ApiResponse(404)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input id: string
   * @function_output Missing explicit return type (should be Promise<TenantResponseDto>)
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 25)
   * @nats_pattern tenants.findById
   * @nats_request { id: string }
   * @nats_response Observable<NatsResponse<any>>
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type NO - Missing Promise<TenantResponseDto>
   * @uses_handleNatsResponse YES (controller line 105) with firstValueFrom wrapper
   * @response_transformation NO - Direct unwrap from NatsResponse
   *
   * @contract_match PARTIAL
   * @mismatch_details 1) Missing explicit return type; 2) Service uses NatsResponse<any> instead of typed response
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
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

  /**
   * @endpoint POST /tenants
   * @summary Create a new tenant
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiBody(CreateTenantRequestDto), @ApiResponse(201, type: TenantResponseDto)
   * @swagger_match YES - All decorators present and correct ✅
   *
   * @function_input createTenantDto: CreateTenantRequestDto
   * @function_output Promise<TenantResponseDto> ✅
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS
   * @nats_pattern tenants.create
   * @nats_request CreateTenantRequestDto (from @hotel/contracts/user/nats)
   * @nats_response Observable<NatsResponse<TenantResponseDto>>
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<TenantResponseDto> ✅
   * @uses_handleNatsResponse YES with firstValueFrom wrapper
   * @response_transformation YES - NatsResponse<TenantResponseDto> → TenantResponseDto
   * @contracts_unified YES - Using shared contract class for both REST and NATS ✅
   *
   * @contract_match YES ✅
   * @contract_details All layers use CreateTenantRequestDto from @hotel/contracts/user/nats
   *
   * @deep_verify yes
   * @verified_date 2026-02-15
   * @unified_contracts YES - Class-based DTO with @ApiProperty decorators
   */
  @Post()
  @ApiOperation({ summary: 'Create a new tenant' })
  @ApiBody({ type: CreateTenantRequestDto })
  @ApiResponse({ status: 201, description: 'Tenant created successfully', type: TenantResponseDto })
  @Resource(CasbinResource.TENANT)
  @Action(CasbinAction.CREATE)
  async createTenant(@Body() createTenantDto: CreateTenantRequestDto): Promise<TenantResponseDto> {
    const response = await firstValueFrom(this.tenantsService.createTenant(createTenantDto));
    return handleNatsResponse(response, 'Failed to create tenant', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint PATCH /tenants/:id
   * @summary Update a tenant (partial)
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiParam(id), @ApiBody(UpdateTenantRequestDto), @ApiResponse(200, type: TenantResponseDto), @ApiResponse(404)
   * @swagger_match YES - All decorators present and correct ✅
   *
   * @function_input id: string, updateTenantDto: UpdateTenantRequestDto
   * @function_output Promise<TenantResponseDto> ✅
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS
   * @nats_pattern tenants.update
   * @nats_request UpdateTenantRequestDto (from @hotel/contracts/user/nats)
   * @nats_response Observable<NatsResponse<TenantResponseDto>>
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type YES - Promise<TenantResponseDto> ✅
   * @uses_handleNatsResponse YES with firstValueFrom wrapper
   * @response_transformation YES - NatsResponse<TenantResponseDto> → TenantResponseDto
   * @contracts_unified YES - Using shared contract class for both REST and NATS ✅
   *
   * @contract_match YES ✅
   * @contract_details All layers use UpdateTenantRequestDto from @hotel/contracts/user/nats
   *
   * @deep_verify yes
   * @verified_date 2026-02-15
   * @unified_contracts YES - Class-based DTO with @ApiProperty decorators
   */
  @Patch(':id')
  @ApiOperation({ summary: 'Update a tenant (partial)' })
  @ApiParam({ name: 'id', description: 'Tenant ID' })
  @ApiBody({ type: UpdateTenantRequestDto })
  @ApiResponse({ status: 200, description: 'Tenant updated successfully', type: TenantResponseDto })
  @ApiResponse({ status: 404, description: 'Tenant not found' })
  @Resource(CasbinResource.TENANT)
  @Action(CasbinAction.UPDATE)
  async updateTenant(
    @Param('id') id: string,
    @Body() updateTenantDto: UpdateTenantRequestDto,
  ): Promise<TenantResponseDto> {
    // Merge id from path parameter into DTO for NATS pattern
    const requestDto: UpdateTenantRequestDto = { ...updateTenantDto, id };
    const response = await firstValueFrom(this.tenantsService.updateTenant(requestDto));
    return handleNatsResponse(response, 'Failed to update tenant', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint DELETE /tenants/:id
   * @summary Delete a tenant
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiParam(id), @ApiResponse(200), @ApiResponse(404)
   * @swagger_match YES - All decorators present (no response type expected for DELETE)
   *
   * @function_input id: string
   * @function_output Missing explicit return type (should be Promise<void> or Promise<DeleteResponseDto>)
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 37)
   * @nats_pattern tenants.delete
   * @nats_request { id: string }
   * @nats_response Observable<NatsResponse<any>>
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type NO - Missing explicit return type
   * @uses_handleNatsResponse YES (controller line 196) with firstValueFrom wrapper
   * @response_transformation NO - Direct unwrap from NatsResponse
   *
   * @contract_match PARTIAL
   * @mismatch_details 1) Missing explicit return type; 2) Service uses NatsResponse<any> instead of typed response
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Delete(':id')
  @ApiOperation({ summary: 'Delete a tenant' })
  @ApiParam({ name: 'id', description: 'Tenant ID' })
  @ApiResponse({ status: 200, description: 'Tenant deleted successfully' })
  @ApiResponse({ status: 404, description: 'Tenant not found' })
  @Resource(CasbinResource.TENANT)
  @Action(CasbinAction.DELETE)
  async deleteTenant(@Param('id') id: string): Promise<void> {
    const response = await firstValueFrom(this.tenantsService.deleteTenant(id));
    return handleNatsResponse(response, 'Failed to delete tenant', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint POST /tenants/:id/settings
   * @summary Update tenant settings
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiParam(id), @ApiResponse(200, description only - no type)
   * @swagger_match PARTIAL - Missing @ApiBody decorator and response type
   *
   * @function_input id: string, settings: UpdateTenantSettingsDto
   * @function_output Missing explicit return type (should be Promise<UpdateSettingsResponseDto>)
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 41)
   * @nats_pattern tenants.updateSettings
   * @nats_request { id, settings }
   * @nats_response Observable<NatsResponse<any>>
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type NO - Missing explicit return type
   * @uses_handleNatsResponse YES (controller line 228) with firstValueFrom wrapper
   * @response_transformation NO - Direct unwrap from NatsResponse
   *
   * @contract_match PARTIAL
   * @mismatch_details 1) Missing @ApiBody decorator; 2) Missing @ApiResponse type; 3) Missing explicit return type; 4) Service uses NatsResponse<any> instead of typed response
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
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

  /**
   * @endpoint GET /tenants/:id/settings
   * @summary Get tenant settings
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiParam(id), @ApiResponse(200, description only - no type)
   * @swagger_match PARTIAL - Missing response type in @ApiResponse
   *
   * @function_input id: string
   * @function_output Missing explicit return type (should be Promise<TenantSettingsResponseDto>)
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 45)
   * @nats_pattern tenants.getSettings
   * @nats_request { id: string }
   * @nats_response Observable<NatsResponse<any>>
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type NO - Missing explicit return type
   * @uses_handleNatsResponse YES (controller line 257) with firstValueFrom wrapper
   * @response_transformation NO - Direct unwrap from NatsResponse
   *
   * @contract_match PARTIAL
   * @mismatch_details 1) Missing @ApiResponse type; 2) Missing explicit return type; 3) Service uses NatsResponse<any> instead of typed response
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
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