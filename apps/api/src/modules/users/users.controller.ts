import {
  Controller, Get, Post, Delete, Param, Body, Patch,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { User } from './entities/user.entity';

@ApiTags('Users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Public()
  @Get(':username')
  @ApiOperation({ summary: 'Get user public profile' })
  getProfile(@Param('username') username: string) {
    return this.usersService.getProfile(username);
  }

  @Public()
  @Get(':username/followers')
  @ApiOperation({ summary: 'Get followers list' })
  followers(@Param('username') username: string) {
    return this.usersService.getFollowers(username);
  }

  @Public()
  @Get(':username/following')
  @ApiOperation({ summary: 'Get following list' })
  following(@Param('username') username: string) {
    return this.usersService.getFollowing(username);
  }

  @Get(':username/follow-status')
  @ApiOperation({ summary: 'Check if current user follows this user' })
  followStatus(@CurrentUser() user: User, @Param('username') username: string) {
    return this.usersService.getProfile(username).then((target) =>
      this.usersService.isFollowing(user.id, target.id).then((isFollowing) => ({ isFollowing })),
    );
  }

  @Post('follow/:targetId')
  @ApiOperation({ summary: 'Follow a user' })
  follow(@CurrentUser() user: User, @Param('targetId') targetId: string) {
    return this.usersService.followUser(user.id, targetId);
  }

  @Delete('follow/:targetId')
  @ApiOperation({ summary: 'Unfollow a user' })
  unfollow(@CurrentUser() user: User, @Param('targetId') targetId: string) {
    return this.usersService.unfollowUser(user.id, targetId);
  }

  @Patch('profile')
  @ApiOperation({ summary: 'Update current user profile' })
  updateProfile(
    @CurrentUser() user: User,
    @Body() body: { bio?: string; avatarUrl?: string },
  ) {
    return this.usersService.updateProfile(user.id, body);
  }
}
