import { Injectable, Logger, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { BOOKING_SERVICE } from '../config/services';

@Injectable()
export class GuestServicesService {
  private readonly logger = new Logger(GuestServicesService.name);

  constructor(
    @Inject(BOOKING_SERVICE) private readonly bookingClient: ClientProxy,
  ) {}

  // Amenity Requests methods - delegate to booking service
  async getAmenityRequests(query: any) {
    try {
      this.logger.log(`Fetching amenity requests with query: ${JSON.stringify(query)}`);
      return await firstValueFrom(
        this.bookingClient.send('amenity_requests.find_all', query)
      );
    } catch (error) {
      this.logger.error(`Failed to get amenity requests: ${error.message}`, error.stack);
      throw error;
    }
  }

  async getAmenityRequestById(id: string, tenantId: string, hotelId: string) {
    try {
      this.logger.log(`Fetching amenity request ${id} for tenant ${tenantId}`);
      return await firstValueFrom(
        this.bookingClient.send('amenity_requests.find_one', { id, tenantId, hotelId })
      );
    } catch (error) {
      this.logger.error(`Failed to get amenity request ${id}: ${error.message}`, error.stack);
      throw error;
    }
  }

  async createAmenityRequest(createDto: any) {
    try {
      this.logger.log(`Creating amenity request for tenant ${createDto.tenantId}`);
      return await firstValueFrom(
        this.bookingClient.send('amenity_requests.create', createDto)
      );
    } catch (error) {
      this.logger.error(`Failed to create amenity request: ${error.message}`, error.stack);
      throw error;
    }
  }

  async updateAmenityRequest(id: string, tenantId: string, hotelId: string, updateDto: any) {
    try {
      this.logger.log(`Updating amenity request ${id} for tenant ${tenantId}`);
      return await firstValueFrom(
        this.bookingClient.send('amenity_requests.update', { id, tenantId, hotelId, updateDto })
      );
    } catch (error) {
      this.logger.error(`Failed to update amenity request ${id}: ${error.message}`, error.stack);
      throw error;
    }
  }

  async deleteAmenityRequest(id: string, tenantId: string, hotelId: string) {
    try {
      this.logger.log(`Deleting amenity request ${id} for tenant ${tenantId}`);
      return await firstValueFrom(
        this.bookingClient.send('amenity_requests.delete', { id, tenantId, hotelId })
      );
    } catch (error) {
      this.logger.error(`Failed to delete amenity request ${id}: ${error.message}`, error.stack);
      throw error;
    }
  }

  async getAmenityRequestStats(tenantId: string, hotelId: string) {
    try {
      this.logger.log(`Getting amenity request stats for tenant ${tenantId}, hotel ${hotelId}`);
      return await firstValueFrom(
        this.bookingClient.send('amenity_requests.get_stats', { tenantId, hotelId })
      );
    } catch (error) {
      this.logger.error(`Failed to get amenity request stats: ${error.message}`, error.stack);
      throw error;
    }
  }

  async assignAmenityRequest(id: string, tenantId: string, hotelId: string, assignDto: any) {
    try {
      this.logger.log(`Assigning amenity request ${id} to ${assignDto.assignedTo}`);
      return await firstValueFrom(
        this.bookingClient.send('amenity_requests.assign', { id, tenantId, hotelId, assignDto })
      );
    } catch (error) {
      this.logger.error(`Failed to assign amenity request ${id}: ${error.message}`, error.stack);
      throw error;
    }
  }

  async startAmenityRequest(id: string, tenantId: string, hotelId: string) {
    try {
      this.logger.log(`Starting amenity request ${id}`);
      return await firstValueFrom(
        this.bookingClient.send('amenity_requests.start', { id, tenantId, hotelId })
      );
    } catch (error) {
      this.logger.error(`Failed to start amenity request ${id}: ${error.message}`, error.stack);
      throw error;
    }
  }

  async completeAmenityRequest(id: string, tenantId: string, hotelId: string, completeDto: any) {
    try {
      this.logger.log(`Completing amenity request ${id}`);
      return await firstValueFrom(
        this.bookingClient.send('amenity_requests.complete', { id, tenantId, hotelId, completeDto })
      );
    } catch (error) {
      this.logger.error(`Failed to complete amenity request ${id}: ${error.message}`, error.stack);
      throw error;
    }
  }

  async cancelAmenityRequest(id: string, tenantId: string, hotelId: string, cancelDto: any) {
    try {
      this.logger.log(`Cancelling amenity request ${id}`);
      return await firstValueFrom(
        this.bookingClient.send('amenity_requests.cancel', { id, tenantId, hotelId, cancelDto })
      );
    } catch (error) {
      this.logger.error(`Failed to cancel amenity request ${id}: ${error.message}`, error.stack);
      throw error;
    }
  }

  // Service Booking methods - delegate to booking service
  async getServices(query: any) {
    try {
      this.logger.log(`Fetching services with query: ${JSON.stringify(query)}`);
      return await firstValueFrom(
        this.bookingClient.send('services.find_all', query)
      );
    } catch (error) {
      this.logger.error(`Failed to get services: ${error.message}`, error.stack);
      throw error;
    }
  }

  async getServiceById(id: string, tenantId: string, hotelId: string) {
    try {
      this.logger.log(`Fetching service ${id} for tenant ${tenantId}`);
      return await firstValueFrom(
        this.bookingClient.send('services.find_one', { id, tenantId, hotelId })
      );
    } catch (error) {
      this.logger.error(`Failed to get service ${id}: ${error.message}`, error.stack);
      throw error;
    }
  }

  async createService(createDto: any) {
    try {
      this.logger.log(`Creating service for tenant ${createDto.tenantId}`);
      return await firstValueFrom(
        this.bookingClient.send('services.create', createDto)
      );
    } catch (error) {
      this.logger.error(`Failed to create service: ${error.message}`, error.stack);
      throw error;
    }
  }

  async updateService(id: string, tenantId: string, hotelId: string, updateData: any) {
    try {
      this.logger.log(`Updating service ${id} for tenant ${tenantId}`);
      return await firstValueFrom(
        this.bookingClient.send('services.update', { id, tenantId, hotelId, updateData })
      );
    } catch (error) {
      this.logger.error(`Failed to update service ${id}: ${error.message}`, error.stack);
      throw error;
    }
  }

  async deleteService(id: string, tenantId: string, hotelId: string) {
    try {
      this.logger.log(`Deleting service ${id} for tenant ${tenantId}`);
      return await firstValueFrom(
        this.bookingClient.send('services.remove', { id, tenantId, hotelId })
      );
    } catch (error) {
      this.logger.error(`Failed to delete service ${id}: ${error.message}`, error.stack);
      throw error;
    }
  }

  async getServiceStats(tenantId: string, hotelId: string) {
    try {
      this.logger.log(`Getting service stats for tenant ${tenantId}, hotel ${hotelId}`);
      return await firstValueFrom(
        this.bookingClient.send('services.stats', { tenantId, hotelId })
      );
    } catch (error) {
      this.logger.error(`Failed to get service stats: ${error.message}`, error.stack);
      throw error;
    }
  }

  async checkServiceAvailability(serviceId: string, tenantId: string, hotelId: string, date: string, time: string, duration: number) {
    try {
      this.logger.log(`Checking availability for service ${serviceId} on ${date} at ${time}`);
      return await firstValueFrom(
        this.bookingClient.send('services.check_availability', { serviceId, tenantId, hotelId, date, time, duration })
      );
    } catch (error) {
      this.logger.error(`Failed to check service availability: ${error.message}`, error.stack);
      throw error;
    }
  }

  // Service Booking methods
  async getServiceBookings(query: any) {
    try {
      this.logger.log(`Fetching service bookings with query: ${JSON.stringify(query)}`);
      return await firstValueFrom(
        this.bookingClient.send('service_bookings.find_all', query)
      );
    } catch (error) {
      this.logger.error(`Failed to get service bookings: ${error.message}`, error.stack);
      throw error;
    }
  }

  async getServiceBookingById(id: string, tenantId: string, hotelId: string) {
    try {
      this.logger.log(`Fetching service booking ${id} for tenant ${tenantId}`);
      return await firstValueFrom(
        this.bookingClient.send('service_bookings.find_one', { id, tenantId, hotelId })
      );
    } catch (error) {
      this.logger.error(`Failed to get service booking ${id}: ${error.message}`, error.stack);
      throw error;
    }
  }

  async createServiceBooking(createDto: any) {
    try {
      this.logger.log(`Creating service booking for tenant ${createDto.tenantId}`);
      return await firstValueFrom(
        this.bookingClient.send('service_bookings.create', createDto)
      );
    } catch (error) {
      this.logger.error(`Failed to create service booking: ${error.message}`, error.stack);
      throw error;
    }
  }

  async updateServiceBooking(id: string, tenantId: string, hotelId: string, updateData: any) {
    try {
      this.logger.log(`Updating service booking ${id} for tenant ${tenantId}`);
      return await firstValueFrom(
        this.bookingClient.send('service_bookings.update', { id, tenantId, hotelId, updateData })
      );
    } catch (error) {
      this.logger.error(`Failed to update service booking ${id}: ${error.message}`, error.stack);
      throw error;
    }
  }

  async updateServiceBookingStatus(id: string, tenantId: string, hotelId: string, status: string) {
    try {
      this.logger.log(`Updating service booking ${id} status to ${status}`);
      return await firstValueFrom(
        this.bookingClient.send('service_bookings.update_status', { id, tenantId, hotelId, status })
      );
    } catch (error) {
      this.logger.error(`Failed to update service booking status ${id}: ${error.message}`, error.stack);
      throw error;
    }
  }

  async cancelServiceBooking(id: string, tenantId: string, hotelId: string, reason?: string) {
    try {
      this.logger.log(`Cancelling service booking ${id}`);
      return await firstValueFrom(
        this.bookingClient.send('service_bookings.cancel', { id, tenantId, hotelId, reason })
      );
    } catch (error) {
      this.logger.error(`Failed to cancel service booking ${id}: ${error.message}`, error.stack);
      throw error;
    }
  }

  async deleteServiceBooking(id: string, tenantId: string, hotelId: string) {
    try {
      this.logger.log(`Deleting service booking ${id} for tenant ${tenantId}`);
      return await firstValueFrom(
        this.bookingClient.send('service_bookings.remove', { id, tenantId, hotelId })
      );
    } catch (error) {
      this.logger.error(`Failed to delete service booking ${id}: ${error.message}`, error.stack);
      throw error;
    }
  }

  async getServiceBookingStats(tenantId: string, hotelId: string, startDate?: string, endDate?: string) {
    try {
      this.logger.log(`Getting service booking stats for tenant ${tenantId}, hotel ${hotelId}`);
      return await firstValueFrom(
        this.bookingClient.send('service_bookings.stats', { tenantId, hotelId, startDate, endDate })
      );
    } catch (error) {
      this.logger.error(`Failed to get service booking stats: ${error.message}`, error.stack);
      throw error;
    }
  }
}