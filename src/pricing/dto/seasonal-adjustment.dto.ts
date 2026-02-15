/**
 * Seasonal Adjustment DTOs - Using OmitType Pattern
 *
 * REST DTOs omit tenantId/hotelId (extracted from JWT)
 * Uses OmitType to preserve @ApiProperty decorators from contracts
 */

import { OmitType } from '@nestjs/swagger';
import {
  CreateSeasonalAdjustmentRequest,
  UpdateSeasonalAdjustmentDto as ContractUpdateDto,
  FindAllSeasonalAdjustmentsRequest,
  FindSeasonalAdjustmentByIdRequest,
  DeleteSeasonalAdjustmentRequest,
} from '@hotel/contracts/pricing/nats';

// ============================================================================
// REST DTOs - Omit tenantId/hotelId (from JWT)
// ============================================================================

/**
 * Create DTO for REST API - omits tenantId and hotelId (from JWT)
 */
export class CreateSeasonalAdjustmentDto extends OmitType(CreateSeasonalAdjustmentRequest, [
  'tenantId',
  'hotelId',
] as const) {}

/**
 * Update DTO for REST API - already flat, no need to omit
 * (UpdateSeasonalAdjustmentDto from contracts is already the flat structure)
 */
export class UpdateSeasonalAdjustmentDto extends ContractUpdateDto {}

/**
 * FindAll DTO for REST API - omits tenantId and hotelId (from JWT)
 */
export class FindAllSeasonalAdjustmentsDto extends OmitType(FindAllSeasonalAdjustmentsRequest, [
  'tenantId',
  'hotelId',
] as const) {}

/**
 * FindById DTO for REST API - omits tenantId (from JWT)
 */
export class FindSeasonalAdjustmentByIdDto extends OmitType(FindSeasonalAdjustmentByIdRequest, [
  'tenantId',
] as const) {}

/**
 * Delete DTO for REST API - omits tenantId (from JWT)
 */
export class DeleteSeasonalAdjustmentDto extends OmitType(DeleteSeasonalAdjustmentRequest, [
  'tenantId',
] as const) {}

// ============================================================================
// Response DTOs - Direct export from contracts (no modification needed)
// ============================================================================

export {
  FindAllSeasonalAdjustmentsResponse,
  FindSeasonalAdjustmentByIdResponse,
  CreateSeasonalAdjustmentResponse,
  UpdateSeasonalAdjustmentResponse,
  DeleteSeasonalAdjustmentResponse,
} from '@hotel/contracts/pricing/nats';

export { SeasonalAdjustment } from '@hotel/contracts/pricing/types';
