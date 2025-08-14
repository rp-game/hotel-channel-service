import { Injectable, Logger, Inject, BadRequestException, NotFoundException } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { NATS_SERVICE } from '../config/services';

@Injectable()
export class BookingService {
  private readonly logger = new Logger(BookingService.name);

  constructor(
    @Inject(NATS_SERVICE) private readonly natsClient: ClientProxy,
  ) {}

  // Booking Management APIs
  async createBooking(bookingData: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('booking.create', bookingData)
      );
    } catch (error) {
      this.logger.error(`Failed to create booking: ${error.message}`);
      throw error;
    }
  }

  async findBookings(params: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('booking.find_all', params)
      );
    } catch (error) {
      this.logger.error(`Failed to find bookings: ${error.message}`);
      throw error;
    }
  }

  async findBookingById(id: string, params: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('booking.find_one', { id, ...params })
      );
    } catch (error) {
      this.logger.error(`Failed to find booking: ${error.message}`);
      throw error;
    }
  }

  async updateBooking(id: string, updateData: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('booking.update', { id, updateBookingDto: updateData, updatedBy: updateData.updatedBy })
      );
    } catch (error) {
      this.logger.error(`Failed to update booking: ${error.message}`);
      throw error;
    }
  }

  async cancelBooking(id: string, params: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('booking.cancel', { id, ...params })
      );
    } catch (error) {
      this.logger.error(`Failed to cancel booking: ${error.message}`);
      throw error;
    }
  }

  async deleteBooking(id: string, params: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('booking.delete', { id, ...params })
      );
    } catch (error) {
      this.logger.error(`Failed to delete booking: ${error.message}`);
      throw error;
    }
  }

  async confirmBooking(id: string, params: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('booking.confirm', { id, ...params })
      );
    } catch (error) {
      this.logger.error(`Failed to confirm booking: ${error.message}`);
      throw error;
    }
  }

  async checkInBooking(id: string, checkInData: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('booking.check_in', { id, checkInBookingDto: checkInData })
      );
    } catch (error) {
      this.logger.error(`Failed to check in booking: ${error.message}`, error);
      
      // NATS errors come wrapped with {status: 'error', message: 'error message'}
      const errorMessage = error.message || error.error || 'Unknown error occurred';
      
      // If it's just "Internal server error", we need to check the booking service logs
      // But for now, provide a more user-friendly message
      if (errorMessage === 'Internal server error') {
        throw new BadRequestException('Check-in failed. Please check if the booking status allows check-in. If the booking is already checked in, it cannot be checked in again.');
      }
      
      // Extract meaningful error message from booking service
      if (errorMessage.includes('Cannot check-in booking with status')) {
        throw new BadRequestException(errorMessage);
      }
      
      // Handle other known error types
      if (errorMessage.includes('not found')) {
        throw new NotFoundException('Booking not found');
      }
      
      // Handle validation errors
      if (errorMessage.includes('BadRequestException')) {
        throw new BadRequestException(errorMessage.replace('BadRequestException: ', ''));
      }
      
      // Generic fallback with more context
      throw new BadRequestException(`Check-in failed: ${errorMessage}`);
    }
  }

  async checkOutBooking(id: string, checkOutData: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('booking.check_out', { id, checkOutBookingDto: checkOutData, checkedOutBy: checkOutData.checkedOutBy })
      );
    } catch (error) {
      this.logger.error(`Failed to check out booking: ${error.message}`);
      this.logger.error(`Full error object:`, error);
      
      // Check if this is a structured error from the booking service
      if (error && typeof error === 'object') {
        if (error.status === 'error' && error.message) {
          // Re-throw with proper HTTP status based on statusCode
          const { BadRequestException, NotFoundException, InternalServerErrorException } = require('@nestjs/common');
          
          if (error.statusCode === 400) {
            throw new BadRequestException(error.message);
          } else if (error.statusCode === 404) {
            throw new NotFoundException(error.message);
          } else {
            throw new InternalServerErrorException(error.message);
          }
        }
      }
      
      throw error;
    }
  }

  async modifyBooking(id: string, modificationData: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('booking.modify', { id, modificationData })
      );
    } catch (error) {
      this.logger.error(`Failed to modify booking: ${error.message}`);
      throw error;
    }
  }

  async assignRoom(id: string, roomData: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('booking.assign_room', { id, ...roomData })
      );
    } catch (error) {
      this.logger.error(`Failed to assign room: ${error.message}`);
      throw error;
    }
  }

  async addBookingService(id: string, serviceData: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('booking.add_service', { id, addServiceDto: serviceData })
      );
    } catch (error) {
      this.logger.error(`Failed to add booking service: ${error.message}`);
      throw error;
    }
  }

  async addBookingPayment(id: string, paymentData: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('booking.add_payment', { id, addPaymentDto: paymentData })
      );
    } catch (error) {
      this.logger.error(`Failed to add booking payment: ${error.message}`);
      throw error;
    }
  }

  async splitBooking(id: string, splitData: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('booking.split', { id, splitData })
      );
    } catch (error) {
      this.logger.error(`Failed to split booking: ${error.message}`);
      throw error;
    }
  }

  // Room Assignment APIs
  async getUnassignedBookings(params: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('bookings.unassigned.get', params)
      );
    } catch (error) {
      this.logger.error(`Failed to get unassigned bookings: ${error.message}`);
      throw error;
    }
  }

  async getRoomAssignments(params: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('booking.assignments.get', params)
      );
    } catch (error) {
      this.logger.error(`Failed to get room assignments: ${error.message}`);
      throw error;
    }
  }

  async createRoomAssignment(assignmentData: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('booking.assignment.create', assignmentData)
      );
    } catch (error) {
      this.logger.error(`Failed to create room assignment: ${error.message}`);
      throw error;
    }
  }

  async updateRoomAssignment(id: string, updateData: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('booking.assignment.update', { id, updateData })
      );
    } catch (error) {
      this.logger.error(`Failed to update room assignment: ${error.message}`);
      throw error;
    }
  }

  async removeRoomAssignment(id: string, params: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('booking.assignment.remove', { id, ...params })
      );
    } catch (error) {
      this.logger.error(`Failed to remove room assignment: ${error.message}`);
      throw error;
    }
  }

  // Booking Conflicts Management
  async getBookingConflicts(params: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('booking.conflicts.get', params)
      );
    } catch (error) {
      this.logger.error(`Failed to get booking conflicts: ${error.message}`);
      throw error;
    }
  }

  async autoResolveConflict(id: string, data: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('booking.conflicts.autoResolve', { id, ...data })
      );
    } catch (error) {
      this.logger.error(`Failed to auto resolve conflict: ${error.message}`);
      throw error;
    }
  }

  async resolveConflict(id: string, resolutionData: any, data: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('booking.conflicts.resolve', { id, resolutionData, ...data })
      );
    } catch (error) {
      this.logger.error(`Failed to resolve conflict: ${error.message}`);
      throw error;
    }
  }

  async ignoreConflict(id: string, data: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('booking.conflicts.ignore', { id, ...data })
      );
    } catch (error) {
      this.logger.error(`Failed to ignore conflict: ${error.message}`);
      throw error;
    }
  }

  // Booking Analytics and Statistics
  async getBookingStats(params: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('booking.get_stats', params)
      );
    } catch (error) {
      this.logger.error(`Failed to get booking stats: ${error.message}`);
      throw error;
    }
  }

  async getRevenueStats(params: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('booking.revenue.stats', params)
      );
    } catch (error) {
      this.logger.error(`Failed to get revenue stats: ${error.message}`);
      throw error;
    }
  }

  async getOccupancyStats(params: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('booking.occupancy.stats', params)
      );
    } catch (error) {
      this.logger.error(`Failed to get occupancy stats: ${error.message}`);
      throw error;
    }
  }

  // Booking Timeline and Calendar
  async getBookingTimeline(params: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('booking.timeline.get', params)
      );
    } catch (error) {
      this.logger.error(`Failed to get booking timeline: ${error.message}`);
      throw error;
    }
  }

  async getBookingCalendar(params: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('booking.calendar.get', params)
      );
    } catch (error) {
      this.logger.error(`Failed to get booking calendar: ${error.message}`);
      throw error;
    }
  }

  // Additional methods needed by controller
  async getPendingCheckins(params: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('booking.checkins.pending', params)
      );
    } catch (error) {
      this.logger.error(`Failed to get pending checkins: ${error.message}`);
      throw error;
    }
  }

  async getBookingById(id: string, tenantId: string, hotelId: string) {
    try {
      return await firstValueFrom(
        this.natsClient.send('booking.find_one', { id, tenantId, hotelId })
      );
    } catch (error) {
      this.logger.error(`Failed to get booking by ID: ${error.message}`);
      throw error;
    }
  }

  async getRecentActivities(tenantId: string, hotelId: string, limit?: number) {
    try {
      return await firstValueFrom(
        this.natsClient.send('booking.recent_activities', { tenantId, hotelId, limit })
      );
    } catch (error) {
      this.logger.error(`Failed to get recent activities: ${error.message}`);
      throw error;
    }
  }

  async getCalendarData(params: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('booking.calendar.data', params)
      );
    } catch (error) {
      this.logger.error(`Failed to get calendar data: ${error.message}`);
      throw error;
    }
  }

  async createQuickBooking(bookingData: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('booking.quick.create', bookingData)
      );
    } catch (error) {
      this.logger.error(`Failed to create quick booking: ${error.message}`);
      throw error;
    }
  }

  async moveBooking(id: string, moveData: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('booking.move', { id, moveData })
      );
    } catch (error) {
      this.logger.error(`Failed to move booking: ${error.message}`);
      throw error;
    }
  }

  async smartBookingSearch(searchData: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('booking.search.smart', searchData)
      );
    } catch (error) {
      this.logger.error(`Failed to perform smart booking search: ${error.message}`);
      throw error;
    }
  }

  async createSmartBooking(bookingData: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('booking.smart.create', bookingData)
      );
    } catch (error) {
      this.logger.error(`Failed to create smart booking: ${error.message}`);
      throw error;
    }
  }

  async findGuestByPhone(tenantId: string, hotelId: string, phone: string) {
    try {
      return await firstValueFrom(
        this.natsClient.send('booking.guest.findByPhone', { tenantId, hotelId, phone })
      );
    } catch (error) {
      this.logger.error(`Failed to find guest by phone: ${error.message}`);
      return null;
    }
  }

  async getRoomAssignmentHistory(bookingId: string, params: any) {
    try {
      const payload = {
        bookingId,
        tenantId: params.tenantId,
        hotelId: params.hotelId,
      };

      // First try direct HTTP call to booking service
      return await firstValueFrom(
        this.natsClient.send('booking.room_assignment_history.get', payload)
      );
    } catch (error) {
      this.logger.error(`Failed to get room assignment history for booking ${bookingId}: ${error.message}`);
      throw error;
    }
  }

  async reassignRoom(reassignData: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('booking.room.reassign', reassignData)
      );
    } catch (error) {
      this.logger.error(`Failed to reassign room for booking ${reassignData.bookingId}: ${error.message}`);
      throw error;
    }
  }
}