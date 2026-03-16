import { Injectable, Logger } from '@nestjs/common';
import { CmsProtobufService } from '../../cms/cms-protobuf.service';
import { OnboardingContext, WebsiteYaml } from '../onboarding.interfaces';
import { OnboardingMapperService } from '../onboarding-mapper.service';

@Injectable()
export class CmsStep {
  private readonly logger = new Logger(CmsStep.name);

  constructor(
    private readonly cmsProtobuf: CmsProtobufService,
    private readonly mapper: OnboardingMapperService,
  ) {}

  async execute(
    website: WebsiteYaml,
    ctx: OnboardingContext,
  ): Promise<void> {
    if (!website) return;

    const organizerId = ctx.hotelCode;
    if (!organizerId) {
      ctx.warnings.push('Skipping CMS setup — hotel code not resolved');
      return;
    }

    // 1. Update organizer settings (theme + menus)
    if (website.settings) {
      await this.updateSettings(website.settings, ctx);
    }

    // 2. Create pages
    if (website.pages) {
      for (const page of website.pages) {
        await this.createPage(page, organizerId, ctx);
      }
    }

    // Gallery images are uploaded separately via CMS image upload
    // Skipping gallery for now — requires actual image data, not just URLs
    if (website.gallery?.length) {
      ctx.warnings.push(
        `${website.gallery.length} gallery images listed but not uploaded (requires image data)`,
      );
    }
  }

  private async updateSettings(
    settings: any,
    ctx: OnboardingContext,
  ): Promise<void> {
    try {
      const orgSlug = ctx.tenantSlug;

      // Build settings JSON from theme + menus
      const settingsData: Record<string, any> = {};

      if (settings.theme) {
        settingsData.theme = this.mapper.snakeToCamelDeep(settings.theme);
      }

      if (settings.menus) {
        settingsData.menus = settings.menus.map((menu: any) => ({
          id: menu.id,
          label: menu.label,
          items: menu.items,
        }));
      }

      this.logger.log(`Updating CMS settings for org: ${orgSlug}`);

      await this.cmsProtobuf.updateOrganizerSettings(
        orgSlug,
        JSON.stringify(settingsData),
      );

      ctx.created.push({
        step: 'cms',
        entityType: 'OrganizerSettings',
        id: orgSlug,
        name: 'Site Settings',
      });
    } catch (e) {
      ctx.errors.push({
        step: 'cms',
        message: `Failed to update CMS settings: ${e.message}`,
      });
    }
  }

  private async createPage(
    page: any,
    organizerId: number,
    ctx: OnboardingContext,
  ): Promise<void> {
    try {
      this.logger.log(`Creating CMS page: ${page.slug}`);

      // Convert multilingual content maps to protobuf format
      const pageData = {
        organizerId,
        slug: page.slug,
        title: page.title || {},
        content: page.content || {},
        excerpt: page.excerpt || {},
        status: page.status || 'draft',
        metadata: page.metadata ? JSON.stringify(this.mapper.snakeToCamelDeep(page.metadata)) : undefined,
      };

      const response = await this.cmsProtobuf.createPage(pageData as any);

      ctx.created.push({
        step: 'cms',
        entityType: 'Page',
        id: (response as any)?.page?.id || page.slug,
        name: page.title?.en || page.slug,
      });
    } catch (e) {
      ctx.errors.push({
        step: 'cms',
        message: `Failed to create CMS page "${page.slug}": ${e.message}`,
      });
    }
  }
}
