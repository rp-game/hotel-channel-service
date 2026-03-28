import {
  Controller,
  Get,
  Param,
  Query,
  Res,
  HttpCode,
  HttpStatus,
  NotFoundException,
} from '@nestjs/common';
import { Response } from 'express';
import { ApiOperation, ApiResponse, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Resource } from '../../casbin/decorators/resource.decorator';
import { Action } from '../../casbin/decorators/action.decorator';
import { ExportService } from './export.service';

@ApiTags('Onboarding')
@Controller('onboarding')
export class ExportController {
  constructor(private readonly exportService: ExportService) {}

  @Get('export/:slug')
  @Resource('tenant_onboarding')
  @Action('read')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Export hotel or chain configuration to YAML by slug' })
  @ApiParam({ name: 'slug', description: 'Tenant slug (hotel or chain)' })
  @ApiQuery({ name: 'format', required: false, enum: ['yaml', 'json'] })
  @ApiResponse({ status: 200, description: 'YAML file download or JSON data' })
  @ApiResponse({ status: 404, description: 'Tenant not found' })
  async exportBySlug(
    @Param('slug') slug: string,
    @Res() res: Response,
    @Query('format') format?: string,
  ) {
    try {
      const result = await this.exportService.exportBySlug(slug);
      this.sendExportResponse(res, result, slug, format);
    } catch (error) {
      if (error.message?.includes('not found')) {
        throw new NotFoundException(`Tenant "${slug}" not found`);
      }
      throw error;
    }
  }

  @Get('export-by-tenant/:tenantId')
  @Resource('tenant_onboarding')
  @Action('read')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Export hotel or chain configuration to YAML by tenant ID' })
  @ApiParam({ name: 'tenantId', description: 'Tenant UUID' })
  @ApiQuery({ name: 'format', required: false, enum: ['yaml', 'json'] })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID — export specific hotel instead of entire chain' })
  async exportByTenantId(
    @Param('tenantId') tenantId: string,
    @Res() res: Response,
    @Query('format') format?: string,
    @Query('hotelId') hotelId?: string,
  ) {
    try {
      const result = await this.exportService.exportByTenantId(tenantId, hotelId);
      this.sendExportResponse(res, result, result.slug, format);
    } catch (error) {
      if (error.message?.includes('not found')) {
        throw new NotFoundException(`Tenant "${tenantId}" not found`);
      }
      throw error;
    }
  }

  private sendExportResponse(
    res: Response,
    result: { yaml: string; type: string; warnings: string[] },
    slug: string,
    format?: string,
  ) {
    if (format === 'json') {
      return res.json({ type: result.type, warnings: result.warnings, data: result.yaml });
    }

    res.setHeader('Content-Type', 'application/x-yaml; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="export-${slug}.yaml"`);
    res.send(result.yaml);
  }
}
