import { Injectable } from '@nestjs/common';
import { GoogleAdManagerService } from './google-ad-manager.service';
import { MetaAudienceNetworkService } from './meta-audience-network.service';

@Injectable()
export class HeaderBiddingService {
  constructor(
    private googleAdManager: GoogleAdManagerService,
    private metaAudienceNetwork: MetaAudienceNetworkService,
  ) {}

  async runAuction(context: any): Promise<any> {
    const bids = await Promise.allSettled([
      this.googleAdManager.requestAd(context),
      this.metaAudienceNetwork.requestAd(context),
    ]);

    const validBids = bids
      .filter((result) => result.status === 'fulfilled' && result.value !== null)
      .map((result: any) => result.value)
      .filter((bid) => bid && bid.cpm > 0);

    if (validBids.length === 0) {
      return {
        network: 'none',
        adUnit: null,
        cpm: 0,
        impressionId: null,
      };
    }

    validBids.sort((a, b) => b.cpm - a.cpm);

    return validBids[0];
  }
}
