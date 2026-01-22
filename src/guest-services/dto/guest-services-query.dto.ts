import { ApiPropertyOptional, ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsEnum, IsUUID, IsBoolean, IsNumber, Min, Max, IsDateString, IsNotEmpty } from 'class-validator';
import { Type } from 'class-transformer';

export class BaseGuestServicesQueryDto {
  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Hotel ID' })
  @IsOptional()
  @IsUUID()
  hotelId?: string;
}

export class GetAmenityRequestsQueryDto {
  @ApiProperty({ description: 'Tenant ID' })
  @IsNotEmpty()
  @IsUUID()
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID' })
  @IsNotEmpty()
  @IsUUID()
  hotelId: string;

  @ApiPropertyOptional({ description: 'Filter by request status', enum: ['PENDING', 'ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'] })
  @IsOptional()
  @IsEnum(['PENDING', 'ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'])
  status?: string;

  @ApiPropertyOptional({ description: 'Filter by priority', enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] })
  @IsOptional()
  @IsEnum(['LOW', 'MEDIUM', 'HIGH', 'URGENT'])
  priority?: string;

  @ApiPropertyOptional({ description: 'Filter by amenity type' })
  @IsOptional()
  @IsString()
  amenityType?: string;

  @ApiPropertyOptional({ description: 'Filter by request category', enum: ['ROOM_PREFERENCE', 'ACCESSIBILITY_NEEDS', 'DIETARY_REQUIREMENTS', 'CELEBRATION_SERVICES', 'BUSINESS_NEEDS', 'AMENITIES', 'SERVICES'] })
  @IsOptional()
  @IsEnum(['ROOM_PREFERENCE', 'ACCESSIBILITY_NEEDS', 'DIETARY_REQUIREMENTS', 'CELEBRATION_SERVICES', 'BUSINESS_NEEDS', 'AMENITIES', 'SERVICES'])
  requestCategory?: string;

  @ApiPropertyOptional({ description: 'Filter by start date (ISO 8601 format)' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'Filter by end date (ISO 8601 format)' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Page number for pagination', minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ description: 'Items per page', minimum: 1, maximum: 100, default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;

  @ApiPropertyOptional({
    description: 'Sort field',
    enum: ['requestedAt', 'status', 'amenityType', 'roomNumber', 'createdAt'],
    default: 'requestedAt'
  })
  @IsOptional()
  @IsString()
  sortBy?: string;

  @ApiPropertyOptional({
    description: 'Sort order',
    enum: ['ASC', 'DESC'],
    default: 'DESC'
  })
  @IsOptional()
  @IsEnum(['ASC', 'DESC'])
  sortOrder?: string;
}

export class GetAmenityRequestStatsQueryDto {
  @ApiProperty({ description: 'Tenant ID' })
  @IsNotEmpty()
  @IsUUID()
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID' })
  @IsNotEmpty()
  @IsUUID()
  hotelId: string;
}

export class GetServicesQueryDto extends BaseGuestServicesQueryDto {
  @ApiPropertyOptional({ description: 'Filter by service category' })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({ description: 'Filter by availability' })
  @IsOptional()
  @IsBoolean()
  available?: boolean;

  @ApiPropertyOptional({ description: 'Page number for pagination', minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  page?: number;

  @ApiPropertyOptional({ description: 'Items per page', minimum: 1, maximum: 100, default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  limit?: number;
}

export class GetServiceStatsQueryDto {
  @ApiProperty({ 
    description: 'Tenant ID for service statistics filtering',
    example: '550e8400-e29b-41d4-a716-446655440001'
  })
  @IsNotEmpty()
  @IsUUID()
  tenantId: string;

  @ApiProperty({ 
    description: 'Hotel ID for location-specific service statistics',
    example: '550e8400-e29b-41d4-a716-446655440002'
  })
  @IsNotEmpty()
  @IsUUID()
  hotelId: string;
}

export class GetServiceByIdParamsDto {
  @ApiProperty({ 
    description: 'Service ID to retrieve',
    example: '550e8400-e29b-41d4-a716-446655440003'
  })
  @IsNotEmpty()
  @IsUUID()
  id: string;
}

export class GetServiceByIdQueryDto {
  @ApiProperty({ 
    description: 'Tenant ID for service access validation',
    example: '550e8400-e29b-41d4-a716-446655440001'
  })
  @IsNotEmpty()
  @IsUUID()
  tenantId: string;

  @ApiProperty({ 
    description: 'Hotel ID for location-specific service retrieval',
    example: '550e8400-e29b-41d4-a716-446655440002'
  })
  @IsNotEmpty()
  @IsUUID()
  hotelId: string;
}

export class UpdateServiceParamsDto {
  @ApiProperty({ 
    description: 'Service ID to update',
    example: '550e8400-e29b-41d4-a716-446655440003'
  })
  @IsNotEmpty()
  @IsUUID()
  id: string;
}

export class UpdateServiceQueryDto {
  @ApiProperty({ 
    description: 'Tenant ID for service access validation',
    example: '550e8400-e29b-41d4-a716-446655440001'
  })
  @IsNotEmpty()
  @IsUUID()
  tenantId: string;

  @ApiProperty({ 
    description: 'Hotel ID for location-specific service updates',
    example: '550e8400-e29b-41d4-a716-446655440002'
  })
  @IsNotEmpty()
  @IsUUID()
  hotelId: string;
}

export class DeleteServiceParamsDto {
  @ApiProperty({ 
    description: 'Service ID to delete',
    example: '550e8400-e29b-41d4-a716-446655440003'
  })
  @IsNotEmpty()
  @IsUUID()
  id: string;
}

export class DeleteServiceQueryDto {
  @ApiProperty({ 
    description: 'Tenant ID for service access validation',
    example: '550e8400-e29b-41d4-a716-446655440001'
  })
  @IsNotEmpty()
  @IsUUID()
  tenantId: string;

  @ApiProperty({ 
    description: 'Hotel ID for location-specific service deletion',
    example: '550e8400-e29b-41d4-a716-446655440002'
  })
  @IsNotEmpty()
  @IsUUID()
  hotelId: string;
}

export class GetServiceBookingStatsQueryDto {
  @ApiProperty({ 
    description: 'Tenant ID for booking statistics filtering',
    example: '550e8400-e29b-41d4-a716-446655440001'
  })
  @IsNotEmpty()
  @IsUUID()
  tenantId: string;

  @ApiPropertyOptional({
    description: 'Hotel ID for location-specific booking statistics (optional for cross-hotel stats)',
    example: '550e8400-e29b-41d4-a716-446655440002'
  })
  @IsOptional()
  @IsUUID()
  hotelId?: string;

  @ApiPropertyOptional({ 
    description: 'Start date for statistics period (YYYY-MM-DD format)',
    example: '2024-01-01'
  })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ 
    description: 'End date for statistics period (YYYY-MM-DD format)',
    example: '2024-01-31'
  })
  @IsOptional()
  @IsDateString()
  endDate?: string;
}

export class GetServiceBookingByIdParamsDto {
  @ApiProperty({ 
    description: 'Service booking ID to retrieve',
    example: '550e8400-e29b-41d4-a716-446655440010'
  })
  @IsNotEmpty()
  @IsUUID()
  id: string;
}

export class GetServiceBookingByIdQueryDto {
  @ApiProperty({ 
    description: 'Tenant ID for booking access validation',
    example: '550e8400-e29b-41d4-a716-446655440001'
  })
  @IsNotEmpty()
  @IsUUID()
  tenantId: string;

  @ApiProperty({ 
    description: 'Hotel ID for location-specific booking retrieval',
    example: '550e8400-e29b-41d4-a716-446655440002'
  })
  @IsNotEmpty()
  @IsUUID()
  hotelId: string;
}

export class GetServiceBookingsQueryDto extends BaseGuestServicesQueryDto {
  @ApiPropertyOptional({ description: 'Filter by booking status' })
  @IsOptional()
  @IsEnum(['PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'])
  status?: string;

  @ApiPropertyOptional({ description: 'Filter by service type' })
  @IsOptional()
  @IsString()
  serviceType?: string;

  @ApiPropertyOptional({ description: 'Filter by guest ID' })
  @IsOptional()
  @IsUUID()
  guestId?: string;

  @ApiPropertyOptional({ description: 'Page number for pagination', minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  page?: number;

  @ApiPropertyOptional({ description: 'Items per page', minimum: 1, maximum: 100, default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  limit?: number;
}