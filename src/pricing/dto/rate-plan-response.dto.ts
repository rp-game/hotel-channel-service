/**
 * Rate Plan Response DTOs
 *
 * ⚠️ IMPORTANT: Import DTOs directly from @hotel/contracts/pricing
 *
 * Re-exports do NOT work with Swagger @ApiProperty decorators.
 * Controllers MUST import directly from contracts for Swagger docs to work.
 *
 * Correct usage in controllers:
 * ```typescript
 * import {
 *   RatePlanResponseDto,
 *   ChannelRateMappingResponseDto,
 *   CalculatePriceResponseDto,
 *   GetRatePlansResponseDto
 * } from '@hotel/contracts/pricing';
 *
 * @Get('rate-plans')
 * @ApiResponse({ status: 200, type: GetRatePlansResponseDto })  // ✅ Swagger shows @ApiProperty
 * async getRatePlans(): Promise<GetRatePlansResponseDto> { ... }
 * ```
 *
 * Available DTOs in @hotel/contracts/pricing:
 * - RatePlanResponseDto (single rate plan)
 * - ChannelRateMappingResponseDto (channel mapping)
 * - CalculatePriceResponseDto (price calculation)
 * - GetRatePlansResponseDto (paginated response)
 */

// No exports - controllers import directly from contracts
// This file kept for documentation only
