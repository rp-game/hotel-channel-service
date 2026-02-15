/**
 * Date-Specific Rates DTOs
 *
 * Re-exports from @hotel/contracts for backward compatibility and Swagger documentation.
 * All DTOs are centralized in the contracts package.
 */

// Export entity types
export { SpecificDateRate as DateRateResponseDto } from '@hotel/contracts/pricing/types';
export { BulkCreateDateRatesResult as BulkCreateResponseDto } from '@hotel/contracts/pricing/types';

// Export NATS request classes (used as REST DTOs)
export {
  CreateSpecificDateRateRequest as CreateDateRateDto,
  BulkCreateSpecificDateRatesRequest as BulkCreateDateRatesDto,
  UpdateDateRateDto,
  DateRateEntry,
} from '@hotel/contracts/pricing/nats';
