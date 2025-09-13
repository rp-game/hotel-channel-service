import { ApiProperty } from '@nestjs/swagger';
import { IsUUID, IsNotEmpty } from 'class-validator';

export class GetSingleAmenityRequestParamsDto {
  @ApiProperty({ 
    description: 'Amenity request ID',
    example: '550e8400-e29b-41d4-a716-446655440000'
  })
  @IsNotEmpty()
  @IsUUID()
  id: string;
}

export class GetSingleAmenityRequestQueryDto {
  @ApiProperty({ 
    description: 'Tenant ID',
    example: '550e8400-e29b-41d4-a716-446655440001'
  })
  @IsNotEmpty()
  @IsUUID()
  tenantId: string;

  @ApiProperty({ 
    description: 'Hotel ID',
    example: '550e8400-e29b-41d4-a716-446655440002'
  })
  @IsNotEmpty()
  @IsUUID()
  hotelId: string;
}