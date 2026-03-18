import { Controller, Get, Post, Patch, Delete, Body, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AdsService } from './ads.service';
import { CreateAdDto } from './dto/create-ad.dto';
import { AdPlacement } from './entities/ad.entity';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('Ads')
@Controller('ads')
export class AdsController {
  constructor(private readonly adsService: AdsService) {}

  /** Public: get a served ad for a placement */
  @Public()
  @Get('serve')
  @ApiOperation({ summary: 'Get a random active ad for a placement' })
  serve(@Query('placement') placement: AdPlacement = AdPlacement.FEED) {
    return this.adsService.serve(placement);
  }

  /** Public: track impression */
  @Public()
  @Post(':id/impression')
  impression(@Param('id') id: string) {
    return this.adsService.trackImpression(id);
  }

  /** Public: track click — returns targetUrl */
  @Public()
  @Post(':id/click')
  click(@Param('id') id: string) {
    return this.adsService.trackClick(id);
  }

  // ── Admin endpoints (JWT protected) ──────────────────────────────────

  @ApiBearerAuth()
  @Post()
  create(@Body() dto: CreateAdDto) {
    return this.adsService.create(dto);
  }

  @ApiBearerAuth()
  @Get()
  findAll() {
    return this.adsService.findAll();
  }

  @ApiBearerAuth()
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: Partial<CreateAdDto>) {
    return this.adsService.update(id, dto);
  }

  @ApiBearerAuth()
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.adsService.remove(id);
  }
}
