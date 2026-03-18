import { IsString, IsOptional, MaxLength, IsEnum, IsUrl, IsBoolean, IsDateString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { AdPlacement } from '../entities/ad.entity';

export class CreateAdDto {
  @ApiProperty() @IsString() @MaxLength(200)
  title: string;

  @ApiProperty({ required: false }) @IsOptional() @IsString()
  body?: string;

  @ApiProperty({ required: false }) @IsOptional() @IsString()
  imageUrl?: string;

  @ApiProperty() @IsUrl()
  targetUrl: string;

  @ApiProperty({ required: false }) @IsOptional() @IsString() @MaxLength(50)
  callToAction?: string;

  @ApiProperty() @IsString() @MaxLength(100)
  advertiser: string;

  @ApiProperty({ enum: AdPlacement, required: false }) @IsOptional() @IsEnum(AdPlacement)
  placement?: AdPlacement;

  @ApiProperty({ required: false }) @IsOptional() @IsBoolean()
  isActive?: boolean;

  @ApiProperty({ required: false }) @IsOptional() @IsDateString()
  startsAt?: string;

  @ApiProperty({ required: false }) @IsOptional() @IsDateString()
  endsAt?: string;
}
