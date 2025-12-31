import { Injectable, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import {
  GetTodayCheckoutStatsNatsRequest,
  GetTodayCheckoutStatsNatsResponse,
  GetCheckoutHistoryNatsRequest,
  GetCheckoutHistoryNatsResponse,
  SearchCheckoutsNatsRequest,
  SearchCheckoutsNatsResponse,
  ValidateCheckoutQRNatsRequest,
  ValidateCheckoutQRNatsResponse,
  GetReadyRoomsNatsRequest,
  GetReadyRoomsNatsResponse,
  GetCheckoutItemsNatsRequest,
  GetCheckoutItemsNatsResponse,
  StartCheckoutNatsRequest,
  StartCheckoutNatsResponse,
  CompleteCheckoutNatsRequest,
  CompleteCheckoutNatsResponse,
} from '@hotel/contracts';

// Response Types
interface NatsResponse<T = any> {
  data?: T;
  status?: string;
  message?: string;
  error?: string;
}

interface CheckoutStatsData {
  total: number;
  completed: number;
  pending: number;
  inProgress: number;
}

interface CheckoutData {
  id: string;
  bookingId: string;
  roomNumber: string;
  guestName: string;
  status: string;
  checkoutTime?: string;
  staffId?: string;
}

interface OccupancyData {
  totalRooms: number;
  occupied: number;
  available: number;
  outOfOrder: number;
  checkingOut: number;
  checkingIn: number;
}

interface BookingData {
  id: string;
  tenantId: string;
  hotelId: string;
  roomId: string;
  guestId: string;
  checkInDate: string;
  checkOutDate: string;
  status: string;
}

interface GuestData {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  preferences?: any;
}

@Injectable()
export class BookingServiceClient {
  constructor(
    @Inject('BOOKING_SERVICE') private readonly client: ClientProxy,
  ) {}

  // ==================== CHECKOUT MANAGEMENT ====================

  async getTodayCheckoutStats(tenantId: string, hotelId: string) {
    return firstValueFrom(
      this.client.send<GetTodayCheckoutStatsNatsResponse, GetTodayCheckoutStatsNatsRequest>('booking.checkout.todayStats', {
        tenantId,
        hotelId,
        date: new Date().toISOString().split('T')[0],
      })
    );
  }

  async getCheckoutHistory(tenantId: string, hotelId: string, staffId: string, filters: any) {
    return firstValueFrom(
      this.client.send<GetCheckoutHistoryNatsResponse, GetCheckoutHistoryNatsRequest>('booking.checkout.history', {
        tenantId,
        hotelId,
        staffId,
        ...filters,
      })
    );
  }

  async searchCheckouts(tenantId: string, hotelId: string, query: string, filters: any) {
    return firstValueFrom(
      this.client.send<SearchCheckoutsNatsResponse, SearchCheckoutsNatsRequest>('booking.checkout.search', {
        tenantId,
        hotelId,
        query,
        ...filters,
      })
    );
  }

  async validateQRCode(qrCode: string, tenantId: string, hotelId: string) {
    return firstValueFrom(
      this.client.send<ValidateCheckoutQRNatsResponse, ValidateCheckoutQRNatsRequest>('booking.checkout.validateQR', {
        qrCode,
        tenantId,
        hotelId,
      })
    );
  }

  async getRoomsReadyForCheckout(tenantId: string, hotelId: string) {
    return firstValueFrom(
      this.client.send<GetReadyRoomsNatsResponse, GetReadyRoomsNatsRequest>('booking.checkout.readyRooms', {
        tenantId,
        hotelId,
        date: new Date().toISOString().split('T')[0],
      })
    );
  }

  async getCheckoutItems(bookingId: string, tenantId: string, hotelId: string) {
    return firstValueFrom(
      this.client.send<GetCheckoutItemsNatsResponse, GetCheckoutItemsNatsRequest>('booking.checkout.items', {
        bookingId,
        tenantId,
        hotelId,
      })
    );
  }

  async startCheckout(bookingId: string, staffId: string, tenantId: string, hotelId: string) {
    return firstValueFrom(
      this.client.send<StartCheckoutNatsResponse, StartCheckoutNatsRequest>('booking.checkout.start', {
        bookingId,
        staffId,
        tenantId,
        hotelId,
        startTime: new Date(),
      })
    );
  }

  async completeCheckout(
    bookingId: string,
    staffId: string,
    tenantId: string,
    hotelId: string,
    checkoutData: any
  ) {
    return firstValueFrom(
      this.client.send<CompleteCheckoutNatsResponse, CompleteCheckoutNatsRequest>('booking.checkout.complete', {
        bookingId,
        staffId,
        tenantId,
        hotelId,
        completedTime: new Date(),
        ...checkoutData,
      })
    );
  }

  // ==================== ROOM STATUS ====================

  async getHotelOccupancy(tenantId: string, hotelId: string) {
    return firstValueFrom(
      this.client.send<NatsResponse<OccupancyData>, { tenantId: string; hotelId: string; date: string }>('booking.occupancy.current', {
        tenantId,
        hotelId,
        date: new Date().toISOString().split('T')[0],
      })
    );
  }

  async getRoomsByStatus(tenantId: string, hotelId: string, status: string) {
    return firstValueFrom(
      this.client.send<NatsResponse<{ data: any[]; total: number }>, { tenantId: string; hotelId: string; status: string }>('booking.rooms.byStatus', {
        tenantId,
        hotelId,
        status,
      })
    );
  }

  // ==================== BOOKING INFORMATION ====================

  async getBookingById(bookingId: string, tenantId: string, hotelId: string) {
    return firstValueFrom(
      this.client.send<NatsResponse<BookingData>, { id: string; tenantId: string; hotelId: string }>('booking.bookings.findOne', {
        id: bookingId,
        tenantId,
        hotelId,
      })
    );
  }

  async getGuestInfo(guestId: string, tenantId: string, hotelId: string) {
    return firstValueFrom(
      this.client.send<NatsResponse<GuestData>, { id: string; tenantId: string; hotelId: string }>('booking.guests.findOne', {
        id: guestId,
        tenantId,
        hotelId,
      })
    );
  }
}