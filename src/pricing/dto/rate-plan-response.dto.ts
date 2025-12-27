import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class RatePlanResponseDto {
  @ApiProperty({
    description: 'Rate plan ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  id: string;

  @ApiProperty({
    description: 'Tenant ID',
    example: '123e4567-e89b-12d3-a456-426614174001',
  })
  tenantId: string;

  @ApiProperty({
    description: 'Hotel ID',
    example: '123e4567-e89b-12d3-a456-426614174002',
  })
  hotelId: string;

  @ApiProperty({
    description: 'Rate plan name',
    example: 'Best Available Rate',
  })
  name: string;

  @ApiProperty({
    description: 'Rate plan type',
    enum: ['BASE', 'DERIVED'],
    example: 'BASE',
  })
  type: 'BASE' | 'DERIVED';

  @ApiPropertyOptional({
    description: 'Parent rate plan ID (for DERIVED types)',
    example: '123e4567-e89b-12d3-a456-426614174003',
  })
  parentRatePlanId?: string;

  @ApiPropertyOptional({
    description: 'How to calculate derived price from parent',
    enum: ['PERCENTAGE', 'AMOUNT'],
    example: 'PERCENTAGE',
  })
  derivationType?: 'PERCENTAGE' | 'AMOUNT';

  @ApiPropertyOptional({
    description: 'Derivation value: For PERCENTAGE: 4 = +4%, -10 = -10%. For AMOUNT: 10 = +$10, -10 = -$10',
    example: 4,
  })
  derivationValue?: number;

  @ApiPropertyOptional({
    description: 'Optional description of the rate plan',
    example: 'Standard rate plan for all channels',
  })
  description?: string;

  @ApiProperty({
    description: 'Whether the rate plan is active',
    example: true,
  })
  isActive: boolean;

  @ApiProperty({
    description: 'Creation timestamp',
    example: '2025-09-30T10:00:00Z',
  })
  createdAt: string;

  @ApiProperty({
    description: 'Last update timestamp',
    example: '2025-09-30T15:30:00Z',
  })
  updatedAt: string;

  @ApiPropertyOptional({
    description: 'Parent rate plan details (when included)',
    type: () => RatePlanResponseDto,
  })
  parentRatePlan?: RatePlanResponseDto;

  @ApiPropertyOptional({
    description: 'Channel mappings (when included)',
    type: () => [ChannelRateMappingResponseDto],
  })
  channelMappings?: ChannelRateMappingResponseDto[];
}

export class ChannelRateMappingResponseDto {
  @ApiProperty({
    description: 'Mapping ID',
    example: '123e4567-e89b-12d3-a456-426614174004',
  })
  id: string;

  @ApiProperty({
    description: 'Rate plan ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  ratePlanId: string;

  @ApiProperty({
    description: 'Channel provider type',
    example: 'STAAH',
  })
  channelProvider: string;

  @ApiProperty({
    description: 'Channel name (OTA)',
    example: 'Booking.com',
  })
  channelName: string;

  @ApiPropertyOptional({
    description: 'External rate plan ID in the channel manager or OTA system',
    example: 'STAAH194181',
  })
  externalRateId?: string;

  @ApiProperty({
    description: 'Whether the mapping is active',
    example: true,
  })
  isActive: boolean;

  @ApiProperty({
    description: 'Creation timestamp',
    example: '2025-09-30T10:00:00Z',
  })
  createdAt: string;

  @ApiProperty({
    description: 'Last update timestamp',
    example: '2025-09-30T15:30:00Z',
  })
  updatedAt: string;
}

export class CalculatePriceResponseDto {
  @ApiProperty({
    description: 'Rate plan ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  ratePlanId: string;

  @ApiProperty({
    description: 'Rate plan name',
    example: 'BAR + 4%',
  })
  ratePlanName: string;

  @ApiProperty({
    description: 'Rate plan type',
    enum: ['BASE', 'DERIVED'],
    example: 'DERIVED',
  })
  type: 'BASE' | 'DERIVED';

  @ApiProperty({
    description: 'Base price input',
    example: 250,
  })
  basePrice: number;

  @ApiPropertyOptional({
    description: 'Derivation type',
    enum: ['PERCENTAGE', 'AMOUNT'],
    example: 'PERCENTAGE',
  })
  derivationType?: 'PERCENTAGE' | 'AMOUNT';

  @ApiPropertyOptional({
    description: 'Derivation value',
    example: 4,
  })
  derivationValue?: number;

  @ApiProperty({
    description: 'Final calculated price',
    example: 260,
  })
  calculatedPrice: number;
}

export class GetRatePlansResponseDto {
  @ApiProperty({
    description: 'List of rate plans',
    type: [RatePlanResponseDto],
  })
  data: RatePlanResponseDto[];
}
