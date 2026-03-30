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
import { EInvoiceStep } from './steps/einvoice.step';
import { PaymentMethodStep } from './steps/payment-method.step';
import { CorporateAccountStep } from './steps/corporate-account.step';
import { WarehouseStep } from './steps/warehouse.step';
import { StockItemStep } from './steps/stock-item.step';
import { PromotionStep } from './steps/promotion.step';
import { GuestServiceStep } from './steps/guest-service.step';
import { NotificationTemplateStep } from './steps/notification-template.step';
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
    private readonly einvoiceStep: EInvoiceStep,
    private readonly paymentMethodStep: PaymentMethodStep,
    private readonly corporateAccountStep: CorporateAccountStep,
    private readonly warehouseStep: WarehouseStep,
    private readonly stockItemStep: StockItemStep,
    private readonly promotionStep: PromotionStep,
    private readonly guestServiceStep: GuestServiceStep,
    private readonly notificationTemplateStep: NotificationTemplateStep,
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

    // 4. Pre-validate staff emails
    const emailChecks = this.collectEmails(parsed);
    const emailErrors = await this.validator.validateEmails(emailChecks);

    // 5. If dry run, return validation results (including email checks)
    if (dryRun) {
      return {
        success: emailErrors.length === 0,
        templateType: parsed.type,
        dryRun: true,
        created: [],
        errors: emailErrors.map((msg) => ({ step: 'email-check', message: msg })),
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

  private collectEmails(parsed: ParsedTemplate): Array<{ email: string; label: string }> {
    const emails: Array<{ email: string; label: string }> = [];

    if (parsed.type === 'hotel') {
      const data = parsed.data as OnboardingHotelYaml;
      for (const s of data.staff || []) {
        if (s.email) emails.push({ email: s.email, label: 'Staff' });
      }
    } else {
      const data = parsed.data as OnboardingChainYaml;
      for (const s of data.staff || []) {
        if (s.email) emails.push({ email: s.email, label: 'Chain staff' });
      }
      for (const sub of data.sub_hotels || []) {
        for (const s of sub.staff || []) {
          if (s.email) emails.push({ email: s.email, label: `Staff "${sub.hotel.name}"` });
        }
      }
    }

    return emails;
  }

  private createContext(): OnboardingContext {
    return {
      tenantId: '',
      hotelId: '',
      tenantSlug: '',
      roomTypeMap: new Map(),
      ratePlanMap: new Map(),
      warehouseMap: new Map(),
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

    // Step 4: Pricing (base rates + rate plans + seasonal rates)
    await this.pricingStep.execute(data.pricing, ctx, data.room_types);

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

    // Step 7: E-Invoice settings
    if (data.einvoice_settings) {
      await this.einvoiceStep.execute(data.einvoice_settings, ctx);
    }

    // Step 8: Payment methods
    if (data.payment_methods) {
      await this.paymentMethodStep.execute(data.payment_methods, ctx);
    }

    // Step 9: Corporate accounts
    if (data.corporate_accounts) {
      await this.corporateAccountStep.execute(data.corporate_accounts, ctx);
    }

    // Step 10: Warehouses (before stock items)
    if (data.warehouses) {
      await this.warehouseStep.execute(data.warehouses, ctx, ctx.hotelId);
    }

    // Step 11: Stock items + warehouse allocations
    if (data.stock_items) {
      await this.stockItemStep.execute(data.stock_items, ctx);
    }

    // Step 12: Promotions
    if (data.promotions) {
      await this.promotionStep.execute(data.promotions, ctx);
    }

    // Step 12: Guest services
    if (data.guest_services) {
      await this.guestServiceStep.execute(data.guest_services, ctx);
    }

    // Step 13: Notification templates
    if (data.notification_templates) {
      await this.notificationTemplateStep.execute(data.notification_templates, ctx);
    }

    // Step 14: Staff
    if (data.staff) {
      await this.staffStep.execute(data.staff, ctx, data.default_password);
    }

    // Step 15: CMS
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

    // Step 2: Chain-level staff (hotelId = empty → mapper sends null → chain-level)
    if (data.staff) {
      ctx.hotelId = '';
      await this.staffStep.execute(data.staff, ctx, data.default_password);
    }

    // Step 3: Chain-level loyalty program
    if (data.loyalty_program) {
      await this.loyaltyStep.execute(data.loyalty_program, ctx);
    }

    // Step 3b: Chain-level customer segments
    if (data.customer_segments) {
      await this.segmentationStep.execute(data.customer_segments, ctx);
    }

    // Step 4: Chain-level corporate accounts
    if (data.corporate_accounts) {
      await this.corporateAccountStep.execute(data.corporate_accounts, ctx);
    }

    // Step 5: Chain-level promotions
    if (data.promotions) {
      await this.promotionStep.execute(data.promotions, ctx, true);
    }

    // Step 6: Chain-level warehouses (scope=CHAIN, hotelId=undefined)
    if (data.chain_warehouses) {
      await this.warehouseStep.execute(data.chain_warehouses, ctx);
    }

    // Step 7: Sub-hotels
    for (const sub of data.sub_hotels) {
      await this.executeSubHotelImport(sub, ctx, data.default_password);
    }

    this.logger.log(
      `Chain import complete: ${ctx.created.length} entities created, ${ctx.errors.length} errors`,
    );

    return this.buildResult('chain', ctx);
  }

  private async executeSubHotelImport(
    sub: any,
    parentCtx: OnboardingContext,
    defaultPassword?: string,
  ): Promise<void> {
    // Create a sub-context for this hotel but share the parent's result arrays
    // warehouseMap starts with chain-level warehouses from parent
    const ctx: OnboardingContext = {
      tenantId: '',
      hotelId: '',
      tenantSlug: sub.hotel.slug,
      chainTenantId: parentCtx.chainTenantId,
      roomTypeMap: new Map(),
      ratePlanMap: new Map(),
      warehouseMap: new Map(parentCtx.warehouseMap),
      generatedPasswords: parentCtx.generatedPasswords,
      created: parentCtx.created,
      errors: parentCtx.errors,
      warnings: parentCtx.warnings,
    };

    this.logger.log(`Processing sub-hotel: ${sub.hotel.name}`);

    // Sub-hotel belongs to the chain tenant — no separate tenant
    ctx.tenantId = parentCtx.chainTenantId!;

    try {
      // Create hotel entity under chain tenant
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
      await this.pricingStep.execute(sub.pricing, ctx, sub.room_types);
    }

    // Housekeeping
    if (sub.housekeeping) {
      await this.housekeepingStep.execute(sub.housekeeping, ctx);
    }

    // E-Invoice settings
    if (sub.einvoice_settings) {
      await this.einvoiceStep.execute(sub.einvoice_settings, ctx);
    }

    // Payment methods
    if (sub.payment_methods) {
      await this.paymentMethodStep.execute(sub.payment_methods, ctx);
    }

    // Warehouses (before stock items)
    if (sub.warehouses) {
      await this.warehouseStep.execute(sub.warehouses, ctx, ctx.hotelId);
    }

    // Stock items + warehouse allocations
    if (sub.stock_items) {
      await this.stockItemStep.execute(sub.stock_items, ctx);
    }

    // Guest services
    if (sub.guest_services) {
      await this.guestServiceStep.execute(sub.guest_services, ctx);
    }

    // Notification templates
    if (sub.notification_templates) {
      await this.notificationTemplateStep.execute(sub.notification_templates, ctx);
    }

    // Staff
    if (sub.staff) {
      await this.staffStep.execute(sub.staff, ctx, sub.default_password || defaultPassword);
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
