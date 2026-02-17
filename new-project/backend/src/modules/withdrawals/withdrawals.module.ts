import { Module } from '@nestjs/common';
import { WithdrawalsController } from './withdrawals.controller';
import { WithdrawalsService } from './withdrawals.service';
import { PagarmeService } from './pagarme.service';
import { PrismaService } from '../../common/prisma.service';
import { WebsocketGateway } from '../../common/websocket.gateway';

@Module({
  controllers: [WithdrawalsController],
  providers: [
    WithdrawalsService,
    PagarmeService,
    PrismaService,
    WebsocketGateway,
  ],
})
export class WithdrawalsModule {}
