import { Injectable, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan } from 'typeorm';
import { Conversation } from './entities/conversation.entity';
import { Message } from './entities/message.entity';

@Injectable()
export class MessagesService {
  constructor(
    @InjectRepository(Conversation)
    private readonly convRepo: Repository<Conversation>,
    @InjectRepository(Message)
    private readonly msgRepo: Repository<Message>,
  ) {}

  /** Get or create a conversation between two users */
  async getOrCreate(userId: string, otherUserId: string): Promise<Conversation> {
    const [p1, p2] = [userId, otherUserId].sort();

    let conv = await this.convRepo.findOne({
      where: { participant1Id: p1, participant2Id: p2 },
      relations: ['participant1', 'participant2'],
    });

    if (!conv) {
      conv = await this.convRepo.save(
        this.convRepo.create({ participant1Id: p1, participant2Id: p2 }),
      );
      conv = await this.convRepo.findOne({
        where: { id: conv.id },
        relations: ['participant1', 'participant2'],
      });
    }

    return conv!;
  }

  /** List all conversations for a user */
  async getConversations(userId: string): Promise<Conversation[]> {
    return this.convRepo
      .createQueryBuilder('conv')
      .leftJoinAndSelect('conv.participant1', 'p1')
      .leftJoinAndSelect('conv.participant2', 'p2')
      .where('conv.participant1Id = :userId OR conv.participant2Id = :userId', { userId })
      .orderBy('conv.lastMessageAt', 'DESC', 'NULLS LAST')
      .getMany();
  }

  /** Get messages in a conversation (must be participant) */
  async getMessages(conversationId: string, userId: string, limit = 50, before?: string) {
    const conv = await this.convRepo.findOne({ where: { id: conversationId } });
    if (!conv || (conv.participant1Id !== userId && conv.participant2Id !== userId)) {
      throw new ForbiddenException();
    }

    const qb = this.msgRepo
      .createQueryBuilder('msg')
      .leftJoinAndSelect('msg.sender', 'sender')
      .where('msg.conversationId = :conversationId', { conversationId })
      .orderBy('msg.createdAt', 'DESC')
      .take(limit);

    if (before) {
      const ref = await this.msgRepo.findOne({ where: { id: before } });
      if (ref) qb.andWhere('msg.createdAt < :date', { date: ref.createdAt });
    }

    const msgs = await qb.getMany();
    return msgs.reverse(); // oldest first
  }

  /** Send a message */
  async sendMessage(conversationId: string, senderId: string, content: string): Promise<Message> {
    const conv = await this.convRepo.findOne({ where: { id: conversationId } });
    if (!conv || (conv.participant1Id !== senderId && conv.participant2Id !== senderId)) {
      throw new ForbiddenException();
    }

    const msg = await this.msgRepo.save(
      this.msgRepo.create({ conversationId, senderId, content }),
    );

    await this.convRepo.update(conversationId, {
      lastMessage: content.slice(0, 100),
      lastMessageAt: msg.createdAt,
    });

    // Return with sender relation
    return this.msgRepo.findOne({
      where: { id: msg.id },
      relations: ['sender'],
    }) as Promise<Message>;
  }

  /** Mark all unseen messages in a conversation as seen */
  async markSeen(conversationId: string, userId: string) {
    await this.msgRepo.update(
      { conversationId, seenAt: undefined },
      { seenAt: new Date() },
    );
  }

  recipientOf(conv: Conversation, userId: string): string {
    return conv.participant1Id === userId ? conv.participant2Id : conv.participant1Id;
  }
}
