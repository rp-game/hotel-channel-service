// ========================================
// RE-EXPORTS FROM CONTRACTS (Centralized)
// ========================================

/**
 * Room Mapping DTOs - Re-exported from contracts
 *
 * The old local DTO classes have been removed (358 lines deleted).
 * Now centralized in @hotel/contracts/channel as classes with @ApiProperty decorators.
 * Re-exported here for backward compatibility.
 *
 * Contract centralization completed: 2026-02-14
 * Following the same pattern as Channel Providers centralization.
 *
 * Why centralized:
 * - Eliminates duplication between contracts and API Gateway DTOs
 * - Single source of truth for data structures
 * - Ensures consistency between NATS messages and REST DTOs
 * - Contract classes have @ApiProperty decorators for Swagger documentation
 * - Matches database entity structure (CMSRoomMapping, CMSRateMapping)
 */

// Room mapping types
export {
  RoomMapping as RoomMappingDto,
  RoomMappingConfiguration as RoomMappingConfigurationDto,
  CreateRoomMappingRequest as CreateRoomMappingDto,
  UpdateRoomMappingRequest as UpdateRoomMappingDto,
} from '@hotel/contracts/channel';

// Rate mapping types
export {
  RateMapping as RateMappingDto,
  RateMappingConfiguration as RateMappingConfigurationDto,
  RateMappingRestrictions as RateMappingRestrictionsDto,
  CreateRateMappingRequest as CreateRateMappingDto,
  UpdateRateMappingRequest as UpdateRateMappingDto,
} from '@hotel/contracts/channel';

// Response types
export {
  DeleteMappingResponse as DeleteMappingResponseDto,
} from '@hotel/contracts/channel';

// ========================================
// LOCAL QUERY DTO (Not in contracts)
// ========================================

import { IsOptional, IsUUID, IsBoolean } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Query parameters for getting mappings
 * This is API Gateway specific (not part of contracts)
 */
export class GetMappingsQueryDto {
  @IsOptional()
  @IsUUID()
  @ApiPropertyOptional({ description: 'Filter by provider ID' })
  providerId?: string;

  @IsOptional()
  @IsUUID()
  @ApiPropertyOptional({ description: 'Filter by tenant ID' })
  tenantId?: string;

  @IsOptional()
  @IsUUID()
  @ApiPropertyOptional({ description: 'Filter by hotel ID' })
  hotelId?: string;

  @IsOptional()
  @IsBoolean()
  @ApiPropertyOptional({ description: 'Filter by active status' })
  isActive?: boolean;
}