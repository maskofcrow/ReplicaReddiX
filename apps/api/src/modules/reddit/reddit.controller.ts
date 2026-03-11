import { Controller, Get, Query, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { RedditService } from './reddit.service';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('Social Pulse')
@Public()
@Controller('social/reddit')
export class RedditController {
  constructor(private readonly redditService: RedditService) {}

  @Get('search')
  @ApiOperation({ summary: 'Search Reddit by keyword (topic name)' })
  @ApiQuery({ name: 'q', description: 'Search keyword' })
  @ApiQuery({ name: 'limit', required: false })
  search(@Query('q') q: string, @Query('limit') limit = 10) {
    return this.redditService.searchByTopic(q, +limit);
  }

  @Get('r/:subreddit')
  @ApiOperation({ summary: 'Get hot posts from a subreddit' })
  subreddit(@Param('subreddit') subreddit: string, @Query('limit') limit = 10) {
    return this.redditService.getSubreddit(subreddit, +limit);
  }

  @Get('comments')
  @ApiOperation({ summary: 'Get top-level comments for a Reddit post by permalink' })
  @ApiQuery({ name: 'permalink', description: 'Reddit permalink path e.g. /r/tech/comments/abc123/title/' })
  @ApiQuery({ name: 'limit', required: false })
  comments(@Query('permalink') permalink: string, @Query('limit') limit = 10) {
    return this.redditService.getComments(permalink, +limit);
  }
}
