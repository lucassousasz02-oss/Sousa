import { Module } from '@nestjs/common';
import { AdsController } from './ads.controller';
import { AdsService } from './ads.service';
import { GoogleAdManagerService } from './google-ad-manager.service';
import { MetaAudienceNetworkService } from './meta-audience-network.service';
import { HeaderBiddingService } from './header-bidding.service';
import { PrismaService } from '../../common/prisma.service';
import { WebsocketGateway } from '../../common/websocket.gateway';
import { FraudModule } from '../fraud/fraud.module';

@Module({
  imports: [FraudModule],
  controllers: [AdsController],
  providers: [
    AdsService,
    GoogleAdManagerService,
    MetaAudienceNetworkService,
    HeaderBiddingService,
    PrismaService,
    WebsocketGateway,
  ],
  exports: [AdsService],
})
export class AdsModule {}
