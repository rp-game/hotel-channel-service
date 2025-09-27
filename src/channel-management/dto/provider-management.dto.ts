import { IsString, IsUUID, IsOptional, IsBoolean, IsNumber, IsArray, ValidateNested, IsEnum } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ProviderType,
  StaahCredentialsDto,
  Beds24CredentialsDto,
  RateGainCredentialsDto,
  SiteminderCredentialsDto,
  ProviderCredentialsDto,
  OTAAccountsConfigDto,
  ChainConfigurationDto,
  ProviderSettingsDto,
  ProviderEndpointsDto
} from './provider-config.dto';

// Configuration Template DTOs
export class ProviderConfigurationTemplateDto {
  @IsEnum(ProviderType)
  @ApiProperty({ description: 'Provider type', enum: ProviderType })
  providerType: ProviderType;

  @IsString()
  @ApiProperty({ description: 'Provider display name' })
  providerName: string;

  @ValidateNested()
  @Type(() => ProviderCredentialsDto)
  @ApiProperty({ description: 'Empty credentials template' })
  apiCredentials: ProviderCredentialsDto;

  @ValidateNested()
  @Type(() => ProviderEndpointsDto)
  @ApiProperty({ description: 'Default endpoints configuration' })
  endpoints: ProviderEndpointsDto;

  @ValidateNested()
  @Type(() => ProviderSettingsDto)
  @ApiProperty({ description: 'Default settings configuration' })
  settings: ProviderSettingsDto;

  @ValidateNested()
  @Type(() => OTAAccountsConfigDto)
  @ApiProperty({ description: 'Empty OTA accounts template' })
  otaAccounts: OTAAccountsConfigDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => ChainConfigurationDto)
  @ApiPropertyOptional({ description: 'Chain configuration template' })
  chainConfiguration?: ChainConfigurationDto;
}

// Configuration Validation DTOs
export class ConfigurationValidationRequestDto {
  @IsEnum(ProviderType)
  @ApiProperty({ description: 'Provider type to validate', enum: ProviderType })
  providerType: ProviderType;

  @IsString()
  @ApiProperty({ description: 'Provider name' })
  providerName: string;

  @ValidateNested()
  @Type(() => ProviderCredentialsDto)
  @ApiProperty({ description: 'Provider credentials to validate' })
  apiCredentials: StaahCredentialsDto | Beds24CredentialsDto | RateGainCredentialsDto | SiteminderCredentialsDto | ProviderCredentialsDto;

  @ValidateNested()
  @Type(() => ProviderEndpointsDto)
  @ApiProperty({ description: 'Provider endpoints to validate' })
  endpoints: ProviderEndpointsDto;

  @ValidateNested()
  @Type(() => ProviderSettingsDto)
  @ApiProperty({ description: 'Provider settings to validate' })
  settings: ProviderSettingsDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => OTAAccountsConfigDto)
  @ApiPropertyOptional({ description: 'OTA accounts to validate' })
  otaAccounts?: OTAAccountsConfigDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => ChainConfigurationDto)
  @ApiPropertyOptional({ description: 'Chain configuration to validate' })
  chainConfiguration?: ChainConfigurationDto;
}

export class ConfigurationValidationResponseDto {
  @IsBoolean()
  @ApiProperty({ description: 'Whether configuration is valid' })
  valid: boolean;

  @IsArray()
  @IsString({ each: true })
  @ApiProperty({ description: 'List of validation errors', type: [String] })
  errors: string[];

  @IsArray()
  @IsString({ each: true })
  @ApiProperty({ description: 'List of validation warnings', type: [String] })
  warnings: string[];

  @IsOptional()
  @IsArray()
  @ApiPropertyOptional({ description: 'Detailed validation results per section' })
  details?: {
    section: string;
    valid: boolean;
    errors: string[];
    warnings: string[];
  }[];
}

// Configuration Testing DTOs
export class TestConfigurationRequestDto {
  @IsEnum(ProviderType)
  @ApiProperty({ description: 'Provider type to test', enum: ProviderType })
  providerType: ProviderType;

  @ValidateNested()
  @Type(() => ProviderCredentialsDto)
  @ApiProperty({ description: 'Provider credentials to test' })
  apiCredentials: StaahCredentialsDto | Beds24CredentialsDto | RateGainCredentialsDto | SiteminderCredentialsDto | ProviderCredentialsDto;

  @ValidateNested()
  @Type(() => ProviderEndpointsDto)
  @ApiProperty({ description: 'Provider endpoints to test' })
  endpoints: ProviderEndpointsDto;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @ApiPropertyOptional({ description: 'Specific tests to run', example: ['authentication', 'connection', 'ota_accounts'] })
  testTypes?: string[];

  @IsOptional()
  @IsNumber()
  @ApiPropertyOptional({ description: 'Test timeout in milliseconds', example: 30000 })
  timeoutMs?: number;
}

export class TestConfigurationResponseDto {
  @IsBoolean()
  @ApiProperty({ description: 'Whether all tests passed' })
  success: boolean;

  @IsString()
  @ApiProperty({ description: 'Overall test result message' })
  message: string;

  @IsOptional()
  @IsNumber()
  @ApiPropertyOptional({ description: 'Total test execution time in milliseconds' })
  executionTimeMs?: number;

  @IsArray()
  @ApiProperty({ description: 'Individual test results' })
  testResults: {
    testType: string;
    success: boolean;
    message: string;
    responseTimeMs?: number;
    error?: string;
    details?: Record<string, any>;
  }[];

  @IsOptional()
  @ApiPropertyOptional({ description: 'Additional test metadata' })
  details?: {
    provider: string;
    endpointsConfigured: number;
    otaAccountsConfigured: number;
    featuresSupported: string[];
  };
}

// Provider Information DTOs
export class ProviderInfoDto {
  @IsString()
  @ApiProperty({ description: 'Provider name' })
  name: string;

  @IsEnum(ProviderType)
  @ApiProperty({ description: 'Provider type', enum: ProviderType })
  type: ProviderType;

  @IsString()
  @ApiProperty({ description: 'Provider version' })
  version: string;

  @IsArray()
  @IsString({ each: true })
  @ApiProperty({
    description: 'Provider capabilities',
    example: ['RATE_MANAGEMENT', 'AVAILABILITY_MANAGEMENT', 'BOOKING_RECEPTION']
  })
  capabilities: string[];

  @IsNumber()
  @ApiProperty({ description: 'Number of supported channels' })
  supportedChannels: number;

  @IsArray()
  @IsString({ each: true })
  @ApiProperty({
    description: 'Supported regions',
    example: ['GLOBAL', 'APAC', 'EUROPE', 'AMERICAS']
  })
  regions: string[];

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Provider documentation URL' })
  documentationUrl?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Provider property ID' })
  propertyId?: string;

  @IsOptional()
  @ApiPropertyOptional({ description: 'Additional provider metadata' })
  metadata?: Record<string, any>;
}

// Provider Metrics DTOs
export class ProviderMetricsDto {
  @IsString()
  @ApiProperty({ description: 'Provider name' })
  provider: string;

  @IsString()
  @ApiProperty({ description: 'Property ID' })
  propertyId: string;

  @ApiProperty({ description: 'Last updated timestamp' })
  lastUpdated: Date;

  @IsOptional()
  @IsNumber()
  @ApiPropertyOptional({ description: 'Success rate percentage (0-100)' })
  successRate?: number;

  @IsOptional()
  @IsNumber()
  @ApiPropertyOptional({ description: 'Average response time in milliseconds' })
  averageResponseTime?: number;

  @IsOptional()
  @IsNumber()
  @ApiPropertyOptional({ description: 'Total API calls in last 24 hours' })
  dailyApiCalls?: number;

  @IsOptional()
  @IsNumber()
  @ApiPropertyOptional({ description: 'Failed API calls in last 24 hours' })
  dailyFailures?: number;

  @IsOptional()
  @IsNumber()
  @ApiPropertyOptional({ description: 'Last sync operation duration in milliseconds' })
  lastSyncDuration?: number;

  @IsOptional()
  @ApiPropertyOptional({ description: 'Last successful sync timestamp' })
  lastSuccessfulSync?: Date;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Error message if provider has issues' })
  error?: string;

  @IsOptional()
  @ApiPropertyOptional({ description: 'Additional provider-specific metrics' })
  additionalMetrics?: Record<string, any>;
}

// Provider Connection Test DTOs
export class ProviderConnectionTestDto {
  @IsBoolean()
  @ApiProperty({ description: 'Connection test success' })
  success: boolean;

  @IsString()
  @ApiProperty({ description: 'Connection test message' })
  message: string;

  @IsNumber()
  @ApiProperty({ description: 'Response time in milliseconds' })
  responseTime: number;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Error details if connection failed' })
  error?: string;

  @IsOptional()
  @ApiPropertyOptional({ description: 'Connection test details' })
  details?: {
    endpoint: string;
    status: number;
    headers?: Record<string, string>;
    authentication?: {
      success: boolean;
      method: string;
      tokenExpiry?: Date;
    };
  };
}

// Enhanced Provider Status DTO
export class EnhancedProviderStatusDto {
  @IsUUID()
  @ApiProperty({ description: 'Provider ID' })
  providerId: string;

  @IsEnum(['ACTIVE', 'INACTIVE', 'MAINTENANCE', 'ERROR'])
  @ApiProperty({
    description: 'Current provider status',
    enum: ['ACTIVE', 'INACTIVE', 'MAINTENANCE', 'ERROR']
  })
  status: 'ACTIVE' | 'INACTIVE' | 'MAINTENANCE' | 'ERROR';

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Status message or error details' })
  statusMessage?: string;

  @IsOptional()
  @ApiPropertyOptional({ description: 'Last successful sync timestamp' })
  lastSyncAt?: Date;

  @IsNumber()
  @ApiProperty({ description: 'Provider response time in milliseconds' })
  responseTimeMs: number;

  @IsNumber()
  @ApiProperty({ description: 'Error rate percentage (0-100)' })
  errorRate: number;

  @IsNumber()
  @ApiProperty({ description: 'Total API calls in the last 24 hours' })
  dailyApiCalls: number;

  @IsOptional()
  @ApiPropertyOptional({ description: 'Rate limit information' })
  rateLimits?: {
    limit: number;
    remaining: number;
    resetTime: Date;
  };

  @IsOptional()
  @ApiPropertyOptional({ description: 'Active sync operations count' })
  activeSyncOperations?: number;

  @IsOptional()
  @ApiPropertyOptional({ description: 'Last error details' })
  lastError?: {
    timestamp: Date;
    message: string;
    code?: string;
    endpoint?: string;
  };

  @IsOptional()
  @ValidateNested()
  @Type(() => ProviderMetricsDto)
  @ApiPropertyOptional({ description: 'Detailed provider metrics' })
  metrics?: ProviderMetricsDto;
}