import { Injectable, Inject, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class HotelsService {
  private readonly logger = new Logger(HotelsService.name);

  constructor(
    @Inject('INVENTORY_SERVICE') private inventoryClient: ClientProxy,
    @Inject('USER_SERVICE') private userClient: ClientProxy,
    @Inject('CRM_SERVICE') private crmClient: ClientProxy,
  ) {}

  async findAll(filters: any = {}) {
    try {
      this.logger.log('Fetching all hotels with filters:', filters);
      
      const hotels = await firstValueFrom(
        this.inventoryClient.send('hotels.findAll', filters)
      );

      // Enrich with additional data if needed
      return hotels;
    } catch (error) {
      this.logger.error('Failed to fetch hotels:', error);
      throw error;
    }
  }

  async findOne(id: string) {
    try {
      this.logger.log(`Fetching hotel with ID: ${id}`);
      
      const hotel = await firstValueFrom(
        this.inventoryClient.send('hotels.findOne', { id })
      );

      if (!hotel) {
        throw new Error(`Hotel with ID ${id} not found`);
      }

      // Get additional hotel details
      const [rooms, analytics] = await Promise.allSettled([
        this.getHotelRooms(id),
        this.getBasicAnalytics(id)
      ]);

      return {
        ...hotel,
        roomCount: rooms.status === 'fulfilled' ? rooms.value?.length || 0 : 0,
        analytics: analytics.status === 'fulfilled' ? analytics.value : null
      };
    } catch (error) {
      this.logger.error(`Failed to fetch hotel ${id}:`, error);
      throw error;
    }
  }

  async create(createHotelDto: any) {
    try {
      this.logger.log('Creating new hotel:', createHotelDto);

      // Validate tenant exists
      if (createHotelDto.tenantId) {
        const tenant = await firstValueFrom(
          this.userClient.send('tenants.findById', { id: createHotelDto.tenantId })
        );

        if (!tenant) {
          throw new Error(`Tenant with ID ${createHotelDto.tenantId} not found`);
        }
      }

      const hotel = await firstValueFrom(
        this.inventoryClient.send('hotels.create', createHotelDto)
      );

      this.logger.log(`Hotel created successfully with ID: ${hotel.id}`);
      return hotel;
    } catch (error) {
      this.logger.error('Failed to create hotel:', error);
      throw error;
    }
  }

  async update(id: string, updateHotelDto: any) {
    try {
      this.logger.log(`Updating hotel ${id}:`, updateHotelDto);

      const hotel = await firstValueFrom(
        this.inventoryClient.send('hotels.update', { id, ...updateHotelDto })
      );

      this.logger.log(`Hotel ${id} updated successfully`);
      return hotel;
    } catch (error) {
      this.logger.error(`Failed to update hotel ${id}:`, error);
      throw error;
    }
  }

  async remove(id: string) {
    try {
      this.logger.log(`Deleting hotel ${id}`);

      // Check if hotel has active bookings
      const hasActiveBookings = await this.checkActiveBookings(id);
      if (hasActiveBookings) {
        throw new Error('Cannot delete hotel with active bookings');
      }

      const result = await firstValueFrom(
        this.inventoryClient.send('hotels.delete', { id })
      );

      this.logger.log(`Hotel ${id} deleted successfully`);
      return result;
    } catch (error) {
      this.logger.error(`Failed to delete hotel ${id}:`, error);
      throw error;
    }
  }

  async updateStatus(id: string, status: string) {
    try {
      this.logger.log(`Updating hotel ${id} status to: ${status}`);

      const hotel = await firstValueFrom(
        this.inventoryClient.send('hotels.updateStatus', { id, status })
      );

      // Notify other services about status change
      this.notifyStatusChange(id, status);

      return hotel;
    } catch (error) {
      this.logger.error(`Failed to update hotel ${id} status:`, error);
      throw error;
    }
  }

  async getHotelRooms(hotelId: string, filters: any = {}) {
    try {
      this.logger.log(`Fetching rooms for hotel ${hotelId} with filters:`, filters);

      const rooms = await firstValueFrom(
        this.inventoryClient.send('rooms.findByHotel', { hotelId, ...filters })
      );

      return rooms;
    } catch (error) {
      this.logger.error(`Failed to fetch rooms for hotel ${hotelId}:`, error);
      throw error;
    }
  }

  async getHotelAnalytics(hotelId: string, period: string = 'monthly') {
    try {
      this.logger.log(`Fetching analytics for hotel ${hotelId}, period: ${period}`);

      // Get analytics from multiple services
      const [occupancyData, revenueData, customerData] = await Promise.allSettled([
        firstValueFrom(
          this.inventoryClient.send('hotels.analytics.occupancy', { hotelId, period })
        ),
        firstValueFrom(
          this.inventoryClient.send('hotels.analytics.revenue', { hotelId, period })
        ),
        firstValueFrom(
          this.crmClient.send('hotels.analytics.customers', { hotelId, period })
        )
      ]);

      return {
        occupancy: occupancyData.status === 'fulfilled' ? occupancyData.value : null,
        revenue: revenueData.status === 'fulfilled' ? revenueData.value : null,
        customers: customerData.status === 'fulfilled' ? customerData.value : null,
        period
      };
    } catch (error) {
      this.logger.error(`Failed to fetch analytics for hotel ${hotelId}:`, error);
      throw error;
    }
  }

  async updateSettings(hotelId: string, settings: any) {
    try {
      this.logger.log(`Updating settings for hotel ${hotelId}:`, settings);

      // Update hotel settings via tenant service
      const updatedSettings = await firstValueFrom(
        this.userClient.send('tenants.settings.update', { hotelId, settings })
      );

      // Notify inventory service about settings change
      await firstValueFrom(
        this.inventoryClient.send('hotels.settings.updated', { hotelId, settings })
      );

      return updatedSettings;
    } catch (error) {
      this.logger.error(`Failed to update settings for hotel ${hotelId}:`, error);
      throw error;
    }
  }

  async getSettings(hotelId: string) {
    try {
      this.logger.log(`Fetching settings for hotel ${hotelId}`);

      const settings = await firstValueFrom(
        this.userClient.send('tenants.settings.get', { hotelId })
      );

      return settings;
    } catch (error) {
      this.logger.error(`Failed to fetch settings for hotel ${hotelId}:`, error);
      throw error;
    }
  }

  private async checkActiveBookings(hotelId: string): Promise<boolean> {
    try {
      // This would typically call booking service
      // For now, return false as a placeholder
      return false;
    } catch (error) {
      this.logger.warn(`Failed to check active bookings for hotel ${hotelId}:`, error);
      return false;
    }
  }

  private async getBasicAnalytics(hotelId: string) {
    try {
      const rooms = await this.getHotelRooms(hotelId);
      const totalRooms = rooms?.length || 0;
      const occupiedRooms = rooms?.filter((room: any) => room.status === 'OCCUPIED').length || 0;
      
      return {
        totalRooms,
        occupiedRooms,
        occupancyRate: totalRooms > 0 ? (occupiedRooms / totalRooms) * 100 : 0
      };
    } catch (error) {
      this.logger.warn(`Failed to get basic analytics for hotel ${hotelId}:`, error);
      return null;
    }
  }

  private notifyStatusChange(hotelId: string, status: string) {
    // Notify other services about hotel status change
    try {
      // This could send notifications to booking, housekeeping, etc.
      this.logger.log(`Notifying services about hotel ${hotelId} status change to: ${status}`);
    } catch (error) {
      this.logger.warn(`Failed to notify services about hotel ${hotelId} status change:`, error);
    }
  }
}