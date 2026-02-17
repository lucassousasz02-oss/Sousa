import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { ClipsController } from './clips.controller';
import { ClipsService } from './clips.service';
import { ClipsProcessor } from './clips.processor';
import { PrismaService } from '../../common/prisma.service';
import { WebsocketGateway } from '../../common/websocket.gateway';
import { RendererService } from './renderer.service';
import { PublisherService } from './publisher.service';
import { S3Service } from './s3.service';

@Module({
  imports: [
    BullModule.registerQueue({
      name: 'clips',
    }),
  ],
  controllers: [ClipsController],
  providers: [
    ClipsService,
    ClipsProcessor,
    PrismaService,
    WebsocketGateway,
    RendererService,
    PublisherService,
    S3Service,
  ],
  exports: [ClipsService],
})
export class ClipsModule {}
