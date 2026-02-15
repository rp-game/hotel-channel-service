import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNumber, IsOptional, IsBoolean, IsEnum, Min } from 'class-validator';

export enum MarkupType {
  PERCENTAGE = 'PERCENTAGE',
  FIXED = 'FIXED',
}

export class UpdateChannelPricingConfigDto {
  @ApiProperty({
    description: 'Markup type',
    example: 'PERCENTAGE',
    enum: MarkupType,
    required: false,
  })
  @IsEnum(MarkupType)
  @IsOptional()
  markupType?: MarkupType;

  @ApiProperty({ description: 'Markup value (percentage or fixed amount)', example: 10, required: false })
  @IsNumber()
  @IsOptional()
  markupValue?: number;

  @ApiProperty({ description: 'Minimum rate allowed', example: 100000, required: false, minimum: 0 })
  @IsNumber()
  @IsOptional()
  @Min(0)
  minRate?: number;

  @ApiProperty({ description: 'Maximum rate allowed', example: 5000000, required: false, minimum: 0 })
  @IsNumber()
  @IsOptional()
  @Min(0)
  maxRate?: number;

  @ApiProperty({
    description: 'Whether commission is included in the rate',
    example: false,
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  commissionIncluded?: boolean;
}

export class ChannelPricingConfigResponseDto {
  @ApiProperty({ description: 'Markup type', example: 'PERCENTAGE' })
  markupType?: string;

  @ApiProperty({ description: 'Markup value', example: 10 })
  markupValue?: number;

  @ApiProperty({ description: 'Minimum rate', example: 100000 })
  minRate?: number;

  @ApiProperty({ description: 'Maximum rate', example: 5000000 })
  maxRate?: number;

  @ApiProperty({ description: 'Commission included', example: false })
  commissionIncluded?: boolean;
}

export class ChannelRateMappingWithConfigResponseDto {
  @ApiProperty({ description: 'Mapping ID', example: '550e8400-e29b-41d4-a716-446655440096' })
  id: string;

  @ApiProperty({ description: 'Rate Plan ID' })
  ratePlanId: string;

  @ApiProperty({ description: 'Channel provider', example: 'STAAH' })
  channelProvider: string;

  @ApiProperty({ description: 'Channel name', example: 'Booking.com' })
  channelName: string;

  @ApiProperty({ description: 'External rate ID in channel system', example: '436399' })
  externalRateId?: string;

  @ApiProperty({ description: 'Is active', example: true })
  isActive: boolean;

  @ApiProperty({ description: 'Pricing configuration', type: ChannelPricingConfigResponseDto })
  pricingConfig?: ChannelPricingConfigResponseDto;

  @ApiProperty({ description: 'Created at' })
  createdAt: Date;

  @ApiProperty({ description: 'Updated at' })
  updatedAt: Date;
}
