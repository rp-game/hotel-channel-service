import { Injectable, Logger } from '@nestjs/common';
import * as Mustache from 'mustache';
import * as fs from 'fs';
import * as path from 'path';
import { ExportDataCollectorService } from './export-data-collector.service';
import { ExportReverseMapperService } from './export-reverse-mapper.service';

@Injectable()
export class ExportService {
  private readonly logger = new Logger(ExportService.name);
  private hotelTemplate: string;
  private chainTemplate: string;

  constructor(
    private readonly dataCollector: ExportDataCollectorService,
    private readonly reverseMapper: ExportReverseMapperService,
  ) {
    // Load templates from src/ directory (same pattern as casbin/model/policy.csv)
    const templateDir = path.join(process.cwd(), 'src/onboarding/export/templates');
    this.hotelTemplate = fs.readFileSync(path.join(templateDir, 'hotel.yaml.mustache'), 'utf8');
    this.chainTemplate = fs.readFileSync(path.join(templateDir, 'chain.yaml.mustache'), 'utf8');
  }

  async exportBySlug(
    slug: string,
  ): Promise<{ yaml: string; type: 'hotel' | 'chain'; warnings: string[] }> {
    const tenant = await this.dataCollector.resolveTenant(slug);
    return this.exportTenant(tenant);
  }

  async exportByTenantId(
    tenantId: string,
    hotelId?: string,
  ): Promise<{ yaml: string; type: 'hotel' | 'chain'; slug: string; warnings: string[] }> {
    const tenant = await this.dataCollector.resolveTenantById(tenantId);

    // If hotelId provided (chain owner selected a specific hotel), export that hotel only
    if (hotelId && tenant.type === 'HOTEL_CHAIN') {
      const result = await this.exportSingleHotelFromChain(tenant, hotelId);
      return { ...result, slug: tenant.slug };
    }

    const result = await this.exportTenant(tenant);
    return { ...result, slug: tenant.slug };
  }

  private async exportSingleHotelFromChain(
    chainTenant: any,
    hotelId: string,
  ): Promise<{ yaml: string; type: 'hotel' | 'chain'; warnings: string[] }> {
    // Find hotel entity by ID
    const allHotels = await this.dataCollector.findHotelsByChain(chainTenant.id);
    const hotel = allHotels.find((h: any) => h.id === hotelId);
    if (!hotel) {
      throw new Error(`Hotel ${hotelId} not found in chain ${chainTenant.id}`);
    }

    const rawData = await this.dataCollector.collectHotelData(chainTenant.id, hotelId);
    const yamlData = this.reverseMapper.mapHotelExport(chainTenant, hotel, rawData);
    const yaml = Mustache.render(this.hotelTemplate, yamlData);
    return { yaml, type: 'hotel', warnings: rawData.warnings };
  }

  private async exportTenant(
    tenant: any,
  ): Promise<{ yaml: string; type: 'hotel' | 'chain'; warnings: string[] }> {

    if (tenant.type === 'HOTEL_CHAIN') {
      return this.exportChain(tenant);
    } else {
      return this.exportHotel(tenant);
    }
  }

  private async exportHotel(
    tenant: any,
  ): Promise<{ yaml: string; type: 'hotel' | 'chain'; warnings: string[] }> {
    // 1. Find hotel entity
    const hotel = await this.dataCollector.findHotel(tenant.id, tenant);
    // 2. Collect all data in parallel — use hotel's tenantId (may differ from tenant.id for chain sub-hotels)
    const effectiveTenantId = hotel.tenantId || tenant.id;
    const rawData = await this.dataCollector.collectHotelData(effectiveTenantId, hotel.id);
    // 3. Reverse map to YAML shape
    const yamlData = this.reverseMapper.mapHotelExport(tenant, hotel, rawData);
    // 4. Render template
    const yaml = Mustache.render(this.hotelTemplate, yamlData);
    return { yaml, type: 'hotel', warnings: rawData.warnings };
  }

  private async exportChain(
    tenant: any,
  ): Promise<{ yaml: string; type: 'hotel' | 'chain'; warnings: string[] }> {
    // 1. Find all hotels under chain
    const hotels = await this.dataCollector.findHotelsByChain(tenant.id);
    // 2. Collect chain-level data
    const chainData = await this.dataCollector.collectChainLevelData(tenant.id);
    // 3. Collect per-hotel data
    const hotelDataList = await Promise.all(
      hotels.map((h) => this.dataCollector.collectHotelData(tenant.id, h.id)),
    );
    // 4. Reverse map
    const yamlData = this.reverseMapper.mapChainExport(
      tenant,
      hotels,
      chainData,
      hotelDataList,
    );
    // 5. Render
    const yaml = Mustache.render(this.chainTemplate, yamlData);
    const allWarnings = [
      ...chainData.warnings,
      ...hotelDataList.flatMap((d) => d.warnings),
    ];
    return { yaml, type: 'chain', warnings: allWarnings };
  }
}
