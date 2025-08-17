import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, IsPhoneNumber } from 'class-validator';

export class ZaloAuthDto {
  @ApiProperty({ description: 'Zalo authorization code' })
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiProperty({ description: 'Zalo access token' })
  @IsString()
  @IsNotEmpty()
  accessToken: string;

  @ApiProperty({ description: 'Zalo user ID' })
  @IsString()
  @IsNotEmpty()
  zaloUserId: string;

  @ApiProperty({ description: 'User name from Zalo' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ description: 'Phone number from Zalo' })
  @IsPhoneNumber('VN')
  phone: string;

  @ApiProperty({ description: 'Avatar URL from Zalo', required: false })
  @IsOptional()
  @IsString()
  avatar?: string;
}

export class LinkZaloAccountDto {
  @ApiProperty({ description: 'Zalo user ID' })
  @IsString()
  @IsNotEmpty()
  zaloUserId: string;

  @ApiProperty({ description: 'Zalo phone number' })
  @IsPhoneNumber('VN')
  zaloPhone: string;

  @ApiProperty({ description: 'Zalo user name' })
  @IsString()
  @IsNotEmpty()
  zaloName: string;

  @ApiProperty({ description: 'Staff employee ID' })
  @IsString()
  @IsNotEmpty()
  staffEmployeeId: string;

  @ApiProperty({ description: 'Admin generated linking code' })
  @IsString()
  @IsNotEmpty()
  linkingCode: string;

  @ApiProperty({ description: 'Zalo avatar URL', required: false })
  @IsOptional()
  @IsString()
  zaloAvatar?: string;
}

export class SelectHotelDto {
  @ApiProperty({ description: 'Hotel ID to select for current session' })
  @IsString()
  @IsNotEmpty()
  hotelId: string;

  @ApiProperty({ description: 'Tenant ID' })
  @IsString()
  @IsNotEmpty()
  tenantId: string;
}

export class MobileAuthResponse {
  @ApiProperty({ description: 'JWT access token' })
  accessToken: string;

  @ApiProperty({ description: 'JWT refresh token' })
  refreshToken: string;

  @ApiProperty({ description: 'User information' })
  user: {
    id: string;
    name: string;
    email: string;
    phone: string;
    roles: string[];
    tenantId: string;
    hotelId: string;
    avatar?: string;
  };

  @ApiProperty({ description: 'Available hotels for staff', required: false })
  availableHotels?: {
    id: string;
    name: string;
    address: string;
    tenantId: string;
  }[];
}

export class SystemLoginDto {
  @ApiProperty({ description: 'Staff email address' })
  @IsString()
  @IsNotEmpty()
  email: string;

  @ApiProperty({ description: 'Staff password' })
  @IsString()
  @IsNotEmpty()
  password: string;

  @ApiProperty({ description: 'Specific hotel ID to login to', required: false })
  @IsOptional()
  @IsString()
  hotelId?: string;

  @ApiProperty({ description: 'Specific tenant ID to login to', required: false })
  @IsOptional()
  @IsString()
  tenantId?: string;
}

export class StaffHotelInfo {
  @ApiProperty({ description: 'Hotel ID' })
  id: string;

  @ApiProperty({ description: 'Hotel name' })
  name: string;

  @ApiProperty({ description: 'Hotel address' })
  address: string;

  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Staff role at this hotel' })
  role: string;

  @ApiProperty({ description: 'Whether this is the default hotel for staff' })
  isDefault: boolean;
}