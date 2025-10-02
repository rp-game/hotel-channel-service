import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsEnum, IsOptional, IsNumber, IsUUID, IsBoolean } from 'class-validator';

/**
 * DTO for creating a new rate plan
 * NOTE: This is a duplicate of pricing-service DTO to avoid cross-service dependencies in Docker builds
 */
export class CreateRatePlanDto {
  @ApiProperty({
    description: 'Tenant ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  tenantId: string;

  @ApiProperty({
    description: 'Hotel ID',
    example: '123e4567-e89b-12d3-a456-426614174001',
  })
  @IsUUID()
  hotelId: string;

  @ApiProperty({
    description: 'Rate plan name',
    example: 'Best Available Rate',
  })
  @IsString()
  name: string;

  @ApiProperty({
    description: 'Rate plan type',
    enum: ['BASE', 'DERIVED'],
    example: 'BASE',
  })
  @IsEnum(['BASE', 'DERIVED'])
  type: 'BASE' | 'DERIVED';

  @ApiPropertyOptional({
    description: 'Parent rate plan ID (required for DERIVED types)',
    example: '123e4567-e89b-12d3-a456-426614174002',
  })
  @IsOptional()
  @IsUUID()
  parentRatePlanId?: string;

  @ApiPropertyOptional({
    description: 'How to calculate derived price from parent',
    enum: ['PERCENTAGE', 'AMOUNT'],
    example: 'PERCENTAGE',
  })
  @IsOptional()
  @IsEnum(['PERCENTAGE', 'AMOUNT'])
  derivationType?: 'PERCENTAGE' | 'AMOUNT';

  @ApiPropertyOptional({
    description: 'Derivation value: For PERCENTAGE: 4 = +4%, -10 = -10%. For AMOUNT: 10 = +$10, -10 = -$10',
    example: 4,
  })
  @IsOptional()
  @IsNumber()
  derivationValue?: number;

  @ApiPropertyOptional({
    description: 'Optional description of the rate plan',
    example: 'Standard rate plan for all channels',
  })
  @IsOptional()
  @IsString()
  description?: string;
}

/**
 * DTO for updating a rate plan
 */
export class UpdateRatePlanDto {
  @ApiPropertyOptional({
    description: 'Rate plan name',
    example: 'Updated Best Available Rate',
  })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({
    description: 'Optional description of the rate plan',
    example: 'Updated description',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    description: 'Whether the rate plan is active',
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

/**
 * DTO for creating a channel rate mapping
 */
export class CreateChannelMappingDto {
  @ApiProperty({
    description: 'Channel provider type',
    example: 'STAAH',
  })
  @IsString()
  channelProvider: string;

  @ApiProperty({
    description: 'Channel name (OTA)',
    example: 'Booking.com',
  })
  @IsString()
  channelName: string;

  @ApiPropertyOptional({
    description: 'External rate plan ID in the channel manager or OTA system',
    example: 'STAAH194181',
  })
  @IsOptional()
  @IsString()
  externalRateId?: string;
}
