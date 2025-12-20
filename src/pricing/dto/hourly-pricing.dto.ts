import { ApiProperty } from '@nestjs/swagger';
import {
  IsUUID,
  IsArray,
  ValidateNested,
  IsInt,
  IsEnum,
  IsOptional,
  IsNumber,
  IsBoolean,
  IsDateString,
  IsString,
  Min,
  Max,
  Matches,
} from 'class-validator';
import { Type } from 'class-transformer';

// ===== Hourly Block DTO =====

export class HourlyBlockDto {
  @ApiProperty({
    description: 'Block name (e.g., "First 3 hours", "Hours 4-6")',
    example: 'First 3 hours',
  })
  @IsString()
  blockName: string;

  @ApiProperty({
    description: 'Starting hour (1-based: 1 = first hour)',
    example: 1,
  })
  @IsInt()
  @Min(1)
  fromHour: number;

  @ApiProperty({
    description: 'Ending hour (inclusive: 3 = up to 3rd hour)',
    example: 3,
  })
  @IsInt()
  @Min(1)
  toHour: number;

  @ApiProperty({
    description: 'Rate per hour in this block',
    example: 100000,
  })
  @IsNumber()
  @Min(0)
  ratePerHour: number;

  @ApiProperty({
    description: 'If true, charge a flat amount for the entire block instead of per hour',
    required: false,
    example: false,
  })
  @IsOptional()
  @IsBoolean()
  isFlat?: boolean;

  @ApiProperty({
    description: 'Flat amount to charge for this block (only used if isFlat = true)',
    required: false,
    example: 150000,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  flatAmount?: number;
}

// ===== Hourly Pricing Rule DTOs =====

export class CreateHourlyPricingRuleDto {
  @ApiProperty({
    description: 'Room type ID',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  @IsUUID()
  roomTypeId: string;

  @ApiProperty({
    description: 'Array of tiered hourly blocks',
    type: [HourlyBlockDto],
    example: [
      {
        blockName: 'First 3 hours',
        fromHour: 1,
        toHour: 3,
        ratePerHour: 100000,
      },
      {
        blockName: 'Hours 4-6',
        fromHour: 4,
        toHour: 6,
        ratePerHour: 80000,
      },
    ],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => HourlyBlockDto)
  hourlyBlocks: HourlyBlockDto[];

  @ApiProperty({
    description: 'Minimum hours required for hourly booking',
    example: 3,
    minimum: 1,
    maximum: 24,
  })
  @IsInt()
  @Min(1)
  @Max(24)
  minHours: number;

  @ApiProperty({
    description: 'Maximum hours allowed before switching to overnight rate',
    example: 12,
    minimum: 1,
    maximum: 24,
  })
  @IsInt()
  @Min(1)
  @Max(24)
  maxHours: number;

  @ApiProperty({
    description:
      'Pricing strategy: TIERED (use hourlyBlocks), FLAT (fixed rate), HYBRID (blocks then flat)',
    enum: ['TIERED', 'FLAT', 'HYBRID'],
    example: 'TIERED',
  })
  @IsEnum(['TIERED', 'FLAT', 'HYBRID'])
  pricingStrategy: 'TIERED' | 'FLAT' | 'HYBRID';

  @ApiProperty({
    description: 'Fallback hourly rate if no blocks match or strategy is FLAT',
    required: false,
    example: 80000,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  fallbackHourlyRate?: number;

  @ApiProperty({
    description: 'Enable occupancy, seasonal, and promotional adjustments',
    required: false,
    example: false,
  })
  @IsOptional()
  @IsBoolean()
  enableDynamicAdjustments?: boolean;

  @ApiProperty({
    description: 'Start date (when this rule becomes valid)',
    required: false,
    example: '2025-01-01',
  })
  @IsOptional()
  @IsDateString()
  validFrom?: string;

  @ApiProperty({
    description: 'End date (when this rule expires)',
    required: false,
    example: '2025-12-31',
  })
  @IsOptional()
  @IsDateString()
  validTo?: string;

  @ApiProperty({
    description: 'Rule description',
    required: false,
    example: 'Standard hourly pricing for Standard room type',
  })
  @IsOptional()
  @IsString()
  description?: string;
}

export class UpdateHourlyPricingRuleDto {
  @ApiProperty({
    description: 'Array of tiered hourly blocks',
    type: [HourlyBlockDto],
    required: false,
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => HourlyBlockDto)
  hourlyBlocks?: HourlyBlockDto[];

  @ApiProperty({
    description: 'Minimum hours required for hourly booking',
    required: false,
    minimum: 1,
    maximum: 24,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(24)
  minHours?: number;

  @ApiProperty({
    description: 'Maximum hours allowed before switching to overnight rate',
    required: false,
    minimum: 1,
    maximum: 24,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(24)
  maxHours?: number;

  @ApiProperty({
    description: 'Pricing strategy',
    enum: ['TIERED', 'FLAT', 'HYBRID'],
    required: false,
  })
  @IsOptional()
  @IsEnum(['TIERED', 'FLAT', 'HYBRID'])
  pricingStrategy?: 'TIERED' | 'FLAT' | 'HYBRID';

  @ApiProperty({
    description: 'Fallback hourly rate',
    required: false,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  fallbackHourlyRate?: number;

  @ApiProperty({
    description: 'Enable dynamic adjustments',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  enableDynamicAdjustments?: boolean;

  @ApiProperty({
    description: 'Start date',
    required: false,
  })
  @IsOptional()
  @IsDateString()
  validFrom?: string;

  @ApiProperty({
    description: 'End date',
    required: false,
  })
  @IsOptional()
  @IsDateString()
  validTo?: string;

  @ApiProperty({
    description: 'Whether rule is active',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiProperty({
    description: 'Rule description',
    required: false,
  })
  @IsOptional()
  @IsString()
  description?: string;
}

// ===== Peak Period DTOs =====

export class CreatePeakPeriodDto {
  @ApiProperty({
    description: 'Peak period name',
    example: 'Business Hours (Mon-Fri 9AM-6PM)',
  })
  @IsString()
  periodName: string;

  @ApiProperty({
    description: 'Start time in HH:00 format',
    example: '09:00',
    pattern: '^([0-1][0-9]|2[0-3]):00$',
  })
  @IsString()
  @Matches(/^([0-1][0-9]|2[0-3]):00$/, {
    message: 'Start time must be in HH:00 format (e.g., 09:00, 18:00)',
  })
  startTime: string;

  @ApiProperty({
    description: 'End time in HH:00 format',
    example: '18:00',
    pattern: '^([0-1][0-9]|2[0-3]):00$',
  })
  @IsString()
  @Matches(/^([0-1][0-9]|2[0-3]):00$/, {
    message: 'End time must be in HH:00 format (e.g., 09:00, 18:00)',
  })
  endTime: string;

  @ApiProperty({
    description: 'Days of week (0=Sunday, 1=Monday, ..., 6=Saturday)',
    example: [1, 2, 3, 4, 5],
    isArray: true,
  })
  @IsArray()
  @IsInt({ each: true })
  @Min(0, { each: true })
  @Max(6, { each: true })
  daysOfWeek: number[];

  @ApiProperty({
    description: 'Adjustment type: PERCENTAGE (1.2 = 20% increase) or FIXED amount',
    enum: ['PERCENTAGE', 'FIXED'],
    example: 'PERCENTAGE',
  })
  @IsEnum(['PERCENTAGE', 'FIXED'])
  adjustmentType: 'PERCENTAGE' | 'FIXED';

  @ApiProperty({
    description:
      'Multiplier (for PERCENTAGE): 1.2 = 20% increase, 0.8 = 20% decrease. Or fixed amount (for FIXED type)',
    example: 1.2,
  })
  @IsNumber()
  multiplier: number;

  @ApiProperty({
    description: 'Fixed adjustment amount (only used if adjustmentType = FIXED)',
    required: false,
    example: 50000,
  })
  @IsOptional()
  @IsNumber()
  fixedAdjustment?: number;

  @ApiProperty({
    description: 'Priority for overlapping periods (higher = applied first)',
    required: false,
    example: 0,
  })
  @IsOptional()
  @IsInt()
  priority?: number;
}

export class UpdatePeakPeriodDto {
  @ApiProperty({
    description: 'Peak period name',
    required: false,
  })
  @IsOptional()
  @IsString()
  periodName?: string;

  @ApiProperty({
    description: 'Start time in HH:00 format',
    required: false,
    pattern: '^([0-1][0-9]|2[0-3]):00$',
  })
  @IsOptional()
  @IsString()
  @Matches(/^([0-1][0-9]|2[0-3]):00$/, {
    message: 'Start time must be in HH:00 format',
  })
  startTime?: string;

  @ApiProperty({
    description: 'End time in HH:00 format',
    required: false,
    pattern: '^([0-1][0-9]|2[0-3]):00$',
  })
  @IsOptional()
  @IsString()
  @Matches(/^([0-1][0-9]|2[0-3]):00$/, {
    message: 'End time must be in HH:00 format',
  })
  endTime?: string;

  @ApiProperty({
    description: 'Days of week',
    required: false,
    isArray: true,
  })
  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  @Min(0, { each: true })
  @Max(6, { each: true })
  daysOfWeek?: number[];

  @ApiProperty({
    description: 'Adjustment type',
    enum: ['PERCENTAGE', 'FIXED'],
    required: false,
  })
  @IsOptional()
  @IsEnum(['PERCENTAGE', 'FIXED'])
  adjustmentType?: 'PERCENTAGE' | 'FIXED';

  @ApiProperty({
    description: 'Multiplier or fixed amount',
    required: false,
  })
  @IsOptional()
  @IsNumber()
  multiplier?: number;

  @ApiProperty({
    description: 'Fixed adjustment amount',
    required: false,
  })
  @IsOptional()
  @IsNumber()
  fixedAdjustment?: number;

  @ApiProperty({
    description: 'Whether period is active',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiProperty({
    description: 'Priority',
    required: false,
  })
  @IsOptional()
  @IsInt()
  priority?: number;
}
