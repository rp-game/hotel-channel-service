/**
 * Pricing Request DTOs
 *
 * ⚠️ IMPORTANT: Controllers should import DIRECTLY from @hotel/contracts/pricing
 *
 * Re-exports in this file do NOT work with Swagger @ApiProperty decorators.
 * For Swagger documentation to work correctly, controllers MUST import directly.
 *
 * ❌ WRONG:
 * ```typescript
 * import { CreateRateRequestDto } from './dto/pricing-request.dto';  // No @ApiProperty in Swagger
 * ```
 *
 * ✅ CORRECT:
 * ```typescript
 * import { CreateRateRequestDto } from '@hotel/contracts/pricing';  // Full @ApiProperty docs
 * ```
 *
 * Available DTOs:
 * - PricingRequestBaseDto, CreateRateRequestDto, UpdateRateRequestDto
 * - CalculateRateRequestDto, SyncRatesRequestDto, BulkCreateRatesRequestDto
 * - CreatePromotionRequest, UpdatePromotionRequest, ValidatePromotionRequest
 * - UpsertRoomTypeBaseRateRequestDto, BulkUpsertRoomTypeBaseRatesRequestDto
 */

// Base request DTO for pricing operations
// Re-exported from centralized contracts
export { PricingRequestBaseDto } from '@hotel/contracts/pricing';

// Calculate rate request DTO
// Re-exported from centralized contracts
export { CalculateRateRequestDto } from '@hotel/contracts/pricing';

// Update rate request DTO
// Re-exported from centralized contracts
export { UpdateRateRequestDto } from '@hotel/contracts/pricing';

// Sync rates request DTO
// Re-exported from centralized contracts
export { SyncRatesRequestDto } from '@hotel/contracts/pricing';

// Create rate request DTO
// Re-exported from centralized contracts
export { CreateRateRequestDto } from '@hotel/contracts/pricing';

// Update rate by ID request DTO
// Re-exported from centralized contracts
export { UpdateRateByIdRequestDto } from '@hotel/contracts/pricing';

// Bulk create rates request DTO
// Re-exported from centralized contracts
export { BulkCreateRatesRequestDto } from '@hotel/contracts/pricing';

// Bulk update rates request DTO
// Re-exported from centralized contracts
export { BulkUpdateRatesRequestDto } from '@hotel/contracts/pricing';

// ============================================================================
// Promotion Request DTOs - Re-exported from centralized contracts
// ============================================================================
export {
  CreatePromotionRequest as CreatePromotionRequestDto,
  UpdatePromotionRequest as UpdatePromotionRequestDto,
  ValidatePromotionRequest as ValidatePromotionRequestDto,
} from '@hotel/contracts/pricing';

// Room Type Base Rate Request DTOs
// Re-exported from centralized contracts
export { UpsertRoomTypeBaseRateRequestDto } from '@hotel/contracts/pricing';

// Re-exported from centralized contracts
export { RoomTypeBaseRateItemDto } from '@hotel/contracts/pricing';

// Re-exported from centralized contracts
export { BulkUpsertRoomTypeBaseRatesRequestDto } from '@hotel/contracts/pricing';