import { ApiProperty } from '@nestjs/swagger';
import { IsUUID, IsString, IsNumber, IsOptional, IsBoolean, Min } from 'class-validator';

export class CreateMealPlanRateDto {
  @ApiProperty({ description: 'Tenant ID', example: '550e8400-e29b-41d4-a716-446655440000' })
  @IsUUID()
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID', example: '550e8400-e29b-41d4-a716-446655440002' })
  @IsUUID()
  hotelId: string;

  @ApiProperty({ description: 'Room Type ID', example: '550e8400-e29b-41d4-a716-446655440001' })
  @IsUUID()
  roomTypeId: string;

  @ApiProperty({
    description: 'Meal plan type',
    example: 'BB',
    enum: ['RO', 'BB', 'HB', 'FB', 'AI'],
  })
  @IsString()
  mealPlanType: string;

  @ApiProperty({ description: 'Description of meal plan', example: 'Bed and Breakfast', required: false })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ description: 'Additional charge for this meal plan', example: 150000, minimum: 0 })
  @IsNumber()
  @Min(0)
  additionalCharge: number;

  @ApiProperty({ description: 'Currency code', example: 'VND', required: false, default: 'VND' })
  @IsString()
  @IsOptional()
  currency?: string;

  @ApiProperty({ description: 'Is active', example: true, required: false, default: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

export class UpdateMealPlanRateDto {
  @ApiProperty({ description: 'Description', example: 'Bed and Breakfast', required: false })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ description: 'Additional charge', example: 150000, required: false, minimum: 0 })
  @IsNumber()
  @IsOptional()
  @Min(0)
  additionalCharge?: number;

  @ApiProperty({ description: 'Currency code', example: 'VND', required: false })
  @IsString()
  @IsOptional()
  currency?: string;

  @ApiProperty({ description: 'Is active', example: true, required: false })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

export class MealPlanRateResponseDto {
  @ApiProperty({ description: 'Rate ID', example: '550e8400-e29b-41d4-a716-446655440098' })
  id: string;

  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID' })
  hotelId: string;

  @ApiProperty({ description: 'Room Type ID' })
  roomTypeId: string;

  @ApiProperty({ description: 'Meal plan type', example: 'BB' })
  mealPlanType: string;

  @ApiProperty({ description: 'Description', example: 'Bed and Breakfast' })
  description?: string;

  @ApiProperty({ description: 'Additional charge', example: 150000 })
  additionalCharge: number;

  @ApiProperty({ description: 'Currency', example: 'VND' })
  currency: string;

  @ApiProperty({ description: 'Is active', example: true })
  isActive: boolean;

  @ApiProperty({ description: 'Created at' })
  createdAt: Date;

  @ApiProperty({ description: 'Updated at' })
  updatedAt: Date;
}

export class GetMealPlanRatesResponseDto {
  @ApiProperty({
    description: 'List of meal plan rates',
    type: [MealPlanRateResponseDto],
  })
  data: MealPlanRateResponseDto[];
}

export class GetMealPlanRateResponseDto {
  @ApiProperty({
    description: 'Meal plan rate details',
    type: MealPlanRateResponseDto,
  })
  data: MealPlanRateResponseDto;
}
