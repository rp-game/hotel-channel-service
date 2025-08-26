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

export class CreateAmenityRequestResponseDto extends GuestServicesBaseResponseDto {
  @ApiProperty({ type: AmenityRequestDto, description: 'Created amenity request data' })
  data: AmenityRequestDto;
}

export class AmenityRequestListResponseDto extends GuestServicesBaseResponseDto {
  @ApiProperty({ type: [AmenityRequestDto], description: 'List of amenity requests' })
  data: AmenityRequestDto[];

  @ApiProperty({ description: 'Total count' })
  totalCount: number;

  @ApiProperty({ description: 'Current page' })
  currentPage: number;

  @ApiProperty({ description: 'Items per page' })
  limit: number;
}

export class UpdateAmenityRequestResponseDto extends GuestServicesBaseResponseDto {
  @ApiProperty({ type: AmenityRequestDto, description: 'Updated amenity request data' })
  data: AmenityRequestDto;
}

export class AssignAmenityRequestResponseDto extends GuestServicesBaseResponseDto {
  @ApiProperty({ description: 'Assignment result' })
  data: {
    requestId: string;
    assignedTo: string;
    assignedStaffName: string;
    assignmentDate: string;
    estimatedCompletionTime?: string;
  };
}

export class CompleteAmenityRequestResponseDto extends GuestServicesBaseResponseDto {
  @ApiProperty({ description: 'Completion result' })
  data: {
    requestId: string;
    completedAt: string;
    completedBy: string;
    actualCost?: number;
    qualityRating?: number;
    completionNotes?: string;
  };
}

export class CancelAmenityRequestResponseDto extends GuestServicesBaseResponseDto {
  @ApiProperty({ description: 'Cancellation result' })
  data: {
    requestId: string;
    cancelledAt: string;
    cancelledBy: string;
    reason: string;
    refundAmount?: number;
  };
}

export class FeasibilityAssessmentResponseDto extends GuestServicesBaseResponseDto {
  @ApiProperty({ description: 'Feasibility assessment result' })
  data: {
    requestId: string;
    assessment: 'FEASIBLE' | 'NOT_FEASIBLE' | 'NEEDS_APPROVAL';
    assessedBy: string;
    assessmentDate: string;
    estimatedCost?: number;
    estimatedTime?: number;
    notes?: string;
  };
}

export class QualityCheckResponseDto extends GuestServicesBaseResponseDto {
  @ApiProperty({ description: 'Quality check result' })
  data: {
    requestId: string;
    result: 'PASSED' | 'FAILED' | 'NEEDS_REVISION';
    qualityScore?: number;
    checkedBy: string;
    checkDate: string;
    qualityNotes?: string;
    improvementsRequired?: string[];
  };
}

export class GuestApprovalResponseDto extends GuestServicesBaseResponseDto {
  @ApiProperty({ description: 'Guest approval request result' })
  data: {
    requestId: string;
    approvalRequestSent: boolean;
    approvalMessage: string;
    approvalOptions?: string[];
    approvalDeadline?: string;
    sentAt: string;
  };
}

export class DepartmentCoordinationResponseDto extends GuestServicesBaseResponseDto {
  @ApiProperty({ description: 'Department coordination result' })
  data: {
    requestId: string;
    coordinatedDepartments: string[];
    coordinationMessage: string;
    coordinationDate: string;
    coordinationDeadline?: string;
    responses: Array<{
      department: string;
      response: 'PENDING' | 'CONFIRMED' | 'DECLINED';
      responseDate?: string;
      notes?: string;
    }>;
  };
}

export class BookingServiceDto {
  @ApiProperty({ description: 'Service ID' })
  id: string;

  @ApiProperty({ description: 'Service name' })
  serviceName: string;

  @ApiProperty({ description: 'Description' })
  description: string;

  @ApiProperty({ description: 'Category' })
  category: string;

  @ApiProperty({ description: 'Base price' })
  basePrice: number;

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

  @ApiProperty({ description: 'Created at' })
  createdAt: string;
}

export class CreateBookingServiceResponseDto extends GuestServicesBaseResponseDto {
  @ApiProperty({ type: BookingServiceDto, description: 'Created service data' })
  data: BookingServiceDto;
}

export class BookingServiceListResponseDto extends GuestServicesBaseResponseDto {
  @ApiProperty({ type: [BookingServiceDto], description: 'List of services' })
  data: BookingServiceDto[];

  @ApiProperty({ description: 'Total count' })
  totalCount: number;
}

export class UpdateBookingServiceResponseDto extends GuestServicesBaseResponseDto {
  @ApiProperty({ type: BookingServiceDto, description: 'Updated service data' })
  data: BookingServiceDto;
}

export class ServiceBookingDto {
  @ApiProperty({ description: 'Booking ID' })
  id: string;

  @ApiProperty({ description: 'Service ID' })
  serviceId: string;

  @ApiProperty({ description: 'Service name' })
  serviceName: string;

  @ApiProperty({ description: 'Guest ID' })
  guestId: string;

  @ApiProperty({ description: 'Guest name' })
  guestName: string;

  @ApiProperty({ description: 'Room ID' })
  roomId: string;

  @ApiProperty({ description: 'Room number' })
  roomNumber: string;

  @ApiProperty({ description: 'Booking date and time' })
  bookingDateTime: string;

  @ApiProperty({ description: 'Number of guests' })
  numberOfGuests?: number;

  @ApiProperty({ description: 'Status' })
  status: 'PENDING' | 'CONFIRMED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

  @ApiProperty({ description: 'Total price' })
  totalPrice: number;

  @ApiProperty({ description: 'Special requests' })
  specialRequests?: string;

  @ApiProperty({ description: 'Created at' })
  createdAt: string;

  @ApiProperty({ description: 'Updated at' })
  updatedAt: string;
}

export class CreateServiceBookingResponseDto extends GuestServicesBaseResponseDto {
  @ApiProperty({ type: ServiceBookingDto, description: 'Created service booking data' })
  data: ServiceBookingDto;
}

export class ServiceBookingListResponseDto extends GuestServicesBaseResponseDto {
  @ApiProperty({ type: [ServiceBookingDto], description: 'List of service bookings' })
  data: ServiceBookingDto[];

  @ApiProperty({ description: 'Total count' })
  totalCount: number;
}

export class UpdateServiceBookingResponseDto extends GuestServicesBaseResponseDto {
  @ApiProperty({ type: ServiceBookingDto, description: 'Updated service booking data' })
  data: ServiceBookingDto;
}

export class GuestServiceDto {
  @ApiProperty({ description: 'Service ID' })
  id: string;

  @ApiProperty({ description: 'Service name' })
  serviceName: string;

  @ApiProperty({ description: 'Description' })
  description: string;

  @ApiProperty({ description: 'Category' })
  category: string;

  @ApiProperty({ description: 'Base price' })
  basePrice: number;

  @ApiProperty({ description: 'Service type' })
  serviceType?: 'ROOM_SERVICE' | 'CONCIERGE' | 'TRANSPORTATION' | 'WELLNESS' | 'DINING' | 'ENTERTAINMENT';

  @ApiProperty({ description: 'Is active' })
  isActive: boolean;

  @ApiProperty({ description: 'Created at' })
  createdAt: string;
}

export class CreateGuestServiceResponseDto extends GuestServicesBaseResponseDto {
  @ApiProperty({ type: GuestServiceDto, description: 'Created guest service data' })
  data: GuestServiceDto;
}

export class GuestServiceListResponseDto extends GuestServicesBaseResponseDto {
  @ApiProperty({ type: [GuestServiceDto], description: 'List of guest services' })
  data: GuestServiceDto[];

  @ApiProperty({ description: 'Total count' })
  totalCount: number;
}

export class UpdateGuestServiceResponseDto extends GuestServicesBaseResponseDto {
  @ApiProperty({ type: GuestServiceDto, description: 'Updated guest service data' })
  data: GuestServiceDto;
}