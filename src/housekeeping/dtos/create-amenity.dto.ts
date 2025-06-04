import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsOptional } from 'class-validator';

export class CreateAmenityDto {
  @ApiProperty({ example: 'Extra Towel', description: 'Name of the amenity' })
  @IsNotEmpty()
  @IsString()
  name: string;

  @ApiProperty({ example: 'A fluffy white bath towel.', nullable: true, description: 'Description of the amenity', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 'Bathroom', nullable: true, description: 'Category of the amenity (e.g., Bathroom, Bedroom, Minibar)', required: false })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiProperty({ example: 'tenant-uuid-123', description: 'Tenant ID' })
  @IsNotEmpty()
  @IsString()
  tenantId: string;

  @ApiProperty({ example: 'hotel-uuid-456', description: 'Hotel ID' })
  @IsNotEmpty()
  @IsString()
  hotelId: string;
}
