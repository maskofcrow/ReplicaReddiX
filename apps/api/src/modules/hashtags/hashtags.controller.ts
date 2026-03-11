import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { HashtagsService } from './hashtags.service';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('Hashtags')
@Public()
@Controller('hashtags')
export class HashtagsController {
  constructor(private readonly hashtagsService: HashtagsService) {}

  @Get('trending')
  @ApiOperation({ summary: 'Get trending hashtags' })
  trending(@Query('limit') limit = 20) {
    return this.hashtagsService.getTrending(+limit);
  }

  @Get('search')
  @ApiOperation({ summary: 'Search hashtags' })
  search(@Query('q') q: string) {
    return this.hashtagsService.search(q);
  }

  @Get(':tag')
  @ApiOperation({ summary: 'Get posts by hashtag' })
  getPosts(
    @Param('tag') tag: string,
    @Query('limit') limit = 20,
    @Query('offset') offset = 0,
  ) {
    return this.hashtagsService.getPostsByTag(tag, +limit, +offset);
  }
}
