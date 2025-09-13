import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsUUID, IsString, IsOptional } from 'class-validator';

export class CancelRoomDto {
  @ApiProperty({ description: 'Tenant ID', example: 'tenant1' })
  @IsNotEmpty()
  @IsString()
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsNotEmpty()
  @IsUUID()
  hotelId: string;

  @ApiProperty({ description: 'Booking reference ID to cancel', example: 'BOOK-12345' })
  @IsNotEmpty()
  @IsString()
  bookingId: string;

  @ApiPropertyOptional({ description: 'Cancellation reason', example: 'Guest request' })
  @IsOptional()
  @IsString()
  reason?: string;
}