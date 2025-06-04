import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsDate, IsOptional, IsUUID, IsString, IsNumber, Min } from 'class-validator';
import { Transform, Type } from 'class-transformer';

export class FindAvailableRoomsDto {
  @ApiProperty({ description: 'Date to check availability', example: '2025-06-03' })
  @IsNotEmpty()
  @IsDate()
  @Transform(({ value }) => new Date(value))
  date: Date;

  @ApiProperty({ description: 'Start time (24h format)', example: '14:00' })
  @IsNotEmpty()
  @IsString()
  startTime: string; // Format: HH:MM (24h)

  @ApiProperty({ description: 'End time (24h format)', example: '16:00' })
  @IsNotEmpty()
  @IsString()
  endTime: string; // Format: HH:MM (24h)

  @ApiPropertyOptional({ description: 'Room type ID to filter by', example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsOptional()
  @IsUUID()
  roomTypeId?: string;
  
  @ApiPropertyOptional({ description: 'Hotel ID to filter by', example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsOptional()
  @IsUUID()
  hotelId?: string;

  @ApiProperty({ description: 'Tenant ID', example: 'tenant1' })
  @IsNotEmpty()
  @IsString()
  tenantId: string;

  @ApiPropertyOptional({ description: 'Page number for pagination', example: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ description: 'Number of items per page', example: 10, default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  limit?: number = 10;
}
