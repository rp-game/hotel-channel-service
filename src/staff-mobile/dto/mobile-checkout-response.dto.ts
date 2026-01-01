import { ApiProperty } from '@nestjs/swagger';

export class CheckoutStatsDto {
  @ApiProperty({ description: 'Total checkouts for today' })
  totalCheckouts: number;

  @ApiProperty({ description: 'Completed checkouts' })
  completedCheckouts: number;

  @ApiProperty({ description: 'Pending checkouts' })
  pendingCheckouts: number;

  @ApiProperty({ description: 'Revenue from checkouts' })
  revenue: number;

  @ApiProperty({ description: 'Average checkout time in minutes' })
  averageCheckoutTime: number;
}

export class CheckoutHistoryItemDto {
  @ApiProperty({ description: 'Booking ID' })
  id: string;

  @ApiProperty({ description: 'Booking code' })
  bookingCode: string;

  @ApiProperty({ description: 'Guest name' })
  guestName: string;

  @ApiProperty({ description: 'Guest email', required: false })
  guestEmail?: string;

  @ApiProperty({ description: 'Guest phone', required: false })
  guestPhone?: string;

  @ApiProperty({ description: 'Check-in date' })
  checkInDate: string;

  @ApiProperty({ description: 'Check-out date' })
  checkOutDate: string;

  @ApiProperty({ description: 'Total amount' })
  totalAmount: number;

  @ApiProperty({ description: 'Paid amount' })
  paidAmount: number;

  @ApiProperty({ description: 'Payment status' })
  paymentStatus: string;

  @ApiProperty({ description: 'Number of rooms' })
  roomCount: number;

  @ApiProperty({ description: 'Adult count' })
  adultCount: number;

  @ApiProperty({ description: 'Child count' })
  childCount: number;

  @ApiProperty({ description: 'Created date' })
  createdAt: string;

  @ApiProperty({ description: 'Created by', required: false })
  createdBy?: string;
}

export class CheckoutHistoryResponseDto {
  @ApiProperty({ type: [CheckoutHistoryItemDto] })
  data: CheckoutHistoryItemDto[];

  @ApiProperty({ description: 'Total count' })
  total: number;

  @ApiProperty({ description: 'Current page' })
  page: number;

  @ApiProperty({ description: 'Items per page' })
  limit: number;
}

export class SearchCheckoutsResponseDto {
  @ApiProperty({ type: [CheckoutHistoryItemDto] })
  data: CheckoutHistoryItemDto[];

  @ApiProperty({ description: 'Total count' })
  total: number;
}

export class QRValidationResultDto {
  @ApiProperty({ description: 'Whether QR code is valid' })
  isValid: boolean;

  @ApiProperty({ description: 'Checkout data if valid', required: false })
  checkoutData?: CheckoutHistoryItemDto;

  @ApiProperty({ description: 'Error message if invalid', required: false })
  message?: string;
}

export class ReadyRoomDto {
  @ApiProperty({ description: 'Room number' })
  roomNumber: string;

  @ApiProperty({ description: 'Guest name' })
  guestName: string;

  @ApiProperty({ description: 'Check-out time' })
  checkOutTime: string;

  @ApiProperty({ description: 'Status', enum: ['overdue', 'pending'] })
  status: 'overdue' | 'pending';

  @ApiProperty({ description: 'Booking ID' })
  bookingId: string;
}

export class ReadyRoomsResponseDto {
  @ApiProperty({ type: [ReadyRoomDto] })
  data: ReadyRoomDto[];

  @ApiProperty({ description: 'Total count' })
  total: number;
}

export class BillItemDto {
  @ApiProperty({ description: 'Bill item description' })
  description: string;

  @ApiProperty({ description: 'Quantity' })
  quantity: number;

  @ApiProperty({ description: 'Unit price' })
  unitPrice: string;

  @ApiProperty({ description: 'Total price' })
  totalPrice: string;

  @ApiProperty({ description: 'Category', enum: ['ROOM', 'SERVICE', 'TAX', 'DEPOSIT'] })
  category: 'ROOM' | 'SERVICE' | 'TAX' | 'DEPOSIT';
}

export class AdditionalServiceDto {
  @ApiProperty({ description: 'Service ID' })
  id: string;

  @ApiProperty({ description: 'Service name' })
  serviceName: string;

  @ApiProperty({ description: 'Quantity' })
  quantity: number;

  @ApiProperty({ description: 'Unit price' })
  unitPrice: string;

  @ApiProperty({ description: 'Total price' })
  totalPrice: string;

  @ApiProperty({ description: 'Service date' })
  date: string;

  @ApiProperty({ description: 'Status', enum: ['PENDING', 'PAID'] })
  status: 'PENDING' | 'PAID';
}

export class CheckoutItemsDataDto {
  @ApiProperty({ description: 'Booking ID' })
  id: string;

  @ApiProperty({ description: 'Booking code' })
  bookingCode: string;

  @ApiProperty({ description: 'Guest name' })
  guestName: string;

  @ApiProperty({ description: 'Total amount' })
  totalAmount: number;

  @ApiProperty({ description: 'Payment status' })
  paymentStatus: string;
}

export class CheckoutItemsResponseDto {
  @ApiProperty({ type: CheckoutItemsDataDto })
  booking: CheckoutItemsDataDto;

  @ApiProperty({ type: [Object], description: 'List of rooms' })
  rooms: any[];

  @ApiProperty({ type: [AdditionalServiceDto], description: 'List of services' })
  services: AdditionalServiceDto[];

  @ApiProperty({ type: [Object], description: 'List of damages' })
  damages: any[];

  @ApiProperty({ description: 'Special requests', required: false })
  specialRequests?: string;
}

export class StartCheckoutResponseDto {
  @ApiProperty({ description: 'Booking ID' })
  bookingId: string;

  @ApiProperty({ description: 'Checkout status' })
  status: string;

  @ApiProperty({ description: 'Start time' })
  startTime: string;

  @ApiProperty({ description: 'Staff ID' })
  staffId: string;
}

export class CompleteCheckoutResponseDto {
  @ApiProperty({ description: 'Booking ID' })
  bookingId: string;

  @ApiProperty({ description: 'Checkout status' })
  status: string;

  @ApiProperty({ description: 'Completed time' })
  completedTime: string;

  @ApiProperty({ description: 'Final amount' })
  finalAmount: number;
}
