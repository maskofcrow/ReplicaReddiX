import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Report } from './report.entity';

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(Report) private readonly reportRepo: Repository<Report>,
  ) {}

  async reportPost(postId: string, reporterId: string, reason?: string) {
    const existing = await this.reportRepo.findOne({
      where: { postId, reporterId },
    });
    if (existing) return existing;
    return this.reportRepo.save(
      this.reportRepo.create({ postId, reporterId, reason }),
    );
  }
}
