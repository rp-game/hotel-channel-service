import { Injectable, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class BookingServiceClient {
  constructor(
    @Inject('BOOKING_SERVICE') private readonly client: ClientProxy,
  ) {}

  // ==================== CHECKOUT MANAGEMENT ====================

  async getTodayCheckoutStats(tenantId: string, hotelId: string): Promise<any> {
    return firstValueFrom(
      this.client.send('booking.checkout.todayStats', {
        tenantId,
        hotelId,
        date: new Date().toISOString().split('T')[0],
      })
    );
  }

  async getCheckoutHistory(tenantId: string, hotelId: string, staffId: string, filters: any): Promise<any> {
    return firstValueFrom(
      this.client.send('booking.checkout.history', {
        tenantId,
        hotelId,
        staffId,
        ...filters,
      })
    );
  }

  async searchCheckouts(tenantId: string, hotelId: string, query: string, filters: any): Promise<any> {
    return firstValueFrom(
      this.client.send('booking.checkout.search', {
        tenantId,
        hotelId,
        query,
        ...filters,
      })
    );
  }

  async validateQRCode(qrCode: string, tenantId: string, hotelId: string): Promise<any> {
    return firstValueFrom(
      this.client.send('booking.checkout.validateQR', {
        qrCode,
        tenantId,
        hotelId,
      })
    );
  }

  async getRoomsReadyForCheckout(tenantId: string, hotelId: string): Promise<any> {
    return firstValueFrom(
      this.client.send('booking.checkout.readyRooms', {
        tenantId,
        hotelId,
        date: new Date().toISOString().split('T')[0],
      })
    );
  }

  async getCheckoutItems(bookingId: string, tenantId: string, hotelId: string): Promise<any> {
    return firstValueFrom(
      this.client.send('booking.checkout.items', {
        bookingId,
        tenantId,
        hotelId,
      })
    );
  }

  async startCheckout(bookingId: string, staffId: string, tenantId: string, hotelId: string): Promise<any> {
    return firstValueFrom(
      this.client.send('booking.checkout.start', {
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
  ): Promise<any> {
    return firstValueFrom(
      this.client.send('booking.checkout.complete', {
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

  async getHotelOccupancy(tenantId: string, hotelId: string): Promise<any> {
    return firstValueFrom(
      this.client.send('booking.occupancy.current', {
        tenantId,
        hotelId,
        date: new Date().toISOString().split('T')[0],
      })
    );
  }

  async getRoomsByStatus(tenantId: string, hotelId: string, status: string): Promise<any> {
    return firstValueFrom(
      this.client.send('booking.rooms.byStatus', {
        tenantId,
        hotelId,
        status,
      })
    );
  }

  // ==================== BOOKING INFORMATION ====================

  async getBookingById(bookingId: string, tenantId: string, hotelId: string): Promise<any> {
    return firstValueFrom(
      this.client.send('booking.bookings.findOne', {
        id: bookingId,
        tenantId,
        hotelId,
      })
    );
  }

  async getGuestInfo(guestId: string, tenantId: string, hotelId: string): Promise<any> {
    return firstValueFrom(
      this.client.send('booking.guests.findOne', {
        id: guestId,
        tenantId,
        hotelId,
      })
    );
  }
}