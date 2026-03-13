import {
  Controller, Get, Post, Delete, Param, Body, Query, HttpCode, HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { PostsService } from './posts.service';
import { CreatePostDto } from './dto/create-post.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { User } from '../users/entities/user.entity';
import { ReportsService } from '../reports/reports.service';

@ApiTags('Posts')
@ApiBearerAuth()
@Controller('posts')
export class PostsController {
  constructor(
    private readonly postsService: PostsService,
    private readonly reportsService: ReportsService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a new post' })
  create(@Body() dto: CreatePostDto, @CurrentUser() user: User) {
    return this.postsService.create(dto, user.id);
  }

  @Public()
  @Get('reddit/:redditPostId')
  @ApiOperation({ summary: 'Find existing Podcas discussion by Reddit post ID' })
  byRedditPostId(@Param('redditPostId') redditPostId: string) {
    return this.postsService.findByRedditPostId(redditPostId);
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Get post by ID' })
  findOne(@Param('id') id: string) {
    return this.postsService.findById(id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a post' })
  delete(@Param('id') id: string, @CurrentUser() user: User) {
    return this.postsService.delete(id, user.id);
  }

  @Public()
  @Get('user/:userId')
  @ApiOperation({ summary: 'Get posts by user' })
  byUser(
    @Param('userId') userId: string,
    @Query('limit') limit = 20,
    @Query('offset') offset = 0,
  ) {
    return this.postsService.findByUser(userId, +limit, +offset);
  }

  @Public()
  @Get('user/:userId/reposts')
  @ApiOperation({ summary: 'Get reposts by user' })
  repostsByUser(
    @Param('userId') userId: string,
    @Query('limit') limit = 20,
    @Query('offset') offset = 0,
  ) {
    return this.postsService.findRepostsByUser(userId, +limit, +offset);
  }

  @Public()
  @Get('user/:userId/replies')
  @ApiOperation({ summary: 'Get replies (comments) by user' })
  repliesByUser(
    @Param('userId') userId: string,
    @Query('limit') limit = 20,
    @Query('offset') offset = 0,
  ) {
    return this.postsService.findRepliesByUser(userId, +limit, +offset);
  }

  @Public()
  @Get('user/:userId/liked')
  @ApiOperation({ summary: 'Get posts liked by user' })
  likedByUser(
    @Param('userId') userId: string,
    @Query('limit') limit = 20,
    @Query('offset') offset = 0,
  ) {
    return this.postsService.findLikedByUser(userId, +limit, +offset);
  }

  @Post(':id/quote-repost')
  @ApiOperation({ summary: 'Quote-repost a post with text' })
  quoteRepost(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body() body: { content: string; topicId?: string; imageUrls?: string[] },
  ) {
    return this.postsService.quoteRepost(id, user.id, body.content, body.topicId, body.imageUrls);
  }

  @Post(':id/repost')
  @ApiOperation({ summary: 'Repost a post' })
  repost(@Param('id') id: string, @CurrentUser() user: User) {
    return this.postsService.repost(id, user.id);
  }

  @Delete(':id/repost')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Undo repost' })
  undoRepost(@Param('id') id: string, @CurrentUser() user: User) {
    return this.postsService.undoRepost(id, user.id);
  }

  @Get(':id/repost-status')
  @ApiOperation({ summary: 'Check if current user reposted' })
  repostStatus(@Param('id') id: string, @CurrentUser() user: User) {
    return this.postsService.isReposted(id, user.id).then((reposted) => ({ reposted }));
  }

  @Public()
  @Post(':id/view')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Record a post view' })
  async view(@Param('id') id: string) {
    await this.postsService.incrementViews(id);
  }

  @Post(':id/report')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Report a post' })
  report(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body() body: { reason?: string },
  ) {
    return this.reportsService.reportPost(id, user.id, body.reason);
  }
}
