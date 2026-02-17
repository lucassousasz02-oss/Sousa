import { Injectable } from '@nestjs/common';
import { google } from 'googleapis';

@Injectable()
export class GoogleAdManagerService {
  private adManager: any;

  constructor() {
    const auth = new google.auth.GoogleAuth({
      credentials: {
        client_email: process.env.GOOGLE_AD_MANAGER_CLIENT_EMAIL,
        private_key: process.env.GOOGLE_AD_MANAGER_PRIVATE_KEY?.replace(/\\n/g, '\n'),
      },
      scopes: ['https://www.googleapis.com/auth/dfp'],
    });

    this.adManager = google.dfareporting({ version: 'v4', auth });
  }

  async requestAd(context: any): Promise<any> {
    try {
      const response = await this.adManager.ads.list({
        networkId: process.env.GOOGLE_AD_MANAGER_NETWORK_ID,
        targetingCriteria: {
          geoTargeting: context.country ? { countries: [context.country] } : undefined,
          deviceCategories: context.device ? [context.device] : undefined,
        },
      });

      if (response.data.ads && response.data.ads.length > 0) {
        const ad = response.data.ads[0];
        return {
          network: 'google',
          adUnit: ad.id,
          cpm: ad.cpm || 0,
          impressionId: this.generateImpressionId(),
        };
      }

      return null;
    } catch (error) {
      console.error('Erro ao requisitar anúncio do Google Ad Manager:', error);
      return null;
    }
  }

  private generateImpressionId(): string {
    return `gam_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}
