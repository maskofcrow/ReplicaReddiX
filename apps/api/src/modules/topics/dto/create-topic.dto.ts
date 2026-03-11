import { IsString, MinLength, MaxLength, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateTopicDto {
  @ApiProperty({ example: 'Machine Learning' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name: string;

  @ApiProperty({ example: 'Discussion about ML concepts, papers, and tools', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;
}
