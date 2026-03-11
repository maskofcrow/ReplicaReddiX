import { IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty({ example: 'john@example.com' })
  @IsString()
  emailOrUsername: string;

  @ApiProperty()
  @IsString()
  @MinLength(8)
  password: string;
}
