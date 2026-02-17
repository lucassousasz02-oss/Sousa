import { Injectable } from '@nestjs/common';
import axios from 'axios';

@Injectable()
export class MetaAudienceNetworkService {
  private readonly appId = process.env.META_AUDIENCE_NETWORK_APP_ID;
  private readonly secret = process.env.META_AUDIENCE_NETWORK_SECRET;

  async requestAd(context: any): Promise<any> {
    try {
      const response = await axios.post(
        `https://graph.facebook.com/v18.0/${this.appId}/adnetwork_requests`,
        {
          placement_id: 'YOUR_PLACEMENT_ID',
          request_type: 'interstitial',
          country: context.country,
          device_type: context.device,
        },
        {
          headers: {
            Authorization: `Bearer ${this.secret}`,
          },
        },
      );

      if (response.data.data) {
        const ad = response.data.data;
        return {
          network: 'meta',
          adUnit: ad.placement_id,
          cpm: ad.estimated_cpm || 0,
          impressionId: this.generateImpressionId(),
        };
      }

      return null;
    } catch (error) {
      console.error('Erro ao requisitar anúncio do Meta Audience Network:', error);
      return null;
    }
  }

  private generateImpressionId(): string {
    return `meta_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}
