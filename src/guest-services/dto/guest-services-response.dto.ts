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

  @ApiProperty({ description: 'Room ID' })
  roomId: string;

  @ApiProperty({ description: 'Guest ID' })
  guestId: string;

  @ApiProperty({ description: 'Guest name' })
  guestName: string;

  @ApiProperty({ description: 'Room number' })
  roomNumber: string;

  @ApiProperty({ description: 'Amenity type' })
  amenityType: string;

  @ApiProperty({ description: 'Description' })
  description: string;

  @ApiProperty({ description: 'Status' })
  status: 'PENDING' | 'ASSIGNED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

  @ApiProperty({ description: 'Priority' })
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

  @ApiProperty({ description: 'Requested time' })
  requestedTime?: string;

  @ApiProperty({ description: 'Assigned staff' })
  assignedStaff?: {
    id: string;
    name: string;
    department: string;
  };

  @ApiProperty({ description: 'Estimated cost' })
  estimatedCost?: number;

  @ApiProperty({ description: 'Actual cost' })
  actualCost?: number;

  @ApiProperty({ description: 'Created at' })
  createdAt: string;

  @ApiProperty({ description: 'Updated at' })
  updatedAt: string;

  @ApiProperty({ description: 'Completion time' })
  completedAt?: string;
}

export class CreateAmenityRequestResponseDto {
  @ApiProperty({ type: AmenityRequestDto, description: 'Created amenity request data' })
  data: AmenityRequestDto;
}

export class AmenityRequestListResponseDto {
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

export class UpdateAmenityRequestResponseDto {
  @ApiProperty({ type: AmenityRequestDto, description: 'Updated amenity request data' })
  data: AmenityRequestDto;
}

export class AssignAmenityRequestResponseDto {
  @ApiProperty({ type: AmenityRequestDto, description: 'Updated amenity request with assignment' })
  data: AmenityRequestDto;
}

export class CompleteAmenityRequestResponseDto {
  @ApiProperty({ type: AmenityRequestDto, description: 'Completed amenity request data' })
  data: AmenityRequestDto;
}

export class CancelAmenityRequestResponseDto {
  @ApiProperty({ type: AmenityRequestDto, description: 'Cancelled amenity request data' })
  data: AmenityRequestDto;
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

export class DepartmentCoordinationResponseDto {
  @ApiProperty({ description: 'Department coordination result' })
  data: {
    success: boolean;
    message: string;
  };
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

export class BookingServiceListResponseDto {
  @ApiProperty({ type: [BookingServiceDto], description: 'List of services' })
  data: BookingServiceDto[];

  @ApiProperty({ description: 'Total count' })
  totalCount?: number;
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

export class CreateServiceBookingResponseDto {
  @ApiProperty({ type: ServiceBookingDto, description: 'Created service booking data' })
  data: ServiceBookingDto;
}

export class ServiceBookingListResponseDto {
  @ApiProperty({ type: [ServiceBookingDto], description: 'List of service bookings' })
  data: ServiceBookingDto[];

  @ApiProperty({ description: 'Total count' })
  totalCount?: number;
}

export class UpdateServiceBookingResponseDto {
  @ApiProperty({ type: ServiceBookingDto, description: 'Updated service booking data' })
  data: ServiceBookingDto;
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