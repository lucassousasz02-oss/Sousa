import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { PrismaService } from '../../common/prisma.service';
import { WebsocketGateway } from '../../common/websocket.gateway';

@Injectable()
export class ClipsService {
  constructor(
    @InjectQueue('clips') private clipsQueue: Queue,
    private prisma: PrismaService,
    private websocket: WebsocketGateway,
  ) {}

  async createClip(data: any) {
    const clip = await this.prisma.clip.create({
      data: {
        status: 'queued',
        renderData: data,
      },
    });

    await this.clipsQueue.add('process-clip', {
      clipId: clip.id,
      renderData: data,
    });

    this.websocket.emitClipUpdate(clip.id, { status: 'queued' });

    return clip;
  }

  async listClips() {
    return this.prisma.clip.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: {
        _count: {
          select: { adEvents: true },
        },
      },
    });
  }

  async getClip(id: string) {
    return this.prisma.clip.findUnique({
      where: { id },
      include: {
        adEvents: {
          where: { validated: true },
          orderBy: { timestamp: 'desc' },
        },
      },
    });
  }

  async updateClipStatus(id: string, status: string, data?: any) {
    const clip = await this.prisma.clip.update({
      where: { id },
      data: {
        status,
        ...data,
      },
    });

    this.websocket.emitClipUpdate(id, { status, ...data });

    return clip;
  }

  async getOverviewStats() {
    const totalClips = await this.prisma.clip.count();
    const completedClips = await this.prisma.clip.count({
      where: { status: 'published' },
    });

    const revenueData = await this.prisma.adEvent.aggregate({
      where: { validated: true },
      _sum: { revenue: true },
      _count: true,
    });

    const totalRevenue = revenueData._sum.revenue || 0;
    const totalImpressions = revenueData._count || 0;

    const avgRevenuePerClip = completedClips > 0 ? totalRevenue / completedClips : 0;
    const avgEcpm = totalImpressions > 0 ? (totalRevenue / totalImpressions) * 1000 : 0;

    const withdrawnData = await this.prisma.withdrawal.aggregate({
      where: { status: 'paid' },
      _sum: { amount: true },
    });

    const totalWithdrawn = withdrawnData._sum.amount || 0;
    const availableBalance = totalRevenue - totalWithdrawn;

    return {
      totalClips,
      completedClips,
      totalRevenue,
      totalImpressions,
      avgRevenuePerClip,
      avgEcpm,
      totalWithdrawn,
      availableBalance,
    };
  }
}
