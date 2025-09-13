import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsEnum, IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';
import { StaffStatus } from '../enums/staff-status.enum';

export class CreateHousekeepingStaffDto {
  @ApiProperty({ example: 'John Doe', description: 'Full name of the staff member' })
  @IsNotEmpty()
  @IsString()
  @MinLength(2)
  name: string;

  @ApiProperty({ example: 'john.doe@example.com', description: 'Email of the staff member' })
  @IsNotEmpty()
  @IsEmail()
  email: string;

  @ApiProperty({ example: '0901234567', description: 'Phone number of the staff member', required: false })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiProperty({ example: 'housekeeping_staff', description: 'Position of the staff member' })
  @IsNotEmpty()
  @IsString()
  position: string;

  @ApiProperty({ enum: StaffStatus, example: StaffStatus.ACTIVE, description: 'Status of the staff member', required: false })
  @IsOptional()
  @IsEnum(StaffStatus)
  status?: StaffStatus;

  @ApiProperty({ example: 'tenant-uuid-123', description: 'Tenant ID' })
  @IsNotEmpty()
  @IsString()
  tenantId: string;

  @ApiProperty({ example: 'hotel-uuid-456', description: 'Hotel ID' })
  @IsNotEmpty()
  @IsString()
  hotelId: string;
}
