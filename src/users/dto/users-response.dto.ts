import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * ============================================================================
 * LOCAL DTOs - MIGRATION IN PROGRESS
 * ============================================================================
 * NOTE: User-related DTOs have been moved to @hotel/contracts
 * Import from '@hotel/contracts/user/rest' instead
 *
 * Keeping only staff-specific DTOs here temporarily
 * TODO: Move staff DTOs to contracts as well
 * ============================================================================
 */

// Re-export from contracts for backward compatibility
export {
  UserDto,
  UserListResponseDto,
  CreateUserResponseDto,
  UpdateUserResponseDto,
  DeleteUserResponseDto,
  UserStatsResponseDto,
  StaffDto,
  StaffListResponseDto,
} from '@hotel/contracts/user/rest';

// Import for use in local DTOs
import { UserDto, StaffDto } from '@hotel/contracts/user/rest';

// ============================================================================
// STAFF-SPECIFIC DTOs (Keep local for now)
// ============================================================================

// Get user response (not in contracts yet)
export class GetUserResponseDto {
  @ApiProperty({ description: 'Success status' })
  success: boolean;

  @ApiProperty({ description: 'User data', type: UserDto })
  data: UserDto;
}

// Create staff response
export class CreateStaffResponseDto {
  @ApiProperty({ description: 'Success status' })
  success: boolean;

  @ApiProperty({ description: 'Status message' })
  message: string;

  @ApiProperty({ description: 'Created staff data', type: StaffDto })
  data: StaffDto;
}

// Staff response
export class StaffResponseDto {
  @ApiProperty({ description: 'Success status' })
  success: boolean;

  @ApiProperty({ description: 'Staff data', type: StaffDto })
  data: StaffDto;
}

