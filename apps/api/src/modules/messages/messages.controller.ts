import {
  Controller, Get, Post, Param, Body, Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { MessagesService } from './messages.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';

@ApiTags('Messages')
@ApiBearerAuth()
@Controller('messages')
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Get('conversations')
  @ApiOperation({ summary: 'List my conversations' })
  list(@CurrentUser() user: User) {
    return this.messagesService.getConversations(user.id);
  }

  @Post('conversations/:userId')
  @ApiOperation({ summary: 'Get or create conversation with a user' })
  getOrCreate(@CurrentUser() user: User, @Param('userId') userId: string) {
    return this.messagesService.getOrCreate(user.id, userId);
  }

  @Get('conversations/:id/messages')
  @ApiOperation({ summary: 'Get messages in a conversation' })
  messages(
    @CurrentUser() user: User,
    @Param('id') id: string,
    @Query('limit') limit = 50,
    @Query('before') before?: string,
  ) {
    return this.messagesService.getMessages(id, user.id, +limit, before);
  }

  @Post('conversations/:id/messages')
  @ApiOperation({ summary: 'Send a message (REST fallback)' })
  send(
    @CurrentUser() user: User,
    @Param('id') id: string,
    @Body() body: { content: string },
  ) {
    return this.messagesService.sendMessage(id, user.id, body.content);
  }

  @Post('conversations/:id/seen')
  @ApiOperation({ summary: 'Mark messages as seen' })
  seen(@CurrentUser() user: User, @Param('id') id: string) {
    return this.messagesService.markSeen(id, user.id);
  }
}
