import { IsString, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CasbinPolicyDto {
  @ApiProperty({
    description: 'Subject (user or role)',
    example: 'HOTEL_MANAGER',
  })
  @IsString()
  sub: string;

  @ApiProperty({
    description: 'Object (resource)',
    example: 'booking',
  })
  @IsString()
  obj: string;

  @ApiProperty({
    description: 'Action (operation)',
    example: 'read',
  })
  @IsString()
  act: string;

  @ApiProperty({
    description: 'Tenant ID (optional)',
    example: 'tenant-123',
    required: false,
  })
  @IsString()
  @IsOptional()
  tenant?: string;
}
