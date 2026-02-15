/**
 * Extra Person Charge DTOs
 *
 * ⚠️ IMPORTANT: Import DTOs directly from @hotel/contracts/pricing
 *
 * Re-exports do NOT work with Swagger @ApiProperty decorators.
 * Controllers MUST import directly from contracts for Swagger docs to work.
 *
 * Correct usage in controllers:
 * ```typescript
 * import {
 *   CreateExtraPersonChargeDto,
 *   UpdateExtraPersonChargeDto,
 *   ExtraPersonCharge,
 *   GetExtraPersonChargesResponseDto
 * } from '@hotel/contracts/pricing';
 *
 * @Post('extra-person-charges')
 * @ApiBody({ type: CreateExtraPersonChargeDto })  // ✅ Swagger shows @ApiProperty
 * async create(@Body() dto: CreateExtraPersonChargeDto) { ... }
 * ```
 *
 * Available DTOs in @hotel/contracts/pricing:
 * - CreateExtraPersonChargeDto (request)
 * - UpdateExtraPersonChargeDto (request)
 * - ExtraPersonCharge (entity/response)
 * - GetExtraPersonChargesResponseDto (paginated response)
 * - ChargeBreakdown (calculation breakdown)
 */

// No exports - controllers import directly from contracts
// This file kept for documentation only
