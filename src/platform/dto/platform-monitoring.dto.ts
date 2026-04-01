import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNumber, IsEnum, IsOptional, IsDateString, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export enum HealthStatus {
  HEALTHY = 'healthy',
  WARNING = 'warning',
  CRITICAL = 'critical',
  UNKNOWN = 'unknown'
}

export enum ServiceType {
  DATABASE = 'database',
  MICROSERVICE = 'microservice',
  EXTERNAL = 'external',
  INFRASTRUCTURE = 'infrastructure'
}

export enum AlertSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical'
}

export class SystemHealthDto {
  @ApiProperty({ enum: HealthStatus })
  @IsEnum(HealthStatus)
  overall: HealthStatus;

  @ApiProperty({ description: 'System uptime percentage' })
  @IsNumber()
  uptime: number;

  @ApiProperty({ description: 'Average response time in milliseconds' })
  @IsNumber()
  responseTime: number;

  @ApiProperty({ description: 'Error rate percentage' })
  @IsNumber()
  errorRate: number;

  @ApiProperty({ description: 'Number of active connections' })
  @IsNumber()
  activeConnections: number;

  @ApiProperty({ description: 'Memory usage percentage' })
  @IsNumber()
  memoryUsage: number;

  @ApiProperty({ description: 'CPU usage percentage' })
  @IsNumber()
  cpuUsage: number;

  @ApiProperty({ description: 'Disk usage percentage' })
  @IsNumber()
  diskUsage: number;

  @ApiProperty({ description: 'Last health check timestamp' })
  @IsDateString()
  lastCheck: string;
}

export class ServiceStatusDto {
  @ApiProperty({ description: 'Service name' })
  @IsString()
  name: string;

  @ApiProperty({ description: 'Service display name' })
  @IsString()
  displayName: string;

  @ApiProperty({ enum: ServiceType })
  @IsEnum(ServiceType)
  type: ServiceType;

  @ApiProperty({ enum: HealthStatus })
  @IsEnum(HealthStatus)
  status: HealthStatus;

  @ApiProperty({ description: 'Service version' })
  @IsString()
  version: string;

  @ApiProperty({ description: 'Service uptime in seconds' })
  @IsNumber()
  uptime: number;

  @ApiProperty({ description: 'Response time in milliseconds' })
  @IsNumber()
  responseTime: number;

  @ApiPropertyOptional({ description: 'Service endpoint URL' })
  @IsOptional()
  @IsString()
  endpoint?: string;

  @ApiProperty({ description: 'Last health check timestamp' })
  @IsDateString()
  lastCheck: string;

  @ApiPropertyOptional({ description: 'Additional service details' })
  @IsOptional()
  details?: any;
}

export class DatabaseHealthDto {
  @ApiProperty({ description: 'Database name' })
  @IsString()
  name: string;

  @ApiProperty({ description: 'Database type (postgres, redis, etc.)' })
  @IsString()
  type: string;

  @ApiProperty({ enum: HealthStatus })
  @IsEnum(HealthStatus)
  status: HealthStatus;

  @ApiProperty({ description: 'Connection pool size' })
  @IsNumber()
  connectionPool: number;

  @ApiProperty({ description: 'Active connections' })
  @IsNumber()
  activeConnections: number;

  @ApiProperty({ description: 'Query response time in milliseconds' })
  @IsNumber()
  responseTime: number;

  @ApiPropertyOptional({ description: 'Database size in MB' })
  @IsOptional()
  @IsNumber()
  size?: number;

  @ApiProperty({ description: 'Last health check timestamp' })
  @IsDateString()
  lastCheck: string;
}

export class MetricDataDto {
  @ApiProperty({ description: 'Metric timestamp' })
  @IsString()
  timestamp: string;

  @ApiProperty({ description: 'CPU usage percentage' })
  @IsNumber()
  cpu: number;

  @ApiProperty({ description: 'Memory usage percentage' })
  @IsNumber()
  memory: number;

  @ApiProperty({ description: 'Disk usage percentage' })
  @IsNumber()
  disk: number;

  @ApiProperty({ description: 'Network usage percentage' })
  @IsNumber()
  network: number;

  @ApiProperty({ description: 'Response time in milliseconds' })
  @IsNumber()
  responseTime: number;

  @ApiProperty({ description: 'Requests per minute' })
  @IsNumber()
  requests: number;

  @ApiProperty({ description: 'Errors per minute' })
  @IsNumber()
  errors: number;
}

export class PlatformAlertDto {
  @ApiProperty({ description: 'Alert ID' })
  @IsString()
  id: string;

  @ApiProperty({ description: 'Alert title' })
  @IsString()
  title: string;

  @ApiProperty({ description: 'Alert description' })
  @IsString()
  description: string;

  @ApiProperty({ enum: AlertSeverity })
  @IsEnum(AlertSeverity)
  severity: AlertSeverity;

  @ApiProperty({ description: 'Service/component that triggered the alert' })
  @IsString()
  source: string;

  @ApiProperty({ description: 'Alert creation timestamp' })
  @IsDateString()
  createdAt: string;

  @ApiPropertyOptional({ description: 'Alert acknowledgment timestamp' })
  @IsOptional()
  @IsDateString()
  acknowledgedAt?: string;

  @ApiPropertyOptional({ description: 'User who acknowledged the alert' })
  @IsOptional()
  @IsString()
  acknowledgedBy?: string;

  @ApiProperty({ description: 'Whether the alert is resolved' })
  resolved: boolean;

  @ApiPropertyOptional({ description: 'Alert resolution timestamp' })
  @IsOptional()
  @IsDateString()
  resolvedAt?: string;
}

export class PlatformMonitoringResponseDto {
  @ApiProperty({ type: SystemHealthDto })
  @ValidateNested()
  @Type(() => SystemHealthDto)
  systemHealth: SystemHealthDto;

  @ApiProperty({ type: [ServiceStatusDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ServiceStatusDto)
  services: ServiceStatusDto[];

  @ApiProperty({ type: [DatabaseHealthDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DatabaseHealthDto)
  databases: DatabaseHealthDto[];

  @ApiProperty({ type: [MetricDataDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MetricDataDto)
  metrics: MetricDataDto[];

  @ApiProperty({ type: [PlatformAlertDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PlatformAlertDto)
  alerts: PlatformAlertDto[];
}

export class ResolveAlertDto {
  @ApiProperty({ description: 'Resolution notes' })
  @IsString()
  notes: string;

  @ApiPropertyOptional({ description: 'User resolving the alert' })
  @IsOptional()
  @IsString()
  resolvedBy?: string;
}