import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsEmail, IsEnum, IsBoolean } from 'class-validator';

export enum UserStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  SUSPENDED = 'SUSPENDED'
}

export class StaffProfileDto {
  @ApiProperty({ description: 'Staff ID (UUID)' })
  id: string;

  @ApiProperty({ description: 'First name' })
  firstName: string;

  @ApiProperty({ description: 'Last name' })
  lastName: string;

  @ApiProperty({ description: 'Email address' })
  email: string;

  @ApiProperty({ description: 'Phone number', required: false })
  phone?: string;

  @ApiProperty({ description: 'Staff role' })
  role: string;

  @ApiProperty({ description: 'Staff status', enum: UserStatus })
  status: UserStatus;

  @ApiProperty({ description: 'Profile avatar URL', required: false })
  avatar?: string;

  @ApiProperty({ description: 'Tenant ID (UUID)' })
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID (UUID)' })
  hotelId: string;

  @ApiProperty({ description: 'Staff permissions', required: false })
  permissions?: string[];

  @ApiProperty({ description: 'Department', required: false })
  department?: string;

  @ApiProperty({ description: 'Position/Job title', required: false })
  position?: string;

  @ApiProperty({ description: 'Hire date (ISO date)', required: false })
  hireDate?: string;

  @ApiProperty({ description: 'Emergency contact information', required: false })
  emergencyContact?: {
    name: string;
    phone: string;
    relationship: string;
  };

  @ApiProperty({ description: 'User preferences', required: false })
  preferences?: {
    language: string;
    timezone: string;
    notificationSettings: {
      email: boolean;
      push: boolean;
      sms: boolean;
    };
  };

  @ApiProperty({ description: 'Additional metadata', required: false })
  metadata?: Record<string, any>;

  @ApiProperty({ description: 'Creation timestamp' })
  createdAt: string;

  @ApiProperty({ description: 'Last update timestamp' })
  updatedAt: string;
}

export class PublicUserDto {
  @ApiProperty({ description: 'User ID (UUID)' })
  id: string;

  @ApiProperty({ description: 'First name' })
  firstName: string;

  @ApiProperty({ description: 'Last name' })
  lastName: string;

  @ApiProperty({ description: 'Email address' })
  email: string;

  @ApiProperty({ description: 'User role' })
  role: string;

  @ApiProperty({ description: 'User status' })
  status: string;

  @ApiProperty({ description: 'Profile avatar URL', required: false })
  avatar?: string;

  @ApiProperty({ description: 'Department', required: false })
  department?: string;

  @ApiProperty({ description: 'Position/Job title', required: false })
  position?: string;
}

export class PublicUserListResponse {
  @ApiProperty({ description: 'List of public user info' })
  data: PublicUserDto[];

  @ApiProperty({ description: 'Total count of users' })
  total: number;

  @ApiProperty({ description: 'Current page' })
  page: number;

  @ApiProperty({ description: 'Items per page' })
  limit: number;

  @ApiProperty({ description: 'Has next page' })
  hasNext: boolean;

  @ApiProperty({ description: 'Has previous page' })
  hasPrev: boolean;
}

export class UpdateProfileDto {
  @ApiProperty({ description: 'First name', required: false })
  @IsOptional()
  @IsString()
  firstName?: string;

  @ApiProperty({ description: 'Last name', required: false })
  @IsOptional()
  @IsString()
  lastName?: string;

  @ApiProperty({ description: 'Email address', required: false })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiProperty({ description: 'Phone number', required: false })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiProperty({ description: 'Profile avatar URL', required: false })
  @IsOptional()
  @IsString()
  avatar?: string;

  @ApiProperty({ description: 'Emergency contact information', required: false })
  @IsOptional()
  emergencyContact?: {
    name: string;
    phone: string;
    relationship: string;
  };

  @ApiProperty({ description: 'User preferences', required: false })
  @IsOptional()
  preferences?: {
    language?: string;
    timezone?: string;
    notificationSettings?: {
      email?: boolean;
      push?: boolean;
      sms?: boolean;
    };
  };
}