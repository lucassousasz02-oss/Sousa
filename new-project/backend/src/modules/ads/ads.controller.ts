import { Controller, Post, Body, Headers, HttpCode, HttpStatus, RawBodyRequest, Req } from '@nestjs/common';
import { AdsService } from './ads.service';
import { Request } from 'express';

export class ImpressionCallbackDto {
  clipId: string;
  impressionId: string;
  network: string;
  revenue: number;
  country?: string;
  device?: string;
}

@Controller('ads')
export class AdsController {
  constructor(private readonly adsService: AdsService) {}

  @Post('impression')
  @HttpCode(HttpStatus.OK)
  async recordImpression(
    @Body() dto: ImpressionCallbackDto,
    @Headers('x-forwarded-for') ip: string,
    @Headers('user-agent') userAgent: string,
  ) {
    return this.adsService.recordImpression(dto, ip, userAgent);
  }

  @Post('webhooks/google')
  @HttpCode(HttpStatus.OK)
  async googleWebhook(@Req() req: RawBodyRequest<Request>) {
    const signature = req.headers['x-goog-signature'] as string;
    return this.adsService.handleGoogleWebhook(req.rawBody, signature);
  }

  @Post('webhooks/meta')
  @HttpCode(HttpStatus.OK)
  async metaWebhook(@Req() req: RawBodyRequest<Request>) {
    const signature = req.headers['x-hub-signature'] as string;
    return this.adsService.handleMetaWebhook(req.rawBody, signature);
  }

  @Post('request-ad')
  async requestAd(@Body() body: { clipId: string; context: any }) {
    return this.adsService.requestAd(body.clipId, body.context);
  }
}
