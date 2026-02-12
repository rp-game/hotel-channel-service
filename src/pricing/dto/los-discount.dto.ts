/**
 * LOS Discount DTOs - Centralized in Contracts
 *
 * All DTOs re-exported from @hotel/contracts for single source of truth.
 * Local duplicate classes REMOVED - contracts now used for both NATS + REST.
 */

// Re-export contract classes for backward compatibility
export {
  // Request DTOs
  CreateLosDiscountRequest as CreateLosDiscountDto,
  UpdateLosDiscountRequest as UpdateLosDiscountDto,
  FindAllLosDiscountsRequest as FindAllLosDiscountsDto,
  FindLosDiscountByIdRequest as FindLosDiscountByIdDto,
  DeleteLosDiscountRequest as DeleteLosDiscountDto,

  // Response DTOs
  FindAllLosDiscountsResponse as GetLosDiscountsResponseDto,
  FindLosDiscountByIdResponse as GetLosDiscountResponseDto,
  CreateLosDiscountResponse as CreateLosDiscountResponseDto,
  UpdateLosDiscountResponse as UpdateLosDiscountResponseDto,
  DeleteLosDiscountResponse as DeleteLosDiscountResponseDto,
} from '@hotel/contracts/pricing/nats';

// Entity from types (not nats)
export { LosDiscount as LosDiscountResponseDto } from '@hotel/contracts/pricing/types';
