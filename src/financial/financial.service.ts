import { Injectable, HttpException, HttpStatus, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { NATS_SERVICE } from '../config/services';
import { natsMessageError, natsMessageSuccess, NatsResponse } from '../common/utils/nats-response.util';
// CRM contracts
import {
  FindOneCustomerNatsRequest,
  FindOneCustomerNatsResponse,
  CustomerNatsResponse,
} from '@hotel/contracts/crm';
// Invoice contracts from payment module
import {
  PaymentCreateInvoiceNatsRequest as CreateInvoiceNatsRequest,
  PaymentCreateInvoiceNatsResponse as CreateInvoiceNatsResponse,
  PaymentCreateManualInvoiceNatsRequest,
  PaymentCreateManualInvoiceNatsResponse,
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
  PaymentStatsDataNatsResponse,
  VoidInvoiceNatsRequest,
  VoidInvoiceNatsResponse,
  PaymentInvoice,
} from '@hotel/contracts/payment';

// Additional services and booking contracts from financial module
import {
  // Additional Services
  CreateAdditionalServiceDto,
  CreateAdditionalServiceNatsResponse,
  FindAllAdditionalServicesRequestDto,
  FindAllAdditionalServicesNatsResponse,
  FindOneAdditionalServiceRequestDto,
  FindOneAdditionalServiceNatsResponse,
  UpdateAdditionalServiceDto,
  UpdateAdditionalServiceRequestDto,
  UpdateAdditionalServiceNatsResponse,
  DeleteAdditionalServiceRequestDto,
  DeleteAdditionalServiceNatsResponse,
  GetServiceCategoriesRequestDto,
  GetServiceCategoriesNatsResponse,
  GetServiceStatsRequestDto,
  GetServiceStatsNatsResponse,
  GetServiceDashboardRequestDto,
  GetServiceDashboardNatsResponse,
  // Service Bookings
  CreateFinancialServiceBookingDto,
  CreateFinancialServiceBookingNatsResponse,
  FindAllServiceBookingsRequestDto,
  FindAllFinancialServiceBookingsNatsResponse,
  FindOneServiceBookingRequestDto,
  FindOneFinancialServiceBookingNatsResponse,
  UpdateFinancialServiceBookingDto,
  UpdateFinancialServiceBookingRequestDto,
  UpdateFinancialServiceBookingNatsResponse,
  DeleteServiceBookingRequestDto,
  DeleteFinancialServiceBookingNatsResponse,
  AdditionalServiceResponseDto,
  ServiceBookingResponseDto,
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

  async createManualInvoice(invoiceData: PaymentCreateManualInvoiceNatsRequest): Promise<PaymentCreateManualInvoiceNatsResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<PaymentCreateManualInvoiceNatsResponse, PaymentCreateManualInvoiceNatsRequest>(
          'payment.invoice.createManual',
          invoiceData,
        ),
      );
      return response || natsMessageError<CreateInvoiceData>('No response', 'No response from payment service');
    } catch (error) {
      return natsMessageError<CreateInvoiceData>(error, 'Failed to create manual invoice');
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

  async voidInvoice(request: VoidInvoiceNatsRequest): Promise<VoidInvoiceNatsResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<VoidInvoiceNatsResponse, VoidInvoiceNatsRequest>(
          'payment.invoice.void',
          request,
        ),
      );
      return response || natsMessageError<PaymentInvoice>('No response', 'No response from payment service');
    } catch (error) {
      return natsMessageError<PaymentInvoice>(error, 'Failed to void invoice');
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
      return response || natsMessageError<PaymentStatsDataNatsResponse>('No response', 'No response from financial service');
    } catch (error) {
      return natsMessageError<PaymentStatsDataNatsResponse>(error, 'Failed to get financial stats');
    }
  }

  // Additional services operations
  async createAdditionalService(params: CreateAdditionalServiceDto): Promise<CreateAdditionalServiceNatsResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<CreateAdditionalServiceNatsResponse, CreateAdditionalServiceDto>(
          'additional-services.service.create',
          params,
        ),
      );
      return response || natsMessageError<AdditionalServiceResponseDto>('No response', 'No response from financial service');
    } catch (error) {
      return natsMessageError<AdditionalServiceResponseDto>(error, 'Failed to create additional service');
    }
  }

  async getAdditionalServices(params: FindAllAdditionalServicesRequestDto): Promise<FindAllAdditionalServicesNatsResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<FindAllAdditionalServicesNatsResponse, FindAllAdditionalServicesRequestDto>(
          'additional-services.service.findAll',
          params,
        ),
      );
      
      return response || natsMessageError<any>('No response', 'No response from additional services');
    } catch (error) {
      return natsMessageError<any>(error, 'Failed to get additional services');
    }
  }

  async getAdditionalService(params: FindOneAdditionalServiceRequestDto): Promise<FindOneAdditionalServiceNatsResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<FindOneAdditionalServiceNatsResponse, FindOneAdditionalServiceRequestDto>(
          'additional-services.service.findOne',
          params,
        ),
      );
      
      return response || natsMessageError<AdditionalServiceResponseDto>('No response', 'No response from additional services');
    } catch (error) {
      return natsMessageError<AdditionalServiceResponseDto>(error, 'Failed to get additional service');
    }
  }

  async updateAdditionalService(params: UpdateAdditionalServiceRequestDto): Promise<UpdateAdditionalServiceNatsResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<UpdateAdditionalServiceNatsResponse, UpdateAdditionalServiceRequestDto>(
          'additional-services.service.update',
          params,
        ),
      );
      
      return response || natsMessageError<AdditionalServiceResponseDto>('No response', 'No response from additional services');
    } catch (error) {
      return natsMessageError<AdditionalServiceResponseDto>(error, 'Failed to update additional service');
    }
  }

  async deleteAdditionalService(params: DeleteAdditionalServiceRequestDto): Promise<DeleteAdditionalServiceNatsResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<DeleteAdditionalServiceNatsResponse, DeleteAdditionalServiceRequestDto>(
          'additional-services.service.remove',
          params,
        ),
      );
      
      return response || natsMessageError<any>('No response', 'No response from additional services');
    } catch (error) {
      return natsMessageError<any>(error, 'Failed to delete additional service');
    }
  }

  async getServiceCategories(params: GetServiceCategoriesRequestDto): Promise<GetServiceCategoriesNatsResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<GetServiceCategoriesNatsResponse, GetServiceCategoriesRequestDto>(
          'additional-services.service.categories',
          params,
        ),
      );
      return response || natsMessageError<any>('No response', 'No response from additional services');
    } catch (error) {
      return natsMessageError<any>(error, 'Failed to get service categories');
    }
  }

  // Helper method to fetch customer details from CRM
  async getCustomerDetails(tenantId: string, customerId: string): Promise<CustomerNatsResponse | null> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<FindOneCustomerNatsResponse, FindOneCustomerNatsRequest>(
          'crm.customer.findOne',
          { tenantId, customerId },
        ),
      );

      if (response?.success && response?.data) {
        return response.data;
      }
      return null;
    } catch (error) {
      console.error('Failed to fetch customer details:', error);
      return null;
    }
  }

  // Service booking operations
  async createServiceBooking(params: CreateFinancialServiceBookingDto): Promise<CreateFinancialServiceBookingNatsResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<CreateFinancialServiceBookingNatsResponse, CreateFinancialServiceBookingDto>(
          'additional-services.booking.create',
          params,
        ),
      );
      
      return response || natsMessageError<ServiceBookingResponseDto>('No response', 'No response from additional services');
    } catch (error) {
      return natsMessageError<ServiceBookingResponseDto>(error, 'Failed to create service booking');
    }
  }

  async getServiceBookings(params: FindAllServiceBookingsRequestDto): Promise<FindAllFinancialServiceBookingsNatsResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<FindAllFinancialServiceBookingsNatsResponse, FindAllServiceBookingsRequestDto>(
          'additional-services.booking.findAll',
          params,
        ),
      );
      
      return response || natsMessageError<any>('No response', 'No response from additional services');
    } catch (error) {
      return natsMessageError<any>(error, 'Failed to get service bookings');
    }
  }

  async getServiceBooking(params: FindOneServiceBookingRequestDto): Promise<FindOneFinancialServiceBookingNatsResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<FindOneFinancialServiceBookingNatsResponse, FindOneServiceBookingRequestDto>(
          'additional-services.booking.findOne',
          params,
        ),
      );
      
      return response || natsMessageError<ServiceBookingResponseDto>('No response', 'No response from additional services');
    } catch (error) {
      return natsMessageError<ServiceBookingResponseDto>(error, 'Failed to get service booking');
    }
  }

  async updateServiceBooking(params: UpdateFinancialServiceBookingRequestDto): Promise<UpdateFinancialServiceBookingNatsResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<UpdateFinancialServiceBookingNatsResponse, UpdateFinancialServiceBookingRequestDto>(
          'additional-services.booking.update',
          params,
        ),
      );
      
      return response || natsMessageError<ServiceBookingResponseDto>('No response', 'No response from additional services');
    } catch (error) {
      return natsMessageError<ServiceBookingResponseDto>(error, 'Failed to update service booking');
    }
  }

  async deleteServiceBooking(params: DeleteServiceBookingRequestDto): Promise<DeleteFinancialServiceBookingNatsResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<DeleteFinancialServiceBookingNatsResponse, DeleteServiceBookingRequestDto>(
          'additional-services.booking.remove',
          params,
        ),
      );
      
      return response || natsMessageError<any>('No response', 'No response from additional services');
    } catch (error) {
      return natsMessageError<any>(error, 'Failed to delete service booking');
    }
  }

  async getAdditionalServicesStats(params: GetServiceStatsRequestDto): Promise<GetServiceStatsNatsResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<GetServiceStatsNatsResponse, GetServiceStatsRequestDto>(
          'additional-services.service.stats',
          params,
        ),
      );
      
      return response || natsMessageError<any>('No response', 'No response from additional services');
    } catch (error) {
      return natsMessageError<any>(error, 'Failed to get additional services stats');
    }
  }

  async getAdditionalServicesDashboard(params: GetServiceDashboardRequestDto): Promise<GetServiceDashboardNatsResponse> {
    try {
      const response = await firstValueFrom(
        this.natsClient.send<GetServiceDashboardNatsResponse, GetServiceDashboardRequestDto>(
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
