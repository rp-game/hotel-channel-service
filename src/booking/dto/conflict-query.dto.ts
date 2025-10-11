import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsEnum, IsNumber, IsArray } from 'class-validator';
import { Type } from 'class-transformer';

export class ConflictQueryDto {
  @ApiPropertyOptional({ description: 'Tenant ID' })
  @IsOptional()
  @IsString()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Hotel ID' })
  @IsOptional()
  @IsString()
  hotelId?: string;

  @ApiPropertyOptional({
    description: 'Filter by conflict status',
    enum: ['PENDING', 'IN_PROGRESS', 'RESOLVED', 'ESCALATED', 'CANCELLED']
  })
  @IsOptional()
  @IsEnum(['PENDING', 'IN_PROGRESS', 'RESOLVED', 'ESCALATED', 'CANCELLED'])
  status?: 'PENDING' | 'IN_PROGRESS' | 'RESOLVED' | 'ESCALATED' | 'CANCELLED';

  @ApiPropertyOptional({
    description: 'Filter by severity level',
    enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']
  })
  @IsOptional()
  @IsEnum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'])
  severity?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

  @ApiPropertyOptional({ description: 'Page number for pagination', minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  page?: number;

  @ApiPropertyOptional({ description: 'Items per page', minimum: 1, maximum: 100, default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  limit?: number;
}

export class DetectConflictDto {
  @ApiPropertyOptional({ description: 'Tenant ID (auto-filled from JWT if not provided)' })
  @IsOptional()
  @IsString()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Hotel ID (auto-filled from JWT if not provided)' })
  @IsOptional()
  @IsString()
  hotelId?: string;

  @ApiProperty({ required: true, example: '2024-07-01', description: 'Start date (YYYY-MM-DD)' })
  @IsString()
  startDate: string;

  @ApiProperty({ required: true, example: '2024-07-31', description: 'End date (YYYY-MM-DD)' })
  @IsString()
  endDate: string;

  @ApiPropertyOptional({
    type: [String],
    description: 'Optional array of room IDs to scan',
    example: ['uuid-1', 'uuid-2']
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  roomIds?: string[];
}

export class CreateConflictDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  tenantId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  hotelId?: string;

  @ApiProperty({ enum: ['DOUBLE_BOOKING', 'MAINTENANCE_OVERLAP'] })
  @IsEnum(['DOUBLE_BOOKING', 'MAINTENANCE_OVERLAP'])
  conflictType: 'DOUBLE_BOOKING' | 'MAINTENANCE_OVERLAP';

  @ApiProperty({ enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] })
  @IsEnum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'])
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  roomId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  roomNumber?: string;

  @ApiProperty()
  @IsString()
  conflictDate: string;

  @ApiProperty()
  @IsString()
  primaryBookingId: string;

  @ApiProperty({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  conflictingBookingIds: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  totalGuestsAffected?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  hoursUntilImpact?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  detectedBy?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  detectionMethod?: string;
}

export class UpdateConflictDto {
  @ApiPropertyOptional({
    enum: ['PENDING', 'IN_PROGRESS', 'RESOLVED', 'ESCALATED', 'CANCELLED']
  })
  @IsOptional()
  @IsEnum(['PENDING', 'IN_PROGRESS', 'RESOLVED', 'ESCALATED', 'CANCELLED'])
  status?: 'PENDING' | 'IN_PROGRESS' | 'RESOLVED' | 'ESCALATED' | 'CANCELLED';

  @ApiPropertyOptional({
    enum: ['UPGRADE', 'RELOCATE', 'COMPENSATE']
  })
  @IsOptional()
  @IsEnum(['UPGRADE', 'RELOCATE', 'COMPENSATE'])
  resolutionType?: 'UPGRADE' | 'RELOCATE' | 'COMPENSATE';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  resolvedBy?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  resolutionNotes?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  actualCost?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  revenueImpact?: number;
}
