import { Injectable, Logger } from '@nestjs/common';
import { OnboardingValidatorService, ParsedTemplate } from './onboarding-validator.service';
import { TenantStep } from './steps/tenant.step';
import { HotelStep } from './steps/hotel.step';
import { RoomTypeStep } from './steps/room-type.step';
import { PricingStep } from './steps/pricing.step';
import { HousekeepingStep } from './steps/housekeeping.step';
import { LoyaltyStep } from './steps/loyalty.step';
import { StaffStep } from './steps/staff.step';
import { CmsStep } from './steps/cms.step';
import { SegmentationStep } from './steps/segmentation.step';
import {
  OnboardingContext,
  OnboardingResult,
  OnboardingHotelYaml,
  OnboardingChainYaml,
} from './onboarding.interfaces';

@Injectable()
export class OnboardingService {
  private readonly logger = new Logger(OnboardingService.name);

  constructor(
    private readonly validator: OnboardingValidatorService,
    private readonly tenantStep: TenantStep,
    private readonly hotelStep: HotelStep,
    private readonly roomTypeStep: RoomTypeStep,
    private readonly pricingStep: PricingStep,
    private readonly housekeepingStep: HousekeepingStep,
    private readonly loyaltyStep: LoyaltyStep,
    private readonly staffStep: StaffStep,
    private readonly cmsStep: CmsStep,
    private readonly segmentationStep: SegmentationStep,
  ) {}

  async importOnboarding(
    yamlContent: string,
    dryRun: boolean = false,
  ): Promise<OnboardingResult> {
    // 1. Parse YAML
    const parsed = this.validator.parseYaml(yamlContent);

    // 2. Validate structure
    const validationErrors =
      parsed.type === 'hotel'
        ? this.validator.validateHotelTemplate(parsed.data as OnboardingHotelYaml)
        : this.validator.validateChainTemplate(parsed.data as OnboardingChainYaml);

    if (validationErrors.length > 0) {
      return {
        success: false,
        templateType: parsed.type,
        dryRun,
        created: [],
        errors: validationErrors.map((msg) => ({ step: 'validation', message: msg })),
        warnings: [],
      };
    }

    // 3. Pre-validate slugs
    const slugChecks = this.collectSlugs(parsed);
    const slugErrors = await this.validator.validateSlugs(slugChecks);

    if (slugErrors.length > 0) {
      return {
        success: false,
        templateType: parsed.type,
        dryRun,
        created: [],
        errors: slugErrors.map((msg) => ({ step: 'slug-check', message: msg })),
        warnings: [],
      };
    }

    // 4. If dry run, return validation success
    if (dryRun) {
      return {
        success: true,
        templateType: parsed.type,
        dryRun: true,
        created: [],
        errors: [],
        warnings: ['Dry run — no entities created'],
      };
    }

    // 5. Execute
    if (parsed.type === 'hotel') {
      return this.executeHotelImport(parsed.data as OnboardingHotelYaml);
    } else {
      return this.executeChainImport(parsed.data as OnboardingChainYaml);
    }
  }

  private collectSlugs(parsed: ParsedTemplate): Array<{ slug: string; label: string }> {
    const slugs: Array<{ slug: string; label: string }> = [];

    if (parsed.type === 'hotel') {
      const data = parsed.data as OnboardingHotelYaml;
      slugs.push({ slug: data.hotel.slug, label: 'Hotel' });
    } else {
      const data = parsed.data as OnboardingChainYaml;
      slugs.push({ slug: data.chain.slug, label: 'Chain' });
      for (const sub of data.sub_hotels || []) {
        slugs.push({ slug: sub.hotel.slug, label: `Sub-hotel "${sub.hotel.name}"` });
      }
    }

    return slugs;
  }

  private createContext(): OnboardingContext {
    return {
      tenantId: '',
      hotelId: '',
      tenantSlug: '',
      roomTypeMap: new Map(),
      ratePlanMap: new Map(),
      generatedPasswords: [],
      created: [],
      errors: [],
      warnings: [],
    };
  }

  // ==========================================================================
  // Hotel Import
  // ==========================================================================

  private async executeHotelImport(
    data: OnboardingHotelYaml,
  ): Promise<OnboardingResult> {
    const ctx = this.createContext();

    this.logger.log(`Starting hotel import: ${data.hotel.name}`);

    try {
      // Step 1: Create tenant
      await this.tenantStep.createHotelTenant(data.hotel, ctx);
    } catch (e) {
      return this.buildResult('hotel', ctx, e.message);
    }

    try {
      // Step 2: Create hotel
      await this.hotelStep.execute(data.hotel, ctx);
    } catch (e) {
      return this.buildResult('hotel', ctx, e.message);
    }

    // Step 3: Room types + rooms
    await this.roomTypeStep.execute(data.room_types, ctx);

    // Step 4: Pricing
    await this.pricingStep.execute(data.pricing, ctx);

    // Step 5: Housekeeping
    if (data.housekeeping) {
      await this.housekeepingStep.execute(data.housekeeping, ctx);
    }

    // Step 6: Loyalty program
    if (data.loyalty_program) {
      await this.loyaltyStep.execute(data.loyalty_program, ctx, ctx.hotelId);
    }

    // Step 6b: Customer segments
    if (data.customer_segments) {
      await this.segmentationStep.execute(data.customer_segments, ctx);
    }

    // Step 7: Staff
    if (data.staff) {
      await this.staffStep.execute(data.staff, ctx);
    }

    // Step 8: CMS
    if (data.website) {
      await this.cmsStep.execute(data.website, ctx);
    }

    this.logger.log(
      `Hotel import complete: ${ctx.created.length} entities created, ${ctx.errors.length} errors`,
    );

    return this.buildResult('hotel', ctx);
  }

  // ==========================================================================
  // Chain Import
  // ==========================================================================

  private async executeChainImport(
    data: OnboardingChainYaml,
  ): Promise<OnboardingResult> {
    const ctx = this.createContext();

    this.logger.log(`Starting chain import: ${data.chain.name}`);

    try {
      // Step 1: Create chain tenant
      await this.tenantStep.createChainTenant(data.chain, ctx);
      ctx.tenantId = ctx.chainTenantId!;
      ctx.tenantSlug = data.chain.slug;
    } catch (e) {
      return this.buildResult('chain', ctx, e.message);
    }

    // Step 2: Chain-level staff
    if (data.staff) {
      // Chain staff needs a placeholder hotelId — use tenantId
      ctx.hotelId = ctx.chainTenantId!;
      await this.staffStep.execute(data.staff, ctx);
    }

    // Step 3: Chain-level loyalty program
    if (data.loyalty_program) {
      await this.loyaltyStep.execute(data.loyalty_program, ctx);
    }

    // Step 3b: Chain-level customer segments
    if (data.customer_segments) {
      await this.segmentationStep.execute(data.customer_segments, ctx);
    }

    // Step 4: Sub-hotels
    for (const sub of data.sub_hotels) {
      await this.executeSubHotelImport(sub, ctx);
    }

    this.logger.log(
      `Chain import complete: ${ctx.created.length} entities created, ${ctx.errors.length} errors`,
    );

    return this.buildResult('chain', ctx);
  }

  private async executeSubHotelImport(
    sub: any,
    parentCtx: OnboardingContext,
  ): Promise<void> {
    // Create a sub-context for this hotel but share the parent's result arrays
    const ctx: OnboardingContext = {
      tenantId: '',
      hotelId: '',
      tenantSlug: sub.hotel.slug,
      chainTenantId: parentCtx.chainTenantId,
      roomTypeMap: new Map(),
      ratePlanMap: new Map(),
      generatedPasswords: parentCtx.generatedPasswords,
      created: parentCtx.created,
      errors: parentCtx.errors,
      warnings: parentCtx.warnings,
    };

    this.logger.log(`Processing sub-hotel: ${sub.hotel.name}`);

    try {
      // Create sub-hotel tenant
      const subTenantId = await this.tenantStep.createSubHotelTenant(
        sub.hotel,
        parentCtx.chainTenantId!,
        ctx,
      );
      ctx.tenantId = subTenantId;
    } catch (e) {
      parentCtx.errors.push({
        step: 'tenant',
        message: `Failed to create sub-hotel tenant "${sub.hotel.name}": ${e.message}`,
      });
      return;
    }

    try {
      // Create hotel entity
      await this.hotelStep.execute(sub.hotel, ctx, parentCtx.chainTenantId);
    } catch (e) {
      parentCtx.errors.push({
        step: 'hotel',
        message: `Failed to create sub-hotel "${sub.hotel.name}": ${e.message}`,
      });
      return;
    }

    // Room types
    if (sub.room_types) {
      await this.roomTypeStep.execute(sub.room_types, ctx);
    }

    // Pricing
    if (sub.pricing) {
      await this.pricingStep.execute(sub.pricing, ctx);
    }

    // Housekeeping
    if (sub.housekeeping) {
      await this.housekeepingStep.execute(sub.housekeeping, ctx);
    }

    // Staff
    if (sub.staff) {
      await this.staffStep.execute(sub.staff, ctx);
    }

    // CMS
    if (sub.website) {
      await this.cmsStep.execute(sub.website, ctx);
    }
  }

  // ==========================================================================
  // Result Builder
  // ==========================================================================

  private buildResult(
    templateType: 'hotel' | 'chain',
    ctx: OnboardingContext,
    fatalError?: string,
  ): OnboardingResult {
    const errors = [...ctx.errors];
    if (fatalError) {
      errors.unshift({ step: 'fatal', message: fatalError });
    }

    return {
      success: errors.length === 0,
      templateType,
      dryRun: false,
      created: ctx.created,
      errors,
      warnings: ctx.warnings,
      generatedPasswords:
        ctx.generatedPasswords.length > 0 ? ctx.generatedPasswords : undefined,
    };
  }
}
