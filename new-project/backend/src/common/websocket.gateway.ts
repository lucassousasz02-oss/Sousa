import { 
  WebSocketGateway as WSGateway, 
  WebSocketServer, 
  OnGatewayInit, 
  OnGatewayConnection, 
  OnGatewayDisconnect 
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WSGateway({ cors: true })
export class WebsocketGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  afterInit(server: Server) {
    console.log('WebSocket Gateway initialized');
  }

  handleConnection(client: Socket) {
    console.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    console.log(`Client disconnected: ${client.id}`);
  }

  emitClipUpdate(clipId: string, data: any) {
    this.server.emit('clip:update', { clipId, ...data });
  }

  emitRevenueUpdate(data: any) {
    this.server.emit('revenue:update', data);
  }

  emitWithdrawalUpdate(withdrawalId: string, data: any) {
    this.server.emit('withdrawal:update', { withdrawalId, ...data });
  }
}
