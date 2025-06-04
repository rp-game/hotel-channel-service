import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { catchError, firstValueFrom } from 'rxjs';
import { AxiosError } from 'axios';

@Injectable()
export class InventoryService {
  private readonly logger = new Logger(InventoryService.name);

  constructor(private readonly httpService: HttpService) {}

  // Room Availability APIs
  async findAvailableRooms(params: any) {
    const { date, startTime, endTime, roomTypeId, hotelId, tenantId, page, limit } = params;
    try {
      const { data } = await firstValueFrom(
        this.httpService
          .get('/room-availability/available', {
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
          .get('/room-availability/check-availability', {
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
          .post('/room-availability/book', bookingData)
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
          .post('/room-availability/cancel', cancelData)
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
      const { data } = await firstValueFrom(
        this.httpService
          .get('/room-availability/room-status', {
            params: { date, roomTypeId, hotelId, tenantId, page, limit },
          })
          .pipe(
            catchError((error: AxiosError) => {
              this.logger.error(`Error getting room status: ${error.message}`);
              throw error;
            }),
          ),
      );
      return data;
    } catch (error) {
      this.logger.error(`Failed to get room status: ${error.message}`);
      throw error;
    }
  }
}
