/**
 * Pricing Response DTOs
 *
 * ⚠️ IMPORTANT: Controllers should import DIRECTLY from @hotel/contracts/pricing
 *
 * Re-exports in this file do NOT work with Swagger @ApiProperty decorators.
 * For Swagger documentation to work correctly, controllers MUST import directly.
 *
 * ❌ WRONG:
 * ```typescript
 * import { RoomRateResponseDto } from './dto/pricing-response.dto';  // No @ApiProperty in Swagger
 * ```
 *
 * ✅ CORRECT:
 * ```typescript
 * import { RoomRateDto } from '@hotel/contracts/pricing';  // Full @ApiProperty docs
 * ```
 *
 * Available DTOs:
 * - RoomRateDto, CalculatedRateDto, GetRatesResponseDto
 * - PromotionDto, PromotionsPaginatedResponseDto, DeletePromotionResponse
 * - RoomTypeBaseRate, GetRoomTypeBaseRatesResponseDto, DeleteRateResponse
 */

// Re-exported from centralized contracts
export { RateDetailsDto } from '@hotel/contracts/pricing';

// Re-exported from centralized contracts
export { RoomRateDto as RoomRateResponseDto } from '@hotel/contracts/pricing';

// Re-exported from centralized contracts
export { GetRatesResponseDto } from '@hotel/contracts/pricing';

// Re-exported from centralized contracts
export { CalculatedRateDto as CalculatedRateResponseDto } from '@hotel/contracts/pricing';

// Re-exported from centralized contracts
export { UpdateRateResponseDto } from '@hotel/contracts/pricing';

// Re-exported from centralized contracts
export { SyncRatesResponseDto } from '@hotel/contracts/pricing';

// Re-exported from centralized contracts
export { RateDetailsResponseDto } from '@hotel/contracts/pricing';

// ============================================================================
// Promotion DTOs - Re-exported from centralized contracts
// ============================================================================
export {
  PromotionDto as PromotionResponseDto,
  PromotionDto as PromotionDetailsResponseDto,
  PromotionDto as CreatePromotionResponseDto,
  PromotionDto as UpdatePromotionResponseDto,
  PromotionsPaginatedResponseDto as GetPromotionsResponseDto,
  ValidatePromotionResponse as ValidatePromotionResponseDto,
  DeletePromotionResponse as DeletePromotionResponseDto,
} from '@hotel/contracts/pricing';

// Re-exported from centralized contracts
export { CreateRateResponseDto } from '@hotel/contracts/pricing';

// Re-exported from centralized contracts
export { BulkRatesResponseDto } from '@hotel/contracts/pricing';

// Re-exported from centralized contracts
export { DeleteRateResponse as DeleteRateResponseDto } from '@hotel/contracts/pricing';

// Room Type Base Rates DTOs
// Re-exported from centralized contracts
export { RoomTypeBaseRate as RoomTypeBaseRateDto } from '@hotel/contracts/pricing';

// Re-exported from centralized contracts
export { GetRoomTypeBaseRatesResponseDto } from '@hotel/contracts/pricing';

// Re-exported from centralized contracts
export { UpsertRoomTypeBaseRateResponseDto } from '@hotel/contracts/pricing';

// Re-exported from centralized contracts
export { BulkUpsertRoomTypeBaseRatesResponseDto } from '@hotel/contracts/pricing';