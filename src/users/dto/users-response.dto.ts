import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

// Base user data interface
export class UserDto {
  @ApiProperty({ description: 'User ID' })
  id: string;

  @ApiProperty({ description: 'User first name' })
  firstName: string;

  @ApiProperty({ description: 'User last name' })
  lastName: string;

  @ApiProperty({ description: 'User email address' })
  email: string;

  @ApiPropertyOptional({ description: 'User phone number' })
  phone?: string;

  @ApiProperty({ description: 'User role' })
  role: string;

  @ApiPropertyOptional({ description: 'Tenant ID' })
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Hotel ID' })
  hotelId?: string;

  @ApiPropertyOptional({ description: 'User avatar URL' })
  avatarUrl?: string;

  @ApiPropertyOptional({ description: 'User language preference' })
  language?: string;

  @ApiPropertyOptional({ description: 'User timezone' })
  timezone?: string;

  @ApiProperty({ description: 'User is active' })
  isActive: boolean;

  @ApiProperty({ description: 'User created date' })
  createdAt: string;

  @ApiProperty({ description: 'User updated date' })
  updatedAt: string;
}

// Staff data interface
export class StaffDto extends UserDto {
  @ApiProperty({ description: 'Staff position/job title' })
  position: string;

  @ApiProperty({ description: 'Department' })
  department: string;

  @ApiPropertyOptional({ description: 'Staff employee ID' })
  employeeId?: string;

  @ApiPropertyOptional({ description: 'Hire date' })
  hireDate?: string;

  @ApiPropertyOptional({ description: 'Staff permissions' })
  permissions?: string[];

  @ApiPropertyOptional({ description: 'Staff shift schedule' })
  shiftSchedule?: string;

  @ApiPropertyOptional({ description: 'Supervisor user ID' })
  supervisorId?: string;
}

// Create user response
export class CreateUserResponseDto {
  @ApiProperty({ description: 'Success status' })
  success: boolean;

  @ApiProperty({ description: 'Status message' })
  message: string;

  @ApiProperty({ description: 'Created user data', type: UserDto })
  data: UserDto;
}

// Update user response
export class UpdateUserResponseDto {
  @ApiProperty({ description: 'Success status' })
  success: boolean;

  @ApiProperty({ description: 'Status message' })
  message: string;

  @ApiProperty({ description: 'Updated user data', type: UserDto })
  data: UserDto;
}

// Get user response
export class GetUserResponseDto {
  @ApiProperty({ description: 'Success status' })
  success: boolean;

  @ApiProperty({ description: 'User data', type: UserDto })
  data: UserDto;
}

// User list response
export class UserListResponseDto {
  @ApiProperty({ description: 'Success status' })
  success: boolean;

  @ApiProperty({ description: 'List of users', type: [UserDto] })
  data: UserDto[];

  @ApiProperty({ description: 'Total count of users' })
  total: number;

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Items per page' })
  limit: number;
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

// Delete user response
export class DeleteUserResponseDto {
  @ApiProperty({ description: 'Success status' })
  success: boolean;

  @ApiProperty({ description: 'Status message' })
  message: string;
}