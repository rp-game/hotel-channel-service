// Rate Plan DTOs - centralized in contracts
export {
  CreateRatePlanRequest as CreateRatePlanDto,
  CreateRatePlanResponse as RatePlanResponseDto,
  UpdateRatePlanDto,
  UpdateRatePlanRequest,
  CalculateRatePlanPriceResponse as CalculatePriceResponseDto,
  ChannelRateMappingResponse as ChannelRateMappingResponseDto,
  CreateChannelMappingDto,
  ListRatePlansResponse as GetRatePlansResponseDto,
  RatePlanTypeEnum,
  DerivationTypeEnum,
} from '@hotel/contracts/pricing';

// Seasonal Adjustment DTOs
export * from './seasonal-adjustment.dto';

// Extra Person Charge DTOs
export * from './extra-person-charge.dto';

// Meal Plan Rate DTOs - centralized in contracts
export {
  FindAllMealPlanRatesResponse as GetMealPlanRatesResponseDto,
  FindMealPlanRateByIdResponse as GetMealPlanRateResponseDto,
  CreateMealPlanRateRequest as CreateMealPlanRateDto,
  CreateMealPlanRateResponse,
  UpdateMealPlanRateRequest as UpdateMealPlanRateDto,
  UpdateMealPlanRateResponse,
  DeleteMealPlanRateResponse,
  MealPlanRate as MealPlanRateResponseDto,
} from '@hotel/contracts/pricing';

// LOS Discount DTOs
export * from './los-discount.dto';

// Channel Pricing Configuration DTOs - centralized in contracts
export {
  ChannelRateMapping as ChannelRateMappingWithConfigResponseDto,
  ChannelPricingConfigDto,
  UpdateChannelPricingConfigDto,
  UpdateChannelPricingConfigRequest,
  GetChannelRateMappingRequest,
  GetChannelMappingsByRatePlanRequest,
  ClearChannelPricingConfigRequest,
} from '@hotel/contracts/pricing';

// Existing pricing DTOs
export * from './pricing-request.dto';
export * from './pricing-response.dto';
export * from './pricing-query.dto';
