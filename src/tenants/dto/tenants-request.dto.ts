import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsEnum, IsEmail, IsOptional, IsObject, IsBoolean, IsNumber, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export enum TenantType {
  HOTEL = 'HOTEL',
  HOTEL_CHAIN = 'HOTEL_CHAIN',
  INDEPENDENT = 'INDEPENDENT',
}

export enum TenantStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  PENDING = 'PENDING',
  SUSPENDED = 'SUSPENDED',
}

export enum SubscriptionPlan {
  BASIC = 'BASIC',
  PREMIUM = 'PREMIUM',
  ENTERPRISE = 'ENTERPRISE',
}

// Business Hours DTO
export class BusinessHoursDto {
  @ApiPropertyOptional({ description: 'Business day start time', example: '06:00' })
  @IsOptional()
  @IsString()
  start?: string;

  @ApiPropertyOptional({ description: 'Business day end time', example: '23:00' })
  @IsOptional()
  @IsString()
  end?: string;
}

// Hotel Operation Settings DTO for input validation
export class HotelOperationSettingsDto {
  @ApiPropertyOptional({ description: 'Default check-in time', example: '14:00' })
  @IsOptional()
  @IsString()
  checkInTime?: string;

  @ApiPropertyOptional({ description: 'Default check-out time', example: '12:00' })
  @IsOptional()
  @IsString()
  checkOutTime?: string;

  @ApiPropertyOptional({ description: 'Hotel timezone', example: 'Asia/Ho_Chi_Minh' })
  @IsOptional()
  @IsString()
  timezone?: string;

  @ApiPropertyOptional({ description: 'Hotel currency', example: 'USD' })
  @IsOptional()
  @IsString()
  currency?: string;

  @ApiPropertyOptional({ description: 'Default cleaning duration in minutes', example: 60 })
  @IsOptional()
  @IsNumber()
  defaultCleaningDuration?: number;

  @ApiPropertyOptional({ description: 'Grace period for late check-out in minutes', example: 15 })
  @IsOptional()
  @IsNumber()
  gracePeriodMinutes?: number;

  @ApiPropertyOptional({ description: 'Auto assign rooms on booking confirmation', example: true })
  @IsOptional()
  @IsBoolean()
  autoAssignRooms?: boolean;

  @ApiPropertyOptional({ description: 'Business hours', type: BusinessHoursDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => BusinessHoursDto)
  businessHours?: BusinessHoursDto;

  @ApiPropertyOptional({ description: 'Enable hourly booking', example: false })
  @IsOptional()
  @IsBoolean()
  hourlyBooking?: boolean;

  @ApiPropertyOptional({ description: 'Preferred booking mode', enum: ['hourly', 'daily'] })
  @IsOptional()
  @IsEnum(['hourly', 'daily'])
  preferBookingMode?: 'hourly' | 'daily';
}

// Create tenant DTO
export class CreateTenantDto {
  @ApiProperty({ description: 'Tenant name' })
  @IsString()
  name: string;

  @ApiProperty({ description: 'Tenant type', enum: TenantType })
  @IsEnum(TenantType)
  type: TenantType;

  @ApiProperty({ description: 'Contact email' })
  @IsEmail()
  contactEmail: string;

  @ApiProperty({ description: 'Contact phone' })
  @IsString()
  contactPhone: string;

  @ApiProperty({ description: 'Address' })
  @IsString()
  address: string;

  @ApiProperty({ description: 'City' })
  @IsString()
  city: string;

  @ApiProperty({ description: 'Country' })
  @IsString()
  country: string;

  @ApiProperty({ description: 'Subscription plan', enum: SubscriptionPlan })
  @IsEnum(SubscriptionPlan)
  subscriptionPlan: SubscriptionPlan;

  @ApiProperty({ description: 'Tenant status', enum: TenantStatus })
  @IsEnum(TenantStatus)
  status: TenantStatus;
}

// Update tenant DTO
export class UpdateTenantDto {
  @ApiPropertyOptional({ description: 'Tenant name' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ description: 'Tenant type', enum: TenantType })
  @IsOptional()
  @IsEnum(TenantType)
  type?: TenantType;

  @ApiPropertyOptional({ description: 'Contact email' })
  @IsOptional()
  @IsEmail()
  contactEmail?: string;

  @ApiPropertyOptional({ description: 'Contact phone' })
  @IsOptional()
  @IsString()
  contactPhone?: string;

  @ApiPropertyOptional({ description: 'Address' })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional({ description: 'City' })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional({ description: 'Country' })
  @IsOptional()
  @IsString()
  country?: string;

  @ApiPropertyOptional({ description: 'Subscription plan', enum: SubscriptionPlan })
  @IsOptional()
  @IsEnum(SubscriptionPlan)
  subscriptionPlan?: SubscriptionPlan;

  @ApiPropertyOptional({ description: 'Tenant status', enum: TenantStatus })
  @IsOptional()
  @IsEnum(TenantStatus)
  status?: TenantStatus;

  @ApiPropertyOptional({ description: 'Hotel operation settings', type: HotelOperationSettingsDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => HotelOperationSettingsDto)
  operationSettings?: HotelOperationSettingsDto;
}

// Tenant settings DTO
export class UpdateTenantSettingsDto {
  @ApiPropertyOptional({ description: 'General settings' })
  @IsOptional()
  @IsObject()
  general?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Billing settings' })
  @IsOptional()
  @IsObject()
  billing?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Notification settings' })
  @IsOptional()
  @IsObject()
  notifications?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Security settings' })
  @IsOptional()
  @IsObject()
  security?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Feature settings' })
  @IsOptional()
  @IsObject()
  features?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Integration settings' })
  @IsOptional()
  @IsObject()
  integrations?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Branding settings' })
  @IsOptional()
  @IsObject()
  branding?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Operational settings' })
  @IsOptional()
  @IsObject()
  operational?: Record<string, any>;
}

// Response DTOs

export class TenantResponseDto {
  @ApiProperty({ description: 'Tenant ID' })
  id: string;

  @ApiProperty({ description: 'Tenant name' })
  name: string;

  @ApiPropertyOptional({ description: 'Tenant slug' })
  slug?: string;

  @ApiProperty({ description: 'Tenant type', enum: TenantType })
  type: TenantType;

  @ApiPropertyOptional({ description: 'Parent tenant ID' })
  parentId?: string;

  @ApiProperty({ description: 'Is tenant active' })
  isActive: boolean;

  @ApiPropertyOptional({ description: 'Tenant description' })
  description?: string;

  @ApiPropertyOptional({ description: 'Contact email' })
  contactEmail?: string;

  @ApiPropertyOptional({ description: 'Contact phone' })
  contactPhone?: string;

  @ApiPropertyOptional({ description: 'Address' })
  address?: string;

  @ApiPropertyOptional({ description: 'City' })
  city?: string;

  @ApiPropertyOptional({ description: 'Country' })
  country?: string;

  @ApiPropertyOptional({ description: 'Hotel operation settings', type: HotelOperationSettingsDto })
  operationSettings?: HotelOperationSettingsDto;

  @ApiProperty({ description: 'Created at' })
  createdAt: string;

  @ApiProperty({ description: 'Updated at' })
  updatedAt: string;
}
