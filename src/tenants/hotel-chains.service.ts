import { Injectable, Inject, Logger } from '@nestjs/common';
import type { NatsResponse } from '@hotel/contracts/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import {
  HotelDto,
  HotelWithStatsDto,
  FindHotelsByChainRequestDto,
  FindHotelsByChainNatsResponse
} from '@hotel/contracts/inventory';
import {
  UpdateHotelChainNatsRequest,
  UpdateHotelChainNatsResponse
} from '@hotel/contracts/user/nats';
import { CreateHotelDto } from '@hotel/contracts/tenants';

// Response Types
export { NatsResponse } from '@hotel/contracts/common';

export interface HotelChain {
  id: string;
  name: string;
  description?: string;
  tenantId?: string;
  hotelCount?: number;
  countries?: string[];
  cities?: string[];
}

export interface Tenant {
  id: string;
  name: string;
}

export interface ServiceStandards {
  checkInTime: string;
  checkOutTime: string;
  responseTime: number;
  cleaningStandards: string;
  amenities: string[];
}

export interface QualityStandards {
  roomInspectionFrequency: string;
  maintenanceResponseTime: number;
  customerServiceTraining: string;
}

export interface LoyaltyProgramStandards {
  programId: string | null;
  programName: string;
  pointsPerDollar: number;
  tierBenefits: string[];
  crossChainRedemption: boolean;
  pointsValidityPeriod: number;
}

export interface BrandStandards {
  serviceStandards: ServiceStandards;
  qualityStandards: QualityStandards;
  loyaltyProgram: LoyaltyProgramStandards;
}

export interface OccupancyData {
  occupancyRate: number;
  totalRooms: number;
  occupiedRooms: number;
  availableRooms: number;
}

export interface RevenueData {
  totalRevenue: number;
  monthlyRevenue: number;
  averageRoomRate: number;
  revenuePerRoom: number;
}

export interface CustomerData {
  totalCustomers: number;
  newCustomers: number;
  returningCustomers: number;
  averageStayDuration: number;
}

export interface Analytics {
  totalHotels: number;
  totalRooms: number;
  occupancy: OccupancyData | null;
  revenue: RevenueData | null;
  customers: CustomerData | null;
  period: string;
}

export interface HotelPerformance {
  hotelId: string;
  hotelName: string;
  city: string;
  country: string;
  value: number;
  rank: number;
}

export interface Performance {
  hotels: HotelPerformance[];
  chainAverage: number;
  metric: string;
  totalHotels: number;
}

export interface EarningRules {
  pointsPerDollar?: number;
  basePointsPerDollar?: number;
  bonusMultipliers?: { [key: string]: number };
}

export interface LoyaltyProgram {
  id: string;
  name: string;
  earningRules: EarningRules;
  pointsValidityPeriod: number;
}

export interface LoyaltyTier {
  id: string;
  name: string;
}

export interface LoyaltySyncResult {
  syncedPrograms: number;
  affectedHotels: number;
  failedHotels: number;
  totalHotels: number;
  chainId: string;
  tenantId: string;
}

@Injectable()
export class HotelChainsService {
  private readonly logger = new Logger(HotelChainsService.name);

  constructor(
    @Inject('INVENTORY_SERVICE') private inventoryClient: ClientProxy,
    @Inject('USER_SERVICE') private userClient: ClientProxy,
    @Inject('CRM_SERVICE') private crmClient: ClientProxy,
  ) {}

  async findAll(filters: any = {}) {
    try {
      this.logger.log('Fetching all hotel chains with filters:', filters);

      const response = await firstValueFrom(
        this.userClient.send<NatsResponse<any>, { [key: string]: string | number | boolean }>('hotel-chains.findAll', filters)
      );

      // Response format: { success: true, data: { data: [...], total, page, limit, totalPages } }
      const chainsData = response?.data?.data || [];

      // Enrich with hotel count and basic stats
      const enrichedChains = await Promise.all(
        chainsData.map(async (chain: HotelChain) => {
          try {
            const hotels = await this.getChainHotels(chain.id);
            return {
              ...chain,
              hotelCount: hotels?.length || 0,
              countries: [...new Set(hotels?.map((h: HotelDto) => h.country))],
              cities: [...new Set(hotels?.map((h: HotelDto) => h.city))]
            };
          } catch (error) {
            this.logger.warn(`Failed to enrich chain ${chain.id}:`, error);
            return chain;
          }
        })
      );

      // Return with pagination metadata
      return {
        data: enrichedChains,
        total: response?.data?.total || 0,
        page: response?.data?.page || 1,
        limit: response?.data?.limit || 20,
        totalPages: response?.data?.totalPages || 0
      };
    } catch (error) {
      this.logger.error('Failed to fetch hotel chains:', error);
      throw error;
    }
  }

  async findOne(id: string) {
    try {
      this.logger.log(`Fetching hotel chain with ID: ${id}`);
      
      const chain = await firstValueFrom(
        this.userClient.send<NatsResponse<HotelChain>, { id: string }>('hotel-chains.findOne', { id })
      );

      if (!chain?.data) {
        throw new Error(`Hotel chain with ID ${id} not found`);
      }

      // Get chain hotels and analytics
      const [hotels, analytics, standards] = await Promise.allSettled([
        this.getChainHotels(id),
        this.getChainAnalytics(id),
        this.getBrandStandards(id)
      ]);

      return {
        ...chain.data,
        hotels: hotels.status === 'fulfilled' ? hotels.value : [],
        hotelCount: hotels.status === 'fulfilled' ? hotels.value?.length || 0 : 0,
        analytics: analytics.status === 'fulfilled' ? analytics.value : null,
        brandStandards: standards.status === 'fulfilled' ? standards.value : null
      };
    } catch (error) {
      this.logger.error(`Failed to fetch hotel chain ${id}:`, error);
      throw error;
    }
  }

  async create(createHotelChainDto: any) {
    try {
      this.logger.log('Creating new hotel chain:', createHotelChainDto);

      // Validate tenant if provided
      if (createHotelChainDto.tenantId) {
        const tenant = await firstValueFrom(
          this.userClient.send<NatsResponse<Tenant>, { id: string }>('tenants.findById', { id: createHotelChainDto.tenantId })
        );

        if (!tenant?.data) {
          throw new Error(`Tenant with ID ${createHotelChainDto.tenantId} not found`);
        }
      }

      const chain = await firstValueFrom(
        this.userClient.send<NatsResponse<HotelChain>, any>('hotel-chains.create', createHotelChainDto)
      );

      // Initialize default brand standards
      if (chain?.data?.id) {
        await this.initializeDefaultBrandStandards(chain.data.id);
      }

      this.logger.log(`Hotel chain created successfully with ID: ${chain?.data?.id}`);
      return chain?.data || null;
    } catch (error) {
      this.logger.error('Failed to create hotel chain:', error);
      throw error;
    }
  }

  async update(id: string, updateHotelChainDto: any) {
    try {
      this.logger.log(`Updating hotel chain ${id}:`, updateHotelChainDto);

      const payload: UpdateHotelChainNatsRequest = { id, updateDto: updateHotelChainDto };

      const chain = await firstValueFrom(
        this.userClient.send<UpdateHotelChainNatsResponse, UpdateHotelChainNatsRequest>('hotel-chains.update', payload)
      );

      this.logger.log(`Hotel chain ${id} updated successfully`);
      return chain?.data || null;
    } catch (error) {
      this.logger.error(`Failed to update hotel chain ${id}:`, error);
      throw error;
    }
  }

  async remove(id: string) {
    try {
      this.logger.log(`Deleting hotel chain ${id}`);

      // Check if chain has hotels
      const hotels = await this.getChainHotels(id);
      if (hotels && hotels.length > 0) {
        throw new Error('Cannot delete hotel chain that has hotels. Remove hotels first.');
      }

      const result = await firstValueFrom(
        this.userClient.send<NatsResponse<{ success: boolean; message: string }>, { id: string }>('hotel-chains.remove', { id })
      );

      this.logger.log(`Hotel chain ${id} deleted successfully`);
      return result?.data || null;
    } catch (error) {
      this.logger.error(`Failed to delete hotel chain ${id}:`, error);
      throw error;
    }
  }

  async getChainHotels(chainId: string, filters: { city?: string; country?: string; status?: string } = {}): Promise<HotelWithStatsDto[]> {
    try {
      this.logger.log(`Fetching hotels for chain ${chainId} with filters:`, filters);

      const request: FindHotelsByChainRequestDto = {
        chainId,
        city: filters.city,
        country: filters.country,
        status: filters.status
      };

      const response = await firstValueFrom(
        this.inventoryClient.send<FindHotelsByChainNatsResponse, FindHotelsByChainRequestDto>('hotels.findByChain', request)
      );

      return handleNatsResponse<HotelWithStatsDto[]>(response, 'Failed to fetch hotels for chain');
    } catch (error) {
      this.logger.error(`Failed to fetch hotels for chain ${chainId}:`, error);
      throw error;
    }
  }

  async addHotelToChain(chainId: string, createHotelDto: CreateHotelDto) {
    try {
      this.logger.log(`Adding hotel to chain ${chainId}:`, createHotelDto);

      // Verify chain exists
      const chain = await this.findOne(chainId);

      // Create hotel with chain reference
      const hotelData: CreateHotelDto = {
        ...createHotelDto,
        chainId
      };

      const hotel = await firstValueFrom(
        this.inventoryClient.send<NatsResponse<HotelDto>, CreateHotelDto>('hotels.create', hotelData)
      );

      if (!hotel?.data?.id) {
        throw new Error('Failed to create hotel');
      }

      // Create corresponding tenant in user-service with chain as parent
      try {
        const tenantPayload = {
          name: hotel.data.name,
          type: 'INDIVIDUAL_HOTEL',
          contactEmail: createHotelDto.email || '',
          contactPhone: createHotelDto.phone || '',
          address: hotel.data.address,
          city: hotel.data.city,
          country: hotel.data.country,
          subscriptionPlan: 'BASIC',
          status: 'ACTIVE',
          parentId: chainId, // Set chain as parent
        };

        const tenant = await firstValueFrom(
          this.userClient.send<NatsResponse<Tenant>, any>('tenants.create', tenantPayload)
        );

        if (tenant?.data?.id) {
          // Update hotel with tenant ID
          await firstValueFrom(
            this.inventoryClient.send<NatsResponse<HotelDto>, { id: string; tenantId: string }>('hotels.update', {
              id: hotel.data.id,
              tenantId: tenant.data.id
            })
          );

          this.logger.log(`Tenant ${tenant.data.id} created and linked to hotel ${hotel.data.id}`);
        }
      } catch (tenantError) {
        this.logger.warn(`Failed to create tenant for hotel ${hotel.data.id}:`, tenantError);
        // Continue anyway - hotel was created, just tenant creation failed
      }

      // Apply chain brand standards to new hotel
      if (hotel?.data?.id) {
        await this.applyBrandStandardsToHotel(chainId, hotel.data.id);
      }

      // Update chain statistics
      await this.updateChainStatistics(chainId);

      this.logger.log(`Hotel ${hotel?.data?.id} added to chain ${chainId} successfully`);
      return hotel?.data || null;
    } catch (error) {
      this.logger.error(`Failed to add hotel to chain ${chainId}:`, error);
      throw error;
    }
  }

  async removeHotelFromChain(chainId: string, hotelId: string) {
    try {
      this.logger.log(`Removing hotel ${hotelId} from chain ${chainId}`);

      // Update hotel to remove chain reference
      const hotel = await firstValueFrom(
        this.inventoryClient.send<NatsResponse<HotelDto>, { id: string; chainId: null }>('hotels.update', {
          id: hotelId,
          chainId: null
        })
      );

      // Update chain statistics
      await this.updateChainStatistics(chainId);

      this.logger.log(`Hotel ${hotelId} removed from chain ${chainId} successfully`);
      return hotel?.data || null;
    } catch (error) {
      this.logger.error(`Failed to remove hotel ${hotelId} from chain ${chainId}:`, error);
      throw error;
    }
  }

  async getChainAnalytics(chainId: string, period: string = 'monthly') {
    try {
      this.logger.log(`Fetching analytics for hotel chain ${chainId}, period: ${period}`);

      // Get all hotels in chain
      const hotels = await this.getChainHotels(chainId);
      const hotelIds = hotels.map((hotel: any) => hotel.id);

      if (hotelIds.length === 0) {
        return {
          totalHotels: 0,
          totalRooms: 0,
          averageOccupancy: 0,
          totalRevenue: 0,
          period
        };
      }

      // Get aggregated analytics from all hotels
      const [occupancyData, revenueData, customerData] = await Promise.allSettled([
        firstValueFrom(
          this.inventoryClient.send<NatsResponse<OccupancyData>, { hotelIds: string[]; period: string }>('hotels.analytics.occupancy.aggregate', { hotelIds, period })
        ),
        firstValueFrom(
          this.inventoryClient.send<NatsResponse<RevenueData>, { hotelIds: string[]; period: string }>('hotels.analytics.revenue.aggregate', { hotelIds, period })
        ),
        firstValueFrom(
          this.crmClient.send<NatsResponse<CustomerData>, { hotelIds: string[]; period: string }>('hotels.analytics.customers.aggregate', { hotelIds, period })
        )
      ]);

      return {
        totalHotels: hotels.length,
        totalRooms: hotels.reduce((sum: number, hotel: any) => sum + (hotel.roomCount || 0), 0),
        occupancy: occupancyData.status === 'fulfilled' ? occupancyData.value?.data : null,
        revenue: revenueData.status === 'fulfilled' ? revenueData.value?.data : null,
        customers: customerData.status === 'fulfilled' ? customerData.value?.data : null,
        period
      };
    } catch (error) {
      this.logger.error(`Failed to fetch analytics for hotel chain ${chainId}:`, error);
      throw error;
    }
  }

  async getChainPerformance(chainId: string, metric: string = 'occupancy') {
    try {
      this.logger.log(`Fetching performance data for chain ${chainId}, metric: ${metric}`);

      const hotels = await this.getChainHotels(chainId);
      
      if (!hotels || hotels.length === 0) {
        return { hotels: [], chainAverage: 0, metric };
      }

      // Get performance data for each hotel
      const hotelPerformance = await Promise.allSettled(
        hotels.map(async (hotel: any) => {
          try {
            const performance = await firstValueFrom(
              this.inventoryClient.send<NatsResponse<{ value: number }>, { hotelId: string; metric: string }>('hotels.performance', { hotelId: hotel.id, metric })
            );
            return {
              hotelId: hotel.id,
              hotelName: hotel.name,
              city: hotel.city,
              country: hotel.country,
              value: performance?.data?.value || 0,
              rank: 0 // Will be calculated after sorting
            };
          } catch (error) {
            this.logger.warn(`Failed to get performance for hotel ${hotel.id}:`, error);
            return {
              hotelId: hotel.id,
              hotelName: hotel.name,
              city: hotel.city,
              country: hotel.country,
              value: 0,
              rank: 0
            };
          }
        })
      );

      const performanceData = hotelPerformance
        .filter(result => result.status === 'fulfilled')
        .map(result => result.value)
        .sort((a: any, b: any) => b.value - a.value)
        .map((hotel: any, index: number) => ({
          ...hotel,
          rank: index + 1
        }));

      const chainAverage = performanceData.length > 0 
        ? performanceData.reduce((sum: number, hotel: any) => sum + hotel.value, 0) / performanceData.length
        : 0;

      return {
        hotels: performanceData,
        chainAverage,
        metric,
        totalHotels: performanceData.length
      };
    } catch (error) {
      this.logger.error(`Failed to fetch performance for chain ${chainId}:`, error);
      throw error;
    }
  }

  async setBrandStandards(chainId: string, standards: any) {
    try {
      this.logger.log(`Setting brand standards for chain ${chainId}:`, standards);

      const updatedStandards = await firstValueFrom(
        this.userClient.send<NatsResponse<BrandStandards>, { chainId: string; standards: any }>('hotel-chains.setBrandStandards', { chainId, standards })
      );

      // Apply standards to all hotels in chain
      await this.applyBrandStandardsToAllHotels(chainId, standards);

      this.logger.log(`Brand standards updated for chain ${chainId}`);
      return updatedStandards?.data || null;
    } catch (error) {
      this.logger.error(`Failed to set brand standards for chain ${chainId}:`, error);
      throw error;
    }
  }

  async getBrandStandards(chainId: string) {
    try {
      this.logger.log(`Fetching brand standards for chain ${chainId}`);

      const standards = await firstValueFrom(
        this.userClient.send<NatsResponse<BrandStandards>, { chainId: string }>('hotel-chains.getBrandStandards', { chainId })
      );

      return standards?.data || null;
    } catch (error) {
      this.logger.error(`Failed to fetch brand standards for chain ${chainId}:`, error);
      throw error;
    }
  }

  async syncLoyaltyPrograms(chainId: string) {
    try {
      this.logger.log(`Syncing loyalty programs for chain ${chainId}`);

      // Get chain information to determine tenant
      const chain = await firstValueFrom(
        this.userClient.send<NatsResponse<HotelChain>, { id: string }>('hotel-chains.findOne', { id: chainId })
      );

      if (!chain?.data || !chain.data.tenantId) {
        throw new Error(`Chain ${chainId} or tenant not found`);
      }

      const hotels = await this.getChainHotels(chainId);
      const hotelIds = hotels.map((hotel: any) => hotel.id);

      if (hotelIds.length === 0) {
        this.logger.warn(`No hotels found for chain ${chainId}, nothing to sync`);
        return { syncedPrograms: 0, affectedHotels: 0 };
      }

      // Get all loyalty programs for the tenant
      const loyaltyPrograms = await firstValueFrom(
        this.crmClient.send<NatsResponse<LoyaltyProgram[]>, { tenantId: string }>('crm.loyalty_program.findAll', { 
          tenantId: chain.data.tenantId 
        })
      );

      if (!loyaltyPrograms?.data || loyaltyPrograms.data.length === 0) {
        this.logger.warn(`No loyalty programs found for tenant ${chain.data?.tenantId}`);
        return { syncedPrograms: 0, affectedHotels: hotelIds.length };
      }

      // Update brand standards for all hotels with current loyalty program information
      const loyaltyStandards = await this.getDefaultLoyaltyProgramStandards(chainId);
      const updatedStandards = {
        loyaltyProgram: loyaltyStandards
      };

      // Apply updated loyalty standards to all hotels
      const syncResults = await Promise.allSettled(
        hotelIds.map(async (hotelId: string) => {
          try {
            return await firstValueFrom(
              this.inventoryClient.send<NatsResponse<{ success: boolean }>, { hotelId: string; standards: any }>('hotels.standards.apply', { 
                hotelId, 
                standards: updatedStandards 
              })
            );
          } catch (error) {
            this.logger.warn(`Failed to sync loyalty standards to hotel ${hotelId}: ${error.message}`);
            throw error;
          }
        })
      );

      const successCount = syncResults.filter(result => result.status === 'fulfilled').length;
      const failedCount = syncResults.filter(result => result.status === 'rejected').length;

      // Also trigger CRM service to update any cached loyalty data
      try {
        await firstValueFrom(
          this.crmClient.send<NatsResponse<LoyaltySyncResult>, { chainId: string; tenantId: string; hotelIds: string[]; programIds: string[] }>('loyalty.sync.chain', { 
            chainId, 
            tenantId: chain.data.tenantId,
            hotelIds,
            programIds: loyaltyPrograms.data?.map((program: any) => program.id) || []
          })
        );
      } catch (error) {
        this.logger.warn(`CRM loyalty sync warning: ${error.message}`);
      }

      const result = {
        syncedPrograms: loyaltyPrograms.data?.length || 0,
        affectedHotels: successCount,
        failedHotels: failedCount,
        totalHotels: hotelIds.length,
        chainId,
        tenantId: chain.data.tenantId
      };

      this.logger.log(`Loyalty programs synced for chain ${chainId}:`, result);
      return result;
    } catch (error) {
      this.logger.error(`Failed to sync loyalty programs for chain ${chainId}:`, error);
      throw error;
    }
  }

  private async initializeDefaultBrandStandards(chainId: string) {
    const defaultStandards = {
      serviceStandards: {
        checkInTime: '15:00',
        checkOutTime: '11:00',
        responseTime: 24, // hours
        cleaningStandards: 'high',
        amenities: ['wifi', 'parking', 'breakfast']
      },
      qualityStandards: {
        roomInspectionFrequency: 'weekly',
        maintenanceResponseTime: 4, // hours
        customerServiceTraining: 'monthly'
      },
      loyaltyProgram: await this.getDefaultLoyaltyProgramStandards(chainId)
    };

    try {
      await this.setBrandStandards(chainId, defaultStandards);
    } catch (error) {
      this.logger.warn(`Failed to initialize default brand standards for chain ${chainId}:`, error);
    }
  }

  private async getDefaultLoyaltyProgramStandards(chainId: string) {
    try {
      this.logger.log(`Fetching default loyalty program standards for chain ${chainId}`);
      
      // Get chain information to determine tenant
      const chain = await firstValueFrom(
        this.userClient.send<NatsResponse<HotelChain>, { id: string }>('hotel-chains.findOne', { id: chainId })
      );

      if (!chain?.data || !chain.data.tenantId) {
        this.logger.warn(`Chain ${chainId} or tenant not found, using fallback loyalty standards`);
        return this.getFallbackLoyaltyStandards();
      }

      // Get tenant's default loyalty programs from CRM service
      const loyaltyPrograms = await firstValueFrom(
        this.crmClient.send<NatsResponse<LoyaltyProgram[]>, { tenantId: string; page: number; limit: number }>('crm.loyalty_program.findAll', { 
          tenantId: chain.data.tenantId, 
          page: 1, 
          limit: 1 
        })
      );

      if (loyaltyPrograms?.data && loyaltyPrograms.data.length > 0) {
        const defaultProgram = loyaltyPrograms.data[0];
        
        // Get loyalty tiers for the default program
        const loyaltyTiers = await firstValueFrom(
          this.crmClient.send<NatsResponse<LoyaltyTier[]>, { tenantId: string }>('crm.loyalty_tier.findAll', { 
            tenantId: chain.data.tenantId 
          })
        );

        const tierNames = loyaltyTiers?.data && loyaltyTiers.data.length > 0 
          ? loyaltyTiers.data.map((tier: any) => tier.name.toLowerCase()).sort()
          : ['bronze', 'silver', 'gold', 'platinum'];

        // Extract earning rules for points per dollar calculation
        const earningRules = defaultProgram.earningRules || {};
        const pointsPerDollar = earningRules.pointsPerDollar || earningRules.basePointsPerDollar || 1;

        return {
          programId: defaultProgram.id,
          programName: defaultProgram.name,
          pointsPerDollar: pointsPerDollar,
          tierBenefits: tierNames,
          crossChainRedemption: true,
          pointsValidityPeriod: defaultProgram.pointsValidityPeriod || 12
        };
      }

      this.logger.warn(`No loyalty programs found for tenant ${chain.data.tenantId}, using fallback standards`);
      return this.getFallbackLoyaltyStandards();
      
    } catch (error) {
      this.logger.error(`Failed to fetch loyalty program standards for chain ${chainId}: ${error.message}`, error.stack);
      return this.getFallbackLoyaltyStandards();
    }
  }

  private getFallbackLoyaltyStandards() {
    return {
      programId: null,
      programName: 'Default Loyalty Program',
      pointsPerDollar: 1,
      tierBenefits: ['bronze', 'silver', 'gold', 'platinum'],
      crossChainRedemption: true,
      pointsValidityPeriod: 12
    };
  }

  async fixOrphanedHotels() {
    try {
      this.logger.log('Starting to fix orphaned hotels without tenant records');

      // Get all chains
      const chainsResponse = await firstValueFrom(
        this.userClient.send<NatsResponse<any>, { limit: 100; page: 1 }>('hotel-chains.findAll', { limit: 100, page: 1 })
      );

      const chains = chainsResponse?.data?.data || [];

      if (chains.length === 0) {
        this.logger.log('No hotel chains found');
        return { fixed: 0, failed: 0, total: 0 };
      }

      let fixed = 0;
      let failed = 0;
      const orphanedHotels: HotelDto[] = [];

      // Get all hotels from all chains and find orphaned ones
      for (const chain of chains) {
        try {
          const hotelsResponse = await firstValueFrom(
            this.inventoryClient.send<NatsResponse<HotelDto[]>, { chainId: string }>('hotels.findByChain', { chainId: chain.id })
          );

          const chainHotels = hotelsResponse?.data || [];
          const orphans = chainHotels.filter((h: HotelDto) => !h.tenantId);
          orphanedHotels.push(...orphans);
        } catch (error) {
          this.logger.warn(`Failed to get hotels for chain ${chain.id}:`, error);
        }
      }

      if (orphanedHotels.length === 0) {
        this.logger.log('No orphaned hotels found');
        return { fixed: 0, failed: 0, total: 0 };
      }

      this.logger.log(`Found ${orphanedHotels.length} orphaned hotels, creating tenant records...`);

      for (const hotel of orphanedHotels) {
        try {
          // Create tenant for this orphaned hotel
          const tenantPayload = {
            name: hotel.name,
            type: 'INDIVIDUAL_HOTEL',
            contactEmail: hotel.email || '',
            contactPhone: hotel.phone || '',
            address: hotel.address,
            city: hotel.city,
            country: hotel.country,
            subscriptionPlan: 'BASIC',
            status: 'ACTIVE',
            parentId: hotel.chainId, // Set chain as parent
          };

          const tenant = await firstValueFrom(
            this.userClient.send<NatsResponse<Tenant>, any>('tenants.create', tenantPayload)
          );

          if (tenant?.data?.id) {
            // Update hotel with tenant ID
            await firstValueFrom(
              this.inventoryClient.send<NatsResponse<HotelDto>, { id: string; tenantId: string }>('hotels.update', {
                id: hotel.id,
                tenantId: tenant.data.id
              })
            );

            this.logger.log(`Fixed orphaned hotel ${hotel.id} (${hotel.name}) by creating tenant ${tenant.data.id}`);
            fixed++;
          }
        } catch (error) {
          this.logger.error(`Failed to fix orphaned hotel ${hotel.id} (${hotel.name}):`, error);
          failed++;
        }
      }

      const result = { fixed, failed, total: orphanedHotels.length };
      this.logger.log(`Orphaned hotel cleanup completed:`, result);
      return result;
    } catch (error) {
      this.logger.error('Failed to fix orphaned hotels:', error);
      throw error;
    }
  }

  private async applyBrandStandardsToHotel(chainId: string, hotelId: string) {
    try {
      const standards = await this.getBrandStandards(chainId);
      
      if (standards) {
        await firstValueFrom(
          this.inventoryClient.send<NatsResponse<{ success: boolean }>, { hotelId: string; standards: any }>('hotels.standards.apply', { hotelId, standards })
        );
      }
    } catch (error) {
      this.logger.warn(`Failed to apply brand standards to hotel ${hotelId}:`, error);
    }
  }

  private async applyBrandStandardsToAllHotels(chainId: string, standards: any) {
    try {
      const hotels = await this.getChainHotels(chainId);

      await Promise.allSettled(
        hotels.map((hotel: any) =>
          firstValueFrom(
            this.inventoryClient.send<NatsResponse<{ success: boolean }>, { hotelId: string; standards: any }>('hotels.standards.apply', { hotelId: hotel.id, standards })
          )
        )
      );
    } catch (error) {
      this.logger.warn(`Failed to apply brand standards to all hotels in chain ${chainId}:`, error);
    }
  }

  private async updateChainStatistics(chainId: string) {
    try {
      this.logger.log(`Updating statistics for chain ${chainId}`);

      // Get all hotels in chain
      const hotels = await this.getChainHotels(chainId);

      // Calculate statistics
      const totalProperties = hotels.length;
      const totalRooms = hotels.reduce((sum, hotel) => sum + (hotel.roomCount || 0), 0);

      // Update chain with new statistics
      const updatePayload: UpdateHotelChainNatsRequest = {
        id: chainId,
        updateDto: {
          totalProperties,
          totalRooms
        }
      };
      this.logger.log(`Sending statistics update: ${JSON.stringify(updatePayload)}`);

      await firstValueFrom(
        this.userClient.send<UpdateHotelChainNatsResponse, UpdateHotelChainNatsRequest>('hotel-chains.update', updatePayload)
      );

      this.logger.log(`Chain ${chainId} statistics updated: ${totalProperties} properties, ${totalRooms} rooms`);
    } catch (error) {
      this.logger.warn(`Failed to update chain ${chainId} statistics:`, error);
    }
  }
}
