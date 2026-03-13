import { Injectable, Logger, Inject } from '@nestjs/common';
import type { NatsResponse } from '@hotel/contracts/common';
import { ClientProxy } from '@nestjs/microservices';
import { Observable } from 'rxjs';

// Import contract types from @hotel/contracts
import {
  SearchHotelsRequest,
  SearchHotelsNatsResponse,
  FindAllRoomsRequest,
  FindOneRoomRequest,
  CreateRoomRequest as ContractCreateRoomRequest,
  UpdateRoomRequest as ContractUpdateRoomRequest,
  DeleteRoomRequest,
  FindAllRoomTypesRequest,
  CreateRoomTypeRequest as ContractCreateRoomTypeRequest,
  UpdateRoomTypeRequest as ContractUpdateRoomTypeRequest,
  DeleteRoomTypeRequest,
  GetRoomTypesByIdsRequest,
  GetRoomStatusByDateRequest,
  GetAlternativeRoomsRequest as ContractGetAlternativeRoomsRequest,
  GetAlternativeRoomsResponse,
  GenerateAvailabilityRecordsRequest,
  GenerateAvailabilityRecordsResponse,
  ReleaseRoomRequest,
  ReleaseRoomResponse,
  CheckRoomAvailabilityRequest,
  RoomAvailabilityResponse,
  GetRoomStatusByDateResponse,
  RoomStatusSummary,
  RoomDetailResponse,
  BookRoomData,
  FindAvailableRoomsRequest as ContractFindAvailableRoomsRequest,
  FindAvailableRoomsResponse,
} from '@hotel/contracts/inventory/nats';

import {
  CheckRoomAvailabilityRequest as InterServiceCheckRoomAvailabilityRequest,
  RoomAvailabilityResponse as InterServiceRoomAvailabilityResponse,
  BookRoomRequest,
} from '@hotel/contracts/inventory/inter-service';

// Import Room Data Interfaces
import { Room, RoomType, RoomAvailability } from '@hotel/contracts/inventory/types';

// NATS Response Interface
export { NatsResponse } from '@hotel/contracts/common';

// Re-export Room Data Interfaces from contracts
export { Room, RoomType, RoomAvailability };

// Custom local request interfaces that extend contract types
export interface FindRoomsRequest extends FindAllRoomsRequest {
  status?: string;
  floor?: number;
  page?: number;
  limit?: number;
}

export interface GetRoomRequest {
  id: string;
  tenantId?: string;
}

// Create aliases for local names that align with contract types
export interface CreateRoomRequest extends ContractCreateRoomRequest {
  createdBy?: string;
}

export interface UpdateRoomRequest extends ContractUpdateRoomRequest {
  updatedBy?: string;
}

export interface FindAvailableRoomsRequest extends ContractFindAvailableRoomsRequest {}

export interface CheckAvailabilityRequest extends CheckRoomAvailabilityRequest {}

export interface GetRoomStatusRequest extends GetRoomStatusByDateRequest {
  roomIds?: string[];
}

export interface FindRoomTypesRequest extends FindAllRoomTypesRequest {
  isActive?: boolean;
}

export interface CreateRoomTypeRequest extends ContractCreateRoomTypeRequest {
  createdBy?: string;
}

export interface UpdateRoomTypeRequest extends ContractUpdateRoomTypeRequest {
  updatedBy?: string;
}

export interface GetAlternativeRoomsRequest extends ContractGetAlternativeRoomsRequest {
  guestCount: number;
  priceRange?: {
    min?: number;
    max?: number;
  };
}

export interface BookingRequest extends BookRoomRequest {
  reason?: string;
  notes?: string;
}

export interface CancelBookingRequest extends ReleaseRoomRequest {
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

  getRoom(id: string, params: GetRoomRequest): Observable<NatsResponse<RoomDetailResponse | null>> {
    return this.natsClient.send<NatsResponse<RoomDetailResponse | null>, GetRoomRequest>('inventory.rooms.findOne', { ...params, id });
  }

  createRoom(roomData: CreateRoomRequest): Observable<NatsResponse<RoomDetailResponse>> {
    return this.natsClient.send<NatsResponse<RoomDetailResponse>, CreateRoomRequest>('inventory.rooms.create', roomData);
  }

  updateRoom(id: string, roomData: UpdateRoomRequest): Observable<NatsResponse<RoomDetailResponse | null>> {
    return this.natsClient.send<NatsResponse<RoomDetailResponse | null>, UpdateRoomRequest>(
      'inventory.rooms.update',
      { ...roomData, id },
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
  findAvailableRooms(params: FindAvailableRoomsRequest): Observable<NatsResponse<FindAvailableRoomsResponse>> {
    return this.natsClient.send<NatsResponse<FindAvailableRoomsResponse>, FindAvailableRoomsRequest>(
      'inventory.rooms.available',
      params,
    );
  }

  checkRoomAvailability(params: CheckAvailabilityRequest): Observable<NatsResponse<RoomAvailabilityResponse>> {
    return this.natsClient.send<NatsResponse<RoomAvailabilityResponse>, CheckAvailabilityRequest>('room.check_availability', params);
  }

  getRoomStatusByDate(
    params: GetRoomStatusRequest,
  ): Observable<NatsResponse<GetRoomStatusByDateResponse>> {
    return this.natsClient.send<NatsResponse<GetRoomStatusByDateResponse>, GetRoomStatusRequest>(
      'inventory.rooms.status',
      params,
    );
  }

  // Room Booking
  bookRoom(bookingData: BookingRequest): Observable<NatsResponse<BookRoomData>> {
    return this.natsClient.send<NatsResponse<BookRoomData>, BookingRequest>('room.book', bookingData);
  }

  cancelBooking(cancelData: CancelBookingRequest): Observable<NatsResponse<ReleaseRoomResponse>> {
    return this.natsClient.send<NatsResponse<ReleaseRoomResponse>, CancelBookingRequest>('room.release', cancelData);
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
    return this.natsClient.send<NatsResponse<RoomType>, UpdateRoomTypeRequest>(
      'inventory.roomTypes.update',
      { ...roomTypeData, id },
    );
  }

  addRoomTypeImage(
    id: string,
    imageUrl: string,
    tenantId: string,
  ): Observable<NatsResponse<{ images: string[] }>> {
    return this.natsClient.send<
      NatsResponse<{ images: string[] }>,
      { id: string; imageUrl: string; tenantId: string }
    >('inventory.room-types.images.add', { id, imageUrl, tenantId });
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
  getAlternativeRooms(params: GetAlternativeRoomsRequest): Observable<NatsResponse<GetAlternativeRoomsResponse>> {
    return this.natsClient.send<NatsResponse<GetAlternativeRoomsResponse>, GetAlternativeRoomsRequest>('inventory.rooms.alternatives', params);
  }

  generateAvailabilityRecords(generateRequest: GenerateAvailabilityRecordsRequest): Observable<NatsResponse<GenerateAvailabilityRecordsResponse>> {
    this.logger.log(`Generating availability records from ${generateRequest.startDate} to ${generateRequest.endDate} for tenant ${generateRequest.tenantId}`);
    return this.natsClient.send<NatsResponse<GenerateAvailabilityRecordsResponse>, GenerateAvailabilityRecordsRequest>(
      'inventory.availability.generate',
      generateRequest,
    );
  }

  searchHotels(params: SearchHotelsRequest): Observable<SearchHotelsNatsResponse> {
    this.logger.log(`Searching hotels for chain ${params.chainId}, dates: ${params.checkInDate}-${params.checkOutDate}`);
    return this.natsClient.send<SearchHotelsNatsResponse, SearchHotelsRequest>(
      'inventory.hotels.search',
      params,
    );
  }
}
