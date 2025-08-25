import { Injectable, HttpException, HttpStatus, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { NATS_SERVICE } from '../config/services';

// Response Types
export interface NatsResponse<T> {
  data?: T;
  status?: string;
  message?: string;
  error?: string;
}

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
  totalRevenue: number;
  paidInvoices: number;
  pendingInvoices: number;
  overdueInvoices: number;
  averageInvoiceAmount: number;
  totalOutstanding: number;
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
  constructor(
    @Inject(NATS_SERVICE) private readonly natsClient: ClientProxy,
  ) {}

  // Invoice operations
  async createInvoice(invoiceData: Omit<FinancialInvoice, 'id'>) {
    try {
      return await firstValueFrom(
        this.natsClient.send<NatsResponse<FinancialInvoice>, Omit<FinancialInvoice, 'id'>>('payment.invoice.create', invoiceData)
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  async getInvoices(params: { tenantId: string; hotelId?: string; status?: string; customerId?: string; page?: number; limit?: number }) {
    try {
      return await firstValueFrom(
        this.natsClient.send<NatsResponse<{ invoices: FinancialInvoice[]; total: number; page: number; limit: number }>, { tenantId: string; hotelId?: string; status?: string; customerId?: string; page?: number; limit?: number }>('payment.invoice.findAll', params)
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  async getInvoice(id: string, params: { tenantId: string; hotelId?: string }) {
    try {
      return await firstValueFrom(
        this.natsClient.send<NatsResponse<FinancialInvoice>, { id: string; tenantId: string; hotelId?: string }>('payment.invoice.findOne', { id, ...params })
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  async updateInvoice(id: string, invoiceData: Partial<FinancialInvoice>, params: { tenantId: string; hotelId?: string }) {
    try {
      return await firstValueFrom(
        this.natsClient.send<NatsResponse<FinancialInvoice>, { id: string; updateInvoiceDto: Partial<FinancialInvoice>; tenantId: string; hotelId?: string }>('payment.invoice.update', {
          id,
          updateInvoiceDto: invoiceData,
          ...params
        })
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  async deleteInvoice(id: string, params: { tenantId: string; hotelId?: string }) {
    try {
      return await firstValueFrom(
        this.natsClient.send<NatsResponse<{ success: boolean; message: string }>, { id: string; tenantId: string; hotelId?: string }>('payment.invoice.remove', { id, ...params })
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  async markInvoiceAsPaid(id: string, paidAmount: number, params: { tenantId: string; hotelId?: string; paidDate?: string }) {
    try {
      return await firstValueFrom(
        this.natsClient.send<NatsResponse<FinancialInvoice>, { id: string; paidAmount: number; tenantId: string; hotelId?: string; paidDate?: string }>('payment.invoice.markPaid', {
          id,
          paidAmount,
          ...params
        })
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  async getFinancialStats(params: { tenantId: string; hotelId?: string; startDate?: string; endDate?: string }) {
    try {
      return await firstValueFrom(
        this.natsClient.send<NatsResponse<FinancialStats>, { tenantId: string; hotelId?: string; startDate?: string; endDate?: string }>('payment.invoice.stats', params)
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  // Additional services operations
  async createAdditionalService(serviceData: Omit<AdditionalService, 'id'>) {
    try {
      return await firstValueFrom(
        this.natsClient.send<NatsResponse<AdditionalService>, Omit<AdditionalService, 'id'>>('additional-services.service.create', serviceData)
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  async getAdditionalServices(params: { tenantId: string; hotelId?: string; category?: ServiceCategory; isActive?: boolean; page?: number; limit?: number }) {
    try {
      return await firstValueFrom(
        this.natsClient.send<NatsResponse<{ services: AdditionalService[]; total: number; page: number; limit: number }>, { tenantId: string; hotelId?: string; category?: ServiceCategory; isActive?: boolean; page?: number; limit?: number }>('additional-services.service.findAll', params)
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  async getAdditionalService(id: string, params: { tenantId: string; hotelId?: string }) {
    try {
      return await firstValueFrom(
        this.natsClient.send<NatsResponse<AdditionalService>, { id: string; tenantId: string; hotelId?: string }>('additional-services.service.findOne', { id, ...params })
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  async updateAdditionalService(id: string, serviceData: Partial<AdditionalService>, params: { tenantId: string; hotelId?: string }) {
    try {
      return await firstValueFrom(
        this.natsClient.send<NatsResponse<AdditionalService>, { id: string; updateServiceDto: Partial<AdditionalService>; tenantId: string; hotelId?: string }>('additional-services.service.update', {
          id,
          updateServiceDto: serviceData,
          ...params
        })
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  async deleteAdditionalService(id: string, params: { tenantId: string; hotelId?: string }) {
    try {
      return await firstValueFrom(
        this.natsClient.send<NatsResponse<{ success: boolean; message: string }>, { id: string; tenantId: string; hotelId?: string }>('additional-services.service.remove', { id, ...params })
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  async getServiceCategories(params: { tenantId: string }) {
    try {
      // Return predefined categories from the enum
      return {
        data: {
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
            'OTHER'
          ] as ServiceCategory[]
        }
      };
    } catch (error) {
      this.handleError(error);
    }
  }

  // Service booking operations
  async createServiceBooking(bookingData: Omit<ServiceBooking, 'id'>) {
    try {
      return await firstValueFrom(
        this.natsClient.send<NatsResponse<ServiceBooking>, Omit<ServiceBooking, 'id'>>('additional-services.booking.create', bookingData)
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  async getServiceBookings(params: { tenantId: string; hotelId?: string; serviceId?: string; customerId?: string; status?: string; page?: number; limit?: number }) {
    try {
      return await firstValueFrom(
        this.natsClient.send<NatsResponse<{ bookings: ServiceBooking[]; total: number; page: number; limit: number }>, { tenantId: string; hotelId?: string; serviceId?: string; customerId?: string; status?: string; page?: number; limit?: number }>('additional-services.booking.findAll', params)
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  async getServiceBooking(id: string, params: { tenantId: string; hotelId?: string }) {
    try {
      return await firstValueFrom(
        this.natsClient.send<NatsResponse<ServiceBooking>, { id: string; tenantId: string; hotelId?: string }>('additional-services.booking.findOne', { id, ...params })
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  async updateServiceBooking(id: string, bookingData: Partial<ServiceBooking>, params: { tenantId: string; hotelId?: string }) {
    try {
      return await firstValueFrom(
        this.natsClient.send<NatsResponse<ServiceBooking>, { id: string; updateBookingDto: Partial<ServiceBooking>; tenantId: string; hotelId?: string }>('additional-services.booking.update', {
          id,
          updateBookingDto: bookingData,
          ...params
        })
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  async deleteServiceBooking(id: string, params: { tenantId: string; hotelId?: string }) {
    try {
      return await firstValueFrom(
        this.natsClient.send<NatsResponse<{ success: boolean; message: string }>, { id: string; tenantId: string; hotelId?: string }>('additional-services.booking.remove', { id, ...params })
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  async getAdditionalServicesStats(params: { tenantId: string; hotelId?: string; startDate?: string; endDate?: string }) {
    try {
      return await firstValueFrom(
        this.natsClient.send<NatsResponse<ServiceStats>, { tenantId: string; hotelId?: string; startDate?: string; endDate?: string }>('additional-services.stats', params)
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  async getAdditionalServicesDashboard(params: { tenantId: string; hotelId?: string }) {
    try {
      return await firstValueFrom(
        this.natsClient.send<NatsResponse<ServiceDashboard>, { tenantId: string; hotelId?: string }>('additional-services.dashboard', params)
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  private handleError(error: any) {
    if (error && error.message) {
      throw new HttpException(
        error.message || 'Financial service error',
        error.statusCode || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
    throw new HttpException(
      'Financial service unavailable',
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}