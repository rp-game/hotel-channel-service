import { ApiProperty } from '@nestjs/swagger';
import { RoomType } from '@hotel/contracts/inventory';

export class InventoryBaseResponseDto {
  @ApiProperty({ description: 'Response status' })
  status: string;

  @ApiProperty({ description: 'Response message' })
  message: string;
}

// Room Type nested object for RoomDetailResponse
export class RoomTypeInfoDto {
  @ApiProperty({ description: 'Room type ID' })
  id: string;

  @ApiProperty({ description: 'Room type name' })
  name: string;

  @ApiProperty({ description: 'Maximum guests allowed' })
  maxGuests: number;
}

// Room detail response matching contract RoomDetailResponse
export class RoomDetailDto {
  @ApiProperty({ description: 'Room ID' })
  id: string;

  @ApiProperty({ description: 'Room number' })
  roomNumber: string;

  @ApiProperty({ description: 'Floor number' })
  floor: number;

  @ApiProperty({ description: 'Room status' })
  status: string;

  @ApiProperty({ description: 'Room type information', type: RoomTypeInfoDto })
  roomType: RoomTypeInfoDto;

  @ApiProperty({ description: 'Hotel ID' })
  hotelId: string;

  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Creation timestamp' })
  createdAt: string;

  @ApiProperty({ description: 'Last update timestamp' })
  updatedAt: string;
}

// Response DTOs that match contract RoomDetailResponse
export class RoomDetailsResponseDto extends RoomDetailDto {}
export class CreateRoomResponseDto extends RoomDetailDto {}

// Delete room response matching contract DeleteRoomResponse
export class DeleteRoomResponseDto {
  @ApiProperty({ description: 'Whether the deletion was successful' })
  success: boolean;

  @ApiProperty({ description: 'Deletion confirmation message' })
  message: string;
}

export class AvailableRoomTypeInfoDto {
  @ApiProperty({ description: 'Room type ID' })
  roomTypeId: string;

  @ApiProperty({ description: 'Room type name' })
  roomTypeName: string;

  @ApiProperty({ description: 'Total rooms of this type' })
  totalRooms: number;

  @ApiProperty({ description: 'Available rooms of this type' })
  availableRooms: number;

  @ApiProperty({ description: 'Booked rooms of this type' })
  bookedRooms: number;

  @ApiProperty({ description: 'Occupancy rate percentage' })
  occupancyRate: number;

  @ApiProperty({ description: 'Average price' })
  averagePrice: string;

  @ApiProperty({ description: 'Dynamic price with adjustments' })
  dynamicPrice: string;

  @ApiProperty({ description: 'Price adjustment percentage' })
  priceAdjustment: string;

  @ApiProperty({ description: 'Last updated timestamp' })
  lastUpdated: string;

  @ApiProperty({ description: 'Availability status', enum: ['available', 'limited', 'unavailable'] })
  status: 'available' | 'limited' | 'unavailable';
}

export class InventoryAvailableRoomsResponseDto {
  @ApiProperty({ description: 'List of available room types', type: [AvailableRoomTypeInfoDto] })
  availableRooms: AvailableRoomTypeInfoDto[];
}

export class InventoryAvailableRoomDto {
  @ApiProperty({ description: 'Room ID' })
  id: string;

  @ApiProperty({ description: 'Room number' })
  roomNumber: string;

  @ApiProperty({ description: 'Floor number' })
  floor: string;

  @ApiProperty({ description: 'Room status' })
  status: string;
}

export class InventoryRoomAvailabilityResponseDto {
  @ApiProperty({ description: 'Room type ID' })
  roomTypeId: string;

  @ApiProperty({ description: 'Room type name' })
  roomTypeName: string;

  @ApiProperty({ description: 'List of available rooms', type: [InventoryAvailableRoomDto] })
  availableRooms: InventoryAvailableRoomDto[];

  @ApiProperty({ description: 'Number of available rooms' })
  availableCount: number;

  @ApiProperty({ description: 'Total number of rooms of this type' })
  totalCount: number;
}

export class BookRoomResultDto {
  @ApiProperty({ description: 'Room ID' })
  roomId: string;

  @ApiProperty({ description: 'Whether booking was successful for this room' })
  success: boolean;

  @ApiProperty({ description: 'Result message' })
  message: string;
}

export class BookingConfirmationResponseDto {
  @ApiProperty({ description: 'Whether all bookings were successful' })
  success: boolean;

  @ApiProperty({ description: 'Individual booking results', type: [BookRoomResultDto] })
  results: BookRoomResultDto[];

  @ApiProperty({ description: 'Booking ID' })
  bookingId: string;
}

export class CancelRoomResultDto {
  @ApiProperty({ description: 'Room ID' })
  roomId: string;

  @ApiProperty({ description: 'Whether cancellation was successful for this room' })
  success: boolean;

  @ApiProperty({ description: 'Result message' })
  message: string;
}

export class CancellationResponseDto {
  @ApiProperty({ description: 'Whether all cancellations were successful' })
  success: boolean;

  @ApiProperty({ description: 'Individual cancellation results', type: [CancelRoomResultDto] })
  results: CancelRoomResultDto[];

  @ApiProperty({ description: 'Booking ID' })
  bookingId: string;
}

// DTOs for GET /rooms/status endpoint — mirrors RoomStatusByDateResponse from contracts
export class RoomStatusBreakdownDto {
  @ApiProperty({ description: 'Number of available rooms' })
  available: number;

  @ApiProperty({ description: 'Number of occupied rooms' })
  occupied: number;

  @ApiProperty({ description: 'Number of rooms under maintenance' })
  maintenance: number;

  @ApiProperty({ description: 'Number of rooms being cleaned' })
  cleaning: number;
}

export class RoomStatusRoomDto {
  @ApiProperty({ description: 'Room ID' })
  id: string;

  @ApiProperty({ description: 'Room number' })
  roomNumber: string;

  @ApiProperty({ description: 'Room status' })
  status: string;

  @ApiProperty({ description: 'Room type name' })
  roomType: string;
}

export class RoomStatusByDateDto {
  @ApiProperty({ description: 'Date for status report (YYYY-MM-DD)' })
  date: string;

  @ApiProperty({ description: 'Total number of rooms' })
  totalRooms: number;

  @ApiProperty({ description: 'Status breakdown by category', type: RoomStatusBreakdownDto })
  statusBreakdown: RoomStatusBreakdownDto;

  @ApiProperty({ description: 'List of rooms with their current status', type: [RoomStatusRoomDto] })
  rooms: RoomStatusRoomDto[];
}

export class RoomStatusItemDto {
  @ApiProperty({ description: 'Room ID' })
  roomId: string;

  @ApiProperty({ description: 'Room number' })
  roomNumber: string;

  @ApiProperty({ description: 'Room status' })
  status: string;

  @ApiProperty({ description: 'Booking info', required: false })
  bookingInfo?: {
    bookingId: string;
    guestName: string;
    checkIn: string;
    checkOut: string;
  };

  @ApiProperty({ description: 'Housekeeping status', required: false })
  housekeepingStatus?: string;

  @ApiProperty({ description: 'Maintenance issues', required: false })
  maintenanceIssues?: string[];
}

export class RoomStatusSummaryDto {
  @ApiProperty({ description: 'Total number of rooms' })
  totalRooms: number;

  @ApiProperty({ description: 'Occupancy rate percentage' })
  occupancyRate: number;

  @ApiProperty({ description: 'Number of available rooms' })
  availableRooms: number;

  @ApiProperty({ description: 'Number of occupied rooms' })
  occupiedRooms: number;

  @ApiProperty({ description: 'Number of rooms under maintenance' })
  maintenanceRooms: number;

  @ApiProperty({ description: 'Number of rooms being cleaned' })
  cleaningRooms: number;
}

export class RoomStatusDataDto {
  @ApiProperty({ type: [RoomStatusItemDto], description: 'Room statuses' })
  roomStatuses: RoomStatusItemDto[];

  @ApiProperty({ type: RoomStatusSummaryDto, description: 'Summary' })
  summary: RoomStatusSummaryDto;
}

export class RoomStatusResponseDto extends InventoryBaseResponseDto {
  @ApiProperty({ type: RoomStatusDataDto, description: 'Room status data by date' })
  data: RoomStatusDataDto;
}

export class GetRoomTypesResponseDto {
  @ApiProperty({ type: [RoomType], description: 'List of room types' })
  data: RoomType[];

  @ApiProperty({ description: 'Total number of room types' })
  total: number;

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Number of items per page' })
  limit: number;
}

export class CreateRoomTypeResponseDto extends InventoryBaseResponseDto {
  @ApiProperty({ type: RoomType, description: 'Created room type data' })
  data: RoomType;
}

export class UpdateRoomTypeResponseDto extends InventoryBaseResponseDto {
  @ApiProperty({ type: RoomType, description: 'Updated room type data' })
  data: RoomType;
}

export class DeleteRoomTypeResponseDto {
  @ApiProperty({ description: 'Success message' })
  message: string;
}

export class AlternativeRoomsResponseDto extends InventoryBaseResponseDto {
  @ApiProperty({ description: 'Alternative room suggestions' })
  data: {
    originalRequest: {
      roomId?: string;
      roomType?: string;
      checkIn: string;
      checkOut: string;
      guests: number;
    };
    alternatives: Array<{
      roomId: string;
      roomNumber: string;
      roomType: string;
      score: number;
      reasons: string[];
      rateAdjustment: number;
      amenityMatch: number;
      locationScore: number;
    }>;
    totalAlternatives: number;
  };
}

export class GenerateAvailabilityResponseDto {
  @ApiProperty({ description: 'Whether generation was successful' })
  success: boolean;

  @ApiProperty({ description: 'Result message' })
  message: string;
}
