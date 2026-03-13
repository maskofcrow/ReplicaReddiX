import {
  IsString, IsOptional, MaxLength, IsEnum, IsUUID, IsArray,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { PostType } from '../entities/post.entity';

export class CreatePostDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsUUID()
  topicId?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  content?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  audioUrl?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  audioDuration?: number;

  @ApiProperty({ enum: PostType, default: PostType.TEXT })
  @IsEnum(PostType)
  type: PostType;

  @ApiProperty({ required: false, type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  hashtags?: string[];

  @ApiProperty({ required: false, type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  imageUrls?: string[];

  @ApiProperty({ required: false, description: 'Reddit post ID for deduplication' })
  @IsOptional()
  @IsString()
  redditPostId?: string;
}
