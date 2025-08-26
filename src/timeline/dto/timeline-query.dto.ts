import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID, IsDateString, IsString, IsNumber } from 'class-validator';
import { Type } from 'class-transformer';

export class GetWeeklyTimelineQueryDto {
  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Hotel ID' })
  @IsOptional()
  @IsUUID()
  hotelId?: string;

  @ApiPropertyOptional({ description: 'Week start date' })
  @IsOptional()
  @IsDateString()
  weekStart?: string;

  @ApiPropertyOptional({ description: 'Start date for timeline' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for timeline' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Timezone (default: UTC)' })
  @IsOptional()
  @IsString()
  timezone?: string;

  @ApiPropertyOptional({ description: 'Week offset (default: 0)' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  weekOffset?: number;
}