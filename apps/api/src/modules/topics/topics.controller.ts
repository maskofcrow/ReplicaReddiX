import {
  Controller, Get, Post, Delete, Param, Body, Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { TopicsService } from './topics.service';
import { CreateTopicDto } from './dto/create-topic.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { User } from '../users/entities/user.entity';

@ApiTags('Topics')
@ApiBearerAuth()
@Controller('topics')
export class TopicsController {
  constructor(private readonly topicsService: TopicsService) {}

  @Public()
  @Get()
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'offset', required: false })
  findAll(
    @Query('search') search?: string,
    @Query('limit') limit = 20,
    @Query('offset') offset = 0,
  ) {
    if (search) return this.topicsService.search(search);
    return this.topicsService.findAll(+limit, +offset);
  }

  @Public()
  @Get('trending')
  @ApiOperation({ summary: 'Get trending topics' })
  trending(@Query('limit') limit = 10) {
    return this.topicsService.getTrending(+limit);
  }

  @Public()
  @Get(':slug')
  @ApiOperation({ summary: 'Get topic by slug' })
  findOne(@Param('slug') slug: string) {
    return this.topicsService.findBySlug(slug);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new topic' })
  create(@Body() dto: CreateTopicDto, @CurrentUser() user: User) {
    return this.topicsService.create(dto, user.id);
  }

  @Post(':topicId/follow')
  @ApiOperation({ summary: 'Follow a topic' })
  follow(@CurrentUser() user: User, @Param('topicId') topicId: string) {
    return this.topicsService.follow(user.id, topicId);
  }

  @Delete(':topicId/follow')
  @ApiOperation({ summary: 'Unfollow a topic' })
  unfollow(@CurrentUser() user: User, @Param('topicId') topicId: string) {
    return this.topicsService.unfollow(user.id, topicId);
  }
}
