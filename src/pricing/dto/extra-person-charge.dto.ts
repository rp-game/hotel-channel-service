import { ApiProperty } from '@nestjs/swagger';
import { IsUUID, IsNumber, IsString, IsOptional, IsBoolean, Min, Max } from 'class-validator';

export class CreateExtraPersonChargeDto {
  @ApiProperty({ description: 'Tenant ID', example: '550e8400-e29b-41d4-a716-446655440000' })
  @IsUUID()
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID', example: '550e8400-e29b-41d4-a716-446655440002' })
  @IsUUID()
  hotelId: string;

  @ApiProperty({ description: 'Room Type ID', example: '550e8400-e29b-41d4-a716-446655440001' })
  @IsUUID()
  roomTypeId: string;

  @ApiProperty({ description: 'Standard occupancy (base price includes this many people)', example: 2, minimum: 1 })
  @IsNumber()
  @Min(1)
  standardOccupancy: number;

  @ApiProperty({ description: 'Maximum allowed occupancy', example: 4, minimum: 1 })
  @IsNumber()
  @Min(1)
  maxOccupancy: number;

  @ApiProperty({ description: 'Extra charge per adult beyond standard occupancy', example: 200000, minimum: 0 })
  @IsNumber()
  @Min(0)
  extraAdultCharge: number;

  @ApiProperty({ description: 'Extra charge per child beyond standard occupancy', example: 100000, required: false, minimum: 0 })
  @IsNumber()
  @IsOptional()
  @Min(0)
  extraChildCharge?: number;

  @ApiProperty({ description: 'Children are defined as under this age', example: 12, required: false, default: 12, minimum: 1, maximum: 18 })
  @IsNumber()
  @IsOptional()
  @Min(1)
  @Max(18)
  childMaxAge?: number;

  @ApiProperty({ description: 'Currency code', example: 'VND', required: false, default: 'VND' })
  @IsString()
  @IsOptional()
  currency?: string;

  @ApiProperty({ description: 'Is active', example: true, required: false, default: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

export class UpdateExtraPersonChargeDto {
  @ApiProperty({ description: 'Standard occupancy', example: 2, required: false, minimum: 1 })
  @IsNumber()
  @IsOptional()
  @Min(1)
  standardOccupancy?: number;

  @ApiProperty({ description: 'Maximum occupancy', example: 4, required: false, minimum: 1 })
  @IsNumber()
  @IsOptional()
  @Min(1)
  maxOccupancy?: number;

  @ApiProperty({ description: 'Extra adult charge', example: 200000, required: false, minimum: 0 })
  @IsNumber()
  @IsOptional()
  @Min(0)
  extraAdultCharge?: number;

  @ApiProperty({ description: 'Extra child charge', example: 100000, required: false, minimum: 0 })
  @IsNumber()
  @IsOptional()
  @Min(0)
  extraChildCharge?: number;

  @ApiProperty({ description: 'Child max age', example: 12, required: false, minimum: 1, maximum: 18 })
  @IsNumber()
  @IsOptional()
  @Min(1)
  @Max(18)
  childMaxAge?: number;

  @ApiProperty({ description: 'Currency code', example: 'VND', required: false })
  @IsString()
  @IsOptional()
  currency?: string;

  @ApiProperty({ description: 'Is active', example: true, required: false })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

export class ExtraPersonChargeResponseDto {
  @ApiProperty({ description: 'Charge ID', example: '550e8400-e29b-41d4-a716-446655440099' })
  id: string;

  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID' })
  hotelId: string;

  @ApiProperty({ description: 'Room Type ID' })
  roomTypeId: string;

  @ApiProperty({ description: 'Standard occupancy', example: 2 })
  standardOccupancy: number;

  @ApiProperty({ description: 'Maximum occupancy', example: 4 })
  maxOccupancy: number;

  @ApiProperty({ description: 'Extra adult charge', example: 200000 })
  extraAdultCharge: number;

  @ApiProperty({ description: 'Extra child charge', example: 100000 })
  extraChildCharge?: number;

  @ApiProperty({ description: 'Child max age', example: 12 })
  childMaxAge: number;

  @ApiProperty({ description: 'Currency', example: 'VND' })
  currency: string;

  @ApiProperty({ description: 'Is active', example: true })
  isActive: boolean;

  @ApiProperty({ description: 'Created at timestamp' })
  createdAt: string;

  @ApiProperty({ description: 'Updated at timestamp' })
  updatedAt: string;
}

export class GetExtraPersonChargesResponseDto {
  @ApiProperty({
    description: 'List of extra person charges',
    type: [ExtraPersonChargeResponseDto],
  })
  data: ExtraPersonChargeResponseDto[];
}
