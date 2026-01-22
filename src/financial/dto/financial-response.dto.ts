import { ApiProperty } from '@nestjs/swagger';

export class FinancialBaseResponseDto {
  @ApiProperty({ description: 'Response status' })
  status: string;

  @ApiProperty({ description: 'Response message' })
  message: string;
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

  @ApiProperty({ description: 'Amount' })
  amount: number;

  @ApiProperty({ description: 'Subtotal' })
  subtotal: number;

  @ApiProperty({ description: 'Tax amount' })
  taxAmount: number;

  @ApiProperty({ description: 'Tax rate' })
  taxRate: number;

  @ApiProperty({ description: 'Discount' })
  discount: number;

  @ApiProperty({ description: 'Total' })
  total: number;
}

export class InvoiceResponseDto {
  @ApiProperty({ description: 'Invoice ID' })
  id: string;

  @ApiProperty({ description: 'Invoice number' })
  invoiceNumber: string;

  @ApiProperty({ description: 'Booking ID', required: false })
  bookingId?: string;

  @ApiProperty({ description: 'Booking code', required: false })
  bookingCode?: string;

  @ApiProperty({ description: 'Customer ID', required: false })
  customerId?: string;

  @ApiProperty({ description: 'Guest name', required: false })
  guestName?: string;

  @ApiProperty({ description: 'Guest email', required: false })
  guestEmail?: string;

  @ApiProperty({ description: 'Customer name', required: false })
  customerName?: string;

  @ApiProperty({ description: 'Customer address', required: false })
  customerAddress?: string;

  @ApiProperty({ description: 'Customer tax code', required: false })
  customerTaxCode?: string;

  @ApiProperty({ description: 'Amount' })
  amount: number;

  @ApiProperty({ description: 'Subtotal' })
  subtotal: number;

  @ApiProperty({ description: 'Tax amount' })
  taxAmount: number;

  @ApiProperty({ description: 'Tax rate' })
  taxRate: number;

  @ApiProperty({ description: 'Discount' })
  discount: number;

  @ApiProperty({ description: 'Total amount' })
  totalAmount: number;

  @ApiProperty({ description: 'Total' })
  total: number;

  @ApiProperty({ description: 'Paid amount', required: false })
  paidAmount?: number;

  @ApiProperty({ description: 'Remaining amount', required: false })
  remainingAmount?: number;

  @ApiProperty({ description: 'Currency' })
  currency: string;

  @ApiProperty({ description: 'Invoice status' })
  status: string;

  @ApiProperty({ description: 'Payment status' })
  paymentStatus: string;

  @ApiProperty({ description: 'Due date', required: false })
  dueDate?: string;

  @ApiProperty({ description: 'Issued date', required: false })
  issuedDate?: string;

  @ApiProperty({ description: 'Issued at', required: false })
  issuedAt?: string;

  @ApiProperty({ description: 'Paid at', required: false })
  paidAt?: string;

  @ApiProperty({ description: 'Notes', required: false })
  notes?: string;

  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID', required: false })
  hotelId?: string;

  @ApiProperty({ description: 'Creation date' })
  createdAt: string;

  @ApiProperty({ description: 'Updated date' })
  updatedAt: string;

  @ApiProperty({ description: 'Items list', type: [InvoiceItemDto], required: false })
  items?: InvoiceItemDto[];
}

export class CreateInvoiceResponseDto extends FinancialBaseResponseDto {
  @ApiProperty({ type: InvoiceResponseDto, description: 'Created invoice data' })
  data: InvoiceResponseDto;
}

export class InvoiceListResponseDto {
  @ApiProperty({ type: [InvoiceResponseDto], description: 'List of invoices' })
  data: InvoiceResponseDto[];

  @ApiProperty({ description: 'Total count' })
  total: number;

  @ApiProperty({ description: 'Current page' })
  page: number;

  @ApiProperty({ description: 'Items per page' })
  limit: number;
}

export class FinancialStatsDataDto {
  @ApiProperty({ description: 'Total number of payments' })
  totalPayments: number;

  @ApiProperty({ description: 'Total payment amount' })
  totalAmount: number;

  @ApiProperty({ description: 'Number of completed payments' })
  completedPayments: number;

  @ApiProperty({ description: 'Total amount of completed payments' })
  completedAmount: number;

  @ApiProperty({ description: 'Number of pending payments' })
  pendingPayments: number;

  @ApiProperty({ description: 'Total amount of pending payments' })
  pendingAmount: number;

  @ApiProperty({ description: 'Number of failed payments' })
  failedPayments: number;

  @ApiProperty({ description: 'Total amount of failed payments' })
  failedAmount: number;

  @ApiProperty({ description: 'Average payment amount' })
  averagePaymentAmount: number;

  @ApiProperty({ description: 'Payment methods breakdown' })
  paymentMethods: Record<string, { count: number; amount: number }>;

  @ApiProperty({ description: 'Period of statistics' })
  period: { startDate?: string; endDate?: string };

  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID', required: false })
  hotelId?: string;

  @ApiProperty({ description: 'Total revenue (completed payments)', required: false })
  totalRevenue?: number;

  @ApiProperty({ description: 'Total outstanding (pending payments)', required: false })
  totalOutstanding?: number;

  @ApiProperty({ description: 'Total paid amount', required: false })
  totalPaid?: number;

  @ApiProperty({ description: 'Total invoice count', required: false })
  invoiceCount?: number;

  @ApiProperty({ description: 'Overdue invoice count', required: false })
  overdueCount?: number;
}

export class FinancialStatsResponseDto {
  @ApiProperty({ description: 'Total number of payments' })
  totalPayments: number;

  @ApiProperty({ description: 'Total payment amount' })
  totalAmount: number;

  @ApiProperty({ description: 'Number of completed payments' })
  completedPayments: number;

  @ApiProperty({ description: 'Total amount of completed payments' })
  completedAmount: number;

  @ApiProperty({ description: 'Number of pending payments' })
  pendingPayments: number;

  @ApiProperty({ description: 'Total amount of pending payments' })
  pendingAmount: number;

  @ApiProperty({ description: 'Number of failed payments' })
  failedPayments: number;

  @ApiProperty({ description: 'Total amount of failed payments' })
  failedAmount: number;

  @ApiProperty({ description: 'Average payment amount' })
  averagePaymentAmount: number;

  @ApiProperty({ description: 'Payment methods breakdown' })
  paymentMethods: Record<string, { count: number; amount: number }>;

  @ApiProperty({ description: 'Period of statistics' })
  period: { startDate?: string; endDate?: string };

  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID', required: false })
  hotelId?: string;
}

export class FinancialStatsResponseDtoWrapped extends FinancialBaseResponseDto {
  @ApiProperty({ type: FinancialStatsDataDto, description: 'Financial statistics data' })
  data: FinancialStatsDataDto;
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

export class ServiceListResponseDtoWrapped extends FinancialBaseResponseDto {
  @ApiProperty({ type: [AdditionalServiceResponseDto], description: 'List of services' })
  data: AdditionalServiceResponseDto[];

  @ApiProperty({ description: 'Total count' })
  totalCount: number;
}

export class ServiceListResponseDto {
  @ApiProperty({ type: [AdditionalServiceResponseDto], description: 'List of services' })
  data: AdditionalServiceResponseDto[];

  @ApiProperty({ description: 'Total count' })
  totalCount: number;
}

export class ServiceCategoryDataDto {
  @ApiProperty({ description: 'Category name' })
  category: string;

  @ApiProperty({ description: 'Count of services' })
  count: number;

  @ApiProperty({ description: 'Total revenue' })
  totalRevenue: number;
}

export class ServiceCategoriesResponseDtoWrapped extends FinancialBaseResponseDto {
  @ApiProperty({ type: [ServiceCategoryDataDto], description: 'Service categories' })
  data: ServiceCategoryDataDto[];
}

export class ServiceCategoriesResponseDto {
  @ApiProperty({ type: [ServiceCategoryDataDto], description: 'Service categories' })
  data: ServiceCategoryDataDto[];
}

export class PopularServiceDto {
  @ApiProperty({ description: 'Service name' })
  serviceName: string;

  @ApiProperty({ description: 'Booking count' })
  bookingCount: number;

  @ApiProperty({ description: 'Revenue' })
  revenue: number;
}

export class FinancialServiceStatsDataDto {
  @ApiProperty({ description: 'Total services' })
  totalServices: number;

  @ApiProperty({ description: 'Active services' })
  activeServices: number;

  @ApiProperty({ description: 'Total bookings' })
  totalBookings: number;

  @ApiProperty({ description: 'Total revenue' })
  totalRevenue: number;

  @ApiProperty({ description: 'Average service price' })
  averageServicePrice: number;

  @ApiProperty({ type: [PopularServiceDto], description: 'Popular services' })
  popularServices: PopularServiceDto[];
}

export class FinancialServiceStatsResponseDtoWrapped extends FinancialBaseResponseDto {
  @ApiProperty({ type: FinancialServiceStatsDataDto, description: 'Service statistics' })
  data: FinancialServiceStatsDataDto;
}

export class FinancialServiceStatsResponseDto {
  @ApiProperty({ description: 'Total services' })
  totalServices: number;

  @ApiProperty({ description: 'Active services' })
  activeServices: number;

  @ApiProperty({ description: 'Total bookings' })
  totalBookings: number;

  @ApiProperty({ description: 'Total revenue' })
  totalRevenue: number;

  @ApiProperty({ description: 'Average service price' })
  averageServicePrice: number;

  @ApiProperty({ type: [PopularServiceDto], description: 'Popular services' })
  popularServices: PopularServiceDto[];
}

export class RecentBookingDto {
  @ApiProperty({ description: 'Booking ID' })
  id: string;

  @ApiProperty({ description: 'Service name' })
  serviceName: string;

  @ApiProperty({ description: 'Guest name' })
  guestName: string;

  @ApiProperty({ description: 'Amount' })
  amount: number;

  @ApiProperty({ description: 'Status' })
  status: string;

  @ApiProperty({ description: 'Created date' })
  createdAt: string;
}

export class ServiceDashboardDataDto {
  @ApiProperty({ description: 'Today bookings' })
  todayBookings: number;

  @ApiProperty({ description: 'Today revenue' })
  todayRevenue: number;

  @ApiProperty({ description: 'Weekly growth' })
  weeklyGrowth: number;

  @ApiProperty({ description: 'Monthly growth' })
  monthlyGrowth: number;

  @ApiProperty({ type: [RecentBookingDto], description: 'Recent bookings' })
  recentBookings: RecentBookingDto[];
}

export class ServiceDashboardResponseDtoWrapped extends FinancialBaseResponseDto {
  @ApiProperty({ type: ServiceDashboardDataDto, description: 'Dashboard data' })
  data: ServiceDashboardDataDto;
}

export class ServiceDashboardResponseDto {
  @ApiProperty({ description: 'Today bookings' })
  todayBookings: number;

  @ApiProperty({ description: 'Today revenue' })
  todayRevenue: number;

  @ApiProperty({ description: 'Weekly growth' })
  weeklyGrowth: number;

  @ApiProperty({ description: 'Monthly growth' })
  monthlyGrowth: number;

  @ApiProperty({ type: [RecentBookingDto], description: 'Recent bookings' })
  recentBookings: RecentBookingDto[];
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

export class CreateFinancialServiceBookingResponseDtoWrapped extends FinancialBaseResponseDto {
  @ApiProperty({ type: ServiceBookingResponseDto, description: 'Created service booking data' })
  data: ServiceBookingResponseDto;
}

export class CreateFinancialServiceBookingResponseDto {
  @ApiProperty({ type: ServiceBookingResponseDto, description: 'Created service booking data' })
  data: ServiceBookingResponseDto;
}

export class FinancialServiceBookingListResponseDtoWrapped extends FinancialBaseResponseDto {
  @ApiProperty({ type: [ServiceBookingResponseDto], description: 'List of service bookings' })
  data: ServiceBookingResponseDto[];

  @ApiProperty({ description: 'Total count' })
  totalCount: number;
}

export class FinancialServiceBookingListResponseDto {
  @ApiProperty({ type: [ServiceBookingResponseDto], description: 'List of service bookings' })
  data: ServiceBookingResponseDto[];

  @ApiProperty({ description: 'Total count' })
  totalCount: number;
}

export class DeleteServiceSuccessDto {
  @ApiProperty({ description: 'Deletion success indicator' })
  success: boolean;

  @ApiProperty({ description: 'Deletion confirmation message' })
  message: string;
}

export class DeleteServiceBookingSuccessDto {
  @ApiProperty({ description: 'Deletion success indicator' })
  success: boolean;

  @ApiProperty({ description: 'Deletion confirmation message' })
  message: string;
}

export class UpdateInvoiceResponseDto extends FinancialBaseResponseDto {
  @ApiProperty({ type: InvoiceResponseDto, description: 'Updated invoice data' })
  data: InvoiceResponseDto;
}

export class DeleteInvoiceSuccessDto {
  @ApiProperty({ description: 'Deletion success indicator' })
  success: boolean;

  @ApiProperty({ description: 'Deletion confirmation message' })
  message: string;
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

export class SendInvoiceResponseDto {
  @ApiProperty({ description: 'Operation success status' })
  success: boolean;

  @ApiProperty({ description: 'Confirmation message' })
  message: string;

  @ApiProperty({ description: 'Invoice ID that was sent' })
  invoiceId: string;
}