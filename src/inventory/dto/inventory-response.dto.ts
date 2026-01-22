import { ApiProperty } from '@nestjs/swagger';

export class InventoryBaseResponseDto {
  @ApiProperty({ description: 'Response status' })
  status: string;

  @ApiProperty({ description: 'Response message' })
  message: string;
}

export class RoomDto {
  @ApiProperty({ description: 'Room ID' })
  id: string;

  @ApiProperty({ description: 'Room number' })
  roomNumber: string;

  @ApiProperty({ description: 'Room type ID' })
  roomTypeId: string;

  @ApiProperty({ description: 'Room type name' })
  roomTypeName: string;

  @ApiProperty({ description: 'Floor number' })
  floor: number;

  @ApiProperty({ description: 'Room status' })
  status: 'AVAILABLE' | 'OCCUPIED' | 'MAINTENANCE' | 'OUT_OF_ORDER' | 'BLOCKED';

  @ApiProperty({ description: 'Room capacity (maximum occupancy)' })
  capacity: number;

  @ApiProperty({ description: 'Room size in square meters' })
  size: number;

  @ApiProperty({ description: 'Base rate per night' })
  baseRate: number;

  @ApiProperty({ description: 'Room amenities' })
  amenities: string[];

  @ApiProperty({ description: 'Room price per night (from room type)' })
  price: number;

  @ApiProperty({ description: 'Number of beds in room' })
  numberOfBeds: number;

  @ApiProperty({ description: 'Number of active bookings for this room' })
  bookingCount: number;

  @ApiProperty({ description: 'Current booking ID if occupied' })
  currentBookingId?: string;

  @ApiProperty({ description: 'Check-in time if occupied' })
  checkInTime?: string;

  @ApiProperty({ description: 'Expected check-out time' })
  expectedCheckOut?: string;
}

export class RoomListResponseDto extends InventoryBaseResponseDto {
  @ApiProperty({ type: [RoomDto], description: 'List of rooms' })
  data: RoomDto[];

  @ApiProperty({ description: 'Total count' })
  total: number;
}

export class RoomDetailsResponseDto extends InventoryBaseResponseDto {
  @ApiProperty({ type: RoomDto, description: 'Room details' })
  data: RoomDto;
}

export class CreateRoomResponseDto extends InventoryBaseResponseDto {
  @ApiProperty({ type: RoomDto, description: 'Created room data' })
  data: RoomDto;
}

export class UpdateRoomResponseDto extends InventoryBaseResponseDto {
  @ApiProperty({ type: RoomDto, description: 'Updated room data' })
  data: RoomDto;
}

export class InventoryAvailableRoomsResponseDto extends InventoryBaseResponseDto {
  @ApiProperty({ description: 'Available rooms data' })
  data: {
    availableRooms: RoomDto[];
    totalAvailable: number;
    requestedDates: {
      checkIn: string;
      checkOut: string;
    };
    searchCriteria: {
      guests?: number;
      roomType?: string;
      amenities?: string[];
    };
  };
}

export class InventoryRoomAvailabilityResponseDto extends InventoryBaseResponseDto {
  @ApiProperty({ description: 'Room availability data' })
  data: {
    roomId: string;
    roomNumber: string;
    isAvailable: boolean;
    currentStatus: string;
    nextAvailableDate?: string;
    conflictingBookings?: Array<{
      bookingId: string;
      checkIn: string;
      checkOut: string;
      guestName: string;
    }>;
  };
}

export class BookingConfirmationResponseDto extends InventoryBaseResponseDto {
  @ApiProperty({ description: 'Booking confirmation data' })
  data: {
    bookingId: string;
    roomId: string;
    roomNumber: string;
    guestName: string;
    checkIn: string;
    checkOut: string;
    totalAmount: number;
    currency: string;
    confirmationNumber: string;
    status: string;
  };
}

export class CancellationResponseDto extends InventoryBaseResponseDto {
  @ApiProperty({ description: 'Cancellation confirmation data' })
  data: {
    bookingId: string;
    roomId: string;
    roomNumber: string;
    cancelledAt: string;
    refundAmount: number;
    cancellationFee: number;
    refundMethod: string;
    status: string;
  };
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

export class RoomTypeDto {
  @ApiProperty({ description: 'Room type ID' })
  id: string;

  @ApiProperty({ description: 'Hotel ID' })
  hotelId: string;

  @ApiProperty({ description: 'Room type name' })
  name: string;

  @ApiProperty({ description: 'Description' })
  description: string;

  @ApiProperty({ description: 'Base rate per night' })
  baseRate: number;

  @ApiProperty({ description: 'Base price per night (alias for baseRate for contract compatibility)', required: false })
  basePrice?: number;

  @ApiProperty({ description: 'Currency code', example: 'VND' })
  currency: string;

  @ApiProperty({ description: 'Maximum adults' })
  maxAdults: number;

  @ApiProperty({ description: 'Maximum children' })
  maxChildren: number;

  @ApiProperty({ description: 'Total capacity' })
  totalCapacity: number;

  @ApiProperty({ description: 'Maximum occupancy (alias for totalCapacity for frontend compatibility)', required: false })
  maxOccupancy?: number;

  @ApiProperty({ description: 'Total capacity (alias for totalCapacity for contract compatibility)', required: false })
  capacity?: number;

  @ApiProperty({ description: 'Room size in square meters' })
  roomSize: number;

  @ApiProperty({ description: 'Bed type' })
  bedType: string;

  @ApiProperty({ description: 'Bed count' })
  bedCount: number;

  @ApiProperty({ description: 'Standard amenities', type: [String] })
  amenities: string[];

  @ApiProperty({ description: 'Room features' })
  features: any;

  @ApiProperty({ description: 'Room type images', type: [String] })
  images: string[];

  @ApiProperty({ description: 'Is active' })
  active: boolean;

  @ApiProperty({ description: 'Created date' })
  createdAt: string;

  @ApiProperty({ description: 'Updated date' })
  updatedAt: string;
}

export class GetRoomTypesResponseDto {
  @ApiProperty({ type: [RoomTypeDto], description: 'List of room types' })
  data: RoomTypeDto[];

  @ApiProperty({ description: 'Total number of room types' })
  total: number;

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Number of items per page' })
  limit: number;
}

export class CreateRoomTypeResponseDto extends InventoryBaseResponseDto {
  @ApiProperty({ type: RoomTypeDto, description: 'Created room type data' })
  data: RoomTypeDto;
}

export class UpdateRoomTypeResponseDto extends InventoryBaseResponseDto {
  @ApiProperty({ type: RoomTypeDto, description: 'Updated room type data' })
  data: RoomTypeDto;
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