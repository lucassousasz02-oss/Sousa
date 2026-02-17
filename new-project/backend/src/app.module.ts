import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { BullModule } from '@nestjs/bull';
import { ClipsModule } from './modules/clips/clips.module';
import { AdsModule } from './modules/ads/ads.module';
import { WithdrawalsModule } from './modules/withdrawals/withdrawals.module';
import { AdminModule } from './modules/admin/admin.module';
import { FraudModule } from './modules/fraud/fraud.module';
import { PrismaService } from './common/prisma.service';
import { WebsocketGateway } from './common/websocket.gateway';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    BullModule.forRoot({
      redis: {
        host: process.env.REDIS_URL?.split('://')[1]?.split(':')[0] || 'localhost',
        port: parseInt(process.env.REDIS_URL?.split(':')[2] || '6379'),
      },
    }),
    ClipsModule,
    AdsModule,
    WithdrawalsModule,
    AdminModule,
    FraudModule,
  ],
  providers: [PrismaService, WebsocketGateway],
})
export class AppModule {}
