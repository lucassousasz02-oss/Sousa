import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import axios from 'axios';
import { PrismaService } from '../../common/prisma.service';

@Injectable()
export class PublisherService {
  constructor(private prisma: PrismaService) {}

  async publishToTikTok(videoUrl: string, metadata: any): Promise<string> {
    const token = await this.getValidToken('tiktok');

    try {
      const response = await axios.post(
        'https://open.tiktokapis.com/v2/post/publish/video/init/',
        {
          post_info: {
            title: metadata.title || 'Video gerado automaticamente',
            privacy_level: 'PUBLIC_TO_EVERYONE',
            disable_comment: false,
            disable_duet: false,
            disable_stitch: false,
            video_cover_timestamp_ms: 1000,
          },
          source_info: {
            source: 'PULL_FROM_URL',
            video_url: videoUrl,
          },
        },
        {
          headers: {
            Authorization: `Bearer ${token.accessToken}`,
            'Content-Type': 'application/json',
          },
        },
      );

      if (response.data.data?.publish_id) {
        const publishId = response.data.data.publish_id;
        return `https://www.tiktok.com/@username/video/${publishId}`;
      }

      throw new Error('TikTok não retornou publish_id');
    } catch (error) {
      if (error.response?.status === 401) {
        await this.refreshToken('tiktok');
        return this.publishToTikTok(videoUrl, metadata);
      }
      throw new HttpException(
        `Erro ao publicar no TikTok: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async publishToKwai(videoUrl: string, metadata: any): Promise<string> {
    const token = await this.getValidToken('kwai');

    try {
      const response = await axios.post(
        'https://openapi.kuaishou.com/openapi/photo/publish',
        {
          photo_url: videoUrl,
          caption: metadata.title || 'Video gerado automaticamente',
        },
        {
          headers: {
            Authorization: `Bearer ${token.accessToken}`,
            'Content-Type': 'application/json',
          },
        },
      );

      if (response.data.result === 1 && response.data.photo_id) {
        return `https://www.kwai.com/@username/video/${response.data.photo_id}`;
      }

      throw new Error('Kwai não retornou photo_id válido');
    } catch (error) {
      if (error.response?.status === 401) {
        await this.refreshToken('kwai');
        return this.publishToKwai(videoUrl, metadata);
      }
      throw new HttpException(
        `Erro ao publicar no Kwai: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  private async getValidToken(platform: string) {
    const token = await this.prisma.socialPlatformToken.findUnique({
      where: { platform },
    });

    if (!token) {
      throw new HttpException(
        `Token não encontrado para ${platform}. Configure via OAuth primeiro.`,
        HttpStatus.BAD_REQUEST,
      );
    }

    if (new Date() >= token.expiresAt) {
      return this.refreshToken(platform);
    }

    return token;
  }

  private async refreshToken(platform: string) {
    const token = await this.prisma.socialPlatformToken.findUnique({
      where: { platform },
    });

    if (!token?.refreshToken) {
      throw new HttpException(
        `Refresh token não disponível para ${platform}`,
        HttpStatus.BAD_REQUEST,
      );
    }

    try {
      let response;
      
      if (platform === 'tiktok') {
        response = await axios.post(
          'https://open.tiktokapis.com/v2/oauth/token/',
          {
            client_key: process.env.TIKTOK_CLIENT_KEY,
            client_secret: process.env.TIKTOK_CLIENT_SECRET,
            grant_type: 'refresh_token',
            refresh_token: token.refreshToken,
          },
        );
      } else if (platform === 'kwai') {
        response = await axios.post(
          'https://openapi.kuaishou.com/oauth2/refresh_token',
          {
            app_id: process.env.KWAI_CLIENT_ID,
            app_secret: process.env.KWAI_CLIENT_SECRET,
            refresh_token: token.refreshToken,
          },
        );
      }

      const newToken = await this.prisma.socialPlatformToken.update({
        where: { platform },
        data: {
          accessToken: response.data.access_token,
          refreshToken: response.data.refresh_token || token.refreshToken,
          expiresAt: new Date(Date.now() + response.data.expires_in * 1000),
        },
      });

      return newToken;
    } catch (error) {
      throw new HttpException(
        `Erro ao atualizar token de ${platform}: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
