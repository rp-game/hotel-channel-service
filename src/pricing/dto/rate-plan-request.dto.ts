/**
 * Rate Plan Request DTOs
 *
 * ⚠️ IMPORTANT: Import DTOs directly from @hotel/contracts/pricing
 *
 * Re-exports do NOT work with Swagger @ApiProperty decorators.
 * Controllers MUST import directly from contracts for Swagger docs to work.
 *
 * Correct usage in controllers:
 * ```typescript
 * import {
 *   CreateRatePlanDto,
 *   UpdateRatePlanDto,
 *   CreateChannelMappingDto
 * } from '@hotel/contracts/pricing';
 *
 * @Post('rate-plans')
 * @ApiBody({ type: CreateRatePlanDto })  // ✅ Swagger shows @ApiProperty
 * async createRatePlan(@Body() dto: CreateRatePlanDto) { ... }
 * ```
 *
 * Available DTOs in @hotel/contracts/pricing:
 * - CreateRatePlanDto (request)
 * - UpdateRatePlanDto (request)
 * - CreateChannelMappingDto (request)
 */

// No exports - controllers import directly from contracts
// This file kept for documentation only
