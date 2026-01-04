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

  @ApiProperty({ type: [String], example: ['booking-1', 'booking-2'] })
  affectedBookings: string[];

  @ApiProperty({ type: [String], example: ['room-101', 'room-102'] })
  affectedRooms: string[];

  @ApiProperty({ example: '2026-01-04T10:00:00Z', format: 'date-time' })
  detectedAt: string;

  @ApiProperty({ example: 'Double booking detected for room 101' })
  description: string;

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
  @ApiProperty({ example: 50, description: 'Total number of conflicts' })
  total: number;

  @ApiProperty({
    type: 'object',
    additionalProperties: true,
    example: {
      PENDING: 10,
      IN_PROGRESS: 5,
      RESOLVED: 30,
      ESCALATED: 3,
      CANCELLED: 2,
    },
  })
  byStatus: Record<string, number>;

  @ApiProperty({
    type: 'object',
    additionalProperties: true,
    example: {
      LOW: 20,
      MEDIUM: 15,
      HIGH: 10,
      CRITICAL: 5,
    },
  })
  bySeverity: Record<string, number>;

  @ApiProperty({
    type: 'object',
    additionalProperties: true,
    example: {
      DOUBLE_BOOKING: 30,
      MAINTENANCE_OVERLAP: 15,
      OVERBOOKING: 5,
    },
  })
  byType: Record<string, number>;

  @ApiProperty({ example: 10, description: 'Count of pending conflicts' })
  pendingCount: number;

  @ApiProperty({ example: 5, description: 'Count of critical severity conflicts' })
  criticalCount: number;

  @ApiProperty({ example: 30, description: 'Count of resolved conflicts' })
  resolvedCount: number;

  @ApiProperty({ example: 120, description: 'Average time to resolution in minutes' })
  averageResolutionTime: number;
}
