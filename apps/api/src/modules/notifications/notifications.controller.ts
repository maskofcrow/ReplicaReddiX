import { Controller, Get, Patch, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { NotificationsService } from './notifications.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';

@ApiTags('Notifications')
@ApiBearerAuth()
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  @ApiOperation({ summary: 'Get user notifications' })
  list(
    @CurrentUser() user: User,
    @Query('limit') limit = 20,
    @Query('offset') offset = 0,
  ) {
    return this.notificationsService.getUserNotifications(user.id, +limit, +offset);
  }

  @Get('unseen-count')
  @ApiOperation({ summary: 'Get unseen notification count' })
  unseenCount(@CurrentUser() user: User) {
    return this.notificationsService.getUnseenCount(user.id);
  }

  @Patch('mark-seen')
  @ApiOperation({ summary: 'Mark all notifications as seen' })
  markSeen(@CurrentUser() user: User) {
    return this.notificationsService.markAllSeen(user.id);
  }
}
