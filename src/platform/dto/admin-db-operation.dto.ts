import { IsEnum, IsBoolean, IsOptional, IsString } from 'class-validator';

export enum DbOperation {
  MIGRATE = 'migrate',
  SEED = 'seed',
  MIGRATE_AND_SEED = 'migrate_and_seed',
  RESET = 'reset',
  RESET_AND_SEED = 'reset_and_seed',
}

export class AdminDbOperationDto {
  @IsEnum(DbOperation)
  operation: DbOperation;

  @IsOptional()
  @IsBoolean()
  reset?: boolean;

  @IsOptional()
  @IsString()
  targetService?: string; // Specific service, or 'all' for all services
}

export class DbOperationResultDto {
  service: string;
  operation: DbOperation;
  success: boolean;
  message: string;
  details?: Record<string, any>;
  timestamp: string;
}

export class DbOperationResponseDto {
  success: boolean;
  operation: DbOperation;
  totalServices: number;
  completedServices: number;
  results: DbOperationResultDto[];
  summary: string;
  timestamp: string;
}
