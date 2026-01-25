import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID, IsDateString, IsIn, IsNotEmpty } from 'class-validator';

export class GetBookingStatsQueryDto {
  @ApiProperty({ description: 'Tenant ID' })
  @IsNotEmpty()
  @IsUUID()
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID' })
  @IsNotEmpty()
  @IsUUID()
  hotelId: string;

  @ApiPropertyOptional({
    description: 'Period shortcut: week (last 7 days), month (current month), year (current year). Overridden by startDate/endDate if provided.',
    enum: ['week', 'month', 'year'],
    example: 'month'
  })
  @IsOptional()
  @IsIn(['week', 'month', 'year'])
  period?: 'week' | 'month' | 'year';

  @ApiPropertyOptional({
    description: 'Start date for statistics (YYYY-MM-DD). If not provided, calculated from period or defaults to 30 days ago.',
    example: '2025-01-01'
  })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({
    description: 'End date for statistics (YYYY-MM-DD). If not provided, defaults to today.',
    example: '2025-01-31'
  })
  @IsOptional()
  @IsDateString()
  endDate?: string;
}

export class BookingStatusCountsDto {
  @ApiProperty({ description: 'Number of pending bookings' })
  pending: number;

  @ApiProperty({ description: 'Number of confirmed bookings' })
  confirmed: number;

  @ApiProperty({ description: 'Number of checked-in bookings' })
  checkedIn: number;

  @ApiProperty({ description: 'Number of checked-out bookings' })
  checkedOut: number;

  @ApiProperty({ description: 'Number of cancelled bookings' })
  cancelled: number;

  @ApiProperty({ description: 'Number of completed bookings' })
  completed: number;
}

export class BookingStatsPeriodDto {
  @ApiPropertyOptional({ description: 'Start date of the period' })
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date of the period' })
  endDate?: string;
}

export class BookingStatsResponseDto {
  @ApiProperty({ 
    description: 'Total number of bookings',
    example: 35 
  })
  totalBookings: number;

  @ApiProperty({ 
    description: 'Total revenue from bookings',
    example: 3565 
  })
  revenue: number;

  @ApiProperty({ 
    description: 'Number of confirmed bookings',
    example: 28
  })
  confirmedBookings: number;

  @ApiProperty({ 
    description: 'Number of cancelled bookings',
    example: 2
  })
  cancelledBookings: number;

  @ApiProperty({ 
    description: 'Occupancy rate as percentage',
    example: 85.5
  })
  occupancyRate: number;

  @ApiProperty({ 
    description: 'Average stay duration in days',
    example: 3.2
  })
  averageStay: number;
}