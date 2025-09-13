import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID, IsInt, Min, Max } from 'class-validator';
import { Transform } from 'class-transformer';

export class GetAutomationEventsQueryDto {
  @ApiPropertyOptional({
    description: 'Tenant ID (defaults to user context)',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({
    description: 'Hotel ID (defaults to user context)',
    example: '550e8400-e29b-41d4-a716-446655440002',
  })
  @IsOptional()
  @IsUUID()
  hotelId?: string;

  @ApiPropertyOptional({
    description: 'Number of events to return',
    example: 10,
    default: 10,
    minimum: 1,
    maximum: 100,
  })
  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 10;

  @ApiPropertyOptional({
    description: 'Page number for pagination',
    example: 1,
    default: 1,
    minimum: 1,
  })
  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({
    description: 'Filter by event type',
    enum: ['task_created', 'task_assigned', 'task_completed', 'rule_triggered', 'system_action'],
  })
  @IsOptional()
  eventType?: string;

  @ApiPropertyOptional({
    description: 'Filter by event status',
    enum: ['success', 'warning', 'error'],
  })
  @IsOptional()
  status?: string;
}