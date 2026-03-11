import { Injectable, Logger, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { NatsResponse } from 'src/auth/auth.service';
import { formatDateInTimezone } from '@hotel/contracts';
import { WeeklyTimelineResponseDto } from './dto/timeline-response.dto';
import {
  PerformTimelineActionNatsRequest,
  PerformTimelineActionNatsResponse,
  GetRoomDetailsTimelineRequest,
  GetRoomDetailsTimelineNatsResponse,
} from '@hotel/contracts/booking/nats';
interface WeeklyTimelineRequest {
  hotelId: string;
  startDate: string;
  endDate: string;
  timezone?: string;
}

export enum BookingStatus {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  CHECKED_IN = 'CHECKED_IN',
  CHECKED_OUT = 'CHECKED_OUT',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  NO_SHOW = 'NO_SHOW',
}

export interface TimelineBlock {
  id: string;
  startTime: Date;
  endTime: Date;
  type: 'available' | 'pending' | 'confirmed' | 'occupied' | 'maintenance' | 'checkout_ready';
  bookingId?: string;
  guestName?: string;
  status?: BookingStatus;
  actions: string[];
  bookingData?: any;
}

export interface RoomTimeline {
  id: string;
  number: string;
  type: string;
  floor: number;
  timeline: TimelineBlock[];
}
interface WeeklyTimelineResponse {
  rooms: RoomTimeline[];
  currentTime: Date;
  weekStart: Date;
  weekEnd: Date;
}

@Injectable()
export class TimelineService {
  private readonly logger = new Logger(TimelineService.name);

  constructor(@Inject('BOOKING_SERVICE') private readonly bookingClient: ClientProxy) {}

  async getWeeklyTimeline(hotelId: string, startDate: string, endDate: string, timezone: string = 'Asia/Ho_Chi_Minh') {
    try {
      const timelineData = await firstValueFrom(
        this.bookingClient.send<NatsResponse<WeeklyTimelineResponseDto>, WeeklyTimelineRequest>(
          'booking.timeline.weekly',
          {
            hotelId,
            startDate,
            endDate,
            timezone,
          },
        ),
      );

      return timelineData;
    } catch (error) {
      this.logger.error(`Failed to get weekly timeline: ${(error as Error).message}`);
      throw error;
    }
  }

  async performRoomAction(roomId: string, action: string, bookingId?: string, actionData?: any) {
    try {
      const payload: PerformTimelineActionNatsRequest = {
        roomId,
        action,
        bookingId,
        actionData,
      };

      const result = await firstValueFrom(
        this.bookingClient.send<PerformTimelineActionNatsResponse, PerformTimelineActionNatsRequest>(
          'booking.timeline.action',
          payload
        ),
      );

      return result;
    } catch (error) {
      this.logger.error(`Failed to perform room action ${action}: ${(error as Error).message}`);
      throw error;
    }
  }

  async getRoomDetails(roomId: string, date: string) {
    try {
      const payload: GetRoomDetailsTimelineRequest = {
        roomId,
        date,
      };

      const roomDetails = await firstValueFrom(
        this.bookingClient.send<GetRoomDetailsTimelineNatsResponse, GetRoomDetailsTimelineRequest>(
          'booking.timeline.room-details',
          payload,
        ),
      );

      return roomDetails;
    } catch (error) {
      this.logger.error(`Failed to get room details: ${(error as Error).message}`);
      throw error;
    }
  }

  // Helper method to get current week dates
  getCurrentWeekDates(tz?: string) {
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
      startDate: tz ? formatDateInTimezone(startOfWeek, tz) : startOfWeek.toISOString().split('T')[0],
      endDate: tz ? formatDateInTimezone(endOfWeek, tz) : endOfWeek.toISOString().split('T')[0],
    };
  }

  // Helper method to navigate weeks
  getWeekDates(weekOffset: number = 0, tz?: string) {
    const now = new Date();
    const startOfWeek = new Date(now);

    // Get Monday as start of week
    const dayOfWeek = now.getDay();
    const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    startOfWeek.setDate(now.getDate() - daysToMonday + weekOffset * 7);
    startOfWeek.setHours(0, 0, 0, 0);

    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);
    endOfWeek.setHours(23, 59, 59, 999);

    return {
      startDate: tz ? formatDateInTimezone(startOfWeek, tz) : startOfWeek.toISOString().split('T')[0],
      endDate: tz ? formatDateInTimezone(endOfWeek, tz) : endOfWeek.toISOString().split('T')[0],
    };
  }
}
