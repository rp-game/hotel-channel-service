/**
 * Hourly Pricing DTOs - Re-exported from Contracts
 *
 * All DTOs are centralized in @hotel/contracts/pricing package.
 * This file provides backward-compatible re-exports for API Gateway.
 *
 * Single source of truth: services/contracts/src/pricing/
 */

// Re-export NATS DTOs for REST API use
export {
  HourlyBlockDto,
  CreateHourlyPricingRuleDto,
  UpdateHourlyPricingRuleDto,
  CreatePeakPeriodDto,
  UpdatePeakPeriodDto,
} from '@hotel/contracts/pricing/nats';

// Re-export entity types for responses
export {
  HourlyPricingRule,
  PeakPeriod,
  HourlyRateCalculation,
  HourlyBlock,
  HourlyBlockCalculation,
  PeakAdjustmentCalculation,
} from '@hotel/contracts/pricing/types';
