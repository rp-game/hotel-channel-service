import { Injectable, Logger, Inject } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { catchError, firstValueFrom } from 'rxjs';
import { AxiosError } from 'axios';
import { ConfigService } from '@nestjs/config';
import { SERVICES } from '../config/services';
import { ClientProxy } from '@nestjs/microservices';

@Injectable()
export class InventoryService {
  private readonly logger = new Logger(InventoryService.name);
  private readonly inventoryServiceUrl: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
    @Inject('INVENTORY_SERVICE') private readonly inventoryClient: ClientProxy,
  ) {
    this.inventoryServiceUrl = this.configService.get('INVENTORY_SERVICE_URL') || SERVICES.INVENTORY.BASE_URL;
  }

  // Room Management APIs
  async getAllRooms(params: any) {
    const { tenantId, hotelId, status } = params;
    try {
      return await firstValueFrom(
        this.inventoryClient.send('inventory.rooms.findAll', {
          tenantId,
          hotelId,
          status
        })
      );
    } catch (error) {
      this.logger.error(`Failed to get all rooms via NATS: ${error.message}`);
      throw error;
    }
  }

  async getRoom(id: string, params: any) {
    const { tenantId } = params;
    try {
      return await firstValueFrom(
        this.inventoryClient.send('inventory.rooms.findOne', {
          id,
          tenantId
        })
      );
    } catch (error) {
      this.logger.error(`Failed to get room ${id} via NATS: ${error.message}`);
      throw error;
    }
  }

  async createRoom(roomData: any) {
    try {
      return await firstValueFrom(
        this.inventoryClient.send('inventory.rooms.create', roomData)
      );
    } catch (error) {
      this.logger.error(`Failed to create room via NATS: ${error.message}`);
      throw error;
    }
  }

  async updateRoom(id: string, roomData: any, params: any) {
    const { tenantId } = params;
    try {
      return await firstValueFrom(
        this.inventoryClient.send('inventory.rooms.update', {
          id,
          tenantId,
          data: roomData
        })
      );
    } catch (error) {
      this.logger.error(`Failed to update room ${id} via NATS: ${error.message}`);
      throw error;
    }
  }

  async deleteRoom(id: string, params: any) {
    const { tenantId } = params;
    try {
      return await firstValueFrom(
        this.inventoryClient.send('inventory.rooms.delete', {
          id,
          tenantId
        })
      );
    } catch (error) {
      this.logger.error(`Failed to delete room ${id} via NATS: ${error.message}`);
      throw error;
    }
  }

  // Room Availability APIs
  async findAvailableRooms(params: any) {
    const { date, startTime, endTime, roomTypeId, hotelId, tenantId, page, limit } = params;
    try {
      const { data } = await firstValueFrom(
        this.httpService
          .get(`${this.inventoryServiceUrl}${SERVICES.INVENTORY.ENDPOINTS.ROOM_AVAILABILITY}/available`, {
            params: { date, startTime, endTime, roomTypeId, hotelId, tenantId, page, limit },
          })
          .pipe(
            catchError((error: AxiosError) => {
              this.logger.error(`Error finding available rooms: ${error.message}`);
              throw error;
            }),
          ),
      );
      return data;
    } catch (error) {
      this.logger.error(`Failed to find available rooms: ${error.message}`);
      throw error;
    }
  }

  async checkRoomAvailability(params: any) {
    const { roomId, date, startTime, endTime, hotelId, tenantId } = params;
    try {
      const { data } = await firstValueFrom(
        this.httpService
          .get(`${this.inventoryServiceUrl}${SERVICES.INVENTORY.ENDPOINTS.ROOM_AVAILABILITY}/check-availability`, {
            params: { roomId, date, startTime, endTime, hotelId, tenantId },
          })
          .pipe(
            catchError((error: AxiosError) => {
              this.logger.error(`Error checking room availability: ${error.message}`);
              throw error;
            }),
          ),
      );
      return data;
    } catch (error) {
      this.logger.error(`Failed to check room availability: ${error.message}`);
      throw error;
    }
  }

  async bookRoom(bookingData: any) {
    try {
      const { data } = await firstValueFrom(
        this.httpService
          .post(`${this.inventoryServiceUrl}${SERVICES.INVENTORY.ENDPOINTS.ROOM_AVAILABILITY}/book`, bookingData)
          .pipe(
            catchError((error: AxiosError) => {
              this.logger.error(`Error booking room: ${error.message}`);
              throw error;
            }),
          ),
      );
      return data;
    } catch (error) {
      this.logger.error(`Failed to book room: ${error.message}`);
      throw error;
    }
  }

  async cancelBooking(cancelData: any) {
    try {
      const { data } = await firstValueFrom(
        this.httpService
          .post(`${this.inventoryServiceUrl}${SERVICES.INVENTORY.ENDPOINTS.ROOM_AVAILABILITY}/cancel`, cancelData)
          .pipe(
            catchError((error: AxiosError) => {
              this.logger.error(`Error canceling booking: ${error.message}`);
              throw error;
            }),
          ),
      );
      return data;
    } catch (error) {
      this.logger.error(`Failed to cancel booking: ${error.message}`);
      throw error;
    }
  }

  async getRoomStatusByDate(params: any) {
    const { date, roomTypeId, hotelId, tenantId, page, limit } = params;
    try {
      const result = await firstValueFrom(
        this.inventoryClient.send('rooms.status.get', {
          date,
          roomTypeId,
          hotelId,
          tenantId,
          page,
          limit,
        })
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to get room status via NATS: ${error.message}`);
      throw error;
    }
  }

  // Room Types Management APIs
  async getRoomTypes(params: any) {
    const { tenantId, hotelId } = params;
    try {
      const result = await firstValueFrom(
        this.inventoryClient.send('room-types.findAll', {
          tenantId,
          hotelId,
        })
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to get room types: ${error.message}`);
      throw error;
    }
  }

  async createRoomType(roomTypeData: any) {
    try {
      const result = await firstValueFrom(
        this.inventoryClient.send('room-types.create', roomTypeData)
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to create room type: ${error.message}`);
      throw error;
    }
  }

  async updateRoomType(id: string, roomTypeData: any) {
    try {
      const result = await firstValueFrom(
        this.inventoryClient.send('room-types.update', {
          id,
          ...roomTypeData,
        })
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to update room type: ${error.message}`);
      throw error;
    }
  }

  async deleteRoomType(id: string, params: any) {
    try {
      const result = await firstValueFrom(
        this.inventoryClient.send('room-types.delete', {
          id,
          ...params,
        })
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to delete room type: ${error.message}`);
      throw error;
    }
  }

  async getAlternativeRooms(params: any) {
    const { tenantId, hotelId, conflictId } = params;
    try {
      const result = await firstValueFrom(
        this.inventoryClient.send('rooms.alternatives.get', {
          tenantId,
          hotelId,
          conflictId,
        })
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to get alternative rooms: ${error.message}`);
      throw error;
    }
  }
}
