import { ApiProperty } from '@nestjs/swagger';
import { IsUUID, IsString, IsDateString, IsEnum, IsNumber, IsOptional, IsBoolean, Min, Max, MaxLength } from 'class-validator';

export enum RateAdjustmentType {
  PERCENTAGE = 'PERCENTAGE',
  FIXED = 'FIXED',
}

// Request DTOs
export class CreateSeasonalAdjustmentDto {
  @ApiProperty({ description: 'Tenant ID', example: '550e8400-e29b-41d4-a716-446655440000' })
  @IsUUID()
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID', example: '550e8400-e29b-41d4-a716-446655440002' })
  @IsUUID()
  hotelId: string;

  @ApiProperty({ description: 'Room Type ID', example: '550e8400-e29b-41d4-a716-446655440001' })
  @IsUUID()
  roomTypeId: string;

  @ApiProperty({ description: 'Season name', example: 'Summer 2025', maxLength: 100 })
  @IsString()
  @MaxLength(100)
  seasonName: string;

  @ApiProperty({ description: 'Start date (YYYY-MM-DD)', example: '2025-06-01' })
  @IsDateString()
  startDate: string;

  @ApiProperty({ description: 'End date (YYYY-MM-DD)', example: '2025-08-31' })
  @IsDateString()
  endDate: string;

  @ApiProperty({
    description: 'Adjustment type',
    enum: RateAdjustmentType,
    example: 'PERCENTAGE'
  })
  @IsEnum(RateAdjustmentType)
  adjustmentType: RateAdjustmentType;

  @ApiProperty({
    description: 'Adjustment value (percentage or fixed amount)',
    example: 20,
    minimum: -100,
    maximum: 1000
  })
  @IsNumber()
  @Min(-100)
  @Max(1000)
  adjustmentValue: number;

  @ApiProperty({ description: 'Description', example: 'Peak summer season pricing', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: 'Is active', example: true, required: false, default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateSeasonalAdjustmentDto {
  @ApiProperty({ description: 'Season name', example: 'Summer 2025', maxLength: 100, required: false })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  seasonName?: string;

  @ApiProperty({ description: 'Start date (YYYY-MM-DD)', example: '2025-06-01', required: false })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiProperty({ description: 'End date (YYYY-MM-DD)', example: '2025-08-31', required: false })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiProperty({
    description: 'Adjustment type',
    enum: RateAdjustmentType,
    example: 'PERCENTAGE',
    required: false
  })
  @IsOptional()
  @IsEnum(RateAdjustmentType)
  adjustmentType?: RateAdjustmentType;

  @ApiProperty({
    description: 'Adjustment value (percentage or fixed amount)',
    example: 20,
    minimum: -100,
    maximum: 1000,
    required: false
  })
  @IsOptional()
  @IsNumber()
  @Min(-100)
  @Max(1000)
  adjustmentValue?: number;

  @ApiProperty({ description: 'Description', example: 'Peak summer season pricing', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: 'Is active', example: true, required: false })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

// Response DTOs
export class SeasonalAdjustmentResponseDto {
  @ApiProperty({ description: 'Seasonal adjustment ID', example: '550e8400-e29b-41d4-a716-446655440050' })
  id: string;

  @ApiProperty({ description: 'Tenant ID', example: '550e8400-e29b-41d4-a716-446655440000' })
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID', example: '550e8400-e29b-41d4-a716-446655440002' })
  hotelId: string;

  @ApiProperty({ description: 'Room Type ID', example: '550e8400-e29b-41d4-a716-446655440001' })
  roomTypeId: string;

  @ApiProperty({ description: 'Season name', example: 'Summer 2025' })
  seasonName: string;

  @ApiProperty({ description: 'Start date', example: '2025-06-01' })
  startDate: string;

  @ApiProperty({ description: 'End date', example: '2025-08-31' })
  endDate: string;

  @ApiProperty({ description: 'Adjustment type', enum: RateAdjustmentType, example: 'PERCENTAGE' })
  adjustmentType: RateAdjustmentType;

  @ApiProperty({ description: 'Adjustment value', example: 20 })
  adjustmentValue: number;

  @ApiProperty({ description: 'Description', example: 'Peak summer season pricing', required: false })
  description?: string;

  @ApiProperty({ description: 'Is active', example: true })
  isActive: boolean;

  @ApiProperty({ description: 'Created at', example: '2025-01-01T00:00:00.000Z' })
  createdAt: string;

  @ApiProperty({ description: 'Updated at', example: '2025-01-01T00:00:00.000Z' })
  updatedAt: string;
}

export class GetSeasonalAdjustmentsResponseDto {
  @ApiProperty({
    description: 'List of seasonal adjustments',
    type: [SeasonalAdjustmentResponseDto],
  })
  data: SeasonalAdjustmentResponseDto[];
}

export class GetSeasonalAdjustmentResponseDto {
  @ApiProperty({
    description: 'Seasonal adjustment details',
    type: SeasonalAdjustmentResponseDto,
  })
  data: SeasonalAdjustmentResponseDto;
}
