import { Injectable, Logger, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class TimelineService {
  private readonly logger = new Logger(TimelineService.name);

  constructor(
    @Inject('BOOKING_SERVICE') private readonly bookingClient: ClientProxy,
  ) {}

  async getWeeklyTimeline(
    hotelId: string,
    startDate: string,
    endDate: string,
    timezone: string = 'UTC'
  ) {
    try {
      const timelineData = await firstValueFrom(
        this.bookingClient.send('booking.timeline.weekly', {
          hotelId,
          startDate,
          endDate,
          timezone
        })
      );

      return timelineData;
    } catch (error) {
      this.logger.error(`Failed to get weekly timeline: ${error.message}`);
      throw error;
    }
  }

  async performRoomAction(
    roomId: string,
    action: string,
    bookingId?: string,
    actionData?: any
  ) {
    try {
      const result = await firstValueFrom(
        this.bookingClient.send('booking.timeline.action', {
          roomId,
          action,
          bookingId,
          actionData
        })
      );

      return result;
    } catch (error) {
      this.logger.error(`Failed to perform room action ${action}: ${error.message}`);
      throw error;
    }
  }

  async getRoomDetails(roomId: string, date: string) {
    try {
      const roomDetails = await firstValueFrom(
        this.bookingClient.send('booking.timeline.room-details', {
          roomId,
          date
        })
      );

      return roomDetails;
    } catch (error) {
      this.logger.error(`Failed to get room details: ${error.message}`);
      throw error;
    }
  }

  // Helper method to get current week dates
  getCurrentWeekDates(timezone: string = 'UTC') {
    const now = new Date();
    const startOfWeek = new Date(now);
    
    // Get Monday as start of week
    const dayOfWeek = now.getDay();
    const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    startOfWeek.setDate(now.getDate() - daysToMonday);
    startOfWeek.setHours(0, 0, 0, 0);

    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);
    endOfWeek.setHours(23, 59, 59, 999);

    return {
      startDate: startOfWeek.toISOString().split('T')[0],
      endDate: endOfWeek.toISOString().split('T')[0],
    };
  }

  // Helper method to navigate weeks
  getWeekDates(weekOffset: number = 0, timezone: string = 'UTC') {
    const now = new Date();
    const startOfWeek = new Date(now);
    
    // Get Monday as start of week
    const dayOfWeek = now.getDay();
    const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    startOfWeek.setDate(now.getDate() - daysToMonday + (weekOffset * 7));
    startOfWeek.setHours(0, 0, 0, 0);

    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);
    endOfWeek.setHours(23, 59, 59, 999);

    return {
      startDate: startOfWeek.toISOString().split('T')[0],
      endDate: endOfWeek.toISOString().split('T')[0],
    };
  }
}