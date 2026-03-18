import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThanOrEqual, MoreThanOrEqual, IsNull, Or } from 'typeorm';
import { Ad, AdPlacement } from './entities/ad.entity';
import { CreateAdDto } from './dto/create-ad.dto';

@Injectable()
export class AdsService {
  constructor(
    @InjectRepository(Ad) private readonly adRepo: Repository<Ad>,
  ) {}

  async create(dto: CreateAdDto) {
    const ad = this.adRepo.create(dto);
    return this.adRepo.save(ad);
  }

  async findAll() {
    return this.adRepo.find({ order: { createdAt: 'DESC' } });
  }

  async update(id: string, dto: Partial<CreateAdDto>) {
    await this.adRepo.update(id, dto);
    return this.adRepo.findOneOrFail({ where: { id } });
  }

  async remove(id: string) {
    await this.adRepo.delete(id);
  }

  /** Serve a random active ad for a given placement */
  async serve(placement: AdPlacement = AdPlacement.FEED): Promise<Ad | null> {
    const now = new Date();
    const ads = await this.adRepo.find({
      where: {
        placement,
        isActive: true,
      },
    });

    // Filter by date window
    const eligible = ads.filter((ad) => {
      if (ad.startsAt && ad.startsAt > now) return false;
      if (ad.endsAt && ad.endsAt < now) return false;
      return true;
    });

    if (!eligible.length) return null;

    // Weighted random: less-seen ads served more often
    const picked = eligible[Math.floor(Math.random() * eligible.length)];
    return picked;
  }

  async trackImpression(id: string) {
    await this.adRepo.increment({ id }, 'impressionsCount', 1);
  }

  async trackClick(id: string) {
    const ad = await this.adRepo.findOne({ where: { id } });
    if (!ad) throw new NotFoundException();
    await this.adRepo.increment({ id }, 'clicksCount', 1);
    return { targetUrl: ad.targetUrl };
  }
}
