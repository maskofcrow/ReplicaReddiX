import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Post } from './entities/post.entity';
import { Hashtag } from '../hashtags/entities/hashtag.entity';
import { Topic } from '../topics/entities/topic.entity';
import { Like } from '../likes/like.entity';
import { Comment } from '../comments/entities/comment.entity';
import { PostsService } from './posts.service';
import { PostsController } from './posts.controller';
import { ReportsModule } from '../reports/reports.module';

@Module({
  imports: [TypeOrmModule.forFeature([Post, Hashtag, Topic, Like, Comment]), ReportsModule],
  controllers: [PostsController],
  providers: [PostsService],
  exports: [PostsService],
})
export class PostsModule {}
