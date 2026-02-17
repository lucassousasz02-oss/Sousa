import { Process, Processor } from '@nestjs/bull';
import { Job } from 'bull';
import { ClipsService } from './clips.service';
import { RendererService } from './renderer.service';
import { PublisherService } from './publisher.service';
import { S3Service } from './s3.service';
import { PrismaService } from '../../common/prisma.service';

@Processor('clips')
export class ClipsProcessor {
  constructor(
    private clipsService: ClipsService,
    private rendererService: RendererService,
    private publisherService: PublisherService,
    private s3Service: S3Service,
    private prisma: PrismaService,
  ) {}

  @Process('process-clip')
  async handleProcessClip(job: Job) {
    const { clipId, renderData } = job.data;

    try {
      await this.clipsService.updateClipStatus(clipId, 'rendering');

      const videoBuffer = await this.rendererService.renderVideo(renderData);

      await this.clipsService.updateClipStatus(clipId, 'uploading');

      const videoUrl = await this.s3Service.uploadVideo(clipId, videoBuffer);

      await this.clipsService.updateClipStatus(clipId, 'rendered', { videoUrl });

      await this.clipsService.updateClipStatus(clipId, 'publishing');

      const [tiktokUrl, kwaiUrl] = await Promise.allSettled([
        this.publisherService.publishToTikTok(videoUrl, renderData),
        this.publisherService.publishToKwai(videoUrl, renderData),
      ]);

      const updateData: any = {
        status: 'published',
        statusPublicacao: 'completed',
      };

      if (tiktokUrl.status === 'fulfilled') {
        updateData.tiktokUrl = tiktokUrl.value;
      }

      if (kwaiUrl.status === 'fulfilled') {
        updateData.kwaiUrl = kwaiUrl.value;
      }

      await this.clipsService.updateClipStatus(clipId, 'published', updateData);

      await this.updateMetrics();

      return { success: true, clipId };
    } catch (error) {
      await this.clipsService.updateClipStatus(clipId, 'failed', {
        metadata: { error: error.message },
      });
      throw error;
    }
  }

  private async updateMetrics() {
    const stats = await this.clipsService.getOverviewStats();
    
    await this.prisma.adminMetrics.upsert({
      where: { id: 'main' },
      create: {
        id: 'main',
        totalClips: stats.totalClips,
        totalRevenueReal: stats.totalRevenue,
        availableBalanceReal: stats.availableBalance,
        totalWithdrawnReal: stats.totalWithdrawn,
        avgRevenuePerClip: stats.avgRevenuePerClip,
        avgEcpm: stats.avgEcpm,
        totalImpressionsValid: stats.totalImpressions,
      },
      update: {
        totalClips: stats.totalClips,
        totalRevenueReal: stats.totalRevenue,
        availableBalanceReal: stats.availableBalance,
        totalWithdrawnReal: stats.totalWithdrawn,
        avgRevenuePerClip: stats.avgRevenuePerClip,
        avgEcpm: stats.avgEcpm,
        totalImpressionsValid: stats.totalImpressions,
      },
    });
  }
}
