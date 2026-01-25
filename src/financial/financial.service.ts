import { Injectable, HttpException, HttpStatus, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { NATS_SERVICE } from '../config/services';
import { natsMessageError, natsMessageSuccess, NatsResponse } from '../common/utils/nats-response.util';

export interface FinancialInvoice {
  id: string;
  tenantId: string;
  hotelId: string;
  customerId?: string;
  bookingId?: string;
  invoiceNumber: string;
  amount: number;
  currency: string;
  status: 'draft' | 'pending' | 'paid' | 'cancelled' | 'overdue';
  issueDate: string;
  dueDate: string;
  paidDate?: string;
  paidAmount?: number;
  items: InvoiceItem[];
  taxes: TaxItem[];
  discounts: DiscountItem[];
}

export interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  taxRate?: number;
}

export interface TaxItem {
  name: string;
  rate: number;
  amount: number;
}

export interface DiscountItem {
  name: string;
  type: 'percentage' | 'fixed';
  value: number;
  amount: number;
}

export interface AdditionalService {
  id: string;
  tenantId: string;
  hotelId: string;
  name: string;
  description?: string;
  category: ServiceCategory;
  price: number;
  currency: string;
  duration?: number;
  isActive: boolean;
  availableHours?: string;
}

export interface ServiceBooking {
  id: string;
  tenantId: string;
  hotelId: string;
  serviceId: string;
  customerId?: string;
  bookingId?: string;
  roomNumber?: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  requestedDate: string;
  completedDate?: string;
  notes?: string;
}

export interface FinancialStats {
  totalPayments: number;
  totalAmount: number;
  completedPayments: number;
  completedAmount: number;
  pendingPayments: number;
  pendingAmount: number;
  failedPayments: number;
  failedAmount: number;
  averagePaymentAmount: number;
  paymentMethods: Record<string, { count: number; amount: number }>;
  period: { startDate?: string; endDate?: string };
  tenantId: string;
  hotelId?: string;
}

export interface ServiceStats {
  totalBookings: number;
  totalRevenue: number;
  popularServices: { serviceId: string; serviceName: string; bookingCount: number }[];
  revenueByCategory: { [category: string]: number };
  completionRate: number;
}

export interface ServiceDashboard {
  todayBookings: number;
  weeklyRevenue: number;
  monthlyRevenue: number;
  topServices: { serviceId: string; serviceName: string; revenue: number }[];
  recentBookings: ServiceBooking[];
}

export type ServiceCategory =
  | 'ROOM_SERVICE'
  | 'SPA_WELLNESS'
  | 'TRANSPORTATION'
  | 'FOOD_BEVERAGE'
  | 'LAUNDRY_CLEANING'
  | 'BUSINESS_SERVICES'
  | 'ENTERTAINMENT'
  | 'CONCIERGE'
  | 'PET_SERVICES'
  | 'OTHER';

@Injectable()
export class FinancialService {
  constructor(@Inject(NATS_SERVICE) private readonly natsClient: ClientProxy) {}

  // Invoice operations
  async createInvoice(invoiceData: Omit<FinancialInvoice, 'id'>): Promise<NatsResponse<FinancialInvoice>> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<NatsResponse<FinancialInvoice>, Omit<FinancialInvoice, 'id'>>(
          'payment.invoice.create',
          invoiceData,
        ),
      );
      return response || natsMessageError<FinancialInvoice>('No response', 'No response from payment service');
    } catch (error) {
      return natsMessageError<FinancialInvoice>(error, 'Failed to create invoice');
    }
  }

  async getInvoices(params: {
    tenantId: string;
    hotelId?: string;
    status?: string;
    customerId?: string;
    page?: number;
    limit?: number;
  }): Promise<NatsResponse<{ data: FinancialInvoice[]; total: number; page: number; limit: number }>> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<
          NatsResponse<{ data: FinancialInvoice[]; total: number; page: number; limit: number }>,
          { tenantId: string; hotelId?: string; status?: string; customerId?: string; page?: number; limit?: number }
        >('payment.invoice.findAll', params),
      );
      return response || natsMessageError<{ data: FinancialInvoice[]; total: number; page: number; limit: number }>('No response', 'No response from payment service');
    } catch (error) {
      return natsMessageError<{ data: FinancialInvoice[]; total: number; page: number; limit: number }>(error, 'Failed to get invoices');
    }
  }

  async getInvoice(id: string, params: { tenantId: string; hotelId?: string }): Promise<NatsResponse<FinancialInvoice>> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<NatsResponse<FinancialInvoice>, { id: string; tenantId: string; hotelId?: string }>(
          'payment.invoice.findOne',
          { id, ...params },
        ),
      );
      return response || natsMessageError<FinancialInvoice>('No response', 'No response from payment service');
    } catch (error) {
      return natsMessageError<FinancialInvoice>(error, 'Failed to get invoice');
    }
  }

  async updateInvoice(
    id: string,
    invoiceData: Partial<FinancialInvoice>,
    params: { tenantId: string; hotelId?: string },
  ): Promise<NatsResponse<FinancialInvoice>> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<
          NatsResponse<FinancialInvoice>,
          { id: string; updateInvoiceDto: Partial<FinancialInvoice>; tenantId: string; hotelId?: string }
        >('payment.invoice.update', {
          id,
          updateInvoiceDto: invoiceData,
          ...params,
        }),
      );
      return response || natsMessageError<FinancialInvoice>('No response', 'No response from payment service');
    } catch (error) {
      return natsMessageError<FinancialInvoice>(error, 'Failed to update invoice');
    }
  }

  async deleteInvoice(id: string, params: { tenantId: string; hotelId?: string }): Promise<NatsResponse<{ success: boolean; message: string }>> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<
          NatsResponse<{ success: boolean; message: string }>,
          { id: string; tenantId: string; hotelId?: string }
        >('payment.invoice.remove', { id, ...params }),
      );
      return response || natsMessageError<{ success: boolean; message: string }>('No response', 'No response from payment service');
    } catch (error) {
      return natsMessageError<{ success: boolean; message: string }>(error, 'Failed to delete invoice');
    }
  }

  async markInvoiceAsPaid(
    id: string,
    paidAmount: number,
    params: { tenantId: string; hotelId?: string; paidDate?: string },
  ): Promise<NatsResponse<FinancialInvoice>> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<
          NatsResponse<FinancialInvoice>,
          { id: string; paidAmount: number; tenantId: string; hotelId?: string; paidDate?: string }
        >('payment.invoice.markPaid', {
          id,
          paidAmount,
          ...params,
        }),
      );
      return response || natsMessageError<FinancialInvoice>('No response', 'No response from payment service');
    } catch (error) {
      return natsMessageError<FinancialInvoice>(error, 'Failed to mark invoice as paid');
    }
  }

  async getFinancialStats(params: { tenantId: string; hotelId?: string; startDate?: string; endDate?: string }): Promise<NatsResponse<FinancialStats>> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<
          NatsResponse<FinancialStats>,
          { tenantId: string; hotelId?: string; startDate?: string; endDate?: string }
        >('payment.invoice.stats', params),
      );
      return response || natsMessageError<FinancialStats>('No response', 'No response from financial service');
    } catch (error) {
      return natsMessageError<FinancialStats>(error, 'Failed to get financial stats');
    }
  }

  // Additional services operations
  async createAdditionalService(serviceData: Omit<AdditionalService, 'id'>): Promise<NatsResponse<AdditionalService>> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<NatsResponse<AdditionalService>, Omit<AdditionalService, 'id'>>(
          'additional-services.service.create',
          serviceData,
        ),
      );
      
      return response || natsMessageError<AdditionalService>('No response', 'No response from additional services');
    } catch (error) {
      return natsMessageError<AdditionalService>(error, 'Failed to create additional service');
    }
  }

  async getAdditionalServices(params: {
    tenantId: string;
    hotelId?: string;
    category?: ServiceCategory;
    isActive?: boolean;
    page?: number;
    limit?: number;
  }): Promise<NatsResponse<{ services: AdditionalService[]; total: number; page: number; limit: number }>> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<
          NatsResponse<{ services: AdditionalService[]; total: number; page: number; limit: number }>,
          {
            tenantId: string;
            hotelId?: string;
            category?: ServiceCategory;
            isActive?: boolean;
            page?: number;
            limit?: number;
          }
        >('additional-services.service.findAll', params),
      );
      
      return response || natsMessageError<{ services: AdditionalService[]; total: number; page: number; limit: number }>('No response', 'No response from additional services');
    } catch (error) {
      return natsMessageError<{ services: AdditionalService[]; total: number; page: number; limit: number }>(error, 'Failed to get additional services');
    }
  }

  async getAdditionalService(id: string, params: { tenantId: string; hotelId?: string }): Promise<NatsResponse<AdditionalService>> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<NatsResponse<AdditionalService>, { id: string; tenantId: string; hotelId?: string }>(
          'additional-services.service.findOne',
          { id, ...params },
        ),
      );
      
      return response || natsMessageError<AdditionalService>('No response', 'No response from additional services');
    } catch (error) {
      return natsMessageError<AdditionalService>(error, 'Failed to get additional service');
    }
  }

  async updateAdditionalService(
    id: string,
    serviceData: Partial<AdditionalService>,
    params: { tenantId: string; hotelId?: string },
  ): Promise<NatsResponse<AdditionalService>> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<
          NatsResponse<AdditionalService>,
          { id: string; updateServiceDto: Partial<AdditionalService>; tenantId: string; hotelId?: string }
        >('additional-services.service.update', {
          id,
          updateServiceDto: serviceData,
          ...params,
        }),
      );
      
      return response || natsMessageError<AdditionalService>('No response', 'No response from additional services');
    } catch (error) {
      return natsMessageError<AdditionalService>(error, 'Failed to update additional service');
    }
  }

  async deleteAdditionalService(id: string, params: { tenantId: string; hotelId?: string }): Promise<NatsResponse<{ success: boolean; message: string }>> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<
          NatsResponse<{ success: boolean; message: string }>,
          { id: string; tenantId: string; hotelId?: string }
        >('additional-services.service.remove', { id, ...params }),
      );
      
      return response || natsMessageError<{ success: boolean; message: string }>('No response', 'No response from additional services');
    } catch (error) {
      return natsMessageError<{ success: boolean; message: string }>(error, 'Failed to delete additional service');
    }
  }

  async getServiceCategories(params: { tenantId: string }): Promise<NatsResponse<{ categories: ServiceCategory[] }>> {
    try {
      // Return predefined categories from the enum in NatsResponse format
      return natsMessageSuccess({
        categories: [
          'ROOM_SERVICE',
          'SPA_WELLNESS',
          'TRANSPORTATION',
          'FOOD_BEVERAGE',
          'LAUNDRY_CLEANING',
          'BUSINESS_SERVICES',
          'ENTERTAINMENT',
          'CONCIERGE',
          'PET_SERVICES',
          'OTHER',
        ] as ServiceCategory[],
      });
    } catch (error) {
      return natsMessageError<{ categories: ServiceCategory[] }>(error, 'Failed to get service categories');
    }
  }

  // Service booking operations
  async createServiceBooking(bookingData: Omit<ServiceBooking, 'id'>): Promise<NatsResponse<ServiceBooking>> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<NatsResponse<ServiceBooking>, Omit<ServiceBooking, 'id'>>(
          'additional-services.booking.create',
          bookingData,
        ),
      );
      
      return response || natsMessageError<ServiceBooking>('No response', 'No response from additional services');
    } catch (error) {
      return natsMessageError<ServiceBooking>(error, 'Failed to create service booking');
    }
  }

  async getServiceBookings(params: {
    tenantId: string;
    hotelId?: string;
    serviceId?: string;
    customerId?: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<NatsResponse<{ bookings: ServiceBooking[]; total: number; page: number; limit: number }>> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<
          NatsResponse<{ bookings: ServiceBooking[]; total: number; page: number; limit: number }>,
          {
            tenantId: string;
            hotelId?: string;
            serviceId?: string;
            customerId?: string;
            status?: string;
            page?: number;
            limit?: number;
          }
        >('additional-services.booking.findAll', params),
      );
      
      return response || natsMessageError<{ bookings: ServiceBooking[]; total: number; page: number; limit: number }>('No response', 'No response from additional services');
    } catch (error) {
      return natsMessageError<{ bookings: ServiceBooking[]; total: number; page: number; limit: number }>(error, 'Failed to get service bookings');
    }
  }

  async getServiceBooking(id: string, params: { tenantId: string; hotelId?: string }): Promise<NatsResponse<ServiceBooking>> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<NatsResponse<ServiceBooking>, { id: string; tenantId: string; hotelId?: string }>(
          'additional-services.booking.findOne',
          { id, ...params },
        ),
      );
      
      return response || natsMessageError<ServiceBooking>('No response', 'No response from additional services');
    } catch (error) {
      return natsMessageError<ServiceBooking>(error, 'Failed to get service booking');
    }
  }

  async updateServiceBooking(
    id: string,
    bookingData: Partial<ServiceBooking>,
    params: { tenantId: string; hotelId?: string },
  ): Promise<NatsResponse<ServiceBooking>> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<
          NatsResponse<ServiceBooking>,
          { id: string; updateBookingDto: Partial<ServiceBooking>; tenantId: string; hotelId?: string }
        >('additional-services.booking.update', {
          id,
          updateBookingDto: bookingData,
          ...params,
        }),
      );
      
      return response || natsMessageError<ServiceBooking>('No response', 'No response from additional services');
    } catch (error) {
      return natsMessageError<ServiceBooking>(error, 'Failed to update service booking');
    }
  }

  async deleteServiceBooking(id: string, params: { tenantId: string; hotelId?: string }): Promise<NatsResponse<{ success: boolean; message: string }>> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<
          NatsResponse<{ success: boolean; message: string }>,
          { id: string; tenantId: string; hotelId?: string }
        >('additional-services.booking.remove', { id, ...params }),
      );
      
      return response || natsMessageError<{ success: boolean; message: string }>('No response', 'No response from additional services');
    } catch (error) {
      return natsMessageError<{ success: boolean; message: string }>(error, 'Failed to delete service booking');
    }
  }

  async getAdditionalServicesStats(params: {
    tenantId: string;
    hotelId?: string;
    startDate?: string;
    endDate?: string;
  }): Promise<NatsResponse<ServiceStats>> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<
          NatsResponse<ServiceStats>,
          { tenantId: string; hotelId?: string; startDate?: string; endDate?: string }
        >('additional-services.stats', params),
      );
      
      return response || natsMessageError<ServiceStats>('No response', 'No response from additional services');
    } catch (error) {
      return natsMessageError<ServiceStats>(error, 'Failed to get additional services stats');
    }
  }

  async getAdditionalServicesDashboard(params: { tenantId: string; hotelId?: string }): Promise<NatsResponse<ServiceDashboard>> {
    // TODO: Feature not yet implemented - handler missing in financial-service
    // Pattern: 'additional-services.dashboard'
    return natsMessageError<ServiceDashboard>(
      'NOT_IMPLEMENTED',
      'Additional services dashboard feature is not yet implemented. Please use the stats and list endpoints separately. Contact system administrator for more information.',
    );

    /* Commented out until handler is implemented in financial-service
    try {
      const response = await firstValueFrom(
        this.natsClient.send<NatsResponse<ServiceDashboard>, { tenantId: string; hotelId?: string }>(
          'additional-services.dashboard',
          params,
        ),
      );

      return response || natsMessageError<ServiceDashboard>('No response', 'No response from additional services');
    } catch (error) {
      return natsMessageError<ServiceDashboard>(error, 'Failed to get additional services dashboard');
    }
    */
  }

  async sendInvoice(
    id: string,
    params: { tenantId: string; hotelId?: string; email?: string },
  ): Promise<NatsResponse<{ success: boolean; message: string; invoiceId: string }>> {
    // TODO: Feature not yet implemented - handler missing in payment-service
    // Pattern: 'payment.invoice.send'
    return natsMessageError<{ success: boolean; message: string; invoiceId: string }>(
      'NOT_IMPLEMENTED',
      'Send invoice email feature is not yet implemented. This feature requires email service integration. Please contact system administrator.',
    );

    /* Commented out until handler is implemented in payment-service
    try {
      const response = await firstValueFrom(
        this.natsClient.send<
          NatsResponse<{ success: boolean; message: string; invoiceId: string }>,
          { id: string; tenantId: string; hotelId?: string; email?: string }
        >('payment.invoice.send', {
          id,
          ...params,
        }),
      );
      return response || natsMessageError<{ success: boolean; message: string; invoiceId: string }>('No response', 'No response from payment service');
    } catch (error) {
      return natsMessageError<{ success: boolean; message: string; invoiceId: string }>(error, 'Failed to send invoice');
    }
    */
  }

  async getInvoicePdf(
    id: string,
    params: { tenantId: string; hotelId?: string },
  ): Promise<NatsResponse<Buffer>> {
    // TODO: Feature not yet implemented - handler missing in payment-service
    // Pattern: 'payment.invoice.pdf'
    return natsMessageError<Buffer>(
      'NOT_IMPLEMENTED',
      'Download invoice PDF feature is not yet implemented. This feature requires PDF generation library integration. Please contact system administrator.',
    );

    /* Commented out until handler is implemented in payment-service
    try {
      const response = await firstValueFrom(
        this.natsClient.send<NatsResponse<Buffer>, { id: string; tenantId: string; hotelId?: string }>(
          'payment.invoice.pdf',
          { id, ...params },
        ),
      );
      return response || natsMessageError<Buffer>('No response', 'No response from payment service');
    } catch (error) {
      return natsMessageError<Buffer>(error, 'Failed to get invoice PDF');
    }
    */
  }

  private handleError(error: any) {
    if (error && error.message) {
      throw new HttpException(
        error.message || 'Financial service error',
        error.statusCode || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
    throw new HttpException('Financial service unavailable', HttpStatus.SERVICE_UNAVAILABLE);
  }
}
