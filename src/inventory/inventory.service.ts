import { Injectable, Logger, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { Observable } from 'rxjs';

// NATS Response Interface
export interface NatsResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    vi: string;
    en: string;
  };
}

// Room Data Interfaces
export interface Room {
  id: string;
  tenantId: string;
  hotelId: string;
  roomNumber: string;
  roomTypeId: string;
  floor: number;
  status: 'AVAILABLE' | 'OCCUPIED' | 'MAINTENANCE' | 'OUT_OF_ORDER' | 'CLEANING';
  amenities: string[];
  features: Record<string, any>;
  maxOccupancy: number;
  baseRate: number;
  currentRate?: number;
  lastCleaned?: string;
  lastInspected?: string;
  notes?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RoomType {
  id: string;
  tenantId: string;
  hotelId: string;
  name: string;
  description: string;
  maxOccupancy: number;
  baseRate: number;
  amenities: string[];
  features: Record<string, any>;
  roomCount: number;
  availableCount: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RoomAvailability {
  roomId: string;
  roomNumber: string;
  roomTypeId: string;
  date: string;
  status: 'AVAILABLE' | 'OCCUPIED' | 'MAINTENANCE' | 'BLOCKED';
  checkInTime?: string;
  checkOutTime?: string;
  guestName?: string;
  rate: number;
}

export interface BookingRequest {
  tenantId?: string;
  hotelId?: string;
  roomIds: string[];
  bookingId: string;
  checkInDate: string;
  checkOutDate?: string;
  checkInTime?: string;
  checkOutTime?: string;
  guestCount?: number;
  rate?: number;
  notes?: string;
  bookedBy?: string;
}

// Request Interfaces
export interface FindRoomsRequest {
  tenantId?: string;
  hotelId?: string;
  status?: string;
  roomTypeId?: string;
  floor?: number;
  page?: number;
  limit?: number;
}

export interface GetRoomRequest {
  id: string;
  tenantId?: string;
}

export interface CreateRoomRequest {
  tenantId?: string;
  hotelId?: string;
  roomNumber: string;
  roomTypeId: string;
  floor: number;
  status?: 'AVAILABLE' | 'OCCUPIED' | 'MAINTENANCE' | 'OUT_OF_ORDER' | 'CLEANING';
  amenities?: string[];
  features?: Record<string, any>;
  maxOccupancy: number;
  baseRate: number;
  notes?: string;
  createdBy?: string;
}

export interface UpdateRoomRequest {
  tenantId?: string;
  roomNumber?: string;
  roomTypeId?: string;
  floor?: number;
  status?: 'AVAILABLE' | 'OCCUPIED' | 'MAINTENANCE' | 'OUT_OF_ORDER' | 'CLEANING';
  amenities?: string[];
  features?: Record<string, any>;
  maxOccupancy?: number;
  baseRate?: number;
  notes?: string;
  updatedBy?: string;
}

export interface FindAvailableRoomsRequest {
  tenantId?: string;
  hotelId?: string;
  checkInDate: string;
  checkOutDate: string;
  guestCount: number;
  roomTypeId?: string;
  priceRange?: {
    min?: number;
    max?: number;
  };
  amenities?: string[];
}

export interface CheckAvailabilityRequest {
  tenantId?: string;
  hotelId?: string;
  roomId: string;
  checkInDate: string;
  checkOutDate: string;
}

export interface GetRoomStatusRequest {
  tenantId?: string;
  hotelId?: string;
  date: string;
  roomIds?: string[];
}

export interface FindRoomTypesRequest {
  tenantId?: string;
  hotelId?: string;
  isActive?: boolean;
  page?: number;
  limit?: number;
}

export interface CreateRoomTypeRequest {
  tenantId?: string;
  hotelId?: string;
  name: string;
  description: string;
  maxOccupancy: number;
  baseRate: number;
  amenities?: string[];
  features?: Record<string, any>;
  createdBy?: string;
}

export interface UpdateRoomTypeRequest {
  tenantId?: string;
  name?: string;
  description?: string;
  maxOccupancy?: number;
  baseRate?: number;
  amenities?: string[];
  features?: Record<string, any>;
  updatedBy?: string;
}

export interface GetAlternativeRoomsRequest {
  tenantId?: string;
  hotelId?: string;
  originalRoomId: string;
  checkInDate: string;
  checkOutDate: string;
  guestCount: number;
  priceRange?: {
    min?: number;
    max?: number;
  };
}

export interface CancelBookingRequest {
  tenantId: string;
  hotelId: string;
  bookingId: string;
  roomIds?: string[];
  reason?: string;
  cancelledBy?: string;
}

@Injectable()
export class InventoryService {
  private readonly logger = new Logger(InventoryService.name);

  constructor(@Inject('INVENTORY_SERVICE') private readonly natsClient: ClientProxy) {}

  // Room Management
  getAllRooms(params: FindRoomsRequest): Observable<
    NatsResponse<{
      data: Room[];
      total: number;
      page: number;
      limit: number;
    }>
  > {
    return this.natsClient.send<
      NatsResponse<{
        data: Room[];
        total: number;
        page: number;
        limit: number;
      }>,
      FindRoomsRequest
    >('inventory.rooms.findAll', params);
  }

  getRoom(id: string, params: GetRoomRequest): Observable<NatsResponse<Room>> {
    return this.natsClient.send<NatsResponse<Room>, GetRoomRequest>('inventory.rooms.findOne', { ...params, id });
  }

  createRoom(roomData: CreateRoomRequest): Observable<NatsResponse<Room>> {
    return this.natsClient.send<NatsResponse<Room>, CreateRoomRequest>('inventory.rooms.create', roomData);
  }

  updateRoom(id: string, roomData: UpdateRoomRequest): Observable<NatsResponse<Room>> {
    return this.natsClient.send<NatsResponse<Room>, UpdateRoomRequest & { id: string }>(
      'inventory.rooms.update',
      { id, ...roomData },
    );
  }

  deleteRoom(
    id: string,
    params: { tenantId?: string },
  ): Observable<NatsResponse<{ success: boolean; message: string }>> {
    return this.natsClient.send<NatsResponse<{ success: boolean; message: string }>, { id: string; tenantId?: string }>(
      'inventory.rooms.delete',
      { id, ...params },
    );
  }

  // Room Availability
  findAvailableRooms(params: FindAvailableRoomsRequest): Observable<
    NatsResponse<{
      rooms: Room[];
      availability: RoomAvailability[];
      total: number;
    }>
  > {
    return this.natsClient.send<
      NatsResponse<{
        rooms: Room[];
        availability: RoomAvailability[];
        total: number;
      }>,
      FindAvailableRoomsRequest
    >('inventory.rooms.available', params);
  }

  checkRoomAvailability(params: CheckAvailabilityRequest): Observable<
    NatsResponse<{
      available: boolean;
      conflicts: any[];
      suggestedRates: number[];
    }>
  > {
    return this.natsClient.send<
      NatsResponse<{
        available: boolean;
        conflicts: any[];
        suggestedRates: number[];
      }>,
      CheckAvailabilityRequest
    >('inventory.availability.check', params);
  }

  getRoomStatusByDate(params: GetRoomStatusRequest): Observable<
    NatsResponse<{
      roomStatuses: RoomAvailability[];
      summary: {
        available: number;
        occupied: number;
        maintenance: number;
        outOfOrder: number;
      };
    }>
  > {
    return this.natsClient.send<
      NatsResponse<{
        roomStatuses: RoomAvailability[];
        summary: {
          available: number;
          occupied: number;
          maintenance: number;
          outOfOrder: number;
        };
      }>,
      GetRoomStatusRequest
    >('rooms.status.get', params);
  }

  // Room Booking
  bookRoom(bookingData: BookingRequest): Observable<
    NatsResponse<{
      booking: any;
      room: Room;
    }>
  > {
    return this.natsClient.send<
      NatsResponse<{
        booking: any;
        room: Room;
      }>,
      BookingRequest
    >('room.book', bookingData);
  }

  cancelBooking(cancelData: CancelBookingRequest): Observable<
    NatsResponse<{
      booking: any;
      refundAmount: number;
    }>
  > {
    return this.natsClient.send<
      NatsResponse<{
        booking: any;
        refundAmount: number;
      }>,
      CancelBookingRequest
    >('room.release', cancelData);
  }

  // Room Types Management
  getRoomTypes(params: FindRoomTypesRequest): Observable<
    NatsResponse<{
      data: RoomType[];
      total: number;
      page: number;
      limit: number;
    }>
  > {
    return this.natsClient.send<
      NatsResponse<{
        data: RoomType[];
        total: number;
        page: number;
        limit: number;
      }>,
      FindRoomTypesRequest
    >('inventory.roomTypes.findAll', params);
  }

  createRoomType(roomTypeData: CreateRoomTypeRequest): Observable<NatsResponse<RoomType>> {
    return this.natsClient.send<NatsResponse<RoomType>, CreateRoomTypeRequest>(
      'inventory.roomTypes.create',
      roomTypeData,
    );
  }

  updateRoomType(id: string, roomTypeData: UpdateRoomTypeRequest): Observable<NatsResponse<RoomType>> {
    return this.natsClient.send<NatsResponse<RoomType>, { id: string; updateData: UpdateRoomTypeRequest }>(
      'inventory.roomTypes.update',
      { id, updateData: roomTypeData },
    );
  }

  deleteRoomType(
    id: string,
    params: { tenantId?: string },
  ): Observable<NatsResponse<{ success: boolean; message: string }>> {
    return this.natsClient.send<NatsResponse<{ success: boolean; message: string }>, { id: string; tenantId?: string }>(
      'inventory.roomTypes.delete',
      { id, ...params },
    );
  }

  // Alternative Rooms
  getAlternativeRooms(params: GetAlternativeRoomsRequest): Observable<
    NatsResponse<{
      alternativeRooms: Room[];
      recommendations: {
        roomId: string;
        score: number;
        reasons: string[];
        priceDifference: number;
      }[];
    }>
  > {
    return this.natsClient.send<
      NatsResponse<{
        alternativeRooms: Room[];
        recommendations: {
          roomId: string;
          score: number;
          reasons: string[];
          priceDifference: number;
        }[];
      }>,
      GetAlternativeRoomsRequest
    >('inventory.rooms.alternatives', params);
  }

  generateAvailabilityRecords(generateRequest: {
    startDate: string;
    endDate: string;
    tenantId: string;
  }): Observable<NatsResponse<{ success: boolean }>> {
    this.logger.log(`Generating availability records from ${generateRequest.startDate} to ${generateRequest.endDate} for tenant ${generateRequest.tenantId}`);
    return this.natsClient.send<NatsResponse<{ success: boolean }>>(
      'inventory.availability.generate',
      generateRequest,
    );
  }
}
