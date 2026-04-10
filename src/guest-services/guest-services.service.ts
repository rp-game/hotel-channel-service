import { Injectable, Logger, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom, Observable } from 'rxjs';
import { fromZonedTime } from 'date-fns-tz';
import { BOOKING_SERVICE, CRM_SERVICE, SERVICES } from '../config/services';
import { natsMessageError, natsMessageSuccess, NatsResponse } from '../common/utils/nats-response.util';
import {
  GetServiceBookingStatsNatsRequest,
  GetServiceBookingStatsNatsResponse,
  CreateServiceBookingDto,
  FindAllServiceBookingsNatsRequest,
  FindAllServiceBookingsNatsResponse,
  ServiceBookingNatsResponse,
} from '@hotel/contracts/crm';
import {
  // Amenity Request NATS contracts
  FindAllAmenityRequestsNatsRequest,
  CreateAmenityRequestDto,
  UpdateAmenityRequestDto,
  UpdateAmenityRequestNatsRequest,
  AssignAmenityRequestNatsRequest,
  CompleteAmenityRequestNatsRequest,
  CancelAmenityRequestNatsRequest,
  AssessFeasibilityNatsRequest,
  PerformQualityCheckNatsRequest,
  RequestGuestApprovalNatsRequest,
  CoordinateDepartmentsNatsRequest,
  AmenityRequestStatsNatsResponse,
} from '@hotel/contracts';
import {
  FindAllServicesData,
  FindAllServicesNatsRequest,
  BookingServiceStatsData,
  BookingServiceNatsResponse,
} from '@hotel/contracts/booking/nats';

// Service query DTOs
interface FindServicesDto {
  tenantId?: string;
  hotelId?: string;
  category?: string;
  isActive?: boolean;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
}

interface FindServiceBookingsDto {
  tenantId?: string;
  hotelId?: string;
  serviceId?: string;
  status?: string;
  customerId?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
}

interface CreateServiceDto {
  tenantId?: string;
  hotelId?: string;
  serviceName?: string;
  name?: string;
  serviceType?: string;
  category?: string;
  description?: string;
  basePrice?: number;
  price?: number;
  isActive?: boolean;
  availableHours?: string;
  maxDuration?: number;
  requiresReservation?: boolean;
  operatingHours?: any;
  currency?: string;
  durationMinutes?: number;
  maxCapacity?: number;
  requiresBooking?: boolean;
  advanceBookingHours?: number;
  location?: string;
}

interface UpdateServiceDto {
  serviceName?: string;
  serviceType?: string;
  category?: string;
  description?: string;
  basePrice?: number;
  isActive?: boolean;
  availableHours?: string;
  maxDuration?: number;
  requiresReservation?: boolean;
}

interface UpdateServiceBookingDto {
  serviceId?: string;
  requestedDate?: string;
  requestedTime?: string;
  duration?: number;
  specialRequests?: string;
  estimatedCost?: number;
  status?: string;
  actualCost?: number;
  completedAt?: string;
}

// Response interfaces matching booking service
export interface AmenityRequestResponse {
  id: string;
  tenantId: string;
  hotelId: string;
  roomId?: string;
  guestId?: string;
  guestName?: string;
  roomNumber?: string;
  bookingId?: string;
  amenityType: string;
  description: string;
  status: 'PENDING' | 'ASSIGNED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  requestedTime?: string;
  specialInstructions?: string;
  estimatedCost?: number;
  actualCost?: number;
  assignedTo?: string;
  assignedStaff?: {
    id: string;
    name: string;
    department: string;
  };
  createdAt: Date | string;
  updatedAt: Date | string;
  completedAt?: string;
}

export interface PaginatedAmenityResponse {
  data: AmenityRequestResponse[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ServiceResponse {
  id: string;
  tenantId: string;
  hotelId: string;
  serviceName: string;
  description?: string;
  serviceType?: string;
  category?: string;
  basePrice: number;
  price?: number;
  duration?: number;
  maxCapacity?: number;
  availableSlots?: string[];
  requiredEquipment?: string[];
  isActive: boolean;
  operatingHours?: string;
  createdAt: Date | string;
  updatedAt: Date | string;
}

// REMOVED: ServiceBookingNatsResponse local interface - now using ServiceBookingNatsResponse from contracts

// Specific response types for different services
export interface AmenityRequest {
  id: string;
  tenantId: string;
  hotelId: string;
  roomId: string;
  guestId: string;
  guestName?: string;
  roomNumber?: string;
  amenityType: string;
  description: string;
  status: 'PENDING' | 'ASSIGNED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  requestedTime?: string;
  specialInstructions?: string;
  estimatedCost?: number;
  actualCost?: number;
  assignedTo?: string;
  assignedStaff?: {
    id: string;
    name: string;
    department: string;
  };
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export interface Service {
  id: string;
  tenantId: string;
  hotelId: string;
  serviceName: string;
  serviceType?: string;
  price?: number;
  basePrice?: number;
  category?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ServiceWithMappedFields {
  id: string;
  tenantId: string;
  hotelId: string;
  serviceName: string;
  serviceType?: string;
  category?: string;
  basePrice?: number;
  price?: number;
  isActive: boolean;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface ServiceBooking {
  id: string;
  tenantId: string;
  hotelId: string;
  serviceId: string;
  customerId: string;
  serviceDate: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface Hotel {
  id: string;
  tenantId: string;
  name: string;
  timezone?: string;
}

export interface Tenant {
  id: string;
  name: string;
  defaultTimezone?: string;
}

export interface CustomerPreference {
  id: string;
  customerId: string;
  tenantId: string;
  hotelId: string;
  preferenceType: string;
  preferenceValue: string;
  preferenceDescription?: string;
  priority?: number;
}

@Injectable()
export class GuestServicesService {
  private readonly logger = new Logger(GuestServicesService.name);

  constructor(
    @Inject(BOOKING_SERVICE) private readonly bookingClient: ClientProxy,
    @Inject(CRM_SERVICE) private readonly crmClient: ClientProxy,
    @Inject(SERVICES.USER.NAME) private readonly userClient: ClientProxy,
    @Inject(SERVICES.HOUSEKEEPING.NAME) private readonly housekeepingClient: ClientProxy,
  ) {}

  // Amenity Requests methods - delegate to booking service
  getAmenityRequests(query: FindAllAmenityRequestsNatsRequest): Observable<NatsResponse<PaginatedAmenityResponse>> {
    this.logger.log(`Fetching amenity requests with query: ${JSON.stringify(query)}`);
    // Map controller DTO to NATS contract
    const mappedQuery: FindAllAmenityRequestsNatsRequest = {
      tenantId: query.tenantId,
      hotelId: query.hotelId,
      status: query.status as any,
      priority: query.priority as any,
      amenityType: query.amenityType,
      requestCategory: query.requestCategory as any,
      startDate: query.startDate,
      endDate: query.endDate,
      page: query.page,
      limit: query.limit,
      sortBy: query.sortBy,
      sortOrder: query.sortOrder as 'ASC' | 'DESC',
    };
    return this.bookingClient.send<NatsResponse<PaginatedAmenityResponse>, FindAllAmenityRequestsNatsRequest>(
      'amenity_requests.find_all',
      mappedQuery,
    );
  }

  getAmenityRequestById(
    id: string,
    tenantId: string,
    hotelId: string,
  ): Observable<NatsResponse<AmenityRequestResponse>> {
    this.logger.log(`Fetching amenity request ${id} for tenant ${tenantId}`);
    return this.bookingClient.send<
      NatsResponse<AmenityRequestResponse>,
      { id: string; tenantId: string; hotelId: string }
    >('amenity_requests.find_one', { id, tenantId, hotelId });
  }

  createAmenityRequest(createDto: CreateAmenityRequestDto): Observable<NatsResponse<AmenityRequestResponse>> {
    this.logger.log(`Creating amenity request for tenant ${createDto.tenantId}`);
    return this.bookingClient.send<NatsResponse<AmenityRequestResponse>, CreateAmenityRequestDto>(
      'amenity_requests.create',
      createDto,
    );
  }

  updateAmenityRequest(
    id: string,
    tenantId: string,
    hotelId: string,
    updateDto: UpdateAmenityRequestDto,
  ): Observable<NatsResponse<AmenityRequestResponse>> {
    this.logger.log(`Updating amenity request ${id} for tenant ${tenantId}`);
    return this.bookingClient.send<
      NatsResponse<AmenityRequestResponse>,
      UpdateAmenityRequestNatsRequest
    >('amenity_requests.update', { id, tenantId, hotelId, updateDto });
  }

  deleteAmenityRequest(
    id: string,
    tenantId: string,
    hotelId: string,
  ): Observable<NatsResponse<{ success: boolean; message: string }>> {
    this.logger.log(`Deleting amenity request ${id} for tenant ${tenantId}`);
    return this.bookingClient.send<
      NatsResponse<{ success: boolean; message: string }>,
      { id: string; tenantId: string; hotelId: string }
    >('amenity_requests.delete', { id, tenantId, hotelId });
  }

  getAmenityRequestStats(tenantId: string, hotelId: string): Observable<NatsResponse<AmenityRequestStatsNatsResponse>> {
    this.logger.log(`Getting amenity request stats for tenant ${tenantId}, hotel ${hotelId}`);
    return this.bookingClient.send<NatsResponse<AmenityRequestStatsNatsResponse>, { tenantId: string; hotelId: string }>(
      'amenity_requests.stats',
      { tenantId, hotelId },
    );
  }

  assignAmenityRequest(
    id: string,
    tenantId: string,
    hotelId: string,
    assignDto: Omit<AssignAmenityRequestNatsRequest, 'id' | 'tenantId' | 'hotelId'>,
  ): Observable<NatsResponse<AmenityRequestResponse>> {
    this.logger.log(`Assigning amenity request ${id} to ${assignDto.assignedTo}`);
    return this.bookingClient.send<
      NatsResponse<AmenityRequestResponse>,
      AssignAmenityRequestNatsRequest
    >('amenity_requests.assign', { id, tenantId, hotelId, ...assignDto });
  }

  async startAmenityRequest(id: string, tenantId: string, hotelId: string) {
    try {
      this.logger.log(`Starting amenity request ${id}`);
      return await firstValueFrom(
        this.bookingClient.send<
          NatsResponse<AmenityRequestResponse>,
          { id: string; tenantId: string; hotelId: string }
        >('amenity_requests.start', { id, tenantId, hotelId }),
      );
    } catch (error) {
      this.logger.error(`Failed to start amenity request ${id}: ${(error as Error).message}`, (error as Error).stack);
      throw error;
    }
  }

  async completeAmenityRequest(id: string, tenantId: string, hotelId: string, completeDto: Omit<CompleteAmenityRequestNatsRequest, 'id' | 'tenantId' | 'hotelId'>) {
    try {
      this.logger.log(`Completing amenity request ${id}`);
      return await firstValueFrom(
        this.bookingClient.send<
          NatsResponse<AmenityRequestResponse>,
          CompleteAmenityRequestNatsRequest
        >('amenity_requests.complete', { id, tenantId, hotelId, ...completeDto }),
      );
    } catch (error) {
      this.logger.error(
        `Failed to complete amenity request ${id}: ${(error as Error).message}`,
        (error as Error).stack,
      );
      throw error;
    }
  }

  async cancelAmenityRequest(id: string, tenantId: string, hotelId: string, cancelDto: Omit<CancelAmenityRequestNatsRequest, 'id' | 'tenantId' | 'hotelId'>) {
    try {
      this.logger.log(`Cancelling amenity request ${id}`);
      return await firstValueFrom(
        this.bookingClient.send<
          NatsResponse<AmenityRequestResponse>,
          CancelAmenityRequestNatsRequest
        >('amenity_requests.cancel', { id, tenantId, hotelId, ...cancelDto }),
      );
    } catch (error) {
      this.logger.error(`Failed to cancel amenity request ${id}: ${(error as Error).message}`, (error as Error).stack);
      throw error;
    }
  }

  // TH4.2 Special Request Processing methods
  async getSpecialRequestCategories(tenantId: string, hotelId?: string) {
    try {
      this.logger.log(`Getting special request categories for tenant: ${tenantId}${hotelId ? `, hotel: ${hotelId}` : ''}`);
      return await firstValueFrom(
        this.bookingClient.send<NatsResponse<object>, object>('amenity_requests.special_categories', {
          tenantId,
          hotelId,
        }),
      );
    } catch (error) {
      this.logger.error(
        `Failed to get special request categories: ${(error as Error).message}`,
        (error as Error).stack,
      );
      throw error;
    }
  }

  async assessRequestFeasibility(
    id: string,
    tenantId: string,
    hotelId: string,
    assessmentDto: Omit<AssessFeasibilityNatsRequest, 'id' | 'tenantId' | 'hotelId'>,
  ) {
    try {
      this.logger.log(`Assessing feasibility for amenity request ${id}`);
      return await firstValueFrom(
        this.bookingClient.send<
          NatsResponse<AmenityRequestResponse>,
          AssessFeasibilityNatsRequest
        >('amenity_requests.assess_feasibility', {
          id,
          tenantId,
          hotelId,
          ...assessmentDto,
        }),
      );
    } catch (error) {
      this.logger.error(
        `Failed to assess feasibility for request ${id}: ${(error as Error).message}`,
        (error as Error).stack,
      );
      throw error;
    }
  }

  async performQualityCheck(
    id: string,
    tenantId: string,
    hotelId: string,
    qualityCheckDto: Omit<PerformQualityCheckNatsRequest, 'id' | 'tenantId' | 'hotelId'>,
  ) {
    try {
      this.logger.log(`Performing quality check for amenity request ${id}`);
      return await firstValueFrom(
        this.bookingClient.send<
          NatsResponse<AmenityRequestResponse>,
          PerformQualityCheckNatsRequest
        >('amenity_requests.quality_check', {
          id,
          tenantId,
          hotelId,
          ...qualityCheckDto,
        }),
      );
    } catch (error) {
      this.logger.error(
        `Failed to perform quality check for request ${id}: ${(error as Error).message}`,
        (error as Error).stack,
      );
      throw error;
    }
  }

  async requestGuestApproval(
    id: string,
    tenantId: string,
    hotelId: string,
    approvalDto: Omit<RequestGuestApprovalNatsRequest, 'id' | 'tenantId' | 'hotelId'>,
  ) {
    try {
      this.logger.log(`Requesting guest approval for amenity request ${id}`);
      return await firstValueFrom(
        this.bookingClient.send<
          NatsResponse<AmenityRequestResponse>,
          RequestGuestApprovalNatsRequest
        >('amenity_requests.request_guest_approval', {
          id,
          tenantId,
          hotelId,
          ...approvalDto,
        }),
      );
    } catch (error) {
      this.logger.error(
        `Failed to request guest approval for request ${id}: ${(error as Error).message}`,
        (error as Error).stack,
      );
      throw error;
    }
  }

  async coordinateDepartments(
    id: string,
    tenantId: string,
    hotelId: string,
    coordinationDto: Omit<CoordinateDepartmentsNatsRequest, 'id' | 'tenantId' | 'hotelId'>,
  ) {
    try {
      this.logger.log(`Coordinating departments for amenity request ${id}`);
      return await firstValueFrom(
        this.bookingClient.send<
          NatsResponse<AmenityRequestResponse>,
          CoordinateDepartmentsNatsRequest
        >('amenity_requests.coordinate_departments', {
          id,
          tenantId,
          hotelId,
          ...coordinationDto,
        }),
      );
    } catch (error) {
      this.logger.error(
        `Failed to coordinate departments for request ${id}: ${(error as Error).message}`,
        (error as Error).stack,
      );
      throw error;
    }
  }

  async getPreferencesSuggestions(id: string, tenantId: string, hotelId: string, customerId?: string) {
    try {
      this.logger.log(`Getting preferences suggestions for amenity request ${id}`);

      // First, get the amenity request details
      const request = await firstValueFrom(
        this.bookingClient.send<
          NatsResponse<AmenityRequestResponse>,
          { id: string; tenantId: string; hotelId: string }
        >('amenity_requests.find_one', { id, tenantId, hotelId }),
      );

      // Validate request response
      if (!request.data) {
        throw new Error('Amenity request not found');
      }

      // Get customer preferences from CRM service
      const customerPrefs = customerId
        ? await firstValueFrom(
            this.crmClient.send<
              NatsResponse<CustomerPreference[]>,
              { customerId: string; tenantId: string; hotelId: string }
            >('customer_preferences.find_by_customer', {
              customerId,
              tenantId,
              hotelId,
            }),
          )
        : null;

      // Combine request details with preferences (extract .data from NatsResponse)
      const suggestionsData = {
        request: request.data,
        preferences: customerPrefs?.data || null,
        suggestions: this.generatePreferencesSuggestions(request.data, customerPrefs?.data || []),
      };

      return natsMessageSuccess(suggestionsData);
    } catch (error) {
      this.logger.error(
        `Failed to get preferences suggestions for request ${id}: ${(error as Error).message}`,
        (error as Error).stack,
      );
      return natsMessageError(error, 'Failed to get preferences suggestions');
    }
  }


  // ==================== HOUSEKEEPING SLA-AWARE AMENITY METHODS ====================

  /**
   * Get amenity requests assigned to current staff member
   * Calls housekeeping.amenity-requests.findMyAssigned
   */
  findMyAssignedAmenityRequests(
    tenantId: string,
    hotelId: string,
    staffId: string,
    status?: string[],
  ): Observable<NatsResponse<any>> {
    this.logger.log(`Getting my assigned amenity requests for staff ${staffId}, hotel ${hotelId}`);
    return this.housekeepingClient.send<NatsResponse<any>, any>(
      'housekeeping.amenity-requests.findMyAssigned',
      { tenantId, hotelId, staffId, status },
    );
  }

  /**
   * Get supervisor view - all amenity requests with optional SLA/status filters
   * Calls housekeeping.amenity-requests.findSupervisor
   */
  findSupervisorAmenityRequests(
    tenantId: string,
    hotelId: string,
    slaStatus?: string,
    status?: string[],
  ): Observable<NatsResponse<any>> {
    this.logger.log(`Getting supervisor amenity request view for hotel ${hotelId}`);
    return this.housekeepingClient.send<NatsResponse<any>, any>(
      'housekeeping.amenity-requests.findSupervisor',
      { tenantId, hotelId, slaStatus, status },
    );
  }

  /**
   * Update amenity request with SLA awareness (accepts/assigns/completes/reassigns)
   * Calls housekeeping.amenity-requests.update
   */
  updateSLAAwareAmenityRequest(
    id: string,
    tenantId: string,
    hotelId: string,
    updatePayload: any,
  ): Observable<NatsResponse<any>> {
    this.logger.log(`Updating SLA-aware amenity request ${id}`);
    return this.housekeepingClient.send<NatsResponse<any>, any>(
      'housekeeping.amenity-requests.update',
      { id, tenantId, hotelId, ...updatePayload },
    );
  }

  /**
   * Upsert SLA configuration for a hotel
   * Calls housekeeping.amenity-sla-configs.upsert
   */
  upsertAmenitySLAConfig(
    tenantId: string,
    hotelId: string,
    configPayload: any,
  ): Observable<NatsResponse<any>> {
    this.logger.log(`Upserting amenity SLA config for hotel ${hotelId}`);
    return this.housekeepingClient.send<NatsResponse<any>, any>(
      'housekeeping.amenity-sla-configs.upsert',
      { tenantId, hotelId, ...configPayload },
    );
  }

  /**
   * Get SLA configuration for a hotel
   * Calls housekeeping.amenity-sla-configs.findByHotel
   */
  findAmenitySLAConfig(
    tenantId: string,
    hotelId: string,
  ): Observable<NatsResponse<any>> {
    this.logger.log(`Getting amenity SLA config for hotel ${hotelId}`);
    return this.housekeepingClient.send<NatsResponse<any>, any>(
      'housekeeping.amenity-sla-configs.findByHotel',
      { tenantId, hotelId },
    );
  }

  private generatePreferencesSuggestions(
    request: AmenityRequestResponse,
    preferences: CustomerPreference[],
  ): Array<{
    type: string;
    description: string;
    preferenceId: string;
    priority: number;
  }> {
    // Generate intelligent suggestions based on request category and customer preferences
    const suggestions: Array<{
      type: string;
      description: string;
      preferenceId: string;
      priority: number;
    }> = [];

    if (request) {
      const category = request.amenityType || 'GENERAL';
      const relevantPrefs = preferences.filter((pref) => this.isPreferenceRelevant(pref.preferenceType, category));

      for (const pref of relevantPrefs) {
        suggestions.push({
          type: 'AUTO_APPLY',
          description: `Apply customer preference: ${pref.preferenceDescription || pref.preferenceValue}`,
          preferenceId: pref.id,
          priority: pref.priority || 5,
        });
      }
    }

    return suggestions.sort((a, b) => b.priority - a.priority);
  }

  private isPreferenceRelevant(preferenceType: string, amenityType: string): boolean {
    const relevanceMap = {
      ROOM_PREFERENCE: ['ROOM_TYPE', 'FLOOR_PREFERENCE', 'BED_TYPE', 'ROOM_TEMPERATURE'],
      ACCESSIBILITY_NEEDS: ['ACCESSIBILITY_NEEDS'],
      DIETARY_REQUIREMENTS: ['DIETARY_RESTRICTIONS'],
      CELEBRATION_SERVICES: ['SPECIAL_OCCASIONS'],
      BUSINESS_NEEDS: ['COMMUNICATION_METHOD', 'LANGUAGE'],
      AMENITIES: ['AMENITIES', 'PILLOW_TYPE'],
      SERVICES: ['SERVICES'],
    };

    return relevanceMap[amenityType]?.includes(preferenceType) || false;
  }

  // Service Booking methods - delegate to booking service
  async getServices(query: FindAllServicesNatsRequest): Promise<NatsResponse<FindAllServicesData>> {
    try {
      this.logger.log(`Fetching services with query: ${JSON.stringify(query)}`);
      // Map controller DTO to internal DTO
      const mappedQuery: FindServicesDto = {
        tenantId: query.tenantId,
        hotelId: query.hotelId,
        category: query.category,
        isActive: query.available,
        page: query.page,
        limit: query.limit,
      };
      return await firstValueFrom(
        this.bookingClient.send<NatsResponse<FindAllServicesData>, FindServicesDto>('services.find_all', mappedQuery),
      );
    } catch (error) {
      this.logger.error(`Failed to get services: ${(error as Error).message}`, (error as Error).stack);
      return natsMessageError(error, 'Failed to get services');
    }
  }

  async getServiceById(id: string, tenantId: string, hotelId: string) {
    try {
      this.logger.log(`Fetching service ${id} for tenant ${tenantId}`);
      return await firstValueFrom(
        this.bookingClient.send<NatsResponse<ServiceResponse>, { serviceId: string; tenantId: string; hotelId: string }>(
          'services.find_one',
          { serviceId: id, tenantId, hotelId },
        ),
      );
    } catch (error) {
      this.logger.error(`Failed to get service ${id}: ${(error as Error).message}`, (error as Error).stack);
      throw error;
    }
  }

  createService(createDto: CreateServiceDto): Observable<NatsResponse<BookingServiceNatsResponse>> {
    this.logger.log(`Creating service for tenant ${createDto.tenantId}`);
    return this.bookingClient.send<NatsResponse<BookingServiceNatsResponse>, CreateServiceDto>('services.create', createDto);
  }

  async updateService(id: string, tenantId: string, hotelId: string, updateData: UpdateServiceDto) {
    try {
      this.logger.log(`Updating service ${id} for tenant ${tenantId}`);
      return await firstValueFrom(
        this.bookingClient.send<
          NatsResponse<ServiceResponse>,
          { serviceId: string; tenantId: string; hotelId: string; updateData: UpdateServiceDto }
        >('services.update', { serviceId: id, tenantId, hotelId, updateData }),
      );
    } catch (error) {
      this.logger.error(`Failed to update service ${id}: ${(error as Error).message}`, (error as Error).stack);
      throw error;
    }
  }

  async deleteService(id: string, tenantId: string, hotelId: string) {
    try {
      this.logger.log(`Deleting service ${id} for tenant ${tenantId}`);
      return await firstValueFrom(
        this.bookingClient.send<
          NatsResponse<{ success: boolean; message: string }>,
          { serviceId: string; tenantId: string; hotelId: string }
        >('services.remove', { serviceId: id, tenantId, hotelId }),
      );
    } catch (error) {
      this.logger.error(`Failed to delete service ${id}: ${(error as Error).message}`, (error as Error).stack);
      throw error;
    }
  }

  async getServiceStats(tenantId: string, hotelId: string): Promise<NatsResponse<BookingServiceStatsData>> {
    try {
      this.logger.log(`Getting service stats for tenant ${tenantId}, hotel ${hotelId}`);
      return await firstValueFrom(
        this.bookingClient.send<NatsResponse<BookingServiceStatsData>, { tenantId: string; hotelId: string }>('services.stats', {
          tenantId,
          hotelId,
        }),
      );
    } catch (error) {
      this.logger.error(`Failed to get service stats: ${(error as Error).message}`, (error as Error).stack);
      return natsMessageError(error, 'Failed to get service stats');
    }
  }

  async checkServiceAvailability(
    serviceId: string,
    tenantId: string,
    hotelId: string,
    date: string,
    time: string,
    duration: number,
  ) {
    try {
      this.logger.log(`Checking availability for service ${serviceId} on ${date} at ${time}`);
      return await firstValueFrom(
        this.bookingClient.send<
          NatsResponse<object>,
          { serviceId: string; tenantId: string; hotelId: string; date: string; time: string; duration: number }
        >('services.check_availability', { serviceId, tenantId, hotelId, date, time, duration }),
      );
    } catch (error) {
      this.logger.error(`Failed to check service availability: ${(error as Error).message}`, (error as Error).stack);
      throw error;
    }
  }

  // Service Booking methods
  /**
   * Get Service Bookings
   * @contract_match YES - Uses FindAllServiceBookingsNatsRequest and FindAllServiceBookingsNatsResponse
   */
  async getServiceBookings(query: FindAllServiceBookingsNatsRequest): Promise<FindAllServiceBookingsNatsResponse> {
    try {
      this.logger.log(`Fetching service bookings with query: ${JSON.stringify(query)}`);
      return await firstValueFrom(
        this.crmClient.send<FindAllServiceBookingsNatsResponse, FindAllServiceBookingsNatsRequest>(
          'guest_services.bookings.find_all',
          query,
        ),
      );
    } catch (error) {
      this.logger.error(`Failed to get service bookings: ${(error as Error).message}`, (error as Error).stack);
      throw error;
    }
  }

  async getServiceBookingById(id: string, tenantId: string, hotelId: string) {
    try {
      this.logger.log(`Fetching service booking ${id} for tenant ${tenantId}`);
      return await firstValueFrom(
        this.crmClient.send<NatsResponse<ServiceBookingNatsResponse>, { id: string; tenantId: string; hotelId: string }>(
          'guest_services.bookings.find_one',
          { id, tenantId, hotelId },
        ),
      );
    } catch (error) {
      this.logger.error(`Failed to get service booking ${id}: ${(error as Error).message}`, (error as Error).stack);
      throw error;
    }
  }

  async createServiceBooking(createDto: CreateServiceBookingDto): Promise<NatsResponse<ServiceBookingNatsResponse>> {
    try {
      this.logger.log(`Creating service booking for tenant ${createDto.tenantId}, hotel ${createDto.hotelId}, service ${createDto.serviceId}`);

      // Resolve roomNumber → roomBookingId + guestId from booking-service
      if (createDto.roomNumber && !createDto.roomBookingId) {
        this.logger.log(`Resolving room number ${createDto.roomNumber} to booking`);
        try {
          const bookingResponse = await firstValueFrom(
            this.bookingClient.send<NatsResponse<any>, any>('booking.get_by_room_and_guest', {
              tenantId: createDto.tenantId,
              hotelId: createDto.hotelId,
              roomNumber: createDto.roomNumber,
            }),
          );

          if (bookingResponse?.success && bookingResponse?.data) {
            const booking = bookingResponse.data;
            createDto.roomBookingId = booking.id;
            if (!createDto.guestId && booking.guestId) {
              createDto.guestId = booking.guestId;
            }
            this.logger.log(`Resolved room ${createDto.roomNumber} → bookingId=${booking.id}, guestId=${booking.guestId}`);
          } else {
            this.logger.warn(`No active booking found for room ${createDto.roomNumber}`);
          }
        } catch (lookupError) {
          this.logger.warn(`Room lookup failed for ${createDto.roomNumber}: ${(lookupError as Error).message}`);
          // Non-blocking: continue without roomBookingId (walk-in scenario)
        }
      }

      // Resolve serviceName and price from booking-service
      if (createDto.serviceId && (!createDto.serviceName || !createDto.price)) {
        try {
          const serviceResponse = await firstValueFrom(
            this.bookingClient.send<NatsResponse<any>, any>('services.find_one', {
              tenantId: createDto.tenantId,
              hotelId: createDto.hotelId,
              serviceId: createDto.serviceId,
            }),
          );
          if (serviceResponse?.success && serviceResponse?.data) {
            const svc = serviceResponse.data;
            if (!createDto.serviceName && svc.name) {
              createDto.serviceName = svc.name;
              this.logger.log(`Resolved service name: ${svc.name}`);
            }
            if (!createDto.price && svc.basePrice != null) {
              const net = Number(svc.basePrice);
              const scRate = svc.serviceChargeRate != null ? Number(svc.serviceChargeRate) / 100 : 0;
              const vatRate = svc.taxRate != null ? Number(svc.taxRate) / 100 : 0;
              const sc = net * scRate;
              const vat = (net + sc) * vatRate;
              createDto.price = Math.round((net + sc + vat) * 100) / 100;
              this.logger.log(`Calculated gross price: ${createDto.price} (net=${net}, sc=${sc}, vat=${vat})`);
            }
          }
        } catch (err) {
          this.logger.warn(`Service info lookup failed for ${createDto.serviceId}: ${(err as Error).message}`);
        }
      }

      this.logger.debug(`Service booking details: guestId=${createDto.guestId}, roomBookingId=${createDto.roomBookingId}, bookingDateTime=${createDto.bookingDateTime}`);

      return await firstValueFrom(
        this.crmClient.send<NatsResponse<ServiceBookingNatsResponse>, CreateServiceBookingDto>(
          'guest_services.bookings.create',
          createDto,
        ),
      );
    } catch (error) {
      this.logger.error(`Failed to create service booking: ${(error as Error).message}`, (error as Error).stack);
      throw error;
    }
  }

  async updateServiceBooking(id: string, tenantId: string, hotelId: string, updateData: UpdateServiceBookingDto) {
    try {
      this.logger.log(`Updating service booking ${id} for tenant ${tenantId}`);
      return await firstValueFrom(
        this.crmClient.send<
          NatsResponse<ServiceBookingNatsResponse>,
          { id: string; tenantId: string; hotelId: string; updateData: UpdateServiceBookingDto }
        >('guest_services.bookings.update', { id, tenantId, hotelId, updateData }),
      );
    } catch (error) {
      this.logger.error(`Failed to update service booking ${id}: ${(error as Error).message}`, (error as Error).stack);
      throw error;
    }
  }

  async updateServiceBookingStatus(id: string, tenantId: string, hotelId: string, status: string, updatedBy?: string) {
    try {
      this.logger.log(`Updating service booking ${id} status to ${status}`);
      return await firstValueFrom(
        this.crmClient.send<
          NatsResponse<ServiceBookingNatsResponse>,
          { id: string; tenantId: string; hotelId: string; status: string; updatedBy?: string }
        >('guest_services.bookings.update_status', { id, tenantId, hotelId, status, updatedBy }),
      );
    } catch (error) {
      this.logger.error(
        `Failed to update service booking status ${id}: ${(error as Error).message}`,
        (error as Error).stack,
      );
      throw error;
    }
  }

  async cancelServiceBooking(id: string, tenantId: string, hotelId: string, reason?: string) {
    try {
      this.logger.log(`Cancelling service booking ${id}`);
      return await firstValueFrom(
        this.crmClient.send<
          NatsResponse<ServiceBookingNatsResponse>,
          { id: string; tenantId: string; hotelId: string; reason?: string }
        >('guest_services.bookings.cancel', { id, tenantId, hotelId, reason }),
      );
    } catch (error) {
      this.logger.error(`Failed to cancel service booking ${id}: ${(error as Error).message}`, (error as Error).stack);
      throw error;
    }
  }

  async deleteServiceBooking(id: string, tenantId: string, hotelId: string) {
    try {
      this.logger.log(`Deleting service booking ${id} for tenant ${tenantId}`);
      return await firstValueFrom(
        this.crmClient.send<NatsResponse<ServiceBookingNatsResponse>, { id: string; tenantId: string; hotelId: string }>(
          'guest_services.bookings.cancel',
          { id, tenantId, hotelId },
        ),
      );
    } catch (error) {
      this.logger.error(`Failed to delete service booking ${id}: ${(error as Error).message}`, (error as Error).stack);
      throw error;
    }
  }

  async getServiceBookingStats(
    tenantId: string,
    hotelId?: string,
    startDate?: string,
    endDate?: string,
  ): Promise<GetServiceBookingStatsNatsResponse> {
    try {
      this.logger.log(
        `Getting service booking stats for tenant ${tenantId}${hotelId ? `, hotel ${hotelId}` : ' (all hotels)'}`,
      );
      const request: GetServiceBookingStatsNatsRequest = {
        tenantId,
        hotelId,
        startDate,
        endDate,
      };
      return await firstValueFrom(
        this.crmClient.send<GetServiceBookingStatsNatsResponse, GetServiceBookingStatsNatsRequest>(
          'guest_services.bookings.stats',
          request,
        ),
      );
    } catch (error) {
      this.logger.error(
        `Failed to get service booking stats: ${(error as Error).message}`,
        (error as Error).stack,
      );
      return natsMessageError(error, 'Failed to get service booking stats');
    }
  }

  // Helper method to get hotel timezone
  private async getHotelTimezone(tenantId: string, hotelId: string): Promise<string> {
    try {
      this.logger.debug(`Getting hotel timezone for tenant ${tenantId}, hotel ${hotelId}`);

      // Query user service to get hotel information
      const hotel = await firstValueFrom(
        this.userClient.send<NatsResponse<Hotel>, { tenantId: string; hotelId: string }>('hotels.find_one', {
          tenantId,
          hotelId,
        }),
      );

      if (hotel?.data && hotel.data.timezone) {
        this.logger.debug(`Retrieved hotel timezone: ${hotel.data.timezone}`);
        return hotel.data.timezone;
      }

      // If hotel doesn't have timezone, try to get from tenant settings
      const tenant = await firstValueFrom(
        this.userClient.send<NatsResponse<Tenant>, { id: string }>('tenants.find_one', { id: tenantId }),
      );

      if (tenant?.data && tenant.data.defaultTimezone) {
        this.logger.debug(`Using tenant default timezone: ${tenant.data.defaultTimezone}`);
        return tenant.data.defaultTimezone;
      }

      // Fallback to Asia/Ho_Chi_Minh for Vietnam hotels
      this.logger.debug('No timezone found, using default Asia/Ho_Chi_Minh');
      return 'Asia/Ho_Chi_Minh';
    } catch (error) {
      this.logger.warn(`Failed to get hotel timezone: ${(error as Error).message}. Using default Asia/Ho_Chi_Minh`);
      // Fallback timezone for Vietnam hotels
      return 'Asia/Ho_Chi_Minh';
    }
  }

  // Helper method to convert hotel local time to UTC using date-fns-tz
  private convertHotelTimeToUTC(date: string, time: string, timezone: string): string {
    try {
      // Create datetime string and parse to Date object
      const localDateTime = `${date}T${time}:00`;
      const localDate = new Date(localDateTime);

      // Use date-fns-tz to convert from hotel timezone to UTC
      // fromZonedTime treats the date as being in the specified timezone
      // and returns the equivalent UTC time
      const utcTime = fromZonedTime(localDate, timezone);

      return utcTime.toISOString();
    } catch (error) {
      this.logger.error(`Failed to convert ${date} ${time} from ${timezone} to UTC: ${(error as Error).message}`);
      throw new Error(`Failed to convert time: ${(error as Error).message}`);
    }
  }

  // Guest Services Management methods - delegate to CRM service
  async createGuestService(tenantId: string, createDto: CreateServiceDto) {
    try {
      this.logger.log(`Creating guest service for tenant ${tenantId}`);

      // Map frontend field names to backend DTO field names
      const mappedDto: CreateServiceDto & {
        price?: number;
        operatingHours?: string;
      } = {
        ...createDto,
        tenantId, // Ensure tenantId is set
      };

      // Map serviceName to name
      if (createDto.serviceName) {
        mappedDto.name = createDto.serviceName;
        delete mappedDto.serviceName;
      }

      // Map category to serviceType
      if (createDto.category) {
        mappedDto.serviceType = createDto.category;
        delete mappedDto.category;
      }

      // Map basePrice to price
      if (createDto.basePrice !== undefined) {
        mappedDto.price = createDto.basePrice;
        delete (mappedDto as CreateServiceDto & { basePrice?: number }).basePrice;
      }

      // Convert operating hours from object to string if needed
      if (createDto.operatingHours && typeof createDto.operatingHours === 'object') {
        mappedDto.operatingHours = JSON.stringify(createDto.operatingHours);
      }

      const result = await firstValueFrom(
        this.crmClient.send<NatsResponse<ServiceResponse>, CreateServiceDto>(
          'guest_services.services.create',
          mappedDto,
        ),
      );

      // Map backend fields to frontend expectations
      if (result?.data && result.data.price !== undefined) {
        const serviceData = result.data;
        (serviceData as ServiceResponse & { basePrice?: number }).basePrice = serviceData.price ?? 0;
        delete (serviceData as ServiceResponse & { price?: number }).price;
      }

      // Map serviceType back to category for frontend
      if (result?.data && result.data.serviceType !== undefined) {
        const serviceData = result.data;
        (serviceData as ServiceResponse & { category?: string }).category = serviceData.serviceType;
        delete (serviceData as ServiceResponse & { serviceType?: string }).serviceType;
      }

      return result;
    } catch (error) {
      this.logger.error(`Failed to create guest service: ${(error as Error).message}`, (error as Error).stack);
      throw error;
    }
  }

  async getAllGuestServices(tenantId: string, hotelId?: string) {
    try {
      this.logger.log(`Getting guest services for tenant ${tenantId}, hotel ${hotelId}`);
      const result = await firstValueFrom(
        this.crmClient.send<NatsResponse<ServiceResponse[]>, { tenantId: string; hotelId?: string }>(
          'guest_services.services.find_all',
          { tenantId, hotelId },
        ),
      );

      // Map backend fields to frontend expectations for array of services
      if (Array.isArray(result?.data)) {
        result.data.forEach((service: ServiceResponse) => {
          const mappedService = service as ServiceResponse & {
            basePrice?: number;
            category?: string;
            price?: number;
            serviceType?: string;
          };
          if (mappedService.price !== undefined) {
            mappedService.basePrice = mappedService.price;
            delete mappedService.price;
          }
          if (mappedService.serviceType !== undefined) {
            mappedService.category = mappedService.serviceType;
            delete mappedService.serviceType;
          }
        });
      }

      return result;
    } catch (error) {
      this.logger.error(`Failed to get guest services: ${(error as Error).message}`, (error as Error).stack);
      throw error;
    }
  }

  async getGuestServiceById(tenantId: string, serviceId: string) {
    try {
      this.logger.log(`Getting guest service ${serviceId} for tenant ${tenantId}`);
      const result = await firstValueFrom(
        this.crmClient.send<NatsResponse<ServiceResponse>, { tenantId: string; serviceId: string }>(
          'guest_services.services.find_one',
          { tenantId, serviceId },
        ),
      );

      // Map backend fields to frontend expectations
      if (result?.data && result.data.price !== undefined) {
        const serviceData = result.data as ServiceResponse & { basePrice?: number; category?: string };
        serviceData.basePrice = serviceData.price ?? 0;
        delete serviceData.price;
      }
      if (result?.data && result.data.serviceType !== undefined) {
        const serviceData = result.data as ServiceResponse & { basePrice?: number; category?: string };
        serviceData.category = serviceData.serviceType;
        delete serviceData.serviceType;
      }

      return result;
    } catch (error) {
      this.logger.error(
        `Failed to get guest service ${serviceId}: ${(error as Error).message}`,
        (error as Error).stack,
      );
      throw error;
    }
  }

  async updateGuestService(tenantId: string, serviceId: string, updateDto: UpdateServiceDto) {
    try {
      this.logger.log(`Updating guest service ${serviceId} for tenant ${tenantId}`);

      // Map frontend fields to backend expectations for update
      const mappedDto: UpdateServiceDto & {
        price?: number;
      } = { ...updateDto };
      if (updateDto.category) {
        mappedDto.serviceType = updateDto.category;
        delete mappedDto.category;
      }
      if (updateDto.basePrice !== undefined) {
        mappedDto.price = updateDto.basePrice;
        delete (mappedDto as UpdateServiceDto & { basePrice?: number }).basePrice;
      }

      const result = await firstValueFrom(
        this.crmClient.send<
          NatsResponse<ServiceResponse>,
          { tenantId: string; serviceId: string; updateDto: UpdateServiceDto }
        >('guest_services.services.update', { tenantId, serviceId, updateDto: mappedDto }),
      );

      // Map backend fields to frontend expectations
      if (result?.data && result.data.price !== undefined) {
        const serviceData = result.data as ServiceResponse & { basePrice?: number; category?: string };
        serviceData.basePrice = serviceData.price ?? 0;
        delete serviceData.price;
      }
      if (result?.data && result.data.serviceType !== undefined) {
        const serviceData = result.data as ServiceResponse & { basePrice?: number; category?: string };
        serviceData.category = serviceData.serviceType;
        delete serviceData.serviceType;
      }

      return result;
    } catch (error) {
      this.logger.error(
        `Failed to update guest service ${serviceId}: ${(error as Error).message}`,
        (error as Error).stack,
      );
      throw error;
    }
  }

  async deleteGuestService(tenantId: string, serviceId: string) {
    try {
      this.logger.log(`Deleting guest service ${serviceId} for tenant ${tenantId}`);
      return await firstValueFrom(
        this.crmClient.send<
          NatsResponse<{ success: boolean; message: string }>,
          { tenantId: string; serviceId: string }
        >('guest_services.services.delete', { tenantId, serviceId }),
      );
    } catch (error) {
      this.logger.error(
        `Failed to delete guest service ${serviceId}: ${(error as Error).message}`,
        (error as Error).stack,
      );
      throw error;
    }
  }

  // Guest Service Statistics methods
  async getGuestServiceStats(tenantId: string, hotelId?: string) {
    try {
      this.logger.log(`Getting guest service stats for tenant ${tenantId}, hotel ${hotelId}`);

      // Get service stats from CRM service
      this.logger.log(`[DEBUG] Sending NATS message: guest_services.services.stats with data:`, { tenantId, hotelId });
      const result = await firstValueFrom(
        this.crmClient.send<NatsResponse<object>, { tenantId: string; hotelId?: string }>(
          'guest_services.services.stats',
          { tenantId, hotelId },
        ),
      );
      this.logger.log(`[DEBUG] NATS response received:`, result);

      return result;
    } catch (error) {
      this.logger.error(`Failed to get guest service stats: ${(error as Error).message}`, (error as Error).stack);
      this.logger.error(`[DEBUG] Full error:`, error);
      throw { status: 'error', message: 'Internal server error' };
    }
  }
}
