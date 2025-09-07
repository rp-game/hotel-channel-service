import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class WelcomePackageDto {
  @ApiProperty({ description: 'Welcome drinks included', example: true })
  welcomeDrinks: boolean;

  @ApiProperty({ description: 'City guide included', example: true })
  cityGuide: boolean;

  @ApiProperty({ description: 'Restaurant recommendations included', example: true })
  restaurantRecommendations: boolean;

  @ApiProperty({ description: 'Local attractions guide included', example: true })
  localAttractions: boolean;

  @ApiPropertyOptional({ description: 'Spa services available', example: false })
  spaServices?: boolean;

  @ApiPropertyOptional({ description: 'Transportation service', example: false })
  transportationService?: boolean;

  @ApiPropertyOptional({ description: 'Room service menu', example: false })
  roomServiceMenu?: boolean;
}

export class WelcomePackageResponseDto {
  @ApiProperty({ description: 'Guest information' })
  guest: {
    name: string;
    roomNumber: string;
    checkInDate: string;
    checkOutDate: string;
  };

  @ApiProperty({ description: 'Hotel information' })
  hotel: {
    name: string;
    address: string;
    phone: string;
    email: string;
  };

  @ApiProperty({ description: 'Welcome package details' })
  welcomePackage: WelcomePackageDto;

  @ApiPropertyOptional({ description: 'Special offers or promotions' })
  specialOffers?: string[];

  @ApiPropertyOptional({ description: 'Local weather information' })
  weather?: {
    temperature: string;
    condition: string;
    forecast: string;
  };
}