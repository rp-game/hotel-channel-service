import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsEmail, IsUUID, IsOptional, IsEnum, IsBoolean, IsDateString, IsArray } from 'class-validator';

/**
 * ============================================================================
 * LOCAL DTOs - MIGRATION IN PROGRESS
 * ============================================================================
 * NOTE: CreateUserDto and UpdateUserDto have been moved to @hotel/contracts
 * Import from '@hotel/contracts/user/rest' instead
 *
 * Keeping only staff-specific DTOs here temporarily
 * TODO: Move CreateUserStaffDto to contracts as well
 * ============================================================================
 */

// Re-export from contracts for backward compatibility
export { CreateUserDto, UpdateUserDto } from '@hotel/contracts/user/rest';

// Create staff DTO
export class CreateUserStaffDto {
  @ApiProperty({ description: 'Staff first name' })
  @IsString()
  firstName: string;

  @ApiProperty({ description: 'Staff last name' })
  @IsString()
  lastName: string;

  @ApiProperty({ description: 'Staff email address' })
  @IsEmail()
  email: string;

  @ApiProperty({ description: 'Staff phone number' })
  @IsString()
  phone: string;

  @ApiProperty({ description: 'Staff password' })
  @IsString()
  password: string;

  @ApiProperty({ description: 'Staff position/job title' })
  @IsString()
  position: string;

  @ApiProperty({ description: 'Department', enum: ['FRONT_DESK', 'HOUSEKEEPING', 'MAINTENANCE', 'MANAGEMENT', 'KITCHEN', 'SECURITY'] })
  @IsEnum(['FRONT_DESK', 'HOUSEKEEPING', 'MAINTENANCE', 'MANAGEMENT', 'KITCHEN', 'SECURITY'])
  department: string;

  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiProperty({ description: 'Hotel ID where staff works' })
  @IsUUID()
  hotelId: string;

  @ApiPropertyOptional({ description: 'Staff employee ID' })
  @IsOptional()
  @IsString()
  employeeId?: string;

  @ApiPropertyOptional({ description: 'Hire date' })
  @IsOptional()
  @IsDateString()
  hireDate?: string;

  @ApiPropertyOptional({ description: 'Staff permissions' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  permissions?: string[];

  @ApiPropertyOptional({ description: 'Staff shift schedule' })
  @IsOptional()
  @IsString()
  shiftSchedule?: string;

  @ApiPropertyOptional({ description: 'Supervisor user ID' })
  @IsOptional()
  @IsUUID()
  supervisorId?: string;

  @ApiPropertyOptional({ description: 'Staff is active' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}