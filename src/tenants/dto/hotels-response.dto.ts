import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

// Hotel response DTO - for POST/PUT responses
export class HotelResponseDto {
  @ApiProperty({ description: 'Hotel ID' })
  id: string;

  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Hotel name' })
  name: string;

  @ApiPropertyOptional({ description: 'Hotel description' })
  description?: string;

  @ApiPropertyOptional({ description: 'Hotel address' })
  address?: string;

  @ApiPropertyOptional({ description: 'City' })
  city?: string;

  @ApiPropertyOptional({ description: 'Country' })
  country?: string;

  @ApiPropertyOptional({ description: 'Postal code' })
  postalCode?: string;

  @ApiPropertyOptional({ description: 'Latitude' })
  latitude?: number;

  @ApiPropertyOptional({ description: 'Longitude' })
  longitude?: number;

  @ApiPropertyOptional({ description: 'Phone number' })
  phone?: string;

  @ApiPropertyOptional({ description: 'Email address' })
  email?: string;

  @ApiPropertyOptional({ description: 'Website URL' })
  website?: string;

  @ApiPropertyOptional({ description: 'Star rating' })
  stars?: number;

  @ApiPropertyOptional({ description: 'Hotel chain ID' })
  chainId?: string;

  @ApiPropertyOptional({ description: 'Status' })
  status?: string;

  @ApiPropertyOptional({ description: 'Amenities', type: [String] })
  amenities?: string[];

  @ApiPropertyOptional({ description: 'Operation settings' })
  operationSettings?: any;

  @ApiPropertyOptional({ description: 'Brand standards' })
  brandStandards?: any;

  @ApiPropertyOptional({ description: 'Policies' })
  policies?: any;

  @ApiPropertyOptional({ description: 'Check-in time' })
  checkInTime?: string;

  @ApiPropertyOptional({ description: 'Check-out time' })
  checkOutTime?: string;

  @ApiPropertyOptional({ description: 'Timezone' })
  timezone?: string;

  @ApiPropertyOptional({ description: 'Currency' })
  currency?: string;

  @ApiPropertyOptional({ description: 'Created at timestamp' })
  createdAt?: string;

  @ApiPropertyOptional({ description: 'Updated at timestamp' })
  updatedAt?: string;
}

// Hotel with room count - for GET /hotels response
export class HotelWithRoomCountDto extends HotelResponseDto {
  @ApiPropertyOptional({ description: 'Total room count' })
  roomCount?: number;
}

// Hotel with statistics - for GET /hotels/:id and POST /hotels/:id/status responses
export class HotelWithStatsDto extends HotelResponseDto {
  @ApiPropertyOptional({ description: 'Total room count' })
  roomCount?: number;

  @ApiPropertyOptional({ description: 'Available rooms count' })
  availableRooms?: number;

  @ApiPropertyOptional({ description: 'Occupied rooms count' })
  occupiedRooms?: number;

  @ApiPropertyOptional({ description: 'Hotel analytics data' })
  analytics?: any;
}

// Room DTO - for GET /hotels/:id/rooms response
export class RoomResponseDto {
  @ApiProperty({ description: 'Room ID' })
  id: string;

  @ApiProperty({ description: 'Room number' })
  roomNumber: string;

  @ApiPropertyOptional({ description: 'Floor number' })
  floor?: number;

  @ApiProperty({ description: 'Room type ID' })
  roomTypeId: string;

  @ApiProperty({ description: 'Room status' })
  status: string;

  @ApiPropertyOptional({ description: 'Current status' })
  currentStatus?: string;

  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID' })
  hotelId: string;

  @ApiPropertyOptional({ description: 'Last cleaned at timestamp' })
  lastCleanedAt?: string;

  @ApiPropertyOptional({ description: 'Room features' })
  features?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Notes' })
  notes?: string;

  @ApiPropertyOptional({ description: 'Created at timestamp' })
  createdAt?: string;

  @ApiPropertyOptional({ description: 'Updated at timestamp' })
  updatedAt?: string;
}
