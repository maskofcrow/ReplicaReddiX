import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { FeedService } from './feed.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { User } from '../users/entities/user.entity';

@ApiTags('Feed')
@Controller('feed')
export class FeedController {
  constructor(private readonly feedService: FeedService) {}

  @Public()
  @Get('home')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get personalized home feed' })
  home(
    @CurrentUser() user: User,
    @Query('limit') limit = 20,
    @Query('offset') offset = 0,
  ) {
    return this.feedService.getHomeFeed(user?.id ?? null, +limit, +offset);
  }

  @Public()
  @Get('trending')
  @ApiOperation({ summary: 'Get trending posts' })
  trending(@Query('limit') limit = 20, @Query('offset') offset = 0) {
    return this.feedService.getTrendingFeed(+limit, +offset);
  }

  @Public()
  @Get('topic/:slug')
  @ApiOperation({ summary: 'Get feed for a topic' })
  topicFeed(
    @Param('slug') slug: string,
    @Query('limit') limit = 20,
    @Query('offset') offset = 0,
  ) {
    return this.feedService.getTopicFeed(slug, +limit, +offset);
  }

  @Public()
  @Get('tag/:tag')
  @ApiOperation({ summary: 'Get feed for a hashtag' })
  tagFeed(
    @Param('tag') tag: string,
    @Query('limit') limit = 20,
    @Query('offset') offset = 0,
  ) {
    return this.feedService.getTagFeed(tag, +limit, +offset);
  }
}
