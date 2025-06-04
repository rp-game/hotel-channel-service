import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsDate, IsUUID, IsString } from 'class-validator';
import { Transform } from 'class-transformer';

export class BookRoomDto {
  @ApiProperty({ description: 'Room ID to book', example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsNotEmpty()
  @IsUUID()
  roomId: string;

  @ApiProperty({ description: 'Date for booking', example: '2025-06-03' })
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

  @ApiProperty({ description: 'Booking reference ID', example: 'BOOK-12345' })
  @IsNotEmpty()
  @IsString()
  bookingId: string;
  
  @ApiProperty({ description: 'Hotel ID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsNotEmpty()
  @IsUUID()
  hotelId: string;

  @ApiProperty({ description: 'Tenant ID', example: 'tenant1' })
  @IsNotEmpty()
  @IsString()
  tenantId: string;
}
