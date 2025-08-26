import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID, IsDateString } from 'class-validator';

export class GetBookingStatsQueryDto {
  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Hotel ID' })
  @IsOptional()
  @IsUUID()
  hotelId?: string;

  @ApiPropertyOptional({ 
    description: 'Start date for statistics (YYYY-MM-DD)',
    example: '2025-01-01' 
  })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ 
    description: 'End date for statistics (YYYY-MM-DD)',
    example: '2025-12-31' 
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
  totalRevenue: number;

  @ApiProperty({ 
    description: 'Breakdown of booking counts by status',
    type: BookingStatusCountsDto 
  })
  statusCounts: BookingStatusCountsDto;

  @ApiProperty({ 
    description: 'Period information for the statistics',
    type: BookingStatsPeriodDto 
  })
  period: BookingStatsPeriodDto;
}