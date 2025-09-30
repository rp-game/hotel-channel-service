import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsBoolean, IsOptional, IsUUID, IsEnum, IsObject, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export enum OTAName {
  BOOKING_COM = 'booking_com',
  EXPEDIA = 'expedia',
  AGODA = 'agoda',
  AIRBNB = 'airbnb',
  HOTELS_COM = 'hotels_com',
  PRICELINE = 'priceline',
  KAYAK = 'kayak',
  TRIVAGO = 'trivago',
  TRIPADVISOR = 'tripadvisor'
}

export class OTACredentialsDto {
  @ApiPropertyOptional({ description: 'OTA username' })
  @IsOptional()
  @IsString()
  username?: string;

  @ApiPropertyOptional({ description: 'OTA password' })
  @IsOptional()
  @IsString()
  password?: string;

  @ApiPropertyOptional({ description: 'OTA property ID' })
  @IsOptional()
  @IsString()
  property_id?: string;

  @ApiPropertyOptional({ description: 'OTA hotel ID' })
  @IsOptional()
  @IsString()
  hotel_id?: string;

  @ApiPropertyOptional({ description: 'OTA API key' })
  @IsOptional()
  @IsString()
  api_key?: string;

  @ApiPropertyOptional({ description: 'OTA client ID' })
  @IsOptional()
  @IsString()
  client_id?: string;
}

export class OTAAccountConfigurationDto {
  @ApiProperty({ description: 'OTA name', enum: OTAName })
  @IsEnum(OTAName)
  ota_name: OTAName;

  @ApiProperty({ description: 'Provider ID' })
  @IsUUID()
  provider_id: string;

  @ApiProperty({ description: 'Tenant ID' })
  @IsUUID()
  tenant_id: string;

  @ApiProperty({ description: 'Hotel ID' })
  @IsUUID()
  hotel_id: string;

  @ApiProperty({ description: 'Whether OTA account is enabled' })
  @IsBoolean()
  enabled: boolean;

  @ApiProperty({ description: 'OTA credentials', type: OTACredentialsDto })
  @ValidateNested()
  @Type(() => OTACredentialsDto)
  credentials: OTACredentialsDto;

  @ApiPropertyOptional({ description: 'Last verification timestamp' })
  @IsOptional()
  @IsString()
  last_verified?: string;

  @ApiPropertyOptional({ description: 'Additional OTA-specific configuration' })
  @IsOptional()
  @IsObject()
  ota_config?: Record<string, any>;
}

export class ConfigureOTAAccountDto {
  @ApiProperty({ description: 'Provider ID' })
  @IsUUID()
  provider_id: string;

  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenant_id?: string;

  @ApiPropertyOptional({ description: 'Hotel ID' })
  @IsOptional()
  @IsUUID()
  hotel_id?: string;

  @ApiProperty({ description: 'Whether to enable the OTA account' })
  @IsBoolean()
  enabled: boolean;

  @ApiProperty({ description: 'OTA credentials', type: OTACredentialsDto })
  @ValidateNested()
  @Type(() => OTACredentialsDto)
  credentials: OTACredentialsDto;

  @ApiPropertyOptional({ description: 'Additional OTA-specific configuration' })
  @IsOptional()
  @IsObject()
  ota_config?: Record<string, any>;
}

export class TestOTAConnectionDto {
  @ApiProperty({ description: 'Provider ID' })
  @IsUUID()
  provider_id: string;

  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenant_id?: string;

  @ApiPropertyOptional({ description: 'Hotel ID' })
  @IsOptional()
  @IsUUID()
  hotel_id?: string;
}

export class OTAConnectionTestDto {
  @ApiProperty({ description: 'Connection test success status' })
  @IsBoolean()
  connected: boolean;

  @ApiPropertyOptional({ description: 'Last verification timestamp' })
  @IsOptional()
  @IsString()
  last_verified?: string;

  @ApiPropertyOptional({ description: 'Error message if connection failed' })
  @IsOptional()
  @IsString()
  error?: string;

  @ApiPropertyOptional({ description: 'Response time in milliseconds' })
  @IsOptional()
  response_time?: number;

  @ApiPropertyOptional({ description: 'Additional test details' })
  @IsOptional()
  @IsObject()
  test_details?: Record<string, any>;
}