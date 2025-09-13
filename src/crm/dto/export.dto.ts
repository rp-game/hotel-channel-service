import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsArray, IsString, ValidateNested, IsDateString } from 'class-validator';
import { Type } from 'class-transformer';

export class ExportDateRangeDto {
  @ApiProperty({ description: 'Start date (ISO string)', example: '2024-01-01T00:00:00.000Z' })
  @IsDateString()
  from: string;

  @ApiProperty({ description: 'End date (ISO string)', example: '2024-12-31T23:59:59.999Z' })
  @IsDateString()
  to: string;
}

export class ExportFiltersDto {
  @ApiPropertyOptional({ description: 'Date range for filtering', type: ExportDateRangeDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => ExportDateRangeDto)
  dateRange?: ExportDateRangeDto;

  @ApiPropertyOptional({ description: 'Loyalty level filter', example: 'Gold' })
  @IsOptional()
  @IsString()
  loyaltyLevel?: string;

  @ApiPropertyOptional({ description: 'Search query', example: 'john@example.com' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ description: 'Nationality filter', example: 'US' })
  @IsOptional()
  @IsString()
  nationality?: string;

  @ApiPropertyOptional({ description: 'Membership level filter', example: 'Premium' })
  @IsOptional()
  @IsString()
  membershipLevel?: string;
}

export class ExportCustomersRequestDto {
  @ApiProperty({ 
    description: 'Export format', 
    enum: ['excel', 'csv'], 
    example: 'excel' 
  })
  @IsEnum(['excel', 'csv'])
  format: 'excel' | 'csv';

  @ApiPropertyOptional({ description: 'Filters for export', type: ExportFiltersDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => ExportFiltersDto)
  filters?: ExportFiltersDto;

  @ApiPropertyOptional({ 
    description: 'Specific fields to export', 
    type: [String],
    example: ['firstName', 'lastName', 'email', 'phone', 'totalSpent'] 
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  fields?: string[];

  @ApiPropertyOptional({ description: 'Include sensitive data (requires admin permission)', default: false })
  @IsOptional()
  includeSensitive?: boolean;

  @ApiPropertyOptional({ description: 'Chunk size for streaming (max 10000)', example: 1000 })
  @IsOptional()
  chunkSize?: number;
}

export class ExportCustomersResponseDto {
  @ApiProperty({ description: 'Export job ID for tracking progress', example: 'export-123e4567-e89b-12d3-a456-426614174000' })
  jobId: string;

  @ApiProperty({ description: 'Download URL (available when job is completed)' })
  downloadUrl?: string;

  @ApiProperty({ description: 'Export status', enum: ['pending', 'processing', 'completed', 'failed'] })
  status: 'pending' | 'processing' | 'completed' | 'failed';

  @ApiProperty({ description: 'Total records to export' })
  totalRecords: number;

  @ApiProperty({ description: 'Records processed so far' })
  processedRecords: number;

  @ApiProperty({ description: 'Error message if export failed' })
  error?: string;

  @ApiProperty({ description: 'Estimated completion time' })
  estimatedCompletion?: string;
}

export class ExportJobStatusDto {
  @ApiProperty({ description: 'Export job ID', example: 'export-123e4567-e89b-12d3-a456-426614174000' })
  jobId: string;

  @ApiProperty({ description: 'Export status', enum: ['pending', 'processing', 'completed', 'failed'] })
  status: 'pending' | 'processing' | 'completed' | 'failed';

  @ApiProperty({ description: 'Progress percentage (0-100)' })
  progress: number;

  @ApiProperty({ description: 'Total records to export' })
  totalRecords: number;

  @ApiProperty({ description: 'Records processed so far' })
  processedRecords: number;

  @ApiProperty({ description: 'Download URL (available when completed)' })
  downloadUrl?: string;

  @ApiProperty({ description: 'Error message if failed' })
  error?: string;

  @ApiProperty({ description: 'Started at timestamp' })
  startedAt: string;

  @ApiProperty({ description: 'Completed at timestamp' })
  completedAt?: string;
}