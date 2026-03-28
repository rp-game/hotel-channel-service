import { Injectable, Inject, BadRequestException } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import * as yaml from 'js-yaml';
import { NATS_SERVICE } from '../config/services';
import {
  OnboardingHotelYaml,
  OnboardingChainYaml,
} from './onboarding.interfaces';

export type ParsedTemplate =
  | { type: 'hotel'; data: OnboardingHotelYaml }
  | { type: 'chain'; data: OnboardingChainYaml };

@Injectable()
export class OnboardingValidatorService {
  constructor(
    @Inject(NATS_SERVICE) private readonly natsClient: ClientProxy,
  ) {}

  /**
   * Parse YAML string and detect template type
   */
  parseYaml(yamlContent: string): ParsedTemplate {
    let parsed: any;
    try {
      parsed = yaml.load(yamlContent);
    } catch (e) {
      throw new BadRequestException(`Invalid YAML: ${e.message}`);
    }

    if (!parsed || typeof parsed !== 'object') {
      throw new BadRequestException('YAML must contain a valid object');
    }

    // Detect template type
    if (parsed.chain) {
      return { type: 'chain', data: parsed as OnboardingChainYaml };
    }
    if (parsed.hotel) {
      return { type: 'hotel', data: parsed as OnboardingHotelYaml };
    }

    throw new BadRequestException(
      'YAML must contain either a "hotel" or "chain" top-level key',
    );
  }

  /**
   * Validate hotel template required fields
   */
  validateHotelTemplate(data: OnboardingHotelYaml): string[] {
    const errors: string[] = [];

    // Hotel identity
    if (!data.hotel?.name) errors.push('hotel.name is required');
    if (!data.hotel?.slug) errors.push('hotel.slug is required');
    if (!data.hotel?.contact_email) errors.push('hotel.contact_email is required');
    if (!data.hotel?.address) errors.push('hotel.address is required');
    if (!data.hotel?.city) errors.push('hotel.city is required');
    if (!data.hotel?.country) errors.push('hotel.country is required');

    // Room types
    if (!data.room_types || data.room_types.length === 0) {
      errors.push('At least one room_type is required');
    } else {
      data.room_types.forEach((rt, i) => {
        if (!rt.name) errors.push(`room_types[${i}].name is required`);
        if (!rt.base_price && rt.base_price !== 0)
          errors.push(`room_types[${i}].base_price is required`);
        if (!rt.capacity) errors.push(`room_types[${i}].capacity is required`);
        if (!rt.rooms || rt.rooms.length === 0)
          errors.push(`room_types[${i}].rooms must have at least 1 room`);
      });
    }

    // Pricing — at least one BASE rate plan
    if (!data.pricing?.rate_plans || data.pricing.rate_plans.length === 0) {
      errors.push('At least one rate_plan is required');
    } else {
      const hasBase = data.pricing.rate_plans.some((rp) => rp.type === 'BASE');
      if (!hasBase) errors.push('At least one BASE rate_plan is required');

      data.pricing.rate_plans.forEach((rp, i) => {
        if (!rp.name) errors.push(`pricing.rate_plans[${i}].name is required`);
        if (!rp.type) errors.push(`pricing.rate_plans[${i}].type is required`);

        if (rp.type === 'DERIVED' && !rp.parent_rate_plan) {
          errors.push(
            `pricing.rate_plans[${i}] is DERIVED but missing parent_rate_plan`,
          );
        }
      });
    }

    // Staff validation
    if (data.staff) {
      data.staff.forEach((s, i) => {
        if (!s.first_name) errors.push(`staff[${i}].first_name is required`);
        if (!s.last_name) errors.push(`staff[${i}].last_name is required`);
        if (!s.email) errors.push(`staff[${i}].email is required`);
        if (!s.roles || s.roles.length === 0)
          errors.push(`staff[${i}].roles is required`);
      });
    }

    return errors;
  }

  /**
   * Validate chain template required fields
   */
  validateChainTemplate(data: OnboardingChainYaml): string[] {
    const errors: string[] = [];

    // Chain identity
    if (!data.chain?.name) errors.push('chain.name is required');
    if (!data.chain?.slug) errors.push('chain.slug is required');
    if (!data.chain?.contact_email) errors.push('chain.contact_email is required');

    // Sub-hotels
    if (!data.sub_hotels || data.sub_hotels.length === 0) {
      errors.push('At least one sub_hotel is required');
    } else {
      data.sub_hotels.forEach((sub, i) => {
        const prefix = `sub_hotels[${i}]`;
        if (!sub.hotel?.name) errors.push(`${prefix}.hotel.name is required`);
        if (!sub.hotel?.slug) errors.push(`${prefix}.hotel.slug is required`);
        if (!sub.hotel?.contact_email)
          errors.push(`${prefix}.hotel.contact_email is required`);
        if (!sub.room_types || sub.room_types.length === 0)
          errors.push(`${prefix} must have at least one room_type`);
        if (!sub.pricing?.rate_plans || sub.pricing.rate_plans.length === 0)
          errors.push(`${prefix} must have at least one rate_plan`);
        else {
          const hasBase = sub.pricing.rate_plans.some((rp) => rp.type === 'BASE');
          if (!hasBase) errors.push(`${prefix} must have at least one BASE rate_plan`);
        }
      });
    }

    // Chain staff validation
    if (data.staff) {
      data.staff.forEach((s, i) => {
        if (!s.first_name) errors.push(`staff[${i}].first_name is required`);
        if (!s.last_name) errors.push(`staff[${i}].last_name is required`);
        if (!s.email) errors.push(`staff[${i}].email is required`);
        if (!s.roles || s.roles.length === 0)
          errors.push(`staff[${i}].roles is required`);
      });
    }

    return errors;
  }

  /**
   * Check slug uniqueness via NATS — returns true if slug is available
   */
  async checkSlugAvailable(slug: string): Promise<boolean> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send('tenant.findBySlug', { slug }),
      );
      // If we got data back, slug is taken
      if (response?.success && response?.data) {
        return false;
      }
      return true;
    } catch {
      // Error typically means not found — slug is available
      return true;
    }
  }

  /**
   * Pre-validate all slugs before creating anything
   */
  async validateSlugs(
    slugs: Array<{ slug: string; label: string }>,
  ): Promise<string[]> {
    const errors: string[] = [];

    for (const { slug, label } of slugs) {
      const available = await this.checkSlugAvailable(slug);
      if (!available) {
        errors.push(`${label} slug "${slug}" already exists`);
      }
    }

    return errors;
  }

  async validateEmails(
    emails: Array<{ email: string; label: string }>,
  ): Promise<string[]> {
    const errors: string[] = [];

    for (const { email, label } of emails) {
      try {
        const response = await firstValueFrom(
          this.natsClient.send('user.findByEmail', { email }),
        );
        if (response?.success && response?.data) {
          errors.push(`${label} email "${email}" already exists`);
        }
      } catch {
        // User not found — email available, OK
      }
    }

    return errors;
  }
}
