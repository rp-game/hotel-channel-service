import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { catchError, firstValueFrom } from 'rxjs';
import { AxiosError } from 'axios';
import { ConfigService } from '@nestjs/config';
import { SERVICES } from '../config/services';

@Injectable()
export class BookingService {
  private readonly logger = new Logger(BookingService.name);
  private readonly bookingServiceUrl: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.bookingServiceUrl = this.configService.get('BOOKING_SERVICE_URL') || SERVICES.BOOKING.BASE_URL;
  }

  // Booking Management APIs
  async createBooking(bookingData: any) {
    try {
      const { data } = await firstValueFrom(
        this.httpService
          .post(`${this.bookingServiceUrl}${SERVICES.BOOKING.ENDPOINTS.BOOKINGS}`, bookingData)
          .pipe(
            catchError((error: AxiosError) => {
              this.logger.error(`Error creating booking: ${error.message}`);
              throw error;
            }),
          ),
      );
      return data;
    } catch (error) {
      this.logger.error(`Failed to create booking: ${error.message}`);
      throw error;
    }
  }

  async findBookings(params: any) {
    try {
      const { data } = await firstValueFrom(
        this.httpService
          .get(`${this.bookingServiceUrl}${SERVICES.BOOKING.ENDPOINTS.BOOKINGS}`, {
            params,
          })
          .pipe(
            catchError((error: AxiosError) => {
              this.logger.error(`Error finding bookings: ${error.message}`);
              throw error;
            }),
          ),
      );
      return data;
    } catch (error) {
      this.logger.error(`Failed to find bookings: ${error.message}`);
      throw error;
    }
  }

  async getBookingById(id: string, tenantId: string, hotelId: string) {
    try {
      const { data } = await firstValueFrom(
        this.httpService
          .get(`${this.bookingServiceUrl}${SERVICES.BOOKING.ENDPOINTS.BOOKINGS}/${id}`, {
            params: { tenantId, hotelId },
          })
          .pipe(
            catchError((error: AxiosError) => {
              this.logger.error(`Error getting booking by ID: ${error.message}`);
              throw error;
            }),
          ),
      );
      return data;
    } catch (error) {
      this.logger.error(`Failed to get booking by ID: ${error.message}`);
      throw error;
    }
  }

  async updateBooking(id: string, updateData: any) {
    try {
      const { data } = await firstValueFrom(
        this.httpService
          .put(`${this.bookingServiceUrl}${SERVICES.BOOKING.ENDPOINTS.BOOKINGS}/${id}`, updateData)
          .pipe(
            catchError((error: AxiosError) => {
              this.logger.error(`Error updating booking: ${error.message}`);
              throw error;
            }),
          ),
      );
      return data;
    } catch (error) {
      this.logger.error(`Failed to update booking: ${error.message}`);
      throw error;
    }
  }

  async cancelBooking(id: string, params: any) {
    try {
      const { data } = await firstValueFrom(
        this.httpService
          .post(`${this.bookingServiceUrl}${SERVICES.BOOKING.ENDPOINTS.BOOKINGS}/${id}/cancel`, null, {
            params,
          })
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

  async checkInBooking(id: string, checkInData: any) {
    try {
      const { data } = await firstValueFrom(
        this.httpService
          .post(`${this.bookingServiceUrl}${SERVICES.BOOKING.ENDPOINTS.BOOKINGS}/${id}/check-in`, checkInData)
          .pipe(
            catchError((error: AxiosError) => {
              this.logger.error(`Error checking in booking: ${error.message}`);
              throw error;
            }),
          ),
      );
      return data;
    } catch (error) {
      this.logger.error(`Failed to check in booking: ${error.message}`);
      throw error;
    }
  }

  async checkOutBooking(id: string, checkOutData: any) {
    try {
      const { data } = await firstValueFrom(
        this.httpService
          .post(`${this.bookingServiceUrl}${SERVICES.BOOKING.ENDPOINTS.BOOKINGS}/${id}/check-out`, checkOutData)
          .pipe(
            catchError((error: AxiosError) => {
              this.logger.error(`Error checking out booking: ${error.message}`);
              throw error;
            }),
          ),
      );
      return data;
    } catch (error) {
      this.logger.error(`Failed to check out booking: ${error.message}`);
      throw error;
    }
  }

  async addBookingService(id: string, serviceData: any) {
    try {
      const { data } = await firstValueFrom(
        this.httpService
          .post(`${this.bookingServiceUrl}${SERVICES.BOOKING.ENDPOINTS.BOOKINGS}/${id}/services`, serviceData)
          .pipe(
            catchError((error: AxiosError) => {
              this.logger.error(`Error adding booking service: ${error.message}`);
              throw error;
            }),
          ),
      );
      return data;
    } catch (error) {
      this.logger.error(`Failed to add booking service: ${error.message}`);
      throw error;
    }
  }

  async addBookingPayment(id: string, paymentData: any) {
    try {
      const { data } = await firstValueFrom(
        this.httpService
          .post(`${this.bookingServiceUrl}${SERVICES.BOOKING.ENDPOINTS.BOOKINGS}/${id}/payments`, paymentData)
          .pipe(
            catchError((error: AxiosError) => {
              this.logger.error(`Error adding booking payment: ${error.message}`);
              throw error;
            }),
          ),
      );
      return data;
    } catch (error) {
      this.logger.error(`Failed to add booking payment: ${error.message}`);
      throw error;
    }
  }

  async getBookingStats(params: any) {
    try {
      const { data } = await firstValueFrom(
        this.httpService
          .get(`${this.bookingServiceUrl}${SERVICES.BOOKING.ENDPOINTS.BOOKINGS}/stats/summary`, {
            params,
          })
          .pipe(
            catchError((error: AxiosError) => {
              this.logger.error(`Error getting booking stats: ${error.message}`);
              throw error;
            }),
          ),
      );
      return data;
    } catch (error) {
      this.logger.error(`Failed to get booking stats: ${error.message}`);
      throw error;
    }
  }

  async getPendingCheckins(params: any) {
    try {
      const { data } = await firstValueFrom(
        this.httpService
          .get(`${this.bookingServiceUrl}${SERVICES.BOOKING.ENDPOINTS.BOOKINGS}/pending-checkins`, {
            params,
          })
          .pipe(
            catchError((error: AxiosError) => {
              this.logger.error(`Error getting pending checkins: ${error.message}`);
              throw error;
            }),
          ),
      );
      return data;
    } catch (error) {
      this.logger.error(`Failed to get pending checkins: ${error.message}`);
      throw error;
    }
  }

  async getRecentActivities(tenantId: string, hotelId: string, limit: number = 10) {
    try {
      const { data } = await firstValueFrom(
        this.httpService
          .get(`${this.bookingServiceUrl}${SERVICES.BOOKING.ENDPOINTS.BOOKINGS}/recent-activities`, {
            params: { tenantId, hotelId, limit },
          })
          .pipe(
            catchError((error: AxiosError) => {
              this.logger.error(`Error getting recent activities: ${error.message}`);
              throw error;
            }),
          ),
      );
      return data;
    } catch (error) {
      this.logger.error(`Failed to get recent activities: ${error.message}`);
      throw error;
    }
  }

  // Advanced Booking Features

  async getCalendarData(params: any) {
    try {
      const { data } = await firstValueFrom(
        this.httpService
          .get(`${this.bookingServiceUrl}${SERVICES.BOOKING.ENDPOINTS.BOOKINGS}/calendar-data`, {
            params,
          })
          .pipe(
            catchError((error: AxiosError) => {
              this.logger.error(`Error getting calendar data: ${error.message}`);
              throw error;
            }),
          ),
      );
      return data;
    } catch (error) {
      this.logger.error(`Failed to get calendar data: ${error.message}`);
      throw error;
    }
  }

  async createQuickBooking(bookingData: any) {
    try {
      const { data } = await firstValueFrom(
        this.httpService
          .post(`${this.bookingServiceUrl}${SERVICES.BOOKING.ENDPOINTS.BOOKINGS}/quick-create`, bookingData)
          .pipe(
            catchError((error: AxiosError) => {
              this.logger.error(`Error creating quick booking: ${error.message}`);
              throw error;
            }),
          ),
      );
      return data;
    } catch (error) {
      this.logger.error(`Failed to create quick booking: ${error.message}`);
      throw error;
    }
  }

  async moveBooking(id: string, moveData: any) {
    try {
      const { data } = await firstValueFrom(
        this.httpService
          .patch(`${this.bookingServiceUrl}${SERVICES.BOOKING.ENDPOINTS.BOOKINGS}/${id}/move`, moveData)
          .pipe(
            catchError((error: AxiosError) => {
              this.logger.error(`Error moving booking: ${error.message}`);
              throw error;
            }),
          ),
      );
      return data;
    } catch (error) {
      this.logger.error(`Failed to move booking: ${error.message}`);
      throw error;
    }
  }

  // Booking Conflicts Management

  async getBookingConflicts(params: any) {
    try {
      const { data } = await firstValueFrom(
        this.httpService
          .get(`${this.bookingServiceUrl}${SERVICES.BOOKING.ENDPOINTS.BOOKINGS}/conflicts`, {
            params,
          })
          .pipe(
            catchError((error: AxiosError) => {
              this.logger.error(`Error getting booking conflicts: ${error.message}`);
              throw error;
            }),
          ),
      );
      return data;
    } catch (error) {
      this.logger.error(`Failed to get booking conflicts: ${error.message}`);
      throw error;
    }
  }

  async autoResolveConflict(id: string, data: any) {
    try {
      const { data: result } = await firstValueFrom(
        this.httpService
          .post(`${this.bookingServiceUrl}${SERVICES.BOOKING.ENDPOINTS.BOOKINGS}/conflicts/${id}/auto-resolve`, data)
          .pipe(
            catchError((error: AxiosError) => {
              this.logger.error(`Error auto-resolving conflict: ${error.message}`);
              throw error;
            }),
          ),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to auto-resolve conflict: ${error.message}`);
      throw error;
    }
  }

  async resolveConflict(id: string, resolutionData: any) {
    try {
      const { data } = await firstValueFrom(
        this.httpService
          .post(`${this.bookingServiceUrl}${SERVICES.BOOKING.ENDPOINTS.BOOKINGS}/conflicts/${id}/resolve`, resolutionData)
          .pipe(
            catchError((error: AxiosError) => {
              this.logger.error(`Error resolving conflict: ${error.message}`);
              throw error;
            }),
          ),
      );
      return data;
    } catch (error) {
      this.logger.error(`Failed to resolve conflict: ${error.message}`);
      throw error;
    }
  }

  async ignoreConflict(id: string, data: any) {
    try {
      const { data: result } = await firstValueFrom(
        this.httpService
          .patch(`${this.bookingServiceUrl}${SERVICES.BOOKING.ENDPOINTS.BOOKINGS}/conflicts/${id}/ignore`, data)
          .pipe(
            catchError((error: AxiosError) => {
              this.logger.error(`Error ignoring conflict: ${error.message}`);
              throw error;
            }),
          ),
      );
      return result;
    } catch (error) {
      this.logger.error(`Failed to ignore conflict: ${error.message}`);
      throw error;
    }
  }

  // Smart Booking Features

  async smartBookingSearch(searchData: any) {
    try {
      const { data } = await firstValueFrom(
        this.httpService
          .post(`${this.bookingServiceUrl}${SERVICES.BOOKING.ENDPOINTS.BOOKINGS}/smart-search`, searchData)
          .pipe(
            catchError((error: AxiosError) => {
              this.logger.error(`Error in smart booking search: ${error.message}`);
              throw error;
            }),
          ),
      );
      return data;
    } catch (error) {
      this.logger.error(`Failed smart booking search: ${error.message}`);
      throw error;
    }
  }

  async createSmartBooking(bookingData: any) {
    try {
      const { data } = await firstValueFrom(
        this.httpService
          .post(`${this.bookingServiceUrl}${SERVICES.BOOKING.ENDPOINTS.BOOKINGS}/smart-create`, bookingData)
          .pipe(
            catchError((error: AxiosError) => {
              this.logger.error(`Error creating smart booking: ${error.message}`);
              throw error;
            }),
          ),
      );
      return data;
    } catch (error) {
      this.logger.error(`Failed to create smart booking: ${error.message}`);
      throw error;
    }
  }
}