import { ApiProperty } from '@nestjs/swagger';
import { ConflictStatus, ConflictSeverity, ConflictType, ResolutionType } from '@hotel/contracts/booking';

/**
 * Swagger Response DTOs for Conflict Management API
 * These are used for OpenAPI schema generation and documentation
 */

export class ConflictSwaggerDto {
  @ApiProperty({ example: 'uuid-v4' })
  id: string;

  @ApiProperty({ example: 'tenant-123' })
  tenantId: string;

  @ApiProperty({ example: 'hotel-456' })
  hotelId: string;

  @ApiProperty({ enum: ConflictType, description: 'Type of conflict' })
  conflictType: ConflictType;

  @ApiProperty({ enum: ConflictSeverity, description: 'Severity level' })
  severity: ConflictSeverity;

  @ApiProperty({ enum: ConflictStatus, description: 'Current status' })
  status: ConflictStatus;

  @ApiProperty({ example: 'room-101' })
  roomId: string;

  @ApiProperty({ example: '101' })
  roomNumber: string;

  @ApiProperty({ example: '2026-01-04', format: 'date' })
  conflictDate: string;

  @ApiProperty({ example: 'booking-1' })
  primaryBookingId: string;

  @ApiProperty({ type: [String], example: ['booking-2', 'booking-3'] })
  conflictingBookingIds: string[];

  @ApiProperty({ example: 3, description: 'Total guests affected by conflict' })
  totalGuestsAffected: number;

  @ApiProperty({ example: 2, description: 'Hours until impact occurs' })
  hoursUntilImpact: number;

  @ApiProperty({ example: 'system', description: 'User or system that detected conflict' })
  detectedBy: string;

  @ApiProperty({ example: 'DOUBLE_BOOKING_DETECTION', description: 'Method used to detect conflict' })
  detectionMethod: string;

  @ApiProperty({ enum: ResolutionType, required: false, nullable: true })
  resolutionType?: ResolutionType;

  @ApiProperty({ required: false, nullable: true, format: 'date-time' })
  resolvedAt?: string;

  @ApiProperty({ required: false, nullable: true })
  resolvedBy?: string;

  @ApiProperty({ required: false, nullable: true })
  notes?: string;
}

export class ConflictListSwaggerDto {
  @ApiProperty({ type: [ConflictSwaggerDto] })
  data: ConflictSwaggerDto[];

  @ApiProperty({ example: 10, description: 'Total number of conflicts' })
  total: number;

  @ApiProperty({ example: 1, description: 'Current page' })
  page: number;

  @ApiProperty({ example: 20, description: 'Items per page' })
  limit: number;
}

export class ConflictStatsSwaggerDto {
  @ApiProperty({ example: 10, description: 'Number of pending conflicts' })
  pending: number;

  @ApiProperty({ example: 5, description: 'Number of conflicts in progress' })
  inProgress: number;

  @ApiProperty({ example: 30, description: 'Number of resolved conflicts' })
  resolved: number;

  @ApiProperty({ example: 5, description: 'Number of critical severity conflicts' })
  critical: number;

  @ApiProperty({ example: 50, description: 'Total number of conflicts' })
  total: number;
}
