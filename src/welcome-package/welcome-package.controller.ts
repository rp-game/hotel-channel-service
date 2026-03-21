import { Controller, Get, Query, Req, UseGuards, Logger } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource, CasbinAction } from '../casbin/interfaces/casbin.constants';
import { WelcomePackageQueryDto } from './dto/welcome-package-query.dto';
import { WelcomePackageResponseDto } from './dto/welcome-package-response.dto';
import { Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { handleNatsResponse } from '../common/utils/nats-response.util';

interface BookingData {
  guestName?: string;
  roomNumber?: string;
  checkInDate?: string;
  checkOutDate?: string;
  [key: string]: any;
}

interface HotelData {
  name?: string;
  address?: string;
  phone?: string;
  email?: string;
  amenities?: string[];
  services?: string[];
  [key: string]: any;
}

@ApiTags('Welcome Package')
@Controller('welcome-package')
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Resource(CasbinResource.SERVICE)
@Action(CasbinAction.READ)
@ApiBearerAuth()
export class WelcomePackageController {
  private readonly logger = new Logger(WelcomePackageController.name);

  constructor(
    @Inject('BOOKING_SERVICE') private readonly bookingClient: ClientProxy,
    @Inject('USER_SERVICE') private readonly userClient: ClientProxy,
  ) {}

  /**
   * @endpoint GET /welcome-package/data
   * @summary Get welcome package data for guest
   *
   * @swagger_request WelcomePackageQueryDto (Query params)
   * @swagger_response WelcomePackageResponseDto (200, 404)
   *
   * @function_input query: WelcomePackageQueryDto (from @Query), req: any
   * @function_output Promise<WelcomePackageResponseDto>
   *
   * @nats_pattern booking.get_by_room_and_guest, hotel.get_details
   * @nats_request Multiple: { tenantId, hotelId, roomNumber, guestName, checkInDate?, checkOutDate? } and { tenantId, hotelId }
   * @nats_response NatsResponse<BookingData>, NatsResponse<HotelData>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Aggregates booking and hotel data for guest welcome package; includes special offers, weather info; multiple NATS calls
   */
  @Get('data')
  @ApiOperation({ summary: 'Get welcome package data for guest' })
  @ApiResponse({
    status: 200,
    description: 'Welcome package data retrieved successfully',
    type: WelcomePackageResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Guest or booking information not found',
  })
  async getWelcomePackageData(
    @Query() query: WelcomePackageQueryDto,
    @Req() req: any,
  ): Promise<WelcomePackageResponseDto> {
    this.logger.log(`Fetching welcome package data for guest: ${query.guestName}, room: ${query.roomNumber}`);

    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);

    try {
      // Get booking information
      const bookingResponse = await firstValueFrom(
        this.bookingClient.send<any, any>('booking.get_by_room_and_guest', {
          tenantId,
          hotelId,
          roomNumber: query.roomNumber,
          guestName: query.guestName,
          checkInDate: query.checkInDate,
          checkOutDate: query.checkOutDate,
        })
      );

      const bookingData = handleNatsResponse(bookingResponse, 'booking data') as BookingData;

      // Get hotel information
      const hotelResponse = await firstValueFrom(
        this.userClient.send<any, any>('hotel.get_details', {
          tenantId,
          hotelId,
        })
      );

      const hotelData = handleNatsResponse(hotelResponse, 'hotel data') as HotelData;

      // Build welcome package response
      const welcomePackageData: WelcomePackageResponseDto = {
        guest: {
          name: query.guestName || bookingData.guestName || 'Guest',
          roomNumber: query.roomNumber || bookingData.roomNumber || '',
          checkInDate: query.checkInDate || bookingData.checkInDate || '',
          checkOutDate: query.checkOutDate || bookingData.checkOutDate || '',
        },
        hotel: {
          name: hotelData.name || 'Hotel',
          address: hotelData.address || '',
          phone: hotelData.phone || '',
          email: hotelData.email || '',
        },
        welcomePackage: {
          welcomeDrinks: true,
          cityGuide: true,
          restaurantRecommendations: true,
          localAttractions: true,
          spaServices: hotelData.amenities?.includes('spa') || false,
          transportationService: hotelData.services?.includes('transportation') || false,
          roomServiceMenu: hotelData.services?.includes('room_service') || true,
        },
        specialOffers: this.getSpecialOffers(hotelData),
        weather: await this.getWeatherInfo(),
      };

      this.logger.log(`Successfully retrieved welcome package data for guest: ${query.guestName}`);
      return welcomePackageData;

    } catch (error) {
      this.logger.error(`Failed to get welcome package data: ${error.message}`, error.stack);
      throw error;
    }
  }

  private getTenantAndHotelId(req: any, query: WelcomePackageQueryDto): { tenantId: string; hotelId: string } {
    return {
      tenantId: query.tenantId || req.user?.tenantId || req.headers['x-tenant-id'],
      hotelId: query.hotelId || req.user?.hotelId || req.headers['x-hotel-id'],
    };
  }

  private getSpecialOffers(hotelData: any): string[] {
    const offers: string[] = [];
    
    // Add seasonal or promotional offers based on hotel data
    if (hotelData.amenities?.includes('spa')) {
      offers.push('20% off spa services during your stay');
    }
    
    if (hotelData.amenities?.includes('restaurant')) {
      offers.push('Complimentary breakfast on weekends');
    }
    
    if (hotelData.services?.includes('transportation')) {
      offers.push('Free airport shuttle service');
    }
    
    // Default offers
    offers.push('Late checkout available upon request');
    offers.push('Complimentary WiFi throughout the hotel');
    
    return offers;
  }

  private async getWeatherInfo(): Promise<{ temperature: string; condition: string; forecast: string }> {
    // Mock weather data - in real implementation, this would call a weather API
    return {
      temperature: '24°C',
      condition: 'Partly Cloudy',
      forecast: 'Pleasant weather expected for the next few days',
    };
  }
}