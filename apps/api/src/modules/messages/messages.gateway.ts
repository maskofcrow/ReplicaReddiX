import {
  WebSocketGateway, WebSocketServer, SubscribeMessage,
  OnGatewayConnection, OnGatewayDisconnect,
  ConnectedSocket, MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { MessagesService } from './messages.service';

@WebSocketGateway({
  cors: { origin: '*' },
  namespace: '/messages',
})
export class MessagesGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  constructor(
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly messagesService: MessagesService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const token = client.handshake.auth?.token as string;
      const payload = this.jwtService.verify(token, {
        secret: this.config.get('JWT_SECRET'),
      });
      client.data.userId = payload.sub;
      client.join(`user:${payload.sub}`);
    } catch {
      client.disconnect();
    }
  }

  handleDisconnect(_client: Socket) {}

  @SubscribeMessage('send_message')
  async handleSendMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string; content: string },
  ) {
    const senderId: string = client.data.userId;
    const msg = await this.messagesService.sendMessage(
      data.conversationId,
      senderId,
      data.content,
    );

    // Get conversation to find recipient
    const conversations = await this.messagesService.getConversations(senderId);
    const conv = conversations.find((c) => c.id === data.conversationId);
    if (conv) {
      const recipientId = this.messagesService.recipientOf(conv, senderId);
      // Emit to recipient
      this.server.to(`user:${recipientId}`).emit('new_message', msg);
    }

    // Confirm to sender
    client.emit('message_sent', msg);
  }

  @SubscribeMessage('typing')
  async handleTyping(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string; recipientId: string },
  ) {
    this.server.to(`user:${data.recipientId}`).emit('typing', {
      conversationId: data.conversationId,
      userId: client.data.userId,
    });
  }
}
