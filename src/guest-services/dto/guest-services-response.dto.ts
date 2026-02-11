import { ApiProperty } from '@nestjs/swagger';

export class GuestServicesBaseResponseDto {
  @ApiProperty({ description: 'Response status' })
  status: string;

  @ApiProperty({ description: 'Response message' })
  message: string;
}

export class AmenityRequestDto {
  @ApiProperty({ description: 'Request ID' })
  id: string;

  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID' })
  hotelId: string;

  @ApiProperty({ description: 'Room ID', required: false })
  roomId?: string;

  @ApiProperty({ description: 'Guest ID', required: false })
  guestId?: string;

  @ApiProperty({ description: 'Guest name', required: false })
  guestName?: string;

  @ApiProperty({ description: 'Room number', required: false })
  roomNumber?: string;

  @ApiProperty({ description: 'Amenity type' })
  amenityType: string;

  @ApiProperty({ description: 'Request category', required: false })
  requestCategory?: string;

  @ApiProperty({ description: 'Description' })
  description: string;

  @ApiProperty({ description: 'Status' })
  status: 'PENDING' | 'ASSIGNED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

  @ApiProperty({ description: 'Priority' })
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

  // Assignment & Timing
  @ApiProperty({ description: 'Assigned to staff ID', required: false })
  assignedTo?: string;

  @ApiProperty({ description: 'Requested at timestamp' })
  requestedAt: string;

  @ApiProperty({ description: 'Assigned at timestamp', required: false })
  assignedAt?: string;

  @ApiProperty({ description: 'Completed at timestamp', required: false })
  completedAt?: string;

  @ApiProperty({ description: 'Estimated time in minutes', required: false })
  estimatedTime?: number;

  @ApiProperty({ description: 'Actual time in minutes', required: false })
  actualTime?: number;

  // Feedback & Notes
  @ApiProperty({ description: 'Guest rating (1-5)', required: false })
  guestRating?: number;

  @ApiProperty({ description: 'Guest feedback', required: false })
  guestFeedback?: string;

  @ApiProperty({ description: 'Staff notes', required: false })
  staffNotes?: string;

  // TH4.2 Enhancement Fields
  @ApiProperty({ description: 'Feasibility status', required: false })
  feasibilityStatus?: string;

  @ApiProperty({ description: 'Estimated cost', required: false })
  estimatedCost?: number;

  @ApiProperty({ description: 'Actual cost', required: false })
  actualCost?: number;

  @ApiProperty({ description: 'Departments involved', required: false, type: [String] })
  departmentsInvolved?: string[];

  @ApiProperty({ description: 'Quality check status', required: false })
  qualityCheckStatus?: string;

  @ApiProperty({ description: 'Guest approval required', required: false })
  guestApprovalRequired?: boolean;

  @ApiProperty({ description: 'Guest approved at timestamp', required: false })
  guestApprovedAt?: string;

  @ApiProperty({ description: 'Feasibility assessed at timestamp', required: false })
  feasibilityAssessedAt?: string;

  @ApiProperty({ description: 'Feasibility assessed by', required: false })
  feasibilityAssessedBy?: string;

  @ApiProperty({ description: 'Quality checked at timestamp', required: false })
  qualityCheckedAt?: string;

  @ApiProperty({ description: 'Quality checked by', required: false })
  qualityCheckedBy?: string;

  @ApiProperty({ description: 'Customer preferences applied', required: false, type: [String] })
  customerPreferencesApplied?: string[];

  @ApiProperty({ description: 'Created at' })
  createdAt: string;

  @ApiProperty({ description: 'Updated at' })
  updatedAt: string;
}

export class AmenityRequestListDataDto {
  @ApiProperty({ type: [AmenityRequestDto], description: 'List of amenity requests' })
  data: AmenityRequestDto[];

  @ApiProperty({ description: 'Pagination information' })
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export class FeasibilityAssessmentResponseDto {
  @ApiProperty({ description: 'Feasibility assessment result' })
  data: {
    success: boolean;
    message: string;
  };
}

export class QualityCheckResponseDto {
  @ApiProperty({ description: 'Quality check result' })
  data: {
    success: boolean;
    message: string;
  };
}

export class GuestApprovalResponseDto {
  @ApiProperty({ description: 'Guest approval request result' })
  data: {
    success: boolean;
    message: string;
  };
}

export class AmenityRequestStatsResponseDto {
  @ApiProperty({ description: 'Total number of amenity requests' })
  total: number;

  @ApiProperty({ description: 'Statistics by status' })
  byStatus: {
    PENDING: number;
    ASSIGNED: number;
    IN_PROGRESS: number;
    COMPLETED: number;
    CANCELLED: number;
  };

  @ApiProperty({ description: 'Statistics by priority' })
  byPriority: {
    LOW: number;
    MEDIUM: number;
    HIGH: number;
    URGENT: number;
  };

  @ApiProperty({ description: 'Statistics by amenity type' })
  byAmenityType: Record<string, number>;

  @ApiProperty({ description: 'Average completion time in minutes' })
  averageCompletionTime?: number;

  @ApiProperty({ description: 'Total estimated cost' })
  totalEstimatedCost?: number;

  @ApiProperty({ description: 'Total actual cost' })
  totalActualCost?: number;

  @ApiProperty({ description: 'Staff performance metrics' })
  staffPerformance?: Array<{
    staffId: string;
    staffName: string;
    department: string;
    totalAssigned: number;
    totalCompleted: number;
    averageRating?: number;
    averageCompletionTime?: number;
  }>;

  @ApiProperty({ description: 'Monthly trends' })
  monthlyTrends?: Array<{
    month: string;
    total: number;
    completed: number;
    averageRating?: number;
  }>;
}


export class SpecialRequestCategoryDetailDto {
  @ApiProperty({ description: 'Display name for the category' })
  displayName: string;

  @ApiProperty({ description: 'Detailed description of the category' })
  description: string;

  @ApiProperty({ description: 'Available sub-types within this category', type: [String] })
  subTypes: string[];

  @ApiProperty({ description: 'Departments required for processing', type: [String] })
  requiredDepartments: string[];

  @ApiProperty({ description: 'Whether guest approval is required' })
  guestApprovalRequired: boolean;
}

export class SpecialRequestCategoriesDataDto {
  @ApiProperty({ type: SpecialRequestCategoryDetailDto, description: 'Room preference category details' })
  ROOM_PREFERENCE: SpecialRequestCategoryDetailDto;

  @ApiProperty({ type: SpecialRequestCategoryDetailDto, description: 'Accessibility needs category details' })
  ACCESSIBILITY_NEEDS: SpecialRequestCategoryDetailDto;

  @ApiProperty({ type: SpecialRequestCategoryDetailDto, description: 'Dietary requirements category details' })
  DIETARY_REQUIREMENTS: SpecialRequestCategoryDetailDto;

  @ApiProperty({ type: SpecialRequestCategoryDetailDto, description: 'Celebration services category details' })
  CELEBRATION_SERVICES: SpecialRequestCategoryDetailDto;

  @ApiProperty({ type: SpecialRequestCategoryDetailDto, description: 'Business needs category details' })
  BUSINESS_NEEDS: SpecialRequestCategoryDetailDto;
}

export class SpecialRequestCategoriesResponseDataDto {
  @ApiProperty({ type: () => SpecialRequestCategoriesDataDto, description: 'Categories data' })
  categories: SpecialRequestCategoriesDataDto;
}

export class SpecialRequestCategoriesResponseDto {
  @ApiProperty({ description: 'Success status' })
  success: boolean;

  @ApiProperty({ description: 'Response message' })
  message: string;

  @ApiProperty({ 
    type: () => SpecialRequestCategoriesResponseDataDto, 
    description: 'Special request categories data' 
  })
  data: SpecialRequestCategoriesResponseDataDto;
}

export class DepartmentCoordinationResponseDto {
  @ApiProperty({ description: 'Department coordination result' })
  data: {
    success: boolean;
    message: string;
  };
}

export class CustomerPreferenceDto {
  @ApiProperty({ description: 'Preference ID' })
  id: string;

  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID' })
  hotelId: string;

  @ApiProperty({ description: 'Customer ID' })
  customerId: string;

  @ApiProperty({ description: 'Preference type' })
  preferenceType: string;

  @ApiProperty({ description: 'Preference value' })
  preferenceValue: string;

  @ApiProperty({ description: 'Preference description', required: false })
  preferenceDescription?: string;

  @ApiProperty({ description: 'Whether preference is active' })
  isActive: boolean;

  @ApiProperty({ description: 'Preference priority' })
  priority: number;

  @ApiProperty({ description: 'Preference source', required: false })
  source?: string;

  @ApiProperty({ description: 'Created at timestamp' })
  createdAt: string;

  @ApiProperty({ description: 'Updated at timestamp' })
  updatedAt: string;

  @ApiProperty({ description: 'Created by', required: false })
  createdBy?: string;

  @ApiProperty({ description: 'Updated by', required: false })
  updatedBy?: string;
}

export class PreferenceSuggestionDto {
  @ApiProperty({ description: 'Suggestion type', example: 'AUTO_APPLY' })
  type: string;

  @ApiProperty({ description: 'Suggestion description' })
  description: string;

  @ApiProperty({ description: 'Related preference ID' })
  preferenceId: string;

  @ApiProperty({ description: 'Suggestion priority' })
  priority: number;
}

export class PreferencesSuggestionsResponseDto {
  @ApiProperty({ type: AmenityRequestDto, description: 'Amenity request details' })
  request: AmenityRequestDto;

  @ApiProperty({ 
    type: [CustomerPreferenceDto], 
    description: 'Customer preferences related to this request',
    required: false 
  })
  preferences: CustomerPreferenceDto[] | null;

  @ApiProperty({ 
    type: [PreferenceSuggestionDto], 
    description: 'AI-generated preference suggestions' 
  })
  suggestions: PreferenceSuggestionDto[];
}

export class BookingServiceDto {
  @ApiProperty({ description: 'Service ID' })
  id: string;

  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID' })
  hotelId: string;

  @ApiProperty({ description: 'Service name' })
  serviceName: string;

  @ApiProperty({ description: 'Description' })
  description?: string;

  @ApiProperty({ description: 'Service type' })
  serviceType?: string;

  @ApiProperty({ description: 'Category' })
  category?: string;

  @ApiProperty({ description: 'Base price' })
  basePrice: number;

  @ApiProperty({ description: 'Price' })
  price?: number;

  @ApiProperty({ description: 'Duration in minutes' })
  duration?: number;

  @ApiProperty({ description: 'Maximum capacity' })
  maxCapacity?: number;

  @ApiProperty({ description: 'Available slots' })
  availableSlots?: string[];

  @ApiProperty({ description: 'Required equipment' })
  requiredEquipment?: string[];

  @ApiProperty({ description: 'Is active' })
  isActive: boolean;

  @ApiProperty({ description: 'Operating hours' })
  operatingHours?: string;

  @ApiProperty({ description: 'Created at' })
  createdAt: string;

  @ApiProperty({ description: 'Updated at' })
  updatedAt: string;
}

export class CreateBookingServiceResponseDto {
  @ApiProperty({ type: BookingServiceDto, description: 'Created service data' })
  data: BookingServiceDto;
}

export class BookingServiceListDataDto {
  @ApiProperty({ type: [BookingServiceDto], description: 'List of services' })
  data: BookingServiceDto[];

  @ApiProperty({ description: 'Total count' })
  total: number;

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Items per page' })
  limit: number;

  @ApiProperty({ description: 'Total pages' })
  totalPages: number;
}

export class UpdateBookingServiceResponseDto {
  @ApiProperty({ type: BookingServiceDto, description: 'Updated service data' })
  data: BookingServiceDto;
}

export class ServiceBookingDto {
  @ApiProperty({ description: 'Booking ID' })
  id: string;

  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID' })
  hotelId: string;

  @ApiProperty({ description: 'Service ID' })
  serviceId: string;

  @ApiProperty({ description: 'Service name' })
  serviceName?: string;

  @ApiProperty({ description: 'Guest ID' })
  guestId?: string;

  @ApiProperty({ description: 'Guest name' })
  guestName?: string;

  @ApiProperty({ description: 'Room ID' })
  roomId?: string;

  @ApiProperty({ description: 'Room number' })
  roomNumber?: string;

  @ApiProperty({ description: 'Booking ID reference' })
  bookingId?: string;

  @ApiProperty({ description: 'Booking date and time' })
  bookingDateTime: string;

  @ApiProperty({ description: 'Number of guests' })
  numberOfGuests?: number;

  @ApiProperty({ description: 'Status' })
  status: 'PENDING' | 'CONFIRMED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

  @ApiProperty({ description: 'Total price' })
  totalPrice?: number;

  @ApiProperty({ description: 'Special requests' })
  specialRequests?: string;

  @ApiProperty({ description: 'Estimated cost' })
  estimatedCost?: number;

  @ApiProperty({ description: 'Actual cost' })
  actualCost?: number;

  @ApiProperty({ description: 'Created at' })
  createdAt: string;

  @ApiProperty({ description: 'Updated at' })
  updatedAt: string;
}

export class ServiceBookingListDataDto {
  @ApiProperty({ type: [ServiceBookingDto], description: 'List of service bookings' })
  data: ServiceBookingDto[];

  @ApiProperty({ description: 'Total count' })
  total: number;

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Items per page' })
  limit: number;

  @ApiProperty({ description: 'Total pages' })
  totalPages: number;
}

export class DeleteServiceBookingResponseDto {
  @ApiProperty({ description: 'Success status' })
  success: boolean;

  @ApiProperty({ description: 'Response message' })
  message: string;
}

export class DeleteGuestServiceResponseDto {
  @ApiProperty({ description: 'Success status' })
  success: boolean;

  @ApiProperty({ description: 'Response message' })
  message: string;
}

export class GuestServiceDto {
  @ApiProperty({ description: 'Service ID' })
  id: string;

  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID' })
  hotelId: string;

  @ApiProperty({ description: 'Service name' })
  serviceName: string;

  @ApiProperty({ description: 'Description' })
  description?: string;

  @ApiProperty({ description: 'Category' })
  category?: string;

  @ApiProperty({ description: 'Base price' })
  basePrice: number;

  @ApiProperty({ description: 'Price' })
  price?: number;

  @ApiProperty({ description: 'Duration' })
  duration?: number;

  @ApiProperty({ description: 'Max capacity' })
  maxCapacity?: number;

  @ApiProperty({ description: 'Available slots' })
  availableSlots?: string[];

  @ApiProperty({ description: 'Required equipment' })
  requiredEquipment?: string[];

  @ApiProperty({ description: 'Service type' })
  serviceType?: 'ROOM_SERVICE' | 'CONCIERGE' | 'TRANSPORTATION' | 'WELLNESS' | 'DINING' | 'ENTERTAINMENT';

  @ApiProperty({ description: 'Is active' })
  isActive: boolean;

  @ApiProperty({ description: 'Operating hours' })
  operatingHours?: string;

  @ApiProperty({ description: 'Created at' })
  createdAt: string;

  @ApiProperty({ description: 'Updated at' })
  updatedAt: string;
}

export class CreateGuestServiceResponseDto {
  @ApiProperty({ type: GuestServiceDto, description: 'Created guest service data' })
  data: GuestServiceDto;
}

export class GuestServiceListResponseDto {
  @ApiProperty({ type: [GuestServiceDto], description: 'List of guest services' })
  data: GuestServiceDto[];

  @ApiProperty({ description: 'Total count' })
  totalCount?: number;
}

export class UpdateGuestServiceResponseDto {
  @ApiProperty({ type: GuestServiceDto, description: 'Updated guest service data' })
  data: GuestServiceDto;
}

export class TopServiceDto {
  @ApiProperty({ description: 'Service ID' })
  serviceId: string;

  @ApiProperty({ description: 'Service name' })
  serviceName: string;

  @ApiProperty({ description: 'Total booking count' })
  bookingCount: number;

  @ApiProperty({ description: 'Total revenue generated' })
  revenue: number;
}

export class ServiceStatsDataDto {
  @ApiProperty({ description: 'Total number of services' })
  totalServices: number;

  @ApiProperty({ description: 'Number of active services' })
  activeServices: number;

  @ApiProperty({ description: 'Services count by category' })
  servicesByCategory: any[];

  @ApiProperty({ description: 'Average price' })
  averagePrice: number;
}

export class GuestServiceStatsResponseDto {
  @ApiProperty({ description: 'Success status' })
  success: boolean;

  @ApiProperty({ description: 'Response message' })
  message?: string;

  @ApiProperty({ type: ServiceStatsDataDto, description: 'Service statistics data' })
  data: ServiceStatsDataDto;
}

export class GetServiceByIdResponseDto {
  @ApiProperty({ description: 'Success status' })
  success: boolean;

  @ApiProperty({ description: 'Response message' })
  message?: string;

  @ApiProperty({ type: BookingServiceDto, description: 'Service details data' })
  data: BookingServiceDto;
}

export class UpdateServiceResponseDto {
  @ApiProperty({ description: 'Success status' })
  success: boolean;

  @ApiProperty({ description: 'Response message' })
  message?: string;

  @ApiProperty({ type: BookingServiceDto, description: 'Updated service data' })
  data: BookingServiceDto;
}

export class DeleteServiceResponseDto {
  @ApiProperty({ description: 'Success status' })
  success: boolean;

  @ApiProperty({ description: 'Response message' })
  message: string;
}

export class ServiceBookingStatsDataDto {
  @ApiProperty({ description: 'Total number of bookings' })
  totalBookings: number;

  @ApiProperty({ description: 'Number of confirmed bookings' })
  confirmedBookings: number;

  @ApiProperty({ description: 'Number of completed bookings' })
  completedBookings: number;

  @ApiProperty({ description: 'Number of cancelled bookings' })
  cancelledBookings: number;

  @ApiProperty({ description: 'Total revenue from bookings' })
  totalRevenue: number;

  @ApiProperty({ description: 'Average rating' })
  averageRating: number;

  @ApiProperty({ description: 'Bookings by status' })
  bookingsByStatus: any[];

  @ApiProperty({ description: 'Bookings by service' })
  bookingsByService: any[];
}

export class ServiceBookingStatsResponseDto {
  @ApiProperty({ description: 'Success status' })
  success: boolean;

  @ApiProperty({ description: 'Response message' })
  message?: string;

  @ApiProperty({ type: ServiceBookingStatsDataDto, description: 'Booking statistics data' })
  data: ServiceBookingStatsDataDto;
}

export class ServiceBookingByIdResponseDto {
  @ApiProperty({ description: 'Success status' })
  success: boolean;

  @ApiProperty({ description: 'Response message' })
  message?: string;

  @ApiProperty({ type: ServiceBookingDto, description: 'Service booking details' })
  data: ServiceBookingDto;
}

