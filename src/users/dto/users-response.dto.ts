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
  UserStatsResponseDto
} from '@hotel/contracts/user/rest';

// ============================================================================
// STAFF-SPECIFIC DTOs (Keep local for now)
// ============================================================================

// Import UserDto type for extension
import { UserDto } from '@hotel/contracts/user/rest';

// Staff data interface
// NOTE: position and employeeId are already in UserDto, so we don't redeclare them
export class StaffDto extends UserDto {
  @ApiProperty({ description: 'Department' })
  department: string;

  @ApiPropertyOptional({ description: 'Hire date' })
  hireDate?: string;

  @ApiPropertyOptional({ description: 'Staff permissions' })
  permissions?: string[];

  @ApiPropertyOptional({ description: 'Staff shift schedule' })
  shiftSchedule?: string;

  @ApiPropertyOptional({ description: 'Supervisor user ID' })
  supervisorId?: string;
}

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

// Staff list response
export class StaffListResponseDto {
  @ApiProperty({ description: 'Success status' })
  success: boolean;

  @ApiProperty({ description: 'List of staff members', type: [StaffDto] })
  data: StaffDto[];

  @ApiProperty({ description: 'Total count of staff' })
  total: number;

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Items per page' })
  limit: number;
}
