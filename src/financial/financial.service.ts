import { Injectable, HttpException, HttpStatus, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { NATS_SERVICE } from '../config/services';

@Injectable()
export class FinancialService {
  constructor(
    @Inject(NATS_SERVICE) private readonly natsClient: ClientProxy,
  ) {}

  // Invoice operations
  async createInvoice(invoiceData: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('payment.invoice.create', invoiceData)
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  async getInvoices(params: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('payment.invoice.findAll', params)
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  async getInvoice(id: string, params: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('payment.invoice.findOne', { id, ...params })
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  async updateInvoice(id: string, invoiceData: any, params: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('payment.invoice.update', {
          id,
          updateInvoiceDto: invoiceData,
          ...params
        })
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  async deleteInvoice(id: string, params: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('payment.invoice.remove', { id, ...params })
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  async markInvoiceAsPaid(id: string, paidAmount: number, params: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('payment.invoice.markPaid', {
          id,
          paidAmount,
          ...params
        })
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  async getFinancialStats(params: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('payment.invoice.stats', params)
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  // Additional services operations
  async createAdditionalService(serviceData: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('additional-services.service.create', serviceData)
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  async getAdditionalServices(params: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('additional-services.service.findAll', params)
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  async getAdditionalService(id: string, params: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('additional-services.service.findOne', { id, ...params })
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  async updateAdditionalService(id: string, serviceData: any, params: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('additional-services.service.update', {
          id,
          updateServiceDto: serviceData,
          ...params
        })
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  async deleteAdditionalService(id: string, params: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('additional-services.service.remove', { id, ...params })
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  async getServiceCategories(params: any) {
    try {
      // Return predefined categories from the enum
      return {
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
        ]
      };
    } catch (error) {
      this.handleError(error);
    }
  }

  // Service booking operations
  async createServiceBooking(bookingData: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('additional-services.booking.create', bookingData)
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  async getServiceBookings(params: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('additional-services.booking.findAll', params)
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  async getServiceBooking(id: string, params: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('additional-services.booking.findOne', { id, ...params })
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  async updateServiceBooking(id: string, bookingData: any, params: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('additional-services.booking.update', {
          id,
          updateBookingDto: bookingData,
          ...params
        })
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  async deleteServiceBooking(id: string, params: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('additional-services.booking.remove', { id, ...params })
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  async getAdditionalServicesStats(params: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('additional-services.stats', params)
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  async getAdditionalServicesDashboard(params: any) {
    try {
      return await firstValueFrom(
        this.natsClient.send('additional-services.dashboard', params)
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