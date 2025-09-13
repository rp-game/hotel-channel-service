import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsBoolean, IsInt, Min, Max, IsDateString } from 'class-validator';

export enum ExportFormat {
  CSV = 'csv',
  EXCEL = 'excel',
  PDF = 'pdf'
}

export enum DateFormat {
  ISO = 'iso',
  DISPLAY = 'display'
}

export class ExportAnalyticsQueryDto {
  @ApiProperty({
    description: 'Export format',
    enum: ExportFormat,
    example: ExportFormat.EXCEL
  })
  @IsEnum(ExportFormat)
  format: ExportFormat;

  @ApiPropertyOptional({
    description: 'Start date for analytics data (YYYY-MM-DD)',
    example: '2024-01-01'
  })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({
    description: 'End date for analytics data (YYYY-MM-DD)',
    example: '2024-12-31'
  })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({
    description: 'Customer segment filter',
    example: 'vip'
  })
  @IsOptional()
  segment?: string;

  @ApiPropertyOptional({
    description: 'Preserve decimal precision in export',
    default: true
  })
  @IsOptional()
  @IsBoolean()
  preserveDecimals?: boolean;

  @ApiPropertyOptional({
    description: 'Date format in export',
    enum: DateFormat,
    default: DateFormat.ISO
  })
  @IsOptional()
  @IsEnum(DateFormat)
  dateFormat?: DateFormat;

  @ApiPropertyOptional({
    description: 'Include charts and visualizations (PDF only)',
    default: false
  })
  @IsOptional()
  @IsBoolean()
  includeCharts?: boolean;

  @ApiPropertyOptional({
    description: 'Maximum number of rows to export (0 = no limit)',
    minimum: 0,
    maximum: 100000,
    default: 0
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100000)
  maxRows?: number;
}

export class ExportAnalyticsResponseDto {
  @ApiProperty({
    description: 'Export job status',
    example: 'completed'
  })
  status: 'processing' | 'completed' | 'failed';

  @ApiProperty({
    description: 'Download URL for the exported file',
    example: '/api/crm/exports/download/abc123'
  })
  downloadUrl?: string;

  @ApiProperty({
    description: 'Filename of the exported file',
    example: 'customer-analytics-2024-01-01.xlsx'
  })
  filename?: string;

  @ApiProperty({
    description: 'File size in bytes',
    example: 1048576
  })
  fileSize?: number;

  @ApiProperty({
    description: 'Export timestamp',
    example: '2024-01-01T12:00:00Z'
  })
  exportedAt?: string;

  @ApiProperty({
    description: 'Error message if export failed',
    example: 'Export failed due to insufficient data'
  })
  error?: string;

  @ApiProperty({
    description: 'Number of records exported',
    example: 1500
  })
  recordCount?: number;
}

export class ExportFileResponseDto {
  @ApiProperty({
    description: 'File buffer as base64 string',
    type: 'string',
    format: 'byte'
  })
  buffer: string;

  @ApiProperty({
    description: 'Filename with extension',
    example: 'customer-analytics-2024-01-01.xlsx'
  })
  filename: string;

  @ApiProperty({
    description: 'MIME type of the file',
    example: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  })
  mimeType: string;

  @ApiProperty({
    description: 'File size in bytes',
    example: 1048576
  })
  size: number;
}