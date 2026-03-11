import { Controller, Post, Body } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { MediaService } from './media.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';
import { IsString } from 'class-validator';

class PresignDto {
  @IsString() contentType: string; // e.g. 'audio/mpeg', 'image/jpeg'
  @IsString() folder: string;      // 'audio' | 'avatars'
}

@ApiTags('Media')
@ApiBearerAuth()
@Controller('media')
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post('presign')
  @ApiOperation({ summary: 'Get a pre-signed S3 upload URL' })
  getPresignedUrl(@CurrentUser() user: User, @Body() body: PresignDto) {
    return this.mediaService.getUploadUrl(user.id, body.contentType, body.folder);
  }
}
