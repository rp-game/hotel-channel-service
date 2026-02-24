import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBody } from '@nestjs/swagger';
import { PlatformAdminDbService } from './platform-admin-db.service';
import {
  AdminDbOperationDto,
  DbOperationResponseDto,
} from './dto/admin-db-operation.dto';
import { PasswordGuard } from '../common/guards/password.guard';

@ApiTags('Platform Admin - Database')
@Controller('admin/db')
export class PlatformAdminDbController {
  constructor(private readonly adminDbService: PlatformAdminDbService) {}

  /**
   * @endpoint POST /admin/db/execute
   * @summary Execute database operations (migrate, seed, or both)
   * @description
   * Unified endpoint to execute migrations and/or seeding across services.
   * Requires ADMIN_PASSWORD header for security.
   *
   * @param_operation: 'migrate' | 'seed' | 'migrate_and_seed'
   * @param_reset: boolean (optional) - For seed: if true, truncates tables before seeding
   * @param_targetService: string (optional) - Target service or 'all' for all services
   *
   * @example
   * POST /admin/db/execute
   * Header: X-Admin-Password: your-secret-password
   * Body: {
   *   "operation": "migrate_and_seed",
   *   "reset": false,
   *   "targetService": "all"
   * }
   *
   * @returns DbOperationResponseDto with results from each service
   */
  @Post('execute')
  @HttpCode(HttpStatus.OK)
  @UseGuards(PasswordGuard)
  @ApiOperation({
    summary: 'Execute database operations (migrate/seed)',
    description:
      'Execute migrations and/or seeding across services. Requires admin authentication.',
  })
  @ApiBody({
    type: AdminDbOperationDto,
    description: 'Database operation request',
    examples: {
      migrateAll: {
        summary: 'Migrate all services',
        value: {
          operation: 'migrate',
          targetService: 'all',
        },
      },
      seedAll: {
        summary: 'Seed all services',
        value: {
          operation: 'seed',
          reset: false,
          targetService: 'all',
        },
      },
      resetAndSeedAuth: {
        summary: 'Reset and seed auth-service only',
        value: {
          operation: 'seed',
          reset: true,
          targetService: 'auth-service',
        },
      },
      migrateAndSeedAll: {
        summary: 'Migrate and seed all services',
        value: {
          operation: 'migrate_and_seed',
          targetService: 'all',
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Database operations executed',
    type: DbOperationResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Invalid or missing admin password',
  })
  async executeDbOperation(
    @Body() dto: AdminDbOperationDto,
  ): Promise<DbOperationResponseDto> {
    return this.adminDbService.executeDbOperation(dto);
  }
}
