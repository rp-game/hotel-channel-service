import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, Length, IsUUID, IsOptional, IsArray } from 'class-validator';

export class AuthUserDto {
  @ApiProperty({
    description: 'User\'s email address',
    example: 'john.doe@example.com'
  })
  @IsNotEmpty()
  @IsEmail()
  email: string;

  @ApiProperty({
    description: 'User\'s password',
    example: 'StrongP@ssw0rd',
    minLength: 8,
    maxLength: 100
  })
  @IsNotEmpty()
  @IsString()
  @Length(8, 100)
  password: string;
}

export class AuthPolicyDto {
  @ApiProperty({ description: 'Subject (user/role)' })
  @IsNotEmpty()
  @IsString()
  sub: string;

  @ApiProperty({ description: 'Object (resource)' })
  @IsNotEmpty()
  @IsString()
  obj: string;

  @ApiProperty({ description: 'Action (permission)' })
  @IsNotEmpty()
  @IsString()
  act: string;

  @ApiPropertyOptional({ description: 'Tenant ID for multi-tenant policies' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Hotel ID for hotel-specific policies' })
  @IsOptional()
  @IsUUID()
  hotelId?: string;
}

export class AuthUserRoleDto {
  @ApiProperty({ description: 'User ID' })
  @IsNotEmpty()
  @IsUUID()
  userId: string;

  @ApiProperty({ description: 'Role name' })
  @IsNotEmpty()
  @IsString()
  role: string;

  @ApiPropertyOptional({ description: 'Tenant ID for multi-tenant roles' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Hotel ID for hotel-specific roles' })
  @IsOptional()
  @IsUUID()
  hotelId?: string;
}

// Response DTOs for Auth endpoints
export class LoginResponseDto {
  @ApiProperty({ description: 'User information' })
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: string;
    tenantId: string;
    hotelId?: string;
  };

  @ApiProperty({ description: 'JWT access token' })
  accessToken: string;

  @ApiProperty({ description: 'Refresh token' })
  refreshToken: string;

  @ApiProperty({ description: 'Token type', example: 'Bearer' })
  tokenType: string;

  @ApiProperty({ description: 'Token expiration time in seconds' })
  expiresIn: number;
}

export class RefreshTokenResponseDto {
  @ApiProperty({ description: 'New JWT access token' })
  accessToken: string;

  @ApiProperty({ description: 'New refresh token' })
  refreshToken: string;

  @ApiProperty({ description: 'Token type', example: 'Bearer' })
  tokenType: string;

  @ApiProperty({ description: 'Token expiration time in seconds' })
  expiresIn: number;
}

export class PolicyResponseDto {
  @ApiProperty({ description: 'Success status' })
  success: boolean;

  @ApiProperty({ description: 'Operation message' })
  message: string;

  @ApiPropertyOptional({ description: 'Policy details' })
  policy?: {
    sub: string;
    obj: string;
    act: string;
    tenantId?: string;
    hotelId?: string;
  };
}

export class UserRoleResponseDto {
  @ApiProperty({ description: 'Success status' })
  success: boolean;

  @ApiProperty({ description: 'Operation message' })
  message: string;

  @ApiPropertyOptional({ description: 'User role details' })
  userRole?: {
    userId: string;
    role: string;
    tenantId?: string;
    hotelId?: string;
  };
}

export class RefreshTokenRequestDto {
  @ApiProperty({ description: 'Refresh token' })
  @IsNotEmpty()
  @IsString()
  refreshToken: string;
}

