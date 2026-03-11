import { Controller, Post, Delete, Param, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { LikesService } from './likes.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';

@ApiTags('Likes')
@ApiBearerAuth()
@Controller('posts/:postId/likes')
export class LikesController {
  constructor(private readonly likesService: LikesService) {}

  @Post()
  @ApiOperation({ summary: 'Like a post' })
  like(@CurrentUser() user: User, @Param('postId') postId: string) {
    return this.likesService.like(user.id, postId);
  }

  @Delete()
  @ApiOperation({ summary: 'Unlike a post' })
  unlike(@CurrentUser() user: User, @Param('postId') postId: string) {
    return this.likesService.unlike(user.id, postId);
  }

  @Get('status')
  @ApiOperation({ summary: 'Check if current user liked a post' })
  status(@CurrentUser() user: User, @Param('postId') postId: string) {
    return this.likesService.isLiked(user.id, postId);
  }
}
