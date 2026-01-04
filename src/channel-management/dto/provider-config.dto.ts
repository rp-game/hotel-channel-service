import { IsString, IsUUID, IsOptional, IsBoolean, IsObject, ValidateNested, IsEnum, IsUrl, IsNumber, IsArray } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional, ApiExtraModels } from '@nestjs/swagger';

export enum ProviderType {
  STAAH = 'STAAH',
  SITEMINDER = 'SiteMinder',
  RATEGAIN = 'RateGain',
  BEDS24 = 'Beds24'
}

export enum ProviderStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  MAINTENANCE = 'MAINTENANCE',
  ERROR = 'ERROR'
}

// Provider Settings Configuration
export class ProviderSettingsDto {
  @IsEnum(['real-time', 'hourly', 'daily'])
  @ApiProperty({
    description: 'Sync frequency',
    enum: ['real-time', 'hourly', 'daily'],
    example: 'real-time'
  })
  syncFrequency: 'real-time' | 'hourly' | 'daily';

  @IsBoolean()
  @ApiProperty({ description: 'Enable automatic sync' })
  autoSyncEnabled: boolean;

  @IsBoolean()
  @ApiProperty({ description: 'Enable rate sync' })
  rateSyncEnabled: boolean;

  @IsBoolean()
  @ApiProperty({ description: 'Enable availability sync' })
  availabilitySyncEnabled: boolean;

  @IsBoolean()
  @ApiProperty({ description: 'Enable booking sync' })
  bookingSyncEnabled: boolean;

  @IsBoolean()
  @ApiProperty({ description: 'Enable webhook support' })
  webhookEnabled: boolean;

  @IsString()
  @ApiProperty({ description: 'Timezone', example: 'Asia/Ho_Chi_Minh' })
  timezone: string;

  @IsString()
  @ApiProperty({ description: 'Currency code', example: 'VND' })
  currency: string;

  @IsNumber()
  @ApiProperty({ description: 'Default availability count', example: 50 })
  defaultAvailability: number;

  @IsEnum(['full', 'delta'])
  @ApiProperty({
    description: 'Rate update method',
    enum: ['full', 'delta'],
    example: 'delta'
  })
  rateUpdateMethod: 'full' | 'delta';

  @IsEnum(['full', 'delta'])
  @ApiProperty({
    description: 'Availability update method',
    enum: ['full', 'delta'],
    example: 'delta'
  })
  availabilityUpdateMethod: 'full' | 'delta';
}

// Base provider credentials interface
export class ProviderCredentialsDto {
  @IsString()
  @ApiProperty({ description: 'API endpoint URL' })
  apiUrl: string;

  @IsString()
  @ApiProperty({ description: 'API key or username' })
  apiKey: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'API secret or password' })
  apiSecret?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => ProviderSettingsDto)
  @ApiPropertyOptional({ description: 'Additional provider-specific configuration' })
  additionalConfig?: ProviderSettingsDto;
}

// STAAH-specific credentials
export class StaahCredentialsDto {
  @IsUrl()
  @ApiProperty({ description: 'STAAH API base URL', example: 'https://api.staah.com/v1' })
  baseUrl: string;

  @IsString()
  @ApiProperty({ description: 'STAAH API username' })
  username: string;

  @IsString()
  @ApiProperty({ description: 'STAAH API password' })
  password: string;

  @IsString()
  @ApiProperty({ description: 'STAAH property ID' })
  propertyId: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'STAAH hotel code (legacy)' })
  hotelCode?: string;
}

// Beds24-specific credentials
export class Beds24CredentialsDto {
  @IsUrl()
  @ApiProperty({ description: 'Beds24 API base URL', example: 'https://api.beds24.com/v2' })
  baseUrl: string;

  @IsString()
  @ApiProperty({ description: 'Beds24 API key' })
  apiKey: string;

  @IsString()
  @ApiProperty({ description: 'Beds24 property ID' })
  propertyId: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Beds24 refresh token for OAuth' })
  refreshToken?: string;
}

// RateGain-specific credentials
export class RateGainCredentialsDto {
  @IsUrl()
  @ApiProperty({ description: 'RateGain API base URL', example: 'https://api.rategain.com/v1' })
  baseUrl: string;

  @IsString()
  @ApiProperty({ description: 'RateGain username' })
  username: string;

  @IsString()
  @ApiProperty({ description: 'RateGain password' })
  password: string;

  @IsString()
  @ApiProperty({ description: 'RateGain client ID' })
  clientId: string;

  @IsString()
  @ApiProperty({ description: 'RateGain property ID' })
  propertyId: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'OAuth access token' })
  accessToken?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'OAuth refresh token' })
  refreshToken?: string;
}

// SiteMinder-specific credentials
export class SiteminderCredentialsDto {
  @IsUrl()
  @ApiProperty({ description: 'SiteMinder API base URL', example: 'https://api.siteminder.com/v1' })
  baseUrl: string;

  @IsString()
  @ApiProperty({ description: 'SiteMinder API key' })
  apiKey: string;

  @IsString()
  @ApiProperty({ description: 'SiteMinder property ID' })
  propertyId: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'SiteMinder secret key' })
  secretKey?: string;
}

// OTA Account Configuration DTOs
export class BookingComAccountDto {
  @IsString()
  @ApiProperty({ description: 'Booking.com extranet username' })
  username: string;

  @IsString()
  @ApiProperty({ description: 'Booking.com extranet password' })
  password: string;

  @IsString()
  @ApiProperty({ description: 'Booking.com property ID' })
  propertyId: string;

  @IsBoolean()
  @ApiProperty({ description: 'Enable this OTA account' })
  enabled: boolean;

  @IsEnum(['test', 'production'])
  @ApiProperty({ description: 'Environment type', enum: ['test', 'production'] })
  environment: 'test' | 'production';

  @IsOptional()
  @ApiPropertyOptional({ description: 'Last verification timestamp' })
  lastVerified?: Date;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Account verification status message' })
  verificationMessage?: string;
}

export class ExpediaAccountDto {
  @IsString()
  @ApiProperty({ description: 'Expedia Partner Central username' })
  username: string;

  @IsString()
  @ApiProperty({ description: 'Expedia Partner Central password' })
  password: string;

  @IsString()
  @ApiProperty({ description: 'Expedia hotel ID' })
  hotelId: string;

  @IsBoolean()
  @ApiProperty({ description: 'Enable this OTA account' })
  enabled: boolean;

  @IsEnum(['test', 'production'])
  @ApiProperty({ description: 'Environment type', enum: ['test', 'production'] })
  environment: 'test' | 'production';

  @IsOptional()
  @ApiPropertyOptional({ description: 'Last verification timestamp' })
  lastVerified?: Date;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Account verification status message' })
  verificationMessage?: string;
}

export class AgodaAccountDto {
  @IsString()
  @ApiProperty({ description: 'Agoda API key' })
  apiKey: string;

  @IsString()
  @ApiProperty({ description: 'Agoda hotel ID' })
  hotelId: string;

  @IsBoolean()
  @ApiProperty({ description: 'Enable this OTA account' })
  enabled: boolean;

  @IsEnum(['test', 'production'])
  @ApiProperty({ description: 'Environment type', enum: ['test', 'production'] })
  environment: 'test' | 'production';

  @IsOptional()
  @ApiPropertyOptional({ description: 'Last verification timestamp' })
  lastVerified?: Date;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Account verification status message' })
  verificationMessage?: string;
}

export class AirbnbAccountDto {
  @IsString()
  @ApiProperty({ description: 'Airbnb API key' })
  apiKey: string;

  @IsString()
  @ApiProperty({ description: 'Airbnb property ID' })
  propertyId: string;

  @IsBoolean()
  @ApiProperty({ description: 'Enable this OTA account' })
  enabled: boolean;

  @IsEnum(['test', 'production'])
  @ApiProperty({ description: 'Environment type', enum: ['test', 'production'] })
  environment: 'test' | 'production';

  @IsOptional()
  @ApiPropertyOptional({ description: 'Last verification timestamp' })
  lastVerified?: Date;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Account verification status message' })
  verificationMessage?: string;
}

export class HotelsComAccountDto {
  @IsString()
  @ApiProperty({ description: 'Hotels.com username' })
  username: string;

  @IsString()
  @ApiProperty({ description: 'Hotels.com password' })
  password: string;

  @IsString()
  @ApiProperty({ description: 'Hotels.com property ID' })
  propertyId: string;

  @IsBoolean()
  @ApiProperty({ description: 'Enable this OTA account' })
  enabled: boolean;

  @IsEnum(['test', 'production'])
  @ApiProperty({ description: 'Environment type', enum: ['test', 'production'] })
  environment: 'test' | 'production';

  @IsOptional()
  @ApiPropertyOptional({ description: 'Last verification timestamp' })
  lastVerified?: Date;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Account verification status message' })
  verificationMessage?: string;
}

export class TripAdvisorAccountDto {
  @IsString()
  @ApiProperty({ description: 'TripAdvisor API key' })
  apiKey: string;

  @IsString()
  @ApiProperty({ description: 'TripAdvisor property ID' })
  propertyId: string;

  @IsBoolean()
  @ApiProperty({ description: 'Enable this OTA account' })
  enabled: boolean;

  @IsEnum(['test', 'production'])
  @ApiProperty({ description: 'Environment type', enum: ['test', 'production'] })
  environment: 'test' | 'production';

  @IsOptional()
  @ApiPropertyOptional({ description: 'Last verification timestamp' })
  lastVerified?: Date;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Account verification status message' })
  verificationMessage?: string;
}

// Comprehensive OTA accounts configuration
export class OTAAccountsConfigDto {
  @IsOptional()
  @ValidateNested()
  @Type(() => BookingComAccountDto)
  @ApiPropertyOptional({ description: 'Booking.com account configuration' })
  bookingCom?: BookingComAccountDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => ExpediaAccountDto)
  @ApiPropertyOptional({ description: 'Expedia account configuration' })
  expedia?: ExpediaAccountDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => AgodaAccountDto)
  @ApiPropertyOptional({ description: 'Agoda account configuration' })
  agoda?: AgodaAccountDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => AirbnbAccountDto)
  @ApiPropertyOptional({ description: 'Airbnb account configuration' })
  airbnb?: AirbnbAccountDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => HotelsComAccountDto)
  @ApiPropertyOptional({ description: 'Hotels.com account configuration' })
  hotelsCom?: HotelsComAccountDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TripAdvisorAccountDto)
  @ApiPropertyOptional({ description: 'TripAdvisor account configuration' })
  tripAdvisor?: TripAdvisorAccountDto;
}

// Hotel Chain Configuration DTOs
export class ChainConfigurationDto {
  @IsBoolean()
  @ApiProperty({ description: 'Whether to inherit configuration from hotel chain' })
  inheritFromChain: boolean;

  @IsOptional()
  @IsUUID()
  @ApiPropertyOptional({ description: 'Hotel chain ID from inventory service' })
  chainId?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @ApiPropertyOptional({
    description: 'Settings to override from chain configuration',
    example: ['currency', 'timezone', 'otaAccounts']
  })
  overrideSettings?: string[];

  @IsOptional()
  @ValidateNested()
  @Type(() => OTAAccountsConfigDto)
  @ApiPropertyOptional({ description: 'Hotel-specific OTA account overrides' })
  hotelSpecificOtaAccounts?: OTAAccountsConfigDto;
}

// Provider Endpoints Configuration
export class ProviderEndpointsDto {
  @IsUrl()
  @ApiProperty({ description: 'Base API URL' })
  baseUrl: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Authentication endpoint' })
  authEndpoint?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Rates endpoint' })
  ratesEndpoint?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Availability endpoint' })
  availabilityEndpoint?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Bookings endpoint' })
  bookingsEndpoint?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Webhooks endpoint' })
  webhooksEndpoint?: string;
}

@ApiExtraModels(
  StaahCredentialsDto,
  Beds24CredentialsDto,
  RateGainCredentialsDto,
  SiteminderCredentialsDto,
  ProviderCredentialsDto
)
export class ProviderConfigurationDto {
  @IsUUID()
  @ApiProperty({ description: 'Provider ID' })
  providerId: string;

  @IsEnum(ProviderType)
  @ApiProperty({ description: 'Provider type', enum: ProviderType })
  providerType: ProviderType;

  @IsString()
  @ApiProperty({ description: 'Provider display name' })
  providerName: string;

  @IsUUID()
  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @IsUUID()
  @ApiProperty({ description: 'Hotel ID' })
  hotelId: string;

  @ValidateNested()
  @Type(() => ProviderCredentialsDto)
  @ApiProperty({
    description: 'Provider credentials and settings',
    oneOf: [
      { $ref: '#/components/schemas/StaahCredentialsDto' },
      { $ref: '#/components/schemas/Beds24CredentialsDto' },
      { $ref: '#/components/schemas/RateGainCredentialsDto' },
      { $ref: '#/components/schemas/SiteminderCredentialsDto' },
      { $ref: '#/components/schemas/ProviderCredentialsDto' }
    ]
  })
  credentials: StaahCredentialsDto | Beds24CredentialsDto | RateGainCredentialsDto | SiteminderCredentialsDto | ProviderCredentialsDto;

  @IsOptional()
  @IsBoolean()
  @ApiPropertyOptional({ description: 'Enable provider for inventory sync', default: true })
  enableInventorySync?: boolean;

  @IsOptional()
  @IsBoolean()
  @ApiPropertyOptional({ description: 'Enable provider for rate sync', default: true })
  enableRateSync?: boolean;

  @IsOptional()
  @IsBoolean()
  @ApiPropertyOptional({ description: 'Enable provider for booking sync', default: true })
  enableBookingSync?: boolean;

  @IsOptional()
  @ValidateNested()
  @Type(() => ProviderSettingsDto)
  @ApiPropertyOptional({ description: 'Provider-specific configuration settings' })
  settings?: ProviderSettingsDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => ProviderEndpointsDto)
  @ApiPropertyOptional({ description: 'Provider endpoints configuration' })
  endpoints?: ProviderEndpointsDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => OTAAccountsConfigDto)
  @ApiPropertyOptional({ description: 'OTA accounts configuration' })
  otaAccounts?: OTAAccountsConfigDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => ChainConfigurationDto)
  @ApiPropertyOptional({ description: 'Hotel chain configuration' })
  chainConfiguration?: ChainConfigurationDto;
}

export class ProviderStatusDto {
  @IsUUID()
  @ApiProperty({ description: 'Provider ID' })
  providerId: string;

  @IsEnum(ProviderStatus)
  @ApiProperty({ description: 'Current provider status', enum: ProviderStatus })
  status: ProviderStatus;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Status message or error details' })
  statusMessage?: string;

  @ApiProperty({ description: 'Last successful sync timestamp' })
  lastSyncAt: Date;

  @ApiProperty({ description: 'Provider response time in milliseconds' })
  responseTimeMs: number;

  @ApiProperty({ description: 'Error rate percentage (0-100)' })
  errorRate: number;

  @ApiProperty({ description: 'Total API calls in the last 24 hours' })
  dailyApiCalls: number;

  @IsOptional()
  @ApiPropertyOptional({ description: 'Rate limit information' })
  rateLimits?: {
    limit: number;
    remaining: number;
    resetTime: Date;
  };
}

@ApiExtraModels(
  StaahCredentialsDto,
  Beds24CredentialsDto,
  RateGainCredentialsDto,
  SiteminderCredentialsDto,
  ProviderCredentialsDto
)
export class CreateProviderConfigDto {
  @IsEnum(ProviderType)
  @ApiProperty({ description: 'Provider type', enum: ProviderType })
  providerType: ProviderType;

  @IsString()
  @ApiProperty({ description: 'Provider display name' })
  providerName: string;

  @IsUUID()
  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @IsUUID()
  @ApiProperty({ description: 'Hotel ID' })
  hotelId: string;

  @ValidateNested()
  @Type(() => ProviderCredentialsDto)
  @ApiProperty({
    description: 'Provider credentials and settings',
    oneOf: [
      { $ref: '#/components/schemas/StaahCredentialsDto' },
      { $ref: '#/components/schemas/Beds24CredentialsDto' },
      { $ref: '#/components/schemas/RateGainCredentialsDto' },
      { $ref: '#/components/schemas/SiteminderCredentialsDto' },
      { $ref: '#/components/schemas/ProviderCredentialsDto' }
    ]
  })
  credentials: StaahCredentialsDto | Beds24CredentialsDto | RateGainCredentialsDto | SiteminderCredentialsDto | ProviderCredentialsDto;

  @IsOptional()
  @IsBoolean()
  @ApiPropertyOptional({ description: 'Enable provider for inventory sync', default: true })
  enableInventorySync?: boolean;

  @IsOptional()
  @IsBoolean()
  @ApiPropertyOptional({ description: 'Enable provider for rate sync', default: true })
  enableRateSync?: boolean;

  @IsOptional()
  @IsBoolean()
  @ApiPropertyOptional({ description: 'Enable provider for booking sync', default: true })
  enableBookingSync?: boolean;

  @IsOptional()
  @ValidateNested()
  @Type(() => ProviderSettingsDto)
  @ApiPropertyOptional({ description: 'Provider-specific configuration settings' })
  settings?: ProviderSettingsDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => ProviderEndpointsDto)
  @ApiPropertyOptional({ description: 'Provider endpoints configuration' })
  endpoints?: ProviderEndpointsDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => OTAAccountsConfigDto)
  @ApiPropertyOptional({ description: 'OTA accounts configuration' })
  otaAccounts?: OTAAccountsConfigDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => ChainConfigurationDto)
  @ApiPropertyOptional({ description: 'Hotel chain configuration' })
  chainConfiguration?: ChainConfigurationDto;
}

@ApiExtraModels(
  StaahCredentialsDto,
  Beds24CredentialsDto,
  RateGainCredentialsDto,
  SiteminderCredentialsDto,
  ProviderCredentialsDto
)
export class UpdateProviderConfigDto {
  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Provider display name' })
  providerName?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => ProviderCredentialsDto)
  @ApiPropertyOptional({
    description: 'Provider credentials and settings',
    oneOf: [
      { $ref: '#/components/schemas/StaahCredentialsDto' },
      { $ref: '#/components/schemas/Beds24CredentialsDto' },
      { $ref: '#/components/schemas/RateGainCredentialsDto' },
      { $ref: '#/components/schemas/SiteminderCredentialsDto' },
      { $ref: '#/components/schemas/ProviderCredentialsDto' }
    ]
  })
  credentials?: StaahCredentialsDto | Beds24CredentialsDto | RateGainCredentialsDto | SiteminderCredentialsDto | ProviderCredentialsDto;

  @IsOptional()
  @IsBoolean()
  @ApiPropertyOptional({ description: 'Enable provider for inventory sync' })
  enableInventorySync?: boolean;

  @IsOptional()
  @IsBoolean()
  @ApiPropertyOptional({ description: 'Enable provider for rate sync' })
  enableRateSync?: boolean;

  @IsOptional()
  @IsBoolean()
  @ApiPropertyOptional({ description: 'Enable provider for booking sync' })
  enableBookingSync?: boolean;

  @IsOptional()
  @ValidateNested()
  @Type(() => ProviderSettingsDto)
  @ApiPropertyOptional({ description: 'Provider-specific configuration settings' })
  settings?: ProviderSettingsDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => ProviderEndpointsDto)
  @ApiPropertyOptional({ description: 'Provider endpoints configuration' })
  endpoints?: ProviderEndpointsDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => OTAAccountsConfigDto)
  @ApiPropertyOptional({ description: 'OTA accounts configuration' })
  otaAccounts?: OTAAccountsConfigDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => ChainConfigurationDto)
  @ApiPropertyOptional({ description: 'Hotel chain configuration' })
  chainConfiguration?: ChainConfigurationDto;
}
/**
 * Channel Provider DTO
 * Matches ChannelProvider entity structure from channel-service
 * This is the UNWRAPPED response from GET /api/channel-management/providers
 * (returned after handleNatsResponse extracts data from NatsResponse wrapper)
 */
export class ChannelProviderDto {
  @IsUUID()
  @ApiProperty({ description: 'Provider ID', format: 'uuid' })
  id: string;

  @IsUUID()
  @ApiProperty({ description: 'Tenant ID', format: 'uuid' })
  tenantId: string;

  @IsUUID()
  @ApiProperty({ description: 'Hotel ID', format: 'uuid' })
  hotelId: string;

  @IsOptional()
  @IsUUID()
  @ApiPropertyOptional({ description: 'Chain ID for multi-hotel configurations', format: 'uuid' })
  chainId?: string;

  @IsEnum(ProviderType)
  @ApiProperty({
    description: 'Provider type',
    enum: ProviderType
  })
  providerType: ProviderType;

  @IsString()
  @ApiProperty({ description: 'Provider name' })
  name: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Provider description' })
  description?: string;

  @ApiProperty({
    description: 'Provider configuration object containing all settings',
    type: 'object',
    additionalProperties: true
  })
  configuration: Record<string, any>;

  @IsOptional()
  @ApiPropertyOptional({
    description: 'Provider credentials (encrypted)',
    type: 'object',
    additionalProperties: true
  })
  credentials?: Record<string, any>;

  @IsBoolean()
  @ApiProperty({ description: 'Whether provider is active' })
  isActive: boolean;

  @IsBoolean()
  @ApiProperty({ description: 'Whether provider is in sandbox/test mode' })
  isSandbox: boolean;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Last sync timestamp (ISO format)' })
  lastSyncAt?: string;

  @IsString()
  @ApiProperty({ description: 'Current sync status' })
  syncStatus: string;

  @IsOptional()
  @ApiPropertyOptional({
    description: 'Sync error details if any',
    type: 'object',
    additionalProperties: true
  })
  syncErrors?: Record<string, any>;

  @IsString()
  @ApiProperty({ description: 'Creation timestamp (ISO format)' })
  createdAt: string;

  @IsString()
  @ApiProperty({ description: 'Last update timestamp (ISO format)' })
  updatedAt: string;

  @IsOptional()
  @ApiPropertyOptional({
    description: 'OTA accounts mapped from configuration.ota_accounts',
    type: 'object',
    additionalProperties: true
  })
  otaAccounts?: Record<string, any>;
}
