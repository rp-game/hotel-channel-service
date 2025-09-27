import { IsString, IsUUID, IsOptional, IsBoolean, IsNumber, IsDateString, IsObject, ValidateNested, IsArray, IsEnum, Min, Max } from 'class-validator';
import { Type, Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum SyncOperation {
  INVENTORY_SYNC = 'INVENTORY_SYNC',
  RATE_SYNC = 'RATE_SYNC',
  BOOKING_SYNC = 'BOOKING_SYNC',
  FULL_SYNC = 'FULL_SYNC'
}

export enum SyncStatus {
  PENDING = 'PENDING',
  IN_PROGRESS = 'IN_PROGRESS',
  SUCCESS = 'SUCCESS',
  PARTIAL = 'PARTIAL',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED'
}

export enum SyncDirection {
  INBOUND = 'INBOUND',
  OUTBOUND = 'OUTBOUND',
  BIDIRECTIONAL = 'BIDIRECTIONAL'
}

export class InventoryUpdateDto {
  @IsUUID()
  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @IsUUID()
  @ApiProperty({ description: 'Hotel ID' })
  hotelId: string;

  @IsUUID()
  @ApiProperty({ description: 'Room ID' })
  roomId: string;

  @IsDateString()
  @ApiProperty({ description: 'Date for inventory update (YYYY-MM-DD)' })
  date: string;

  @IsNumber()
  @Min(0)
  @Transform(({ value }) => parseInt(value))
  @ApiProperty({ description: 'Available inventory count' })
  available: number;

  @IsOptional()
  @IsObject()
  @ApiPropertyOptional({ description: 'Inventory restrictions' })
  restrictions?: {
    stopSell?: boolean;
    closedToArrival?: boolean;
    closedToDeparture?: boolean;
    minStay?: number;
    maxStay?: number;
  };
}

export class BulkInventoryUpdateDto {
  @IsUUID()
  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @IsUUID()
  @ApiProperty({ description: 'Hotel ID' })
  hotelId: string;

  @IsDateString()
  @ApiProperty({ description: 'Start date for bulk update (YYYY-MM-DD)' })
  startDate: string;

  @IsDateString()
  @ApiProperty({ description: 'End date for bulk update (YYYY-MM-DD)' })
  endDate: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => InventoryUpdateDto)
  @ApiProperty({ description: 'List of inventory updates', type: [InventoryUpdateDto] })
  inventoryUpdates: InventoryUpdateDto[];

  @IsOptional()
  @IsArray()
  @IsUUID(4, { each: true })
  @ApiPropertyOptional({ description: 'Target specific providers (optional)' })
  targetProviders?: string[];
}

export class RateUpdateDto {
  @IsUUID()
  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @IsUUID()
  @ApiProperty({ description: 'Hotel ID' })
  hotelId: string;

  @IsUUID()
  @ApiProperty({ description: 'Room ID' })
  roomId: string;

  @IsUUID()
  @ApiProperty({ description: 'Rate plan ID' })
  ratePlanId: string;

  @IsDateString()
  @ApiProperty({ description: 'Date for rate update (YYYY-MM-DD)' })
  date: string;

  @IsNumber()
  @Min(0)
  @Transform(({ value }) => parseFloat(value))
  @ApiProperty({ description: 'Room rate' })
  rate: number;

  @IsString()
  @ApiProperty({ description: 'Currency code (e.g., USD, EUR)' })
  currency: string;

  @IsOptional()
  @IsObject()
  @ApiPropertyOptional({ description: 'Rate configuration options' })
  rateConfig?: {
    rateBasis?: string;
    mealPlan?: string;
    cancellationPolicy?: string;
    inclusions?: string[];
  };
}

export class SyncRequestDto {
  @IsEnum(SyncOperation)
  @ApiProperty({ description: 'Type of sync operation', enum: SyncOperation })
  operation: SyncOperation;

  @IsUUID()
  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @IsUUID()
  @ApiProperty({ description: 'Hotel ID' })
  hotelId: string;

  @IsOptional()
  @IsArray()
  @IsUUID(4, { each: true })
  @ApiPropertyOptional({ description: 'Target specific providers (empty = all active)' })
  targetProviders?: string[];

  @IsOptional()
  @IsDateString()
  @ApiPropertyOptional({ description: 'Start date for sync (YYYY-MM-DD)' })
  startDate?: string;

  @IsOptional()
  @IsDateString()
  @ApiPropertyOptional({ description: 'End date for sync (YYYY-MM-DD)' })
  endDate?: string;

  @IsOptional()
  @IsObject()
  @ApiPropertyOptional({ description: 'Additional sync parameters' })
  parameters?: Record<string, any>;
}

export class SyncResponseDto {
  @IsString()
  @ApiProperty({ description: 'Sync operation ID' })
  syncId: string;

  @IsEnum(SyncStatus)
  @ApiProperty({ description: 'Current sync status', enum: SyncStatus })
  status: SyncStatus;

  @IsString()
  @ApiProperty({ description: 'Status message' })
  message: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Detailed status message in Vietnamese' })
  messageVi?: string;

  @ApiProperty({ description: 'Sync start timestamp' })
  startedAt: Date;

  @IsOptional()
  @ApiProperty({ description: 'Sync completion timestamp' })
  completedAt?: Date;

  @IsOptional()
  @IsNumber()
  @ApiPropertyOptional({ description: 'Total records to process' })
  totalRecords?: number;

  @IsOptional()
  @IsNumber()
  @ApiPropertyOptional({ description: 'Successfully processed records' })
  processedRecords?: number;

  @IsOptional()
  @IsNumber()
  @ApiPropertyOptional({ description: 'Failed records count' })
  failedRecords?: number;

  @IsOptional()
  @IsArray()
  @ApiPropertyOptional({ description: 'List of error messages' })
  errors?: string[];

  @IsOptional()
  @IsObject()
  @ApiPropertyOptional({ description: 'Additional sync metadata' })
  metadata?: Record<string, any>;
}

export class SyncFromProviderDto {
  @IsUUID()
  @ApiProperty({ description: 'Provider ID to sync from' })
  providerId: string;

  @IsDateString()
  @ApiProperty({ description: 'Start date for sync (YYYY-MM-DD)' })
  startDate: string;

  @IsDateString()
  @ApiProperty({ description: 'End date for sync (YYYY-MM-DD)' })
  endDate: string;

  @IsOptional()
  @IsUUID()
  @ApiPropertyOptional({ description: 'Tenant ID filter' })
  tenantId?: string;

  @IsOptional()
  @IsUUID()
  @ApiPropertyOptional({ description: 'Hotel ID filter' })
  hotelId?: string;

  @IsOptional()
  @IsEnum(SyncOperation)
  @ApiPropertyOptional({ description: 'Specific operation to sync', enum: SyncOperation })
  operation?: SyncOperation;
}

export class SyncStatusDto {
  @IsString()
  @ApiProperty({ description: 'Sync operation ID' })
  syncId: string;

  @IsEnum(SyncStatus)
  @ApiProperty({ description: 'Current sync status', enum: SyncStatus })
  status: SyncStatus;

  @IsEnum(SyncOperation)
  @ApiProperty({ description: 'Type of sync operation', enum: SyncOperation })
  operation: SyncOperation;

  @IsEnum(SyncDirection)
  @ApiProperty({ description: 'Sync direction', enum: SyncDirection })
  direction: SyncDirection;

  @ApiProperty({ description: 'Sync start timestamp' })
  startedAt: Date;

  @IsOptional()
  @ApiProperty({ description: 'Sync completion timestamp' })
  completedAt?: Date;

  @IsOptional()
  @IsNumber()
  @ApiPropertyOptional({ description: 'Progress percentage (0-100)' })
  progressPercentage?: number;

  @IsOptional()
  @IsNumber()
  @ApiPropertyOptional({ description: 'Total records to process' })
  totalRecords?: number;

  @IsOptional()
  @IsNumber()
  @ApiPropertyOptional({ description: 'Successfully processed records' })
  processedRecords?: number;

  @IsOptional()
  @IsNumber()
  @ApiPropertyOptional({ description: 'Failed records count' })
  failedRecords?: number;

  @IsOptional()
  @IsArray()
  @ApiPropertyOptional({ description: 'List of affected providers' })
  providers?: string[];

  @IsOptional()
  @IsArray()
  @ApiPropertyOptional({ description: 'List of error messages' })
  errors?: string[];

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Current processing step' })
  currentStep?: string;

  @IsOptional()
  @IsObject()
  @ApiPropertyOptional({ description: 'Additional sync metadata' })
  metadata?: Record<string, any>;
}

export class PromotionSyncDto {
  @IsUUID()
  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @IsUUID()
  @ApiProperty({ description: 'Hotel ID' })
  hotelId: string;

  @IsString()
  @ApiProperty({ description: 'Promotion code' })
  promotionCode: string;

  @IsDateString()
  @ApiProperty({ description: 'Promotion booking start date (YYYY-MM-DD)' })
  bookingStartDate: string;

  @IsDateString()
  @ApiProperty({ description: 'Promotion booking end date (YYYY-MM-DD)' })
  bookingEndDate: string;

  @IsDateString()
  @ApiProperty({ description: 'Promotion stay start date (YYYY-MM-DD)' })
  stayStartDate: string;

  @IsDateString()
  @ApiProperty({ description: 'Promotion stay end date (YYYY-MM-DD)' })
  stayEndDate: string;

  @IsNumber()
  @Min(0)
  @Max(100)
  @Transform(({ value }) => parseFloat(value))
  @ApiProperty({ description: 'Discount percentage (0-100)' })
  discountPercent: number;

  @IsOptional()
  @IsObject()
  @ApiPropertyOptional({ description: 'Promotion restrictions' })
  restrictions?: {
    minStay?: number;
    advanceBooking?: number;
    nonRefundable?: boolean;
    applicableRoomTypes?: string[];
  };

  @IsOptional()
  @IsArray()
  @IsUUID(4, { each: true })
  @ApiPropertyOptional({ description: 'Target specific providers (empty = all active)' })
  targetProviders?: string[];
}