import { IsString, IsUUID, IsOptional, IsBoolean, IsObject, ValidateNested, IsArray, IsNumber } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

// Mapping Configuration Interfaces
export class RoomMappingConfigurationDto {
  @IsOptional()
  @IsNumber()
  @ApiPropertyOptional({ description: 'Maximum occupancy mapping override' })
  maxOccupancyOverride?: number;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @ApiPropertyOptional({ description: 'Room amenities mapping', example: ['wifi', 'tv', 'minibar'] })
  amenitiesMapping?: string[];

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Room type category mapping' })
  categoryMapping?: string;

  @IsOptional()
  @IsBoolean()
  @ApiPropertyOptional({ description: 'Enable room-specific rate mapping' })
  enableRateMapping?: boolean;

  @IsOptional()
  @IsObject()
  @ApiPropertyOptional({ description: 'Custom field mappings' })
  customFields?: Record<string, string>;
}

export class RateMappingConfigurationDto {
  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Rate basis mapping', example: 'PER_NIGHT' })
  rateBasisMapping?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Meal plan mapping', example: 'ROOM_ONLY' })
  mealPlanMapping?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Cancellation policy mapping' })
  cancellationPolicyMapping?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @ApiPropertyOptional({ description: 'Rate inclusions mapping', example: ['breakfast', 'wifi'] })
  inclusionsMapping?: string[];

  @IsOptional()
  @IsBoolean()
  @ApiPropertyOptional({ description: 'Enable dynamic pricing' })
  enableDynamicPricing?: boolean;

  @IsOptional()
  @IsObject()
  @ApiPropertyOptional({ description: 'Custom rate field mappings' })
  customFields?: Record<string, string>;
}

export class RoomMappingDto {
  @IsUUID()
  @ApiProperty({ description: 'Mapping ID' })
  id: string;

  @IsUUID()
  @ApiProperty({ description: 'Provider ID' })
  providerId: string;

  @IsUUID()
  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @IsUUID()
  @ApiProperty({ description: 'Hotel ID' })
  hotelId: string;

  @IsUUID()
  @ApiProperty({ description: 'Internal room ID' })
  internalRoomId: string;

  @IsString()
  @ApiProperty({ description: 'Internal room name' })
  internalRoomName: string;

  @IsString()
  @ApiProperty({ description: 'External room ID in provider system' })
  externalRoomId: string;

  @IsString()
  @ApiProperty({ description: 'External room name in provider system' })
  externalRoomName: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => RoomMappingConfigurationDto)
  @ApiPropertyOptional({ description: 'Room mapping configuration' })
  mappingConfiguration?: RoomMappingConfigurationDto;

  @IsBoolean()
  @ApiProperty({ description: 'Whether the mapping is active' })
  isActive: boolean;

  @IsOptional()
  @ApiPropertyOptional({ description: 'Last sync timestamp' })
  lastSyncedAt?: Date;

  @ApiProperty({ description: 'Mapping creation timestamp' })
  createdAt: Date;

  @ApiProperty({ description: 'Mapping last update timestamp' })
  updatedAt: Date;
}

export class RateMappingDto {
  @IsUUID()
  @ApiProperty({ description: 'Mapping ID' })
  id: string;

  @IsUUID()
  @ApiProperty({ description: 'Provider ID' })
  providerId: string;

  @IsUUID()
  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @IsUUID()
  @ApiProperty({ description: 'Hotel ID' })
  hotelId: string;

  @IsUUID()
  @ApiProperty({ description: 'Internal room ID' })
  internalRoomId: string;

  @IsUUID()
  @ApiProperty({ description: 'Internal rate ID' })
  internalRateId: string;

  @IsString()
  @ApiProperty({ description: 'Internal rate name' })
  internalRateName: string;

  @IsString()
  @ApiProperty({ description: 'External rate ID in provider system' })
  externalRateId: string;

  @IsString()
  @ApiProperty({ description: 'External rate name in provider system' })
  externalRateName: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => RateMappingConfigurationDto)
  @ApiPropertyOptional({ description: 'Rate mapping configuration' })
  mappingConfiguration?: RateMappingConfigurationDto;

  @IsBoolean()
  @ApiProperty({ description: 'Whether the mapping is active' })
  isActive: boolean;

  @IsOptional()
  @ApiPropertyOptional({ description: 'Last sync timestamp' })
  lastSyncedAt?: Date;

  @ApiProperty({ description: 'Mapping creation timestamp' })
  createdAt: Date;

  @ApiProperty({ description: 'Mapping last update timestamp' })
  updatedAt: Date;
}

export class CreateRoomMappingDto {
  @IsUUID()
  @ApiProperty({ description: 'Provider ID' })
  providerId: string;

  @IsUUID()
  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @IsUUID()
  @ApiProperty({ description: 'Hotel ID' })
  hotelId: string;

  @IsUUID()
  @ApiProperty({ description: 'Internal room ID' })
  internalRoomId: string;

  @IsString()
  @ApiProperty({ description: 'Internal room name' })
  internalRoomName: string;

  @IsString()
  @ApiProperty({ description: 'External room ID in provider system' })
  externalRoomId: string;

  @IsString()
  @ApiProperty({ description: 'External room name in provider system' })
  externalRoomName: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => RoomMappingConfigurationDto)
  @ApiPropertyOptional({ description: 'Room mapping configuration' })
  mappingConfiguration?: RoomMappingConfigurationDto;

  @IsOptional()
  @IsBoolean()
  @ApiPropertyOptional({ description: 'Whether the mapping is active', default: true })
  isActive?: boolean;
}

export class CreateRateMappingDto {
  @IsUUID()
  @ApiProperty({ description: 'Provider ID' })
  providerId: string;

  @IsUUID()
  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @IsUUID()
  @ApiProperty({ description: 'Hotel ID' })
  hotelId: string;

  @IsUUID()
  @ApiProperty({ description: 'Internal room ID' })
  internalRoomId: string;

  @IsUUID()
  @ApiProperty({ description: 'Internal rate ID' })
  internalRateId: string;

  @IsString()
  @ApiProperty({ description: 'Internal rate name' })
  internalRateName: string;

  @IsString()
  @ApiProperty({ description: 'External rate ID in provider system' })
  externalRateId: string;

  @IsString()
  @ApiProperty({ description: 'External rate name in provider system' })
  externalRateName: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => RateMappingConfigurationDto)
  @ApiPropertyOptional({ description: 'Rate mapping configuration' })
  mappingConfiguration?: RateMappingConfigurationDto;

  @IsOptional()
  @IsBoolean()
  @ApiPropertyOptional({ description: 'Whether the mapping is active', default: true })
  isActive?: boolean;
}

export class UpdateRoomMappingDto {
  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Internal room name' })
  internalRoomName?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'External room ID in provider system' })
  externalRoomId?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'External room name in provider system' })
  externalRoomName?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => RoomMappingConfigurationDto)
  @ApiPropertyOptional({ description: 'Room mapping configuration' })
  mappingConfiguration?: RoomMappingConfigurationDto;

  @IsOptional()
  @IsBoolean()
  @ApiPropertyOptional({ description: 'Whether the mapping is active' })
  isActive?: boolean;
}

export class UpdateRateMappingDto {
  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Internal rate name' })
  internalRateName?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'External rate ID in provider system' })
  externalRateId?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'External rate name in provider system' })
  externalRateName?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => RateMappingConfigurationDto)
  @ApiPropertyOptional({ description: 'Rate mapping configuration' })
  mappingConfiguration?: RateMappingConfigurationDto;

  @IsOptional()
  @IsBoolean()
  @ApiPropertyOptional({ description: 'Whether the mapping is active' })
  isActive?: boolean;
}

export class GetMappingsQueryDto {
  @IsOptional()
  @IsUUID()
  @ApiPropertyOptional({ description: 'Filter by provider ID' })
  providerId?: string;

  @IsOptional()
  @IsUUID()
  @ApiPropertyOptional({ description: 'Filter by tenant ID' })
  tenantId?: string;

  @IsOptional()
  @IsUUID()
  @ApiPropertyOptional({ description: 'Filter by hotel ID' })
  hotelId?: string;

  @IsOptional()
  @IsBoolean()
  @ApiPropertyOptional({ description: 'Filter by active status' })
  isActive?: boolean;
}

export class MappingListResponseDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RoomMappingDto)
  @ApiProperty({ description: 'List of room mappings', type: [RoomMappingDto] })
  roomMappings: RoomMappingDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RateMappingDto)
  @ApiProperty({ description: 'List of rate mappings', type: [RateMappingDto] })
  rateMappings: RateMappingDto[];

  @ApiProperty({ description: 'Total number of mappings' })
  total: number;
}