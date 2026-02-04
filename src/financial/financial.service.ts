import { Injectable, HttpException, HttpStatus, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { NATS_SERVICE } from '../config/services';
import { natsMessageError, natsMessageSuccess, NatsResponse } from '../common/utils/nats-response.util';
// Invoice contracts from payment module
import {
  PaymentCreateInvoiceNatsRequest as CreateInvoiceNatsRequest,
  PaymentCreateInvoiceNatsResponse as CreateInvoiceNatsResponse,
  GetInvoicesNatsRequest,
  GetInvoicesNatsResponse,
  GetInvoiceNatsRequest,
  GetInvoiceNatsResponse,
  UpdateInvoiceStatusNatsRequest,
  UpdateInvoiceStatusNatsResponse,
  SendInvoiceNatsRequest,
  SendInvoiceNatsResponse,
  SendInvoiceData,
  DownloadInvoicePdfNatsRequest as GetInvoicePdfNatsRequest,
  DownloadInvoicePdfNatsResponse as GetInvoicePdfNatsResponse,
  GetPaymentStatsNatsRequest as GetFinancialStatsNatsRequest,
  GetPaymentStatsNatsResponse as GetFinancialStatsNatsResponse,
  CreateInvoiceData,
  GetPaymentInvoicesData,
  PaymentStatsData,
} from '@hotel/contracts/payment';

// Additional services and booking contracts from financial module
import {
  CreateAdditionalServiceNatsRequest,
  CreateAdditionalServiceNatsResponse,
  GetAdditionalServicesNatsRequest,
  GetAdditionalServicesNatsResponse,
  GetAdditionalServiceNatsRequest,
  GetAdditionalServiceNatsResponse,
  UpdateAdditionalServiceNatsRequest,
  UpdateAdditionalServiceNatsResponse,
  DeleteAdditionalServiceNatsRequest,
  DeleteAdditionalServiceNatsResponse,
  GetAdditionalServiceCategoriesNatsRequest,
  GetAdditionalServiceCategoriesNatsResponse,
  GetAdditionalServiceStatsNatsRequest,
  GetAdditionalServiceStatsNatsResponse,
  GetAdditionalServiceDashboardNatsRequest,
  GetAdditionalServiceDashboardNatsResponse,
  CreateAdditionalServiceBookingNatsRequest,
  CreateAdditionalServiceBookingNatsResponse,
  GetAdditionalServiceBookingsNatsRequest,
  GetAdditionalServiceBookingsNatsResponse,
  GetAdditionalServiceBookingNatsRequest,
  GetAdditionalServiceBookingNatsResponse,
  UpdateAdditionalServiceBookingNatsRequest,
  UpdateAdditionalServiceBookingNatsResponse,
  DeleteAdditionalServiceBookingNatsRequest,
  DeleteAdditionalServiceBookingNatsResponse,
  CancelAdditionalServiceBookingNatsRequest,
  CancelAdditionalServiceBookingNatsResponse,
  AdditionalServiceData,
  AdditionalServiceBookingData,
} from '@hotel/contracts/financial';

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
  async createInvoice(invoiceData: CreateInvoiceNatsRequest): Promise<CreateInvoiceNatsResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<CreateInvoiceNatsResponse, CreateInvoiceNatsRequest>(
          'payment.invoice.create',
          invoiceData,
        ),
      );
      return response || natsMessageError<CreateInvoiceData>('No response', 'No response from payment service');
    } catch (error) {
      return natsMessageError<CreateInvoiceData>(error, 'Failed to create invoice');
    }
  }

  async getInvoices(params: GetInvoicesNatsRequest): Promise<GetInvoicesNatsResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<GetInvoicesNatsResponse, GetInvoicesNatsRequest>(
          'payment.invoice.findAll',
          params,
        ),
      );
      return response || natsMessageError<any>('No response', 'No response from payment service');
    } catch (error) {
      return natsMessageError<any>(error, 'Failed to get invoices');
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

  async updateInvoiceStatus(params: UpdateInvoiceStatusNatsRequest): Promise<UpdateInvoiceStatusNatsResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<UpdateInvoiceStatusNatsResponse, UpdateInvoiceStatusNatsRequest>(
          'payment.invoice.updateStatus',
          params,
        ),
      );
      return response || natsMessageError<any>('No response', 'No response from payment service');
    } catch (error) {
      return natsMessageError<any>(error, 'Failed to update invoice status');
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

  async getFinancialStats(params: GetFinancialStatsNatsRequest): Promise<GetFinancialStatsNatsResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<GetFinancialStatsNatsResponse, GetFinancialStatsNatsRequest>(
          'payment.invoice.stats',
          params,
        ),
      );
      return response || natsMessageError<PaymentStatsData>('No response', 'No response from financial service');
    } catch (error) {
      return natsMessageError<PaymentStatsData>(error, 'Failed to get financial stats');
    }
  }

  // Additional services operations
  async createAdditionalService(params: CreateAdditionalServiceNatsRequest): Promise<CreateAdditionalServiceNatsResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<CreateAdditionalServiceNatsResponse, CreateAdditionalServiceNatsRequest>(
          'additional-services.service.create',
          params,
        ),
      );
      return response || natsMessageError<AdditionalServiceData>('No response', 'No response from financial service');
    } catch (error) {
      return natsMessageError<AdditionalServiceData>(error, 'Failed to create additional service');
    }
  }

  async getAdditionalServices(params: GetAdditionalServicesNatsRequest): Promise<GetAdditionalServicesNatsResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<GetAdditionalServicesNatsResponse, GetAdditionalServicesNatsRequest>(
          'additional-services.service.findAll',
          params,
        ),
      );
      
      return response || natsMessageError<any>('No response', 'No response from additional services');
    } catch (error) {
      return natsMessageError<any>(error, 'Failed to get additional services');
    }
  }

  async getAdditionalService(params: GetAdditionalServiceNatsRequest): Promise<GetAdditionalServiceNatsResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<GetAdditionalServiceNatsResponse, GetAdditionalServiceNatsRequest>(
          'additional-services.service.findOne',
          params,
        ),
      );
      
      return response || natsMessageError<AdditionalServiceData>('No response', 'No response from additional services');
    } catch (error) {
      return natsMessageError<AdditionalServiceData>(error, 'Failed to get additional service');
    }
  }

  async updateAdditionalService(params: UpdateAdditionalServiceNatsRequest): Promise<UpdateAdditionalServiceNatsResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<UpdateAdditionalServiceNatsResponse, UpdateAdditionalServiceNatsRequest>(
          'additional-services.service.update',
          params,
        ),
      );
      
      return response || natsMessageError<AdditionalServiceData>('No response', 'No response from additional services');
    } catch (error) {
      return natsMessageError<AdditionalServiceData>(error, 'Failed to update additional service');
    }
  }

  async deleteAdditionalService(params: DeleteAdditionalServiceNatsRequest): Promise<DeleteAdditionalServiceNatsResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<DeleteAdditionalServiceNatsResponse, DeleteAdditionalServiceNatsRequest>(
          'additional-services.service.remove',
          params,
        ),
      );
      
      return response || natsMessageError<any>('No response', 'No response from additional services');
    } catch (error) {
      return natsMessageError<any>(error, 'Failed to delete additional service');
    }
  }

  async getServiceCategories(params: GetAdditionalServiceCategoriesNatsRequest): Promise<GetAdditionalServiceCategoriesNatsResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<GetAdditionalServiceCategoriesNatsResponse, GetAdditionalServiceCategoriesNatsRequest>(
          'additional-services.service.categories',
          params,
        ),
      );
      return response || natsMessageError<any>('No response', 'No response from additional services');
    } catch (error) {
      return natsMessageError<any>(error, 'Failed to get service categories');
    }
  }

  // Service booking operations
  async createServiceBooking(params: CreateAdditionalServiceBookingNatsRequest): Promise<CreateAdditionalServiceBookingNatsResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<CreateAdditionalServiceBookingNatsResponse, CreateAdditionalServiceBookingNatsRequest>(
          'additional-services.booking.create',
          params,
        ),
      );
      
      return response || natsMessageError<AdditionalServiceBookingData>('No response', 'No response from additional services');
    } catch (error) {
      return natsMessageError<AdditionalServiceBookingData>(error, 'Failed to create service booking');
    }
  }

  async getServiceBookings(params: GetAdditionalServiceBookingsNatsRequest): Promise<GetAdditionalServiceBookingsNatsResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<GetAdditionalServiceBookingsNatsResponse, GetAdditionalServiceBookingsNatsRequest>(
          'additional-services.booking.findAll',
          params,
        ),
      );
      
      return response || natsMessageError<any>('No response', 'No response from additional services');
    } catch (error) {
      return natsMessageError<any>(error, 'Failed to get service bookings');
    }
  }

  async getServiceBooking(params: GetAdditionalServiceBookingNatsRequest): Promise<GetAdditionalServiceBookingNatsResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<GetAdditionalServiceBookingNatsResponse, GetAdditionalServiceBookingNatsRequest>(
          'additional-services.booking.findOne',
          params,
        ),
      );
      
      return response || natsMessageError<AdditionalServiceBookingData>('No response', 'No response from additional services');
    } catch (error) {
      return natsMessageError<AdditionalServiceBookingData>(error, 'Failed to get service booking');
    }
  }

  async updateServiceBooking(params: UpdateAdditionalServiceBookingNatsRequest): Promise<UpdateAdditionalServiceBookingNatsResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<UpdateAdditionalServiceBookingNatsResponse, UpdateAdditionalServiceBookingNatsRequest>(
          'additional-services.booking.update',
          params,
        ),
      );
      
      return response || natsMessageError<AdditionalServiceBookingData>('No response', 'No response from additional services');
    } catch (error) {
      return natsMessageError<AdditionalServiceBookingData>(error, 'Failed to update service booking');
    }
  }

  async deleteServiceBooking(params: DeleteAdditionalServiceBookingNatsRequest): Promise<DeleteAdditionalServiceBookingNatsResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<DeleteAdditionalServiceBookingNatsResponse, DeleteAdditionalServiceBookingNatsRequest>(
          'additional-services.booking.remove',
          params,
        ),
      );
      
      return response || natsMessageError<any>('No response', 'No response from additional services');
    } catch (error) {
      return natsMessageError<any>(error, 'Failed to delete service booking');
    }
  }

  async getAdditionalServicesStats(params: GetAdditionalServiceStatsNatsRequest): Promise<GetAdditionalServiceStatsNatsResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<GetAdditionalServiceStatsNatsResponse, GetAdditionalServiceStatsNatsRequest>(
          'additional-services.service.stats',
          params,
        ),
      );
      
      return response || natsMessageError<any>('No response', 'No response from additional services');
    } catch (error) {
      return natsMessageError<any>(error, 'Failed to get additional services stats');
    }
  }

  async getAdditionalServicesDashboard(params: GetAdditionalServiceDashboardNatsRequest): Promise<GetAdditionalServiceDashboardNatsResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<GetAdditionalServiceDashboardNatsResponse, GetAdditionalServiceDashboardNatsRequest>(
          'additional-services.service.dashboard',
          params,
        ),
      );
      
      return response || natsMessageError<any>('No response', 'No response from additional services');
    } catch (error) {
      return natsMessageError<any>(error, 'Failed to get additional services dashboard');
    }
  }

  async sendInvoice(params: SendInvoiceNatsRequest): Promise<SendInvoiceNatsResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<SendInvoiceNatsResponse, SendInvoiceNatsRequest>(
          'payment.invoice.send',
          params,
        ),
      );
      return response || natsMessageError<SendInvoiceData>('No response', 'No response from payment service');
    } catch (error) {
      return natsMessageError<SendInvoiceData>(error, 'Failed to send invoice');
    }
  }

  async getInvoicePdf(params: GetInvoicePdfNatsRequest): Promise<GetInvoicePdfNatsResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<GetInvoicePdfNatsResponse, GetInvoicePdfNatsRequest>(
          'payment.invoice.pdf',
          params,
        ),
      );
      return response || natsMessageError<any>('No response', 'No response from payment service');
    } catch (error) {
      return natsMessageError<any>(error, 'Failed to get invoice PDF');
    }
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
