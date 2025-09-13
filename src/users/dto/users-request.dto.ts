import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsEmail, IsUUID, IsOptional, IsEnum, IsBoolean, IsDateString, IsArray } from 'class-validator';

// Base user request DTO
export class CreateUserDto {
  @ApiProperty({ description: 'User first name' })
  @IsString()
  firstName: string;

  @ApiProperty({ description: 'User last name' })
  @IsString()
  lastName: string;

  @ApiProperty({ description: 'User email address' })
  @IsEmail()
  email: string;

  @ApiPropertyOptional({ description: 'User phone number' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiProperty({ description: 'User password' })
  @IsString()
  password: string;

  @ApiProperty({ description: 'User role', enum: ['ADMIN', 'MANAGER', 'STAFF', 'USER'] })
  @IsEnum(['ADMIN', 'MANAGER', 'STAFF', 'USER'])
  role: string;

  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Hotel ID' })
  @IsOptional()
  @IsUUID()
  hotelId?: string;

  @ApiPropertyOptional({ description: 'User avatar URL' })
  @IsOptional()
  @IsString()
  avatarUrl?: string;

  @ApiPropertyOptional({ description: 'User language preference' })
  @IsOptional()
  @IsString()
  language?: string;

  @ApiPropertyOptional({ description: 'User timezone' })
  @IsOptional()
  @IsString()
  timezone?: string;

  @ApiPropertyOptional({ description: 'User is active' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

// Update user DTO
export class UpdateUserDto {
  @ApiPropertyOptional({ description: 'User first name' })
  @IsOptional()
  @IsString()
  firstName?: string;

  @ApiPropertyOptional({ description: 'User last name' })
  @IsOptional()
  @IsString()
  lastName?: string;

  @ApiPropertyOptional({ description: 'User email address' })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ description: 'User phone number' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({ description: 'User role' })
  @IsOptional()
  @IsEnum(['ADMIN', 'MANAGER', 'STAFF', 'USER'])
  role?: string;

  @ApiPropertyOptional({ description: 'User avatar URL' })
  @IsOptional()
  @IsString()
  avatarUrl?: string;

  @ApiPropertyOptional({ description: 'User language preference' })
  @IsOptional()
  @IsString()
  language?: string;

  @ApiPropertyOptional({ description: 'User timezone' })
  @IsOptional()
  @IsString()
  timezone?: string;

  @ApiPropertyOptional({ description: 'User is active' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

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