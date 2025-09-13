import { ApiProperty } from '@nestjs/swagger';
import { IsUUID, IsNotEmpty, IsOptional } from 'class-validator';

export class GetSpecialRequestCategoriesQueryDto {
  @ApiProperty({ 
    description: 'Tenant ID for filtering categories by tenant-specific configurations',
    example: '550e8400-e29b-41d4-a716-446655440001'
  })
  @IsNotEmpty()
  @IsUUID()
  tenantId: string;

  @ApiProperty({ 
    description: 'Optional hotel ID for hotel-specific category configurations',
    example: '550e8400-e29b-41d4-a716-446655440002',
    required: false
  })
  @IsOptional()
  @IsUUID()
  hotelId?: string;
}