import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsEnum, IsOptional, IsDateString, IsNumber, Min, Max } from 'class-validator';
import { CleaningTaskStatus } from '../../shared-types/housekeeping';

export class UpdateTaskStatusDto {
  @ApiProperty({ 
    enum: CleaningTaskStatus, 
    example: 'COMPLETED', 
    description: 'New status for the cleaning task' 
  })
  @IsNotEmpty()
  @IsEnum(CleaningTaskStatus)
  status: CleaningTaskStatus;

  @ApiPropertyOptional({ 
    example: 'Task completed successfully with high quality standards', 
    description: 'Additional notes about the status update' 
  })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ 
    example: '2024-07-16T10:30:00Z', 
    description: 'Timestamp when the task was completed (ISO 8601 format)' 
  })
  @IsOptional()
  @IsDateString()
  completedAt?: string;

  @ApiPropertyOptional({ 
    example: 85, 
    minimum: 0,
    maximum: 100,
    description: 'Quality score for completed task (0-100)' 
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  qualityScore?: number;
}