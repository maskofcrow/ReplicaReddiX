import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly repo: Repository<User>,
  ) {}

  async create(data: { username: string; email: string; passwordHash: string }) {
    const user = this.repo.create(data);
    return this.repo.save(user);
  }

  async findById(id: string) {
    return this.repo.findOne({ where: { id } });
  }

  async findByUsername(username: string) {
    return this.repo.findOne({ where: { username } });
  }

  async findByEmailOrUsername(email: string, username: string) {
    return this.repo
      .createQueryBuilder('user')
      .where('user.email = :email OR user.username = :username', { email, username })
      .getOne();
  }

  async getProfile(username: string) {
    const user = await this.repo.findOne({
      where: { username },
      relations: ['createdTopics'],
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async followUser(followerId: string, targetId: string) {
    await this.repo
      .createQueryBuilder()
      .relation(User, 'following')
      .of(followerId)
      .add(targetId);

    // Update denormalized counts
    await this.repo.increment({ id: followerId }, 'followingCount', 1);
    await this.repo.increment({ id: targetId }, 'followersCount', 1);
  }

  async unfollowUser(followerId: string, targetId: string) {
    await this.repo
      .createQueryBuilder()
      .relation(User, 'following')
      .of(followerId)
      .remove(targetId);

    await this.repo.decrement({ id: followerId }, 'followingCount', 1);
    await this.repo.decrement({ id: targetId }, 'followersCount', 1);
  }

  async updateProfile(userId: string, data: Partial<Pick<User, 'bio' | 'avatarUrl'>>) {
    await this.repo.update(userId, data);
    return this.findById(userId);
  }

  async getFollowers(username: string) {
    const user = await this.repo.findOne({ where: { username } });
    if (!user) throw new NotFoundException('User not found');
    return this.repo
      .createQueryBuilder('u')
      .innerJoin('u.following', 'following', 'following.id = :userId', { userId: user.id })
      .select(['u.id', 'u.username', 'u.avatarUrl', 'u.bio', 'u.isVerified', 'u.followersCount'])
      .getMany();
  }

  async getFollowing(username: string) {
    const user = await this.repo.findOne({
      where: { username },
      relations: ['following'],
    });
    if (!user) throw new NotFoundException('User not found');
    return (user.following ?? []).map((u) => ({
      id: u.id, username: u.username, avatarUrl: u.avatarUrl,
      bio: u.bio, isVerified: u.isVerified, followersCount: u.followersCount,
    }));
  }

  async isFollowing(followerId: string, targetId: string): Promise<boolean> {
    const count = await this.repo
      .createQueryBuilder('user')
      .innerJoin('user.following', 'following')
      .where('user.id = :followerId AND following.id = :targetId', { followerId, targetId })
      .getCount();
    return count > 0;
  }
}
