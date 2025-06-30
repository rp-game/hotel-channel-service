import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, Length } from 'class-validator';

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
