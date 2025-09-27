import { IsString, IsUUID, IsOptional, IsBoolean, IsNumber, IsDateString, IsObject, ValidateNested, IsArray, IsEnum, Min, Max } from 'class-validator';
import { Type, Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum ErrorType {
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
  CONNECTION_TIMEOUT = 'CONNECTION_TIMEOUT',
  AUTHENTICATION_FAILED = 'AUTHENTICATION_FAILED',
  MAPPING_NOT_FOUND = 'MAPPING_NOT_FOUND',
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  PROVIDER_ERROR = 'PROVIDER_ERROR',
  DATA_CONFLICT = 'DATA_CONFLICT',
  UNKNOWN_ERROR = 'UNKNOWN_ERROR'
}

export enum ErrorSeverity {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL'
}

export enum RecoveryAction {
  RETRY = 'RETRY',
  SKIP = 'SKIP',
  MANUAL_INTERVENTION = 'MANUAL_INTERVENTION',
  FAILOVER = 'FAILOVER',
  QUEUE_FOR_LATER = 'QUEUE_FOR_LATER'
}

export class SyncErrorDto {
  @IsUUID()
  @ApiProperty({ description: 'Error ID' })
  id: string;

  @IsUUID()
  @ApiProperty({ description: 'Related sync operation ID' })
  syncId: string;

  @IsUUID()
  @ApiProperty({ description: 'Provider ID where error occurred' })
  providerId: string;

  @IsString()
  @ApiProperty({ description: 'Provider name' })
  providerName: string;

  @IsEnum(ErrorType)
  @ApiProperty({ description: 'Error type classification', enum: ErrorType })
  errorType: ErrorType;

  @IsEnum(ErrorSeverity)
  @ApiProperty({ description: 'Error severity level', enum: ErrorSeverity })
  severity: ErrorSeverity;

  @IsString()
  @ApiProperty({ description: 'Error message' })
  message: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Error message in Vietnamese' })
  messageVi?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Detailed error stack trace' })
  stackTrace?: string;

  @ApiProperty({ description: 'Error occurrence timestamp' })
  occurredAt: Date;

  @IsOptional()
  @IsNumber()
  @ApiPropertyOptional({ description: 'HTTP status code if applicable' })
  httpStatusCode?: number;

  @IsOptional()
  @IsObject()
  @ApiPropertyOptional({ description: 'Original request data that caused error' })
  requestData?: Record<string, any>;

  @IsOptional()
  @IsObject()
  @ApiPropertyOptional({ description: 'Provider response data' })
  responseData?: Record<string, any>;

  @IsNumber()
  @Min(0)
  @ApiProperty({ description: 'Number of retry attempts made' })
  retryCount: number;

  @IsNumber()
  @Min(0)
  @ApiProperty({ description: 'Maximum retry attempts allowed' })
  maxRetries: number;

  @IsBoolean()
  @ApiProperty({ description: 'Whether error is resolved' })
  resolved: boolean;

  @IsOptional()
  @ApiPropertyOptional({ description: 'Error resolution timestamp' })
  resolvedAt?: Date;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Resolution method used' })
  resolutionMethod?: string;

  @IsArray()
  @ApiProperty({ description: 'Suggested recovery actions' })
  suggestedActions: RecoveryAction[];

  @IsOptional()
  @IsObject()
  @ApiPropertyOptional({ description: 'Additional error context' })
  context?: Record<string, any>;
}

export class RetryFailedOperationsDto {
  @IsArray()
  @IsUUID(4, { each: true })
  @ApiProperty({ description: 'List of sync IDs to retry' })
  syncIds: string[];

  @IsOptional()
  @IsUUID()
  @ApiPropertyOptional({ description: 'Retry specific provider only' })
  providerId?: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(5)
  @Transform(({ value }) => parseInt(value) || 3)
  @ApiPropertyOptional({ description: 'Maximum retry attempts', default: 3 })
  maxRetries?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Transform(({ value }) => parseInt(value) || 5)
  @ApiPropertyOptional({ description: 'Delay between retries in seconds', default: 5 })
  retryDelaySeconds?: number;

  @IsOptional()
  @IsBoolean()
  @ApiPropertyOptional({ description: 'Use exponential backoff for retry delays', default: true })
  useExponentialBackoff?: boolean;
}

export class RetryResponseDto {
  @IsNumber()
  @ApiProperty({ description: 'Number of operations queued for retry' })
  queuedForRetry: number;

  @IsNumber()
  @ApiProperty({ description: 'Number of operations already being retried' })
  alreadyInProgress: number;

  @IsNumber()
  @ApiProperty({ description: 'Number of operations that exceeded max retries' })
  exceededMaxRetries: number;

  @IsArray()
  @ApiProperty({ description: 'List of retry job IDs created' })
  retryJobIds: string[];

  @IsString()
  @ApiProperty({ description: 'Estimated completion time' })
  estimatedCompletionTime: string;
}

export class MappingErrorDto {
  @IsUUID()
  @ApiProperty({ description: 'Error ID' })
  id: string;

  @IsUUID()
  @ApiProperty({ description: 'Provider ID' })
  providerId: string;

  @IsString()
  @ApiProperty({ description: 'Provider name' })
  providerName: string;

  @IsUUID()
  @ApiProperty({ description: 'Internal room/rate ID' })
  internalId: string;

  @IsString()
  @ApiProperty({ description: 'Internal name' })
  internalName: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Attempted external mapping' })
  attemptedExternalId?: string;

  @IsString()
  @ApiProperty({ description: 'Error description' })
  errorDescription: string;

  @ApiProperty({ description: 'Error occurrence timestamp' })
  occurredAt: Date;

  @IsBoolean()
  @ApiProperty({ description: 'Whether error is resolved' })
  resolved: boolean;

  @IsOptional()
  @IsObject()
  @ApiPropertyOptional({ description: 'Suggested mapping based on AI/heuristics' })
  suggestedMapping?: {
    externalId: string;
    externalName: string;
    confidence: number;
    reasoning: string;
  };

  @IsArray()
  @ApiProperty({ description: 'Available external options for mapping' })
  availableOptions: Array<{
    externalId: string;
    externalName: string;
    similarity: number;
  }>;
}

export class ResolveErrorDto {
  @IsUUID()
  @ApiProperty({ description: 'Error ID to resolve' })
  errorId: string;

  @IsEnum(RecoveryAction)
  @ApiProperty({ description: 'Recovery action to take', enum: RecoveryAction })
  action: RecoveryAction;

  @IsOptional()
  @IsObject()
  @ApiPropertyOptional({ description: 'Action parameters (e.g., new mapping data)' })
  actionParameters?: Record<string, any>;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Resolution notes' })
  resolutionNotes?: string;
}

export class ErrorResolutionResponseDto {
  @IsUUID()
  @ApiProperty({ description: 'Error ID that was resolved' })
  errorId: string;

  @IsBoolean()
  @ApiProperty({ description: 'Whether resolution was successful' })
  resolved: boolean;

  @IsString()
  @ApiProperty({ description: 'Resolution result message' })
  message: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Resolution result message in Vietnamese' })
  messageVi?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Follow-up action ID if any' })
  followupActionId?: string;

  @IsOptional()
  @IsObject()
  @ApiPropertyOptional({ description: 'Additional resolution context' })
  context?: Record<string, any>;
}

export class GetErrorsQueryDto {
  @IsOptional()
  @IsUUID()
  @ApiPropertyOptional({ description: 'Filter by provider ID' })
  providerId?: string;

  @IsOptional()
  @IsEnum(ErrorType)
  @ApiPropertyOptional({ description: 'Filter by error type', enum: ErrorType })
  errorType?: ErrorType;

  @IsOptional()
  @IsEnum(ErrorSeverity)
  @ApiPropertyOptional({ description: 'Filter by severity level', enum: ErrorSeverity })
  severity?: ErrorSeverity;

  @IsOptional()
  @IsBoolean()
  @ApiPropertyOptional({ description: 'Filter by resolution status' })
  resolved?: boolean;

  @IsOptional()
  @IsDateString()
  @ApiPropertyOptional({ description: 'Filter errors after this date' })
  startDate?: string;

  @IsOptional()
  @IsDateString()
  @ApiPropertyOptional({ description: 'Filter errors before this date' })
  endDate?: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(100)
  @Transform(({ value }) => parseInt(value) || 20)
  @ApiPropertyOptional({ description: 'Number of records to return', default: 20 })
  limit?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Transform(({ value }) => parseInt(value) || 0)
  @ApiPropertyOptional({ description: 'Number of records to skip', default: 0 })
  offset?: number;
}

export class ErrorListResponseDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SyncErrorDto)
  @ApiProperty({ description: 'List of sync errors', type: [SyncErrorDto] })
  errors: SyncErrorDto[];

  @IsNumber()
  @ApiProperty({ description: 'Total number of errors' })
  total: number;

  @IsNumber()
  @ApiProperty({ description: 'Current page number' })
  page: number;

  @IsNumber()
  @ApiProperty({ description: 'Records per page' })
  limit: number;

  @IsNumber()
  @ApiProperty({ description: 'Number of unresolved errors' })
  unresolvedCount: number;

  @IsObject()
  @ApiProperty({ description: 'Error statistics by type and severity' })
  statistics: {
    byType: Record<ErrorType, number>;
    bySeverity: Record<ErrorSeverity, number>;
    byProvider: Record<string, number>;
  };
}