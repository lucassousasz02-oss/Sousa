import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import { WebsocketGateway } from '../../common/websocket.gateway';
import { HeaderBiddingService } from './header-bidding.service';
import { FraudService } from '../fraud/fraud.service';
import * as crypto from 'crypto';

@Injectable()
export class AdsService {
  constructor(
    private prisma: PrismaService,
    private websocket: WebsocketGateway,
    private headerBidding: HeaderBiddingService,
    private fraudService: FraudService,
  ) {}

  async requestAd(clipId: string, context: any) {
    const clip = await this.prisma.clip.findUnique({
      where: { id: clipId },
    });

    if (!clip) {
      throw new HttpException('Clip não encontrado', HttpStatus.NOT_FOUND);
    }

    const winningBid = await this.headerBidding.runAuction(context);

    return {
      network: winningBid.network,
      adUnit: winningBid.adUnit,
      impressionId: winningBid.impressionId,
      estimatedCpm: winningBid.cpm,
    };
  }

  async recordImpression(data: any, ip: string, userAgent: string) {
    const fraudCheck = await this.fraudService.checkImpression({
      impressionId: data.impressionId,
      ipAddress: ip,
      userAgent,
      clipId: data.clipId,
    });

    if (fraudCheck.isFraud) {
      await this.prisma.fraudLog.create({
        data: {
          type: 'impression',
          severity: 'high',
          ipAddress: ip,
          fingerprint: fraudCheck.fingerprint,
          reason: fraudCheck.reason,
          data: data,
          blocked: true,
        },
      });

      throw new HttpException('Impressão inválida', HttpStatus.FORBIDDEN);
    }

    const adEvent = await this.prisma.adEvent.create({
      data: {
        clipId: data.clipId,
        network: data.network,
        impressionId: data.impressionId,
        revenue: 0,
        country: data.country,
        device: data.device,
        validated: false,
        ipAddress: ip,
        userAgent: userAgent,
        fingerprint: fraudCheck.fingerprint,
        fraudCheckData: fraudCheck.data,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        action: 'impression_recorded',
        entity: 'AdEvent',
        entityId: adEvent.id,
        data: data,
        ipAddress: ip,
      },
    });

    return { success: true, eventId: adEvent.id };
  }

  async handleGoogleWebhook(rawBody: Buffer, signature: string) {
    if (!this.verifyGoogleSignature(rawBody, signature)) {
      throw new HttpException('Assinatura inválida', HttpStatus.FORBIDDEN);
    }

    const data = JSON.parse(rawBody.toString());

    if (data.event_type === 'impression_confirmed') {
      await this.confirmImpression(data.impression_id, data.revenue, 'google');
    }

    return { success: true };
  }

  async handleMetaWebhook(rawBody: Buffer, signature: string) {
    if (!this.verifyMetaSignature(rawBody, signature)) {
      throw new HttpException('Assinatura inválida', HttpStatus.FORBIDDEN);
    }

    const data = JSON.parse(rawBody.toString());

    if (data.entry?.[0]?.changes?.[0]?.value?.event === 'impression') {
      const impression = data.entry[0].changes[0].value;
      await this.confirmImpression(
        impression.impression_id,
        impression.revenue,
        'meta',
      );
    }

    return { success: true };
  }

  private async confirmImpression(impressionId: string, revenue: number, network: string) {
    const adEvent = await this.prisma.adEvent.findUnique({
      where: { impressionId },
    });

    if (!adEvent) {
      console.error(`AdEvent não encontrado para impressionId: ${impressionId}`);
      return;
    }

    await this.prisma.adEvent.update({
      where: { impressionId },
      data: {
        revenue,
        validated: true,
      },
    });

    const clip = await this.prisma.clip.findUnique({
      where: { id: adEvent.clipId },
      include: {
        adEvents: {
          where: { validated: true },
        },
      },
    });

    if (clip) {
      const totalImpressions = clip.adEvents.length;
      const totalRevenue = clip.adEvents.reduce((sum, e) => sum + e.revenue, 0);
      const ecpm = totalImpressions > 0 ? (totalRevenue / totalImpressions) * 1000 : 0;

      await this.prisma.clip.update({
        where: { id: clip.id },
        data: {
          impressionsConfirmed: totalImpressions,
          totalRevenueConfirmed: totalRevenue,
          ecpmReal: ecpm,
        },
      });

      this.websocket.emitRevenueUpdate({
        clipId: clip.id,
        totalRevenue,
        totalImpressions,
        ecpm,
      });
    }

    await this.prisma.auditLog.create({
      data: {
        action: 'impression_confirmed',
        entity: 'AdEvent',
        entityId: adEvent.id,
        data: { impressionId, revenue, network },
      },
    });
  }

  private verifyGoogleSignature(body: Buffer, signature: string): boolean {
    const secret = process.env.GOOGLE_AD_MANAGER_WEBHOOK_SECRET;
    if (!secret) return false;

    const hmac = crypto.createHmac('sha256', secret);
    hmac.update(body);
    const digest = hmac.digest('hex');

    return crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(digest),
    );
  }

  private verifyMetaSignature(body: Buffer, signature: string): boolean {
    const secret = process.env.META_AUDIENCE_NETWORK_SECRET;
    if (!secret) return false;

    const hmac = crypto.createHmac('sha256', secret);
    hmac.update(body);
    const digest = `sha256=${hmac.digest('hex')}`;

    return crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(digest),
    );
  }
}
