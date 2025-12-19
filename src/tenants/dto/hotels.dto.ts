import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsUUID, IsOptional, IsEmail, IsNumber, IsEnum, IsObject, IsArray, Min, Max } from 'class-validator';

// Create hotel DTO
export class CreateHotelDto {
  @ApiProperty({ description: 'Hotel name' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ description: 'Hotel description' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: 'Hotel address' })
  @IsString()
  address: string;

  @ApiProperty({ description: 'Hotel city' })
  @IsString()
  city: string;

  @ApiProperty({ description: 'Hotel country' })
  @IsString()
  country: string;

  @ApiProperty({ description: 'Hotel phone number' })
  @IsString()
  phone: string;

  @ApiProperty({ description: 'Hotel email address' })
  @IsEmail()
  email: string;

  @ApiPropertyOptional({ description: 'Hotel website' })
  @IsOptional()
  @IsString()
  website?: string;

  @ApiProperty({ description: 'Hotel star rating (1-5)' })
  @IsNumber()
  @Min(1)
  @Max(5)
  stars: number;

  @ApiProperty({ description: 'Hotel status', enum: ['ACTIVE', 'INACTIVE', 'MAINTENANCE', 'CLOSED'] })
  @IsEnum(['ACTIVE', 'INACTIVE', 'MAINTENANCE', 'CLOSED'])
  status: string;

  @ApiPropertyOptional({ description: 'Hotel amenities', type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  amenities?: string[];

  @ApiProperty({ description: 'Check-in time (HH:mm format)' })
  @IsString()
  checkInTime: string;

  @ApiProperty({ description: 'Check-out time (HH:mm format)' })
  @IsString()
  checkOutTime: string;

  @ApiPropertyOptional({ description: 'Hotel timezone' })
  @IsOptional()
  @IsString()
  timezone?: string;

  @ApiPropertyOptional({ description: 'Hotel currency code' })
  @IsOptional()
  @IsString()
  currency?: string;

  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Hotel chain ID' })
  @IsOptional()
  @IsUUID()
  chainId?: string;

  @ApiPropertyOptional({ description: 'Total room count' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  roomCount?: number;

  @ApiPropertyOptional({ description: 'Hotel analytics data' })
  @IsOptional()
  @IsObject()
  analytics?: any;
}

// Update hotel DTO  
export class UpdateHotelDto {
  @ApiPropertyOptional({ description: 'Hotel name' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ description: 'Hotel chain ID' })
  @IsOptional()
  @IsUUID()
  chainId?: string;

  @ApiPropertyOptional({ description: 'Hotel address' })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional({ description: 'Hotel city' })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional({ description: 'Hotel country' })
  @IsOptional()
  @IsString()
  country?: string;

  @ApiPropertyOptional({ description: 'Hotel phone number' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({ description: 'Hotel email address' })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ description: 'Hotel status' })
  @IsOptional()
  @IsEnum(['ACTIVE', 'INACTIVE', 'MAINTENANCE'])
  status?: string;

  @ApiPropertyOptional({ description: 'Total room count' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  roomCount?: number;

  @ApiPropertyOptional({ description: 'Hotel analytics data' })
  @IsOptional()
  @IsObject()
  analytics?: any;
}

// Hotel settings DTO
export class HotelSettingsDto {
  @ApiPropertyOptional({ description: 'Check-in time' })
  @IsOptional()
  @IsString()
  checkInTime?: string;

  @ApiPropertyOptional({ description: 'Check-out time' })
  @IsOptional()
  @IsString()
  checkOutTime?: string;

  @ApiPropertyOptional({ description: 'Default currency' })
  @IsOptional()
  @IsString()
  currency?: string;

  @ApiPropertyOptional({ description: 'Timezone' })
  @IsOptional()
  @IsString()
  timezone?: string;

  @ApiPropertyOptional({ description: 'Language setting' })
  @IsOptional()
  @IsString()
  language?: string;

  @ApiPropertyOptional({ description: 'Late check-out allowed' })
  @IsOptional()
  @IsString()
  lateCheckoutAllowed?: string;

  @ApiPropertyOptional({ description: 'Early check-in allowed' })
  @IsOptional()
  @IsString()
  earlyCheckinAllowed?: string;

  @ApiPropertyOptional({ description: 'Cancellation policy' })
  @IsOptional()
  @IsString()
  cancellationPolicy?: string;

  @ApiPropertyOptional({ description: 'Pet policy' })
  @IsOptional()
  @IsString()
  petPolicy?: string;

  @ApiPropertyOptional({ description: 'Smoking policy' })
  @IsOptional()
  @IsString()
  smokingPolicy?: string;

  @ApiPropertyOptional({ description: 'WiFi availability' })
  @IsOptional()
  @IsString()
  wifiAvailable?: string;

  @ApiPropertyOptional({ description: 'Parking availability' })
  @IsOptional()
  @IsString()
  parkingAvailable?: string;

  @ApiPropertyOptional({ description: 'Additional amenities' })
  @IsOptional()
  @IsObject()
  amenities?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Contact information' })
  @IsOptional()
  @IsObject()
  contactInfo?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Business hours' })
  @IsOptional()
  @IsObject()
  businessHours?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Operation settings for hourly bookings and booking modes' })
  @IsOptional()
  @IsObject()
  operationSettings?: {
    hourlyBooking?: boolean;
    preferBookingMode?: 'hourly' | 'daily';
  };
}

// Response DTOs
export class HotelDto {
  @ApiProperty({ description: 'Hotel ID' })
  id: string;

  @ApiProperty({ description: 'Hotel name' })
  name: string;

  @ApiPropertyOptional({ description: 'Tenant ID' })
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Hotel chain ID' })
  chainId?: string;

  @ApiPropertyOptional({ description: 'Hotel address' })
  address?: string;

  @ApiProperty({ description: 'Hotel city' })
  city: string;

  @ApiProperty({ description: 'Hotel country' })
  country: string;

  @ApiPropertyOptional({ description: 'Hotel phone number' })
  phone?: string;

  @ApiPropertyOptional({ description: 'Hotel email address' })
  email?: string;

  @ApiPropertyOptional({ description: 'Hotel status' })
  status?: string;

  @ApiPropertyOptional({ description: 'Total room count' })
  roomCount?: number;

  @ApiPropertyOptional({ description: 'Hotel analytics data' })
  analytics?: any;
}

export class CreateHotelResponseDto {
  @ApiProperty({ description: 'Success status' })
  success: boolean;

  @ApiProperty({ description: 'Status message' })
  message: string;

  @ApiProperty({ description: 'Created hotel data', type: HotelDto })
  data: HotelDto;
}

export class UpdateHotelResponseDto {
  @ApiProperty({ description: 'Success status' })
  success: boolean;

  @ApiProperty({ description: 'Status message' })
  message: string;

  @ApiProperty({ description: 'Updated hotel data', type: HotelDto })
  data: HotelDto;
}

export class HotelListResponseDto {
  @ApiProperty({ description: 'List of hotels', type: [HotelDto] })
  data: HotelDto[];

  @ApiProperty({ description: 'Total count' })
  total: number;

  @ApiProperty({ description: 'Current page' })
  page: number;

  @ApiProperty({ description: 'Items per page' })
  limit: number;
}