import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Comment } from './entities/comment.entity';
import { Post } from '../posts/entities/post.entity';

@Injectable()
export class CommentsService {
  constructor(
    @InjectRepository(Comment) private readonly commentRepo: Repository<Comment>,
    @InjectRepository(Post) private readonly postRepo: Repository<Post>,
  ) {}

  async create(
    postId: string,
    userId: string,
    content?: string,
    parentId?: string,
    audioUrl?: string,
    audioDuration?: number,
  ) {
    const post = await this.postRepo.findOne({ where: { id: postId } });
    if (!post) throw new NotFoundException('Post not found');
    if (!content && !audioUrl) throw new BadRequestException('Comment must have content or audio');

    const comment = this.commentRepo.create({ postId, userId, content, parentId, audioUrl, audioDuration });
    const saved = await this.commentRepo.save(comment);
    await this.postRepo.increment({ id: postId }, 'commentsCount', 1);
    return saved;
  }

  async findByPost(postId: string, limit = 20, offset = 0) {
    return this.commentRepo.find({
      where: { postId, parentId: null },
      relations: ['user'],
      order: { createdAt: 'ASC' },
      take: limit,
      skip: offset,
    });
  }

  async delete(id: string, userId: string) {
    const comment = await this.commentRepo.findOne({ where: { id } });
    if (!comment) throw new NotFoundException();
    if (comment.userId !== userId) throw new ForbiddenException();

    await this.commentRepo.remove(comment);
    await this.postRepo.decrement({ id: comment.postId }, 'commentsCount', 1);
  }
}
