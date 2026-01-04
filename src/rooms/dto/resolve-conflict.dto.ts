import { ApiProperty } from '@nestjs/swagger';
import { IsUUID, IsEnum, IsString, IsOptional } from 'class-validator';
import { ResolutionType } from '@hotel/contracts/booking';

export class ResolveConflictDto {
  @ApiProperty({
    description: 'ID of the conflict to resolve',
    example: 'uuid-v4',
  })
  @IsUUID()
  conflictId: string;

  @ApiProperty({
    description: 'Tenant ID',
    example: 'tenant-123',
  })
  @IsUUID()
  tenantId: string;

  @ApiProperty({
    enum: ResolutionType,
    description: 'Type of resolution applied',
    example: 'UPGRADE',
  })
  @IsEnum(ResolutionType)
  resolutionType: ResolutionType;

  @ApiProperty({
    required: false,
    nullable: true,
    description: 'Notes about the resolution',
    example: 'Guest upgraded to premium room',
  })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class AutoResolveDto {
  @ApiProperty({
    description: 'Tenant ID',
    example: 'tenant-123',
  })
  @IsUUID()
  tenantId: string;

  @ApiProperty({
    required: false,
    nullable: true,
    description: 'Hotel ID (if specific hotel)',
    example: 'hotel-456',
  })
  @IsOptional()
  @IsUUID()
  hotelId?: string;

  @ApiProperty({
    required: false,
    nullable: true,
    type: Boolean,
    description: 'Dry run mode - do not actually apply resolutions',
    example: false,
  })
  @IsOptional()
  dryRun?: boolean;
}
