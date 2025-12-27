import { ApiProperty } from '@nestjs/swagger';
import { IsUUID, IsString, IsNumber, IsOptional, IsBoolean, IsDateString, Min } from 'class-validator';

export class CreateLosDiscountDto {
  @ApiProperty({ description: 'Tenant ID', example: '550e8400-e29b-41d4-a716-446655440000' })
  @IsUUID()
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID', example: '550e8400-e29b-41d4-a716-446655440002' })
  @IsUUID()
  hotelId: string;

  @ApiProperty({
    description: 'Room Type ID (null for hotel-wide discount)',
    example: '550e8400-e29b-41d4-a716-446655440001',
    required: false,
  })
  @IsUUID()
  @IsOptional()
  roomTypeId?: string;

  @ApiProperty({ description: 'Minimum nights to qualify', example: 3, minimum: 1 })
  @IsNumber()
  @Min(1)
  minNights: number;

  @ApiProperty({ description: 'Maximum nights (optional)', example: 7, required: false, minimum: 1 })
  @IsNumber()
  @IsOptional()
  @Min(1)
  maxNights?: number;

  @ApiProperty({
    description: 'Discount type',
    example: 'PERCENTAGE',
    enum: ['PERCENTAGE', 'FIXED'],
  })
  @IsString()
  discountType: string;

  @ApiProperty({ description: 'Discount value', example: 10, minimum: 0 })
  @IsNumber()
  @Min(0)
  discountValue: number;

  @ApiProperty({ description: 'Description', example: 'Stay 3+ nights, get 10% off', required: false })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ description: 'Currency code', example: 'VND', required: false, default: 'VND' })
  @IsString()
  @IsOptional()
  currency?: string;

  @ApiProperty({ description: 'Valid from date', example: '2025-01-01', required: false })
  @IsDateString()
  @IsOptional()
  validFrom?: string;

  @ApiProperty({ description: 'Valid to date', example: '2025-12-31', required: false })
  @IsDateString()
  @IsOptional()
  validTo?: string;

  @ApiProperty({ description: 'Is active', example: true, required: false, default: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

export class UpdateLosDiscountDto {
  @ApiProperty({ description: 'Minimum nights', example: 3, required: false, minimum: 1 })
  @IsNumber()
  @IsOptional()
  @Min(1)
  minNights?: number;

  @ApiProperty({ description: 'Maximum nights', example: 7, required: false, minimum: 1 })
  @IsNumber()
  @IsOptional()
  @Min(1)
  maxNights?: number;

  @ApiProperty({ description: 'Discount type', example: 'PERCENTAGE', required: false })
  @IsString()
  @IsOptional()
  discountType?: string;

  @ApiProperty({ description: 'Discount value', example: 10, required: false, minimum: 0 })
  @IsNumber()
  @IsOptional()
  @Min(0)
  discountValue?: number;

  @ApiProperty({ description: 'Description', example: 'Stay 3+ nights, get 10% off', required: false })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ description: 'Currency code', example: 'VND', required: false })
  @IsString()
  @IsOptional()
  currency?: string;

  @ApiProperty({ description: 'Valid from date', example: '2025-01-01', required: false })
  @IsDateString()
  @IsOptional()
  validFrom?: string;

  @ApiProperty({ description: 'Valid to date', example: '2025-12-31', required: false })
  @IsDateString()
  @IsOptional()
  validTo?: string;

  @ApiProperty({ description: 'Is active', example: true, required: false })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

export class LosDiscountResponseDto {
  @ApiProperty({ description: 'Discount ID', example: '550e8400-e29b-41d4-a716-446655440097' })
  id: string;

  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID' })
  hotelId: string;

  @ApiProperty({ description: 'Room Type ID (null for hotel-wide)' })
  roomTypeId?: string;

  @ApiProperty({ description: 'Minimum nights', example: 3 })
  minNights: number;

  @ApiProperty({ description: 'Maximum nights', example: 7 })
  maxNights?: number;

  @ApiProperty({ description: 'Discount type', example: 'PERCENTAGE' })
  discountType: string;

  @ApiProperty({ description: 'Discount value', example: 10 })
  discountValue: number;

  @ApiProperty({ description: 'Description', example: 'Stay 3+ nights, get 10% off' })
  description?: string;

  @ApiProperty({ description: 'Currency', example: 'VND' })
  currency: string;

  @ApiProperty({ description: 'Valid from' })
  validFrom?: Date;

  @ApiProperty({ description: 'Valid to' })
  validTo?: Date;

  @ApiProperty({ description: 'Is active', example: true })
  isActive: boolean;

  @ApiProperty({ description: 'Created at' })
  createdAt: Date;

  @ApiProperty({ description: 'Updated at' })
  updatedAt: Date;
}

export class GetLosDiscountsResponseDto {
  @ApiProperty({
    description: 'List of LOS discounts',
    type: [LosDiscountResponseDto],
  })
  data: LosDiscountResponseDto[];
}

export class GetLosDiscountResponseDto {
  @ApiProperty({
    description: 'LOS discount details',
    type: LosDiscountResponseDto,
  })
  data: LosDiscountResponseDto;
}
