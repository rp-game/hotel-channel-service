import { Injectable, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { NatsResponse } from '@hotel/contracts/common';
import { hotelTimezoneCache, todayInTimezone } from '@hotel/contracts';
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
  GetCheckoutDetailNatsRequest,
  GetCheckoutDetailNatsResponse,
  CheckoutDetailData,
  GetCheckoutItemsNatsRequest,
  GetCheckoutItemsNatsResponse,
  StartCheckoutNatsRequest,
  StartCheckoutNatsResponse,
  CompleteCheckoutNatsRequest,
  CompleteCheckoutNatsResponse,
  StartCheckoutData,
  CompleteCheckoutData,
  CheckoutHistoryData,
  CheckoutItemsData,
} from '@hotel/contracts';
import { CompleteCheckoutRequestDto } from '@hotel/contracts/booking';

@Injectable()
export class BookingServiceClient {
  constructor(
    @Inject('BOOKING_SERVICE') private readonly client: ClientProxy,
  ) {}

  // ==================== CHECKOUT MANAGEMENT ====================

  async getTodayCheckoutStats(tenantId: string, hotelId: string): Promise<GetTodayCheckoutStatsNatsResponse> {
    const tz = await hotelTimezoneCache.getTimezone(hotelId);
    return firstValueFrom(
      this.client.send<GetTodayCheckoutStatsNatsResponse, GetTodayCheckoutStatsNatsRequest>('booking.checkout.todayStats', {
        tenantId,
        hotelId,
        date: todayInTimezone(tz),
      })
    );
  }

  async getCheckoutHistory(
    tenantId: string,
    hotelId: string,
    staffId: string,
    filters: { page?: number; limit?: number; startDate?: string; endDate?: string }
  ): Promise<NatsResponse<CheckoutHistoryData>> {
    return firstValueFrom(
      this.client.send<GetCheckoutHistoryNatsResponse, GetCheckoutHistoryNatsRequest>('booking.checkout.history', {
        tenantId,
        hotelId,
        staffId,
        ...filters,
      })
    );
  }

  async searchCheckouts(tenantId: string, hotelId: string, query: string, filters: Record<string, unknown>): Promise<SearchCheckoutsNatsResponse> {
    return firstValueFrom(
      this.client.send<SearchCheckoutsNatsResponse, SearchCheckoutsNatsRequest>('booking.checkout.search', {
        tenantId,
        hotelId,
        query,
        ...filters,
      })
    );
  }

  async validateQRCode(qrCode: string, tenantId: string, hotelId: string): Promise<ValidateCheckoutQRNatsResponse> {
    return firstValueFrom(
      this.client.send<ValidateCheckoutQRNatsResponse, ValidateCheckoutQRNatsRequest>('booking.checkout.validateQR', {
        qrCode,
        tenantId,
        hotelId,
      })
    );
  }

  async getRoomsReadyForCheckout(tenantId: string, hotelId: string): Promise<GetReadyRoomsNatsResponse> {
    const tz = await hotelTimezoneCache.getTimezone(hotelId);
    return firstValueFrom(
      this.client.send<GetReadyRoomsNatsResponse, GetReadyRoomsNatsRequest>('booking.checkout.readyRooms', {
        tenantId,
        hotelId,
        date: todayInTimezone(tz),
      })
    );
  }

  async getCheckoutDetail(bookingId: string, tenantId: string, hotelId: string): Promise<NatsResponse<CheckoutDetailData>> {
    return firstValueFrom(
      this.client.send<GetCheckoutDetailNatsResponse, GetCheckoutDetailNatsRequest>('booking.checkout.detail', {
        bookingId,
        tenantId,
        hotelId,
      })
    );
  }

  async getCheckoutItems(bookingId: string, tenantId: string, hotelId: string): Promise<NatsResponse<CheckoutItemsData>> {
    return firstValueFrom(
      this.client.send<GetCheckoutItemsNatsResponse, GetCheckoutItemsNatsRequest>('booking.checkout.items', {
        bookingId,
        tenantId,
        hotelId,
      })
    );
  }

  async startCheckout(bookingId: string, staffId: string, tenantId: string, hotelId: string): Promise<NatsResponse<StartCheckoutData>> {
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
    checkoutData: CompleteCheckoutRequestDto
  ): Promise<NatsResponse<CompleteCheckoutData>> {
    return firstValueFrom(
      this.client.send<CompleteCheckoutNatsResponse, CompleteCheckoutNatsRequest>('booking.checkout.complete', {
        ...checkoutData,
        staffId,
        tenantId,
        hotelId,
        bookingId,
        completedTime: new Date(),
      })
    );
  }

  // ==================== ROOM STATUS ====================

  async getHotelOccupancy(tenantId: string, hotelId: string) {
    const tz = await hotelTimezoneCache.getTimezone(hotelId);
    return firstValueFrom(
      this.client.send<NatsResponse<{ totalRooms: number; occupied: number; available: number; outOfOrder: number; checkingOut: number; checkingIn: number }>, { tenantId: string; hotelId: string; date: string }>('booking.occupancy.current', {
        tenantId,
        hotelId,
        date: todayInTimezone(tz),
      })
    );
  }

  async getRoomsByStatus(tenantId: string, hotelId: string, status: string) {
    return firstValueFrom(
      this.client.send<NatsResponse<{ data: unknown[]; total: number }>, { tenantId: string; hotelId: string; status: string }>('booking.rooms.byStatus', {
        tenantId,
        hotelId,
        status,
      })
    );
  }

  // ==================== BOOKING INFORMATION ====================

  async getBookingById(bookingId: string, tenantId: string, hotelId: string) {
    return firstValueFrom(
      this.client.send<NatsResponse<{ id: string; tenantId: string; hotelId: string; roomId: string; guestId: string; checkInDate: string; checkOutDate: string; status: string }>, { id: string; tenantId: string; hotelId: string }>('booking.bookings.findOne', {
        id: bookingId,
        tenantId,
        hotelId,
      })
    );
  }

  async getGuestInfo(guestId: string, tenantId: string, hotelId: string) {
    return firstValueFrom(
      this.client.send<NatsResponse<{ id: string; firstName: string; lastName: string; email: string; phone?: string; preferences?: unknown }>, { id: string; tenantId: string; hotelId: string }>('booking.guests.findOne', {
        id: guestId,
        tenantId,
        hotelId,
      })
    );
  }
}
