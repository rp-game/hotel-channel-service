import { Injectable, Inject, Logger } from '@nestjs/common';
import type { NatsResponse } from '@hotel/contracts/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom, Observable } from 'rxjs';

// Import hotel contract types
import {
  Hotel,
  HotelWithStats,
  HotelWithRoomCount,
  FindAllHotelsNatsResponse,
  FindOneHotelNatsResponse,
  CreateHotelNatsResponse,
  UpdateHotelNatsResponse,
  UpdateHotelStatusNatsResponse,
  DeleteHotelNatsResponse,
  FindRoomsByHotelRequest,
  FindRoomsByHotelNatsResponse,
  FindRoomsByHotelResponse,
  RoomData,
  HotelSettingsUpdatedNatsResponse,
} from '@hotel/contracts/inventory/nats';
import {
  UpdateHotelSettingsRequestDto,
  HotelSettingsResponseDto,
} from '@hotel/contracts/inventory/rest';

// Response Types
export { NatsResponse } from '@hotel/contracts/common';
export { Hotel, HotelWithStats, HotelWithRoomCount, RoomData as Room } from '@hotel/contracts/inventory/nats';

export interface Tenant {
  id: string;
  name: string;
}

export interface HotelAnalytics {
  occupancy: any;
  revenue: any;
  customers: any;
  period: string;
}

export interface HotelSettings {
  [key: string]: any;
}

@Injectable()
export class HotelsService {
  private readonly logger = new Logger(HotelsService.name);

  constructor(
    @Inject('INVENTORY_SERVICE') private inventoryClient: ClientProxy,
    @Inject('USER_SERVICE') private userClient: ClientProxy,
    @Inject('CRM_SERVICE') private crmClient: ClientProxy,
  ) {}

  findAll(filters: any = {}): Observable<FindAllHotelsNatsResponse> {
    this.logger.log('Fetching all hotels with filters:', filters);
    return this.inventoryClient.send<FindAllHotelsNatsResponse, any>(
      'hotels.findAll',
      filters
    );
    // Return Observable directly - let controller handle unwrapping
  }

  async findOne(id: string): Promise<FindOneHotelNatsResponse> {
    try {
      this.logger.log(`Fetching hotel with ID: ${id}`);

      // Get base hotel data
      const hotel = await firstValueFrom(
        this.inventoryClient.send<FindOneHotelNatsResponse, { id: string }>('hotels.findOne', { id })
      );

      // If hotel not found, return error response directly
      if (!hotel?.success || !hotel?.data) {
        return hotel || {
          success: false,
          data: null,
          message: `Hotel with ID ${id} not found`
        };
      }

      // Get additional enrichment data
      const [rooms, analytics] = await Promise.allSettled([
        this.getHotelRooms(id),
        this.getBasicAnalytics(id)
      ]);

      // Enrich hotel data and wrap in NatsResponse format
      const enrichedHotel = {
        ...hotel.data,
        roomCount: rooms.status === 'fulfilled' ? rooms.value?.data?.length || 0 : hotel.data.roomCount,
        analytics: analytics.status === 'fulfilled' ? analytics.value : null,
      };

      // Return wrapped enriched data
      return {
        success: true,
        data: enrichedHotel,
        message: hotel.message
      };
    } catch (error) {
      this.logger.error(`Failed to fetch hotel ${id}:`, error);
      return {
        success: false,
        data: undefined
      };
    }
  }

  async create(createHotelDto: any): Promise<CreateHotelNatsResponse> {
    try {
      this.logger.log('Creating new hotel:', createHotelDto);

      // Validate tenant exists
      if (createHotelDto.tenantId) {
        const tenant = await firstValueFrom(
          this.userClient.send<NatsResponse<Tenant>, { id: string }>('tenants.findById', {
            id: createHotelDto.tenantId,
          })
        );

        // Client error - tenant not found
        if (!tenant?.success || !tenant?.data) {
          return {
            success: false,
            data: undefined,
            message: { en: `Tenant with ID ${createHotelDto.tenantId} not found`, vi: `Không tìm thấy tenant với ID ${createHotelDto.tenantId}` },
            errorType: 'CLIENT_ERROR'
          } as any;
        }
      }

      // Create hotel
      const hotel = await firstValueFrom(
        this.inventoryClient.send<CreateHotelNatsResponse, any>('hotels.create', createHotelDto)
      );

      this.logger.log(`Hotel created successfully with ID: ${hotel?.data?.id}`);
      return hotel;  // Forward NATS response as-is
    } catch (error) {
      // Server error - database, network, etc.
      this.logger.error('Failed to create hotel:', error);
      return {
        success: false,
        data: undefined,
        errorType: 'SERVER_ERROR'
      } as any;
    }
  }

  async update(id: string, updateHotelDto: any): Promise<UpdateHotelNatsResponse> {
    try {
      this.logger.log(`Updating hotel ${id}:`, updateHotelDto);

      const hotel = await firstValueFrom(
        this.inventoryClient.send<UpdateHotelNatsResponse, { id: string; [key: string]: any }>('hotels.update', {
          ...updateHotelDto,
          id, // always override any id from body
        }),
      );

      this.logger.log(`Hotel ${id} updated successfully`);
      return hotel;
    } catch (error) {
      this.logger.error(`Failed to update hotel ${id}:`, error);
      return {
        success: false,
        data: undefined
      };
    }
  }

  async remove(id: string): Promise<DeleteHotelNatsResponse> {
    try {
      this.logger.log(`Deleting hotel ${id}`);

      // Check if hotel has active bookings (business validation)
      const hasActiveBookings = await this.checkActiveBookings(id);
      if (hasActiveBookings) {
        // Client error - cannot delete with active bookings
        return {
          success: false,
          data: undefined,
          message: { en: 'Cannot delete hotel with active bookings', vi: 'Không thể xóa khách sạn có booking đang hoạt động' },
          errorType: 'CLIENT_ERROR'  // For 400 status
        } as any;
      }

      const result = await firstValueFrom(
        this.inventoryClient.send<DeleteHotelNatsResponse, { id: string }>(
          'hotels.delete',
          { id },
        ),
      );

      this.logger.log(`Hotel ${id} deleted successfully`);
      return result;
    } catch (error) {
      // Server error - database, network, etc.
      this.logger.error(`Failed to delete hotel ${id}:`, error);
      return {
        success: false,
        data: undefined,
        errorType: 'SERVER_ERROR'  // For 500 status
      } as any;
    }
  }

  async updateStatus(id: string, status: string): Promise<UpdateHotelStatusNatsResponse> {
    try {
      this.logger.log(`Updating hotel ${id} status to: ${status}`);

      const hotel = await firstValueFrom(
        this.inventoryClient.send<UpdateHotelStatusNatsResponse, { id: string; status: string }>('hotels.updateStatus', {
          id,
          status,
        }),
      );

      // Notify other services about status change (side-effect - fire and forget)
      this.notifyStatusChange(id, status);

      return hotel;
    } catch (error) {
      this.logger.error(`Failed to update hotel ${id} status:`, error);
      return {
        success: false,
        data: undefined
      };
    }
  }

  async getHotelRooms(hotelId: string, filters: any = {}): Promise<FindRoomsByHotelNatsResponse> {
    try {
      this.logger.log(`Fetching rooms for hotel ${hotelId} with filters:`, filters);

      const rooms = await firstValueFrom(
        this.inventoryClient.send<FindRoomsByHotelNatsResponse, FindRoomsByHotelRequest>('rooms.findByHotel', {
          hotelId,
        }),
      );

      return rooms;
    } catch (error) {
      this.logger.error(`Failed to fetch rooms for hotel ${hotelId}:`, error);
      return {
        success: false,
        data: undefined
      };
    }
  }

  async getHotelAnalytics(hotelId: string, period: string = 'monthly'): Promise<NatsResponse<HotelAnalytics>> {
    try {
      this.logger.log(`Fetching analytics for hotel ${hotelId}, period: ${period}`);

      // Get analytics from multiple services
      const [occupancyData, revenueData, customerData] = await Promise.allSettled([
        firstValueFrom(
          this.inventoryClient.send<NatsResponse<any>, { hotelId: string; period: string }>(
            'hotels.analytics.occupancy',
            { hotelId, period },
          ),
        ),
        firstValueFrom(
          this.inventoryClient.send<NatsResponse<any>, { hotelId: string; period: string }>(
            'hotels.analytics.revenue',
            { hotelId, period },
          ),
        ),
        firstValueFrom(
          this.crmClient.send<NatsResponse<any>, { hotelId: string; period: string }>('hotels.analytics.customers', {
            hotelId,
            period,
          }),
        ),
      ]);

      // Aggregate analytics data
      const analytics = {
        occupancy: occupancyData.status === 'fulfilled' ? occupancyData.value?.data : null,
        revenue: revenueData.status === 'fulfilled' ? revenueData.value?.data : null,
        customers: customerData.status === 'fulfilled' ? customerData.value?.data : null,
        period,
      };

      // Wrap in NatsResponse format
      return {
        success: true,
        data: analytics
      };
    } catch (error) {
      this.logger.error(`Failed to fetch analytics for hotel ${hotelId}:`, error);
      return {
        success: false,
        data: undefined
      };
    }
  }

  async updateSettings(
    hotelId: string,
    updateData: UpdateHotelSettingsRequestDto
  ): Promise<NatsResponse<HotelSettingsResponseDto>> {
    try {
      this.logger.log(`Updating settings for hotel ${hotelId}:`, updateData);

      // Update hotel settings (basic info and operation settings) via inventory service
      const result = await firstValueFrom(
        this.inventoryClient.send<NatsResponse<HotelSettingsResponseDto>, { hotelId: string; updateData: UpdateHotelSettingsRequestDto }>(
          'hotels.settings.updated',
          { hotelId, updateData },
        ),
      );

      // Return result from inventory service (contains updated hotel object)
      return result;
    } catch (error) {
      this.logger.error(`Failed to update settings for hotel ${hotelId}:`, error);
      return {
        success: false,
        data: undefined
      };
    }
  }

  async getSettings(hotelId: string): Promise<NatsResponse<HotelSettingsResponseDto>> {
    try {
      this.logger.log(`Fetching settings for hotel ${hotelId}`);

      // Get the full hotel object (includes basic info and operation settings)
      const hotel = await firstValueFrom(
        this.inventoryClient.send<FindOneHotelNatsResponse, { id: string }>('hotels.findOne', { id: hotelId }),
      );

      // If hotel not found, return error response
      if (!hotel?.success || !hotel?.data) {
        return {
          success: false,
          data: undefined
        } as NatsResponse<HotelSettingsResponseDto>;
      }

      // ✅ FIX: Return FULL hotel object (not just operationSettings)
      // This allows frontend to access name, address, city, contactEmail, contactPhone
      return {
        success: true,
        data: hotel.data as HotelSettingsResponseDto
      };
    } catch (error) {
      this.logger.error(`Failed to fetch settings for hotel ${hotelId}:`, error);
      return {
        success: false,
        data: undefined
      };
    }
  }

  async getConfiguration(hotelId: string) {
    try {
      this.logger.log(`Fetching configuration for hotel ${hotelId}`);

      const configuration = await firstValueFrom(
        this.userClient.send<NatsResponse<any>, { hotelId: string }>('tenants.settings.get', { hotelId }),
      );

      return configuration?.data || null;
    } catch (error) {
      this.logger.error(`Failed to fetch configuration for hotel ${hotelId}:`, error);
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
      const totalRooms = rooms?.data?.length || 0;
      const occupiedRooms = rooms?.data?.filter((room: any) => room.status === 'OCCUPIED').length || 0;

      return {
        totalRooms,
        occupiedRooms,
        occupancyRate: totalRooms > 0 ? (occupiedRooms / totalRooms) * 100 : 0,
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
