import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNumber, IsEnum, IsOptional } from 'class-validator';

// Tier Distribution DTO
export class TierDistributionDto {
  @ApiProperty({ description: 'Tier name', example: 'Gold' })
  @IsString()
  tierName: string;

  @ApiProperty({ description: 'Tier color hex code', example: '#FFD700' })
  @IsString()
  tierColor: string;

  @ApiProperty({ description: 'Number of members in this tier', example: 1250 })
  @IsNumber()
  memberCount: number;

  @ApiProperty({ description: 'Percentage of total members', example: 35.5 })
  @IsNumber()
  percentage: number;
}

// Recent Tier Change DTOs
export enum TierChangeType {
  UPGRADE = 'UPGRADE',
  DOWNGRADE = 'DOWNGRADE',
}

export class RecentTierChangeDto {
  @ApiProperty({ description: 'Member ID' })
  @IsString()
  id: string;

  @ApiProperty({ description: 'Member full name', example: 'John Doe' })
  @IsString()
  memberName: string;

  @ApiProperty({ description: 'Member email', example: 'john@example.com' })
  @IsString()
  memberEmail: string;

  @ApiPropertyOptional({ description: 'Previous tier name', example: 'Silver' })
  @IsOptional()
  @IsString()
  previousTier?: string;

  @ApiProperty({ description: 'New tier name', example: 'Gold' })
  @IsString()
  newTier: string;

  @ApiProperty({ description: 'Points at time of change', example: 5000 })
  @IsNumber()
  pointsAtTime: number;

  @ApiProperty({
    description: 'Change timestamp (ISO 8601)',
    example: '2024-01-15T10:30:00Z',
  })
  @IsString()
  changedAt: string;

  @ApiProperty({
    enum: TierChangeType,
    description: 'Type of change',
    example: 'UPGRADE',
  })
  @IsEnum(TierChangeType)
  changeType: TierChangeType;
}

// Member Near Advancement DTO
export class MemberNearAdvancementDto {
  @ApiProperty({ description: 'Member ID' })
  @IsString()
  id: string;

  @ApiProperty({ description: 'Member full name', example: 'Jane Smith' })
  @IsString()
  memberName: string;

  @ApiProperty({ description: 'Member email', example: 'jane@example.com' })
  @IsString()
  memberEmail: string;

  @ApiProperty({ description: 'Current tier', example: 'Silver' })
  @IsString()
  currentTier: string;

  @ApiProperty({ description: 'Current points balance', example: 4500 })
  @IsNumber()
  currentPoints: number;

  @ApiProperty({ description: 'Next tier name', example: 'Gold' })
  @IsString()
  nextTier: string;

  @ApiProperty({ description: 'Points needed for advancement', example: 500 })
  @IsNumber()
  pointsNeeded: number;

  @ApiProperty({
    description: 'Progress percentage (0-100)',
    example: 90,
  })
  @IsNumber()
  progressPercentage: number;
}
