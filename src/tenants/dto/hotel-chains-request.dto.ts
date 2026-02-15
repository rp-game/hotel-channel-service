import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsEnum,
  IsOptional,
  IsArray,
  IsObject,
  IsNumber,
  IsUUID,
  Min
} from 'class-validator';
import { CreateHotelDto } from '@hotel/contracts/tenants';

export enum HotelChainStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  PENDING = 'PENDING',
  SUSPENDED = 'SUSPENDED'
}

export enum ChainType {
  BUDGET = 'BUDGET',
  MIDSCALE = 'MIDSCALE',
  UPSCALE = 'UPSCALE',
  UPPER_UPSCALE = 'UPPER_UPSCALE',
  LUXURY = 'LUXURY'
}

// Create hotel chain DTO
export class CreateHotelChainDto {
  @ApiProperty({ description: 'Chain name' })
  @IsString()
  name: string;

  @ApiProperty({ description: 'Chain brand' })
  @IsString()
  brand: string;

  @ApiProperty({ description: 'Chain type', enum: ChainType })
  @IsEnum(ChainType)
  type: ChainType;

  @ApiPropertyOptional({ description: 'Chain description' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: 'Headquarters country' })
  @IsString()
  headquartersCountry: string;

  @ApiPropertyOptional({ description: 'Headquarters city' })
  @IsOptional()
  @IsString()
  headquartersCity?: string;

  @ApiPropertyOptional({ description: 'Headquarters address' })
  @IsOptional()
  @IsString()
  headquartersAddress?: string;

  @ApiPropertyOptional({ description: 'Chain website URL' })
  @IsOptional()
  @IsString()
  websiteUrl?: string;

  @ApiPropertyOptional({ description: 'Chain logo URL' })
  @IsOptional()
  @IsString()
  logoUrl?: string;

  @ApiProperty({ description: 'Chain status', enum: HotelChainStatus })
  @IsEnum(HotelChainStatus)
  status: HotelChainStatus;

  @ApiPropertyOptional({ description: 'Operating regions' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  operatingRegions?: string[];

  @ApiPropertyOptional({ description: 'Target market segments' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  targetMarkets?: string[];

  @ApiPropertyOptional({ description: 'Chain amenities and services' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  amenities?: string[];

  @ApiPropertyOptional({ description: 'Loyalty program name' })
  @IsOptional()
  @IsString()
  loyaltyProgram?: string;
}

// Update hotel chain DTO
export class UpdateHotelChainDto {
  @ApiPropertyOptional({ description: 'Chain name' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ description: 'Chain brand' })
  @IsOptional()
  @IsString()
  brand?: string;

  @ApiPropertyOptional({ description: 'Chain type', enum: ChainType })
  @IsOptional()
  @IsEnum(ChainType)
  type?: ChainType;

  @ApiPropertyOptional({ description: 'Chain description' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: 'Headquarters country' })
  @IsOptional()
  @IsString()
  headquartersCountry?: string;

  @ApiPropertyOptional({ description: 'Headquarters city' })
  @IsOptional()
  @IsString()
  headquartersCity?: string;

  @ApiPropertyOptional({ description: 'Headquarters address' })
  @IsOptional()
  @IsString()
  headquartersAddress?: string;

  @ApiPropertyOptional({ description: 'Chain website URL' })
  @IsOptional()
  @IsString()
  websiteUrl?: string;

  @ApiPropertyOptional({ description: 'Chain logo URL' })
  @IsOptional()
  @IsString()
  logoUrl?: string;

  @ApiPropertyOptional({ description: 'Chain status', enum: HotelChainStatus })
  @IsOptional()
  @IsEnum(HotelChainStatus)
  status?: HotelChainStatus;

  @ApiPropertyOptional({ description: 'Operating regions' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  operatingRegions?: string[];

  @ApiPropertyOptional({ description: 'Target market segments' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  targetMarkets?: string[];

  @ApiPropertyOptional({ description: 'Chain amenities and services' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  amenities?: string[];

  @ApiPropertyOptional({ description: 'Loyalty program name' })
  @IsOptional()
  @IsString()
  loyaltyProgram?: string;
}

// Brand standards DTO
export class BrandStandardsDto {
  @ApiPropertyOptional({ description: 'Service standards' })
  @IsOptional()
  @IsObject()
  serviceStandards?: {
    checkInTime?: string;
    checkOutTime?: string;
    housekeepingSchedule?: string;
    guestServiceRequirements?: string[];
    qualityStandards?: string[];
  };

  @ApiPropertyOptional({ description: 'Design standards' })
  @IsOptional()
  @IsObject()
  designStandards?: {
    colorScheme?: string[];
    furniture?: string[];
    amenities?: string[];
    branding?: Record<string, any>;
  };

  @ApiPropertyOptional({ description: 'Operational standards' })
  @IsOptional()
  @IsObject()
  operationalStandards?: {
    staffing?: Record<string, any>;
    training?: string[];
    procedures?: Record<string, any>;
    compliance?: string[];
  };

  @ApiPropertyOptional({ description: 'Technology standards' })
  @IsOptional()
  @IsObject()
  technologyStandards?: {
    pmsRequirements?: string[];
    wifiStandards?: Record<string, any>;
    digitalServices?: string[];
    integrations?: string[];
  };

  @ApiPropertyOptional({ description: 'Food and beverage standards' })
  @IsOptional()
  @IsObject()
  foodBeverageStandards?: {
    menuRequirements?: string[];
    serviceStyle?: string;
    qualityStandards?: string[];
    suppliers?: string[];
  };
}

// Hotel chain response DTO
export class HotelChainResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  tenantId: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  brandName: string;

  @ApiPropertyOptional()
  description?: string;

  @ApiPropertyOptional()
  headquartersCountry?: string;

  @ApiPropertyOptional()
  headquartersCity?: string;

  @ApiPropertyOptional()
  headquartersAddress?: string;

  @ApiProperty()
  phone: string;

  @ApiProperty()
  email: string;

  @ApiProperty()
  status: HotelChainStatus;

  @ApiProperty({ type: [String] })
  regions: string[];

  @ApiProperty({ type: [String] })
  operatingRegions: string[];

  @ApiProperty({ type: [String] })
  marketSegments: string[];

  @ApiProperty({ type: [String] })
  targetMarkets: string[];

  @ApiProperty({ type: [String] })
  amenities: string[];

  @ApiPropertyOptional()
  totalProperties?: number;

  @ApiPropertyOptional()
  totalRooms?: number;

  @ApiProperty()
  createdAt: string;

  @ApiProperty()
  updatedAt: string;

  @ApiPropertyOptional()
  hotelCount?: number;

  @ApiProperty({ type: [String] })
  countries: string[];

  @ApiProperty({ type: [String] })
  cities: string[];
}

// Hotel chains list response DTO
export class HotelChainListResponseDto {
  @ApiProperty({ type: [HotelChainResponseDto] })
  data: HotelChainResponseDto[];

  @ApiProperty()
  total: number;

  @ApiProperty()
  page: number;

  @ApiProperty()
  limit: number;

  @ApiProperty()
  totalPages: number;
}