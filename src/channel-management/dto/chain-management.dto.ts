import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsBoolean, IsOptional, IsUUID, IsArray, IsObject, ValidateNested, IsEnum } from 'class-validator';
import { Type } from 'class-transformer';
import { ProviderType } from './provider-config.dto';
import { OTACredentialsDto, OTAName } from './ota-management.dto';

export class ChainProviderTemplateDto {
  @ApiProperty({ description: 'Provider type', enum: ProviderType })
  @IsEnum(ProviderType)
  provider_type: ProviderType;

  @ApiProperty({ description: 'Provider name' })
  @IsString()
  provider_name: string;

  @ApiProperty({ description: 'API credentials template' })
  @IsObject()
  api_credentials_template: Record<string, any>;

  @ApiProperty({ description: 'Endpoints configuration' })
  @IsObject()
  endpoints: Record<string, any>;

  @ApiProperty({ description: 'Default settings for chain hotels' })
  @IsObject()
  default_settings: Record<string, any>;

  @ApiProperty({ description: 'OTA account templates', type: 'object', additionalProperties: true })
  @IsObject()
  ota_account_templates: Record<string, OTACredentialsDto>;

  @ApiProperty({ description: 'Whether this template is active' })
  @IsBoolean()
  active: boolean;
}

export class ChainInheritanceRulesDto {
  @ApiProperty({ description: 'Settings that must be inherited from chain', type: [String] })
  @IsArray()
  @IsString({ each: true })
  required_settings: string[];

  @ApiProperty({ description: 'Optional settings that can be inherited', type: [String] })
  @IsArray()
  @IsString({ each: true })
  optional_settings: string[];

  @ApiProperty({ description: 'Settings that hotels can override', type: [String] })
  @IsArray()
  @IsString({ each: true })
  hotel_overrides_allowed: string[];

  @ApiProperty({ description: 'Whether to force inheritance for all hotels' })
  @IsBoolean()
  force_inheritance: boolean;
}

export class ChainChannelConfigurationDto {
  @ApiProperty({ description: 'Chain ID' })
  @IsUUID()
  chain_id: string;

  @ApiProperty({ description: 'Chain name' })
  @IsString()
  chain_name: string;

  @ApiProperty({ description: 'Provider configuration templates', type: [ChainProviderTemplateDto] })
  @ValidateNested({ each: true })
  @Type(() => ChainProviderTemplateDto)
  provider_templates: ChainProviderTemplateDto[];

  @ApiProperty({ description: 'Inheritance rules', type: ChainInheritanceRulesDto })
  @ValidateNested()
  @Type(() => ChainInheritanceRulesDto)
  inheritance_rules: ChainInheritanceRulesDto;

  @ApiPropertyOptional({ description: 'Global chain settings for channel management' })
  @IsOptional()
  @IsObject()
  global_settings?: Record<string, any>;

  @ApiProperty({ description: 'Configuration created timestamp' })
  @IsString()
  created_at: string;

  @ApiProperty({ description: 'Configuration last updated timestamp' })
  @IsString()
  updated_at: string;
}

export class UpdateChainConfigurationDto {
  @ApiPropertyOptional({ description: 'Provider configuration templates', type: [ChainProviderTemplateDto] })
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => ChainProviderTemplateDto)
  provider_templates?: ChainProviderTemplateDto[];

  @ApiPropertyOptional({ description: 'Inheritance rules', type: ChainInheritanceRulesDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => ChainInheritanceRulesDto)
  inheritance_rules?: ChainInheritanceRulesDto;

  @ApiPropertyOptional({ description: 'Global chain settings for channel management' })
  @IsOptional()
  @IsObject()
  global_settings?: Record<string, any>;
}

export class ApplyChainConfigDto {
  @ApiProperty({ description: 'Hotel ID to apply configuration to' })
  @IsUUID()
  hotel_id: string;

  @ApiProperty({ description: 'Settings to inherit from chain', type: [String] })
  @IsArray()
  @IsString({ each: true })
  inherit_settings: string[];

  @ApiPropertyOptional({ description: 'Hotel-specific setting overrides' })
  @IsOptional()
  @IsObject()
  override_settings?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Whether to force apply even if hotel has existing config' })
  @IsOptional()
  @IsBoolean()
  force_apply?: boolean;
}

export class ChainHotelConfigurationDto {
  @ApiProperty({ description: 'Hotel ID' })
  @IsUUID()
  hotel_id: string;

  @ApiProperty({ description: 'Hotel name' })
  @IsString()
  hotel_name: string;

  @ApiProperty({ description: 'Whether hotel inherits from chain' })
  @IsBoolean()
  inherits_from_chain: boolean;

  @ApiProperty({ description: 'Inherited settings from chain', type: [String] })
  @IsArray()
  @IsString({ each: true })
  inherited_settings: string[];

  @ApiProperty({ description: 'Hotel-specific overrides' })
  @IsObject()
  hotel_overrides: Record<string, any>;

  @ApiProperty({ description: 'Active provider configurations for this hotel' })
  @IsArray()
  active_providers: string[];

  @ApiProperty({ description: 'Hotel configuration status' })
  @IsString()
  status: string;

  @ApiProperty({ description: 'Last sync timestamp with chain configuration' })
  @IsString()
  last_chain_sync: string;
}

export class SyncChainConfigDto {
  @ApiPropertyOptional({ description: 'Specific hotels to sync (if empty, sync all)', type: [String] })
  @IsOptional()
  @IsArray()
  @IsUUID('all', { each: true })
  hotel_ids?: string[];

  @ApiPropertyOptional({ description: 'Settings to sync (if empty, sync all allowed)', type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  settings_to_sync?: string[];

  @ApiPropertyOptional({ description: 'Whether to override hotel-specific settings' })
  @IsOptional()
  @IsBoolean()
  force_override?: boolean;

  @ApiPropertyOptional({ description: 'Whether to only sync to hotels without existing config' })
  @IsOptional()
  @IsBoolean()
  only_unconfigured_hotels?: boolean;
}

export class ChainSyncResultDto {
  @ApiProperty({ description: 'Hotel ID' })
  @IsUUID()
  hotel_id: string;

  @ApiProperty({ description: 'Hotel name' })
  @IsString()
  hotel_name: string;

  @ApiProperty({ description: 'Whether sync was successful' })
  @IsBoolean()
  success: boolean;

  @ApiPropertyOptional({ description: 'Error message if sync failed' })
  @IsOptional()
  @IsString()
  error?: string;

  @ApiProperty({ description: 'Settings that were synced', type: [String] })
  @IsArray()
  @IsString({ each: true })
  synced_settings: string[];

  @ApiProperty({ description: 'Settings that were skipped due to conflicts', type: [String] })
  @IsArray()
  @IsString({ each: true })
  skipped_settings: string[];
}

export class ChainSyncResponseDto {
  @ApiProperty({ description: 'Chain ID' })
  @IsUUID()
  chain_id: string;

  @ApiProperty({ description: 'Sync operation ID' })
  @IsString()
  sync_id: string;

  @ApiProperty({ description: 'Overall sync success status' })
  @IsBoolean()
  success: boolean;

  @ApiProperty({ description: 'Total number of hotels processed' })
  total_hotels: number;

  @ApiProperty({ description: 'Number of successfully synced hotels' })
  successful_syncs: number;

  @ApiProperty({ description: 'Number of failed syncs' })
  failed_syncs: number;

  @ApiProperty({ description: 'Detailed results for each hotel', type: [ChainSyncResultDto] })
  @ValidateNested({ each: true })
  @Type(() => ChainSyncResultDto)
  results: ChainSyncResultDto[];

  @ApiProperty({ description: 'Sync operation timestamp' })
  @IsString()
  timestamp: string;
}