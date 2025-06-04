import { IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UserRoleDto {
  @ApiProperty({
    description: 'User ID',
    example: 'user-123',
  })
  @IsString()
  user: string;

  @ApiProperty({
    description: 'Role name',
    example: 'HOTEL_MANAGER',
  })
  @IsString()
  role: string;
}
