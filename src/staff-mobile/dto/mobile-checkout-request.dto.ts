import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

export class ValidateQRCodeDto {
  @IsString()
  @IsNotEmpty()
  @ApiProperty({ description: 'QR code string' })
  qrCode: string;
}

export class StartCheckoutRequestDto {
  @IsString()
  @IsNotEmpty()
  @ApiProperty({ description: 'Booking ID' })
  bookingId: string;
}

export class CompleteCheckoutDto {
  @IsString()
  @IsNotEmpty()
  @ApiProperty({ description: 'Booking ID' })
  bookingId: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ description: 'Checkout notes', required: false })
  notes?: string;

  @IsOptional()
  @ApiProperty({ description: 'Damages list', required: false, isArray: true })
  damages?: any[];

  @IsOptional()
  @ApiProperty({ description: 'Additional services', required: false, isArray: true })
  services?: any[];
}
