import { ApiProperty } from '@nestjs/swagger';
import {
  InvoiceDataItem,
  InvoiceItemData,
  GetPaymentInvoicesData,
} from '@hotel/contracts/payment';

export class FinancialBaseResponseDto {
  @ApiProperty({ description: 'Response status' })
  status: string;

  @ApiProperty({ description: 'Response message' })
  message: string;
}

// Re-export contract type with alias for backward compatibility
export { InvoiceItemData as InvoiceItemDto } from '@hotel/contracts/payment';

// Re-export contract type with alias for backward compatibility
export { InvoiceDataItem as InvoiceResponseDto } from '@hotel/contracts/payment';

export class CreateInvoiceResponseDto extends FinancialBaseResponseDto {
  @ApiProperty({ type: InvoiceDataItem, description: 'Created invoice data' })
  data: InvoiceDataItem;
}

// Re-export contract type with alias for backward compatibility
export { GetPaymentInvoicesData as InvoiceListResponseDto } from '@hotel/contracts/payment';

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
  @ApiProperty({ type: InvoiceDataItem, description: 'Updated invoice data' })
  data: InvoiceDataItem;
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