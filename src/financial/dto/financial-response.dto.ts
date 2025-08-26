import { ApiProperty } from '@nestjs/swagger';

export class FinancialBaseResponseDto {
  @ApiProperty({ description: 'Response status' })
  status: string;

  @ApiProperty({ description: 'Response message' })
  message: string;
}

export class InvoiceResponseDto {
  @ApiProperty({ description: 'Invoice ID' })
  id: string;

  @ApiProperty({ description: 'Invoice number' })
  invoiceNumber: string;

  @ApiProperty({ description: 'Booking ID' })
  bookingId: string;

  @ApiProperty({ description: 'Guest ID' })
  guestId: string;

  @ApiProperty({ description: 'Total amount' })
  totalAmount: number;

  @ApiProperty({ description: 'Currency' })
  currency: string;

  @ApiProperty({ description: 'Invoice status' })
  status: string;

  @ApiProperty({ description: 'Creation date' })
  createdAt: string;

  @ApiProperty({ description: 'Due date' })
  dueDate: string;

  @ApiProperty({ description: 'Items list' })
  items: InvoiceItemDto[];
}

export class InvoiceItemDto {
  @ApiProperty({ description: 'Item ID' })
  id: string;

  @ApiProperty({ description: 'Item description' })
  description: string;

  @ApiProperty({ description: 'Quantity' })
  quantity: number;

  @ApiProperty({ description: 'Unit price' })
  unitPrice: number;

  @ApiProperty({ description: 'Total amount' })
  totalAmount: number;
}

export class CreateInvoiceResponseDto extends FinancialBaseResponseDto {
  @ApiProperty({ type: InvoiceResponseDto, description: 'Created invoice data' })
  data: InvoiceResponseDto;
}

export class InvoiceListResponseDto extends FinancialBaseResponseDto {
  @ApiProperty({ type: [InvoiceResponseDto], description: 'List of invoices' })
  data: InvoiceResponseDto[];

  @ApiProperty({ description: 'Total count' })
  totalCount: number;

  @ApiProperty({ description: 'Current page' })
  currentPage: number;

  @ApiProperty({ description: 'Items per page' })
  limit: number;
}

export class FinancialStatsResponseDto extends FinancialBaseResponseDto {
  @ApiProperty({ description: 'Statistics data' })
  data: {
    totalRevenue: number;
    totalInvoices: number;
    paidInvoices: number;
    pendingInvoices: number;
    overdueInvoices: number;
    averageInvoiceValue: number;
    monthlyRevenue: number[];
    topServices: Array<{
      serviceName: string;
      revenue: number;
      count: number;
    }>;
  };
}

export class AdditionalServiceResponseDto {
  @ApiProperty({ description: 'Service ID' })
  id: string;

  @ApiProperty({ description: 'Service name' })
  name: string;

  @ApiProperty({ description: 'Service description' })
  description: string;

  @ApiProperty({ description: 'Service price' })
  price: number;

  @ApiProperty({ description: 'Service category' })
  category: string;

  @ApiProperty({ description: 'Is active' })
  isActive: boolean;

  @ApiProperty({ description: 'Creation date' })
  createdAt: string;
}

export class CreateServiceResponseDto extends FinancialBaseResponseDto {
  @ApiProperty({ type: AdditionalServiceResponseDto, description: 'Created service data' })
  data: AdditionalServiceResponseDto;
}

export class ServiceListResponseDto extends FinancialBaseResponseDto {
  @ApiProperty({ type: [AdditionalServiceResponseDto], description: 'List of services' })
  data: AdditionalServiceResponseDto[];

  @ApiProperty({ description: 'Total count' })
  totalCount: number;
}

export class ServiceCategoriesResponseDto extends FinancialBaseResponseDto {
  @ApiProperty({ description: 'Service categories' })
  data: Array<{
    category: string;
    count: number;
    totalRevenue: number;
  }>;
}

export class ServiceStatsResponseDto extends FinancialBaseResponseDto {
  @ApiProperty({ description: 'Service statistics' })
  data: {
    totalServices: number;
    activeServices: number;
    totalBookings: number;
    totalRevenue: number;
    averageServicePrice: number;
    popularServices: Array<{
      serviceName: string;
      bookingCount: number;
      revenue: number;
    }>;
  };
}

export class ServiceDashboardResponseDto extends FinancialBaseResponseDto {
  @ApiProperty({ description: 'Dashboard data' })
  data: {
    todayBookings: number;
    todayRevenue: number;
    weeklyGrowth: number;
    monthlyGrowth: number;
    recentBookings: Array<{
      id: string;
      serviceName: string;
      guestName: string;
      amount: number;
      status: string;
      createdAt: string;
    }>;
  };
}

export class ServiceBookingResponseDto {
  @ApiProperty({ description: 'Booking ID' })
  id: string;

  @ApiProperty({ description: 'Service ID' })
  serviceId: string;

  @ApiProperty({ description: 'Guest ID' })
  guestId: string;

  @ApiProperty({ description: 'Booking date' })
  bookingDate: string;

  @ApiProperty({ description: 'Total amount' })
  totalAmount: number;

  @ApiProperty({ description: 'Booking status' })
  status: string;

  @ApiProperty({ description: 'Notes' })
  notes: string;
}

export class CreateServiceBookingResponseDto extends FinancialBaseResponseDto {
  @ApiProperty({ type: ServiceBookingResponseDto, description: 'Created service booking data' })
  data: ServiceBookingResponseDto;
}

export class ServiceBookingListResponseDto extends FinancialBaseResponseDto {
  @ApiProperty({ type: [ServiceBookingResponseDto], description: 'List of service bookings' })
  data: ServiceBookingResponseDto[];

  @ApiProperty({ description: 'Total count' })
  totalCount: number;
}

export class UpdateInvoiceResponseDto extends FinancialBaseResponseDto {
  @ApiProperty({ type: InvoiceResponseDto, description: 'Updated invoice data' })
  data: InvoiceResponseDto;
}

export class DeleteInvoiceResponseDto extends FinancialBaseResponseDto {
  @ApiProperty({ description: 'Deletion confirmation' })
  data: {
    deleted: boolean;
    invoiceId: string;
  };
}

export class PayInvoiceResponseDto extends FinancialBaseResponseDto {
  @ApiProperty({ description: 'Payment confirmation' })
  data: {
    invoiceId: string;
    paidAmount: number;
    paymentDate: string;
    paymentMethod: string;
    status: string;
  };
}