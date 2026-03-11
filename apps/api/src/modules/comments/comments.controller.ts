import {
  Controller, Get, Post, Delete, Param, Body, Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CommentsService } from './comments.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { User } from '../users/entities/user.entity';
import { IsString, IsOptional, IsNumber } from 'class-validator';

class CreateCommentDto {
  @IsOptional() @IsString() content?: string;
  @IsOptional() @IsString() parentId?: string;
  @IsOptional() @IsString() audioUrl?: string;
  @IsOptional() @IsNumber() audioDuration?: number;
}

@ApiTags('Comments')
@ApiBearerAuth()
@Controller('posts/:postId/comments')
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Get comments for a post' })
  findAll(
    @Param('postId') postId: string,
    @Query('limit') limit = 20,
    @Query('offset') offset = 0,
  ) {
    return this.commentsService.findByPost(postId, +limit, +offset);
  }

  @Post()
  @ApiOperation({ summary: 'Comment on a post (text or audio)' })
  create(
    @Param('postId') postId: string,
    @CurrentUser() user: User,
    @Body() body: CreateCommentDto,
  ) {
    return this.commentsService.create(
      postId, user.id, body.content, body.parentId, body.audioUrl, body.audioDuration,
    );
  }

  @Delete(':commentId')
  @ApiOperation({ summary: 'Delete a comment' })
  delete(@Param('commentId') commentId: string, @CurrentUser() user: User) {
    return this.commentsService.delete(commentId, user.id);
  }
}
