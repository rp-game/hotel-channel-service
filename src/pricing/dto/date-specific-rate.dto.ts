import { ApiProperty } from '@nestjs/swagger';
import { IsUUID, IsDateString, IsNumber, IsOptional, IsString, IsBoolean, IsArray, ValidateNested, Min, ArrayMinSize } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateDateRateDto {
  @ApiProperty({ description: 'Tenant ID', example: '550e8400-e29b-41d4-a716-446655440000' })
  @IsUUID()
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID', example: '550e8400-e29b-41d4-a716-446655440002' })
  @IsUUID()
  hotelId: string;

  @ApiProperty({ description: 'Room Type ID', example: '550e8400-e29b-41d4-a716-446655440001' })
  @IsUUID()
  roomTypeId: string;

  @ApiProperty({ description: 'Specific date (YYYY-MM-DD)', example: '2025-12-25' })
  @IsDateString()
  date: string;

  @ApiProperty({ description: 'Rate for this specific date', example: 250, minimum: 0 })
  @IsNumber()
  @Min(0)
  rate: number;

  @ApiProperty({ description: 'Currency code', example: 'USD', required: false, default: 'USD' })
  @IsOptional()
  @IsString()
  currency?: string;

  @ApiProperty({ description: 'Notes about this date (e.g., "Christmas Day")', example: 'Holiday premium pricing', required: false })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiProperty({ description: 'Is active', example: true, required: false, default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

class DateRateEntry {
  @ApiProperty({ description: 'Specific date (YYYY-MM-DD)', example: '2025-12-25' })
  @IsDateString()
  date: string;

  @ApiProperty({ description: 'Rate for this date', example: 250 })
  @IsNumber()
  @Min(0)
  rate: number;

  @ApiProperty({ description: 'Notes', example: 'Christmas Day', required: false })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class BulkCreateDateRatesDto {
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
    description: 'Array of date-specific rates to create',
    type: [DateRateEntry],
    example: [
      { date: '2025-12-24', rate: 220, notes: 'Christmas Eve' },
      { date: '2025-12-25', rate: 250, notes: 'Christmas Day' },
      { date: '2025-12-31', rate: 300, notes: "New Year's Eve" },
    ],
  })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => DateRateEntry)
  rates: DateRateEntry[];

  @ApiProperty({ description: 'Currency code', example: 'USD', required: false, default: 'USD' })
  @IsOptional()
  @IsString()
  currency?: string;
}

export class UpdateDateRateDto {
  @ApiProperty({ description: 'Rate for this specific date', example: 250, minimum: 0, required: false })
  @IsOptional()
  @IsNumber()
  @Min(0)
  rate?: number;

  @ApiProperty({ description: 'Notes about this date', example: 'Holiday premium pricing', required: false })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiProperty({ description: 'Is active', example: true, required: false })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class DateRateResponseDto {
  @ApiProperty({ description: 'Date rate ID', example: '550e8400-e29b-41d4-a716-446655440099' })
  id: string;

  @ApiProperty({ description: 'Tenant ID', example: '550e8400-e29b-41d4-a716-446655440000' })
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID', example: '550e8400-e29b-41d4-a716-446655440002' })
  hotelId: string;

  @ApiProperty({ description: 'Room Type ID', example: '550e8400-e29b-41d4-a716-446655440001' })
  roomTypeId: string;

  @ApiProperty({ description: 'Date', example: '2025-12-25' })
  date: Date;

  @ApiProperty({ description: 'Rate', example: 250 })
  rate: number;

  @ApiProperty({ description: 'Currency', example: 'USD' })
  currency: string;

  @ApiProperty({ description: 'Notes', example: 'Christmas Day', required: false })
  notes?: string;

  @ApiProperty({ description: 'Is active', example: true })
  isActive: boolean;

  @ApiProperty({ description: 'Created at', example: '2025-10-05T10:30:00Z' })
  createdAt: Date;

  @ApiProperty({ description: 'Updated at', example: '2025-10-05T10:30:00Z' })
  updatedAt: Date;
}

export class BulkCreateResponseDto {
  @ApiProperty({ description: 'Number of rates created', example: 3 })
  created: number;

  @ApiProperty({ description: 'Dates that were created', example: ['2025-12-24', '2025-12-25', '2025-12-31'] })
  dates: string[];
}
