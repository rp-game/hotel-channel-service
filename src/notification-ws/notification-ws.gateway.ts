import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({
  namespace: '/notifications',
  cors: {
    origin: '*',
    credentials: true,
  },
})
export class NotificationWsGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(NotificationWsGateway.name);

  constructor(private readonly jwtService: JwtService) {}

  afterInit() {
    this.logger.log('Notification WebSocket Gateway initialized on /notifications');
  }

  async handleConnection(client: Socket) {
    try {
      const token =
        client.handshake.auth?.token ||
        client.handshake.headers?.authorization?.replace('Bearer ', '');

      if (!token) {
        this.logger.warn(`WS connection rejected: no token from ${client.id}`);
        client.emit('auth:error', { message: 'Authentication required' });
        client.disconnect();
        return;
      }

      const payload = this.jwtService.verify(token);

      // Store user info on socket for room management
      (client as any).user = {
        userId: payload.sub || payload.userId,
        tenantId: payload.tenantId,
        hotelId: payload.hotelId,
        role: payload.role,
      };

      // Join rooms based on user context
      const userId = payload.sub || payload.userId;
      const tenantId = payload.tenantId;
      const hotelId = payload.hotelId;

      if (userId) {
        client.join(`staff:${userId}`);
      }
      if (hotelId) {
        client.join(`hotel:${hotelId}`);
      }
      if (tenantId) {
        client.join(`tenant:${tenantId}`);
      }

      this.logger.log(
        `WS connected: ${client.id} (user: ${userId}, tenant: ${tenantId}, hotel: ${hotelId})`,
      );
    } catch (error) {
      this.logger.warn(`WS connection rejected: invalid token from ${client.id}: ${error.message}`);
      client.emit('auth:error', { message: 'Invalid or expired token' });
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    const user = (client as any).user;
    this.logger.log(
      `WS disconnected: ${client.id} (user: ${user?.userId || 'unknown'})`,
    );
  }

  @SubscribeMessage('auth:refresh')
  handleAuthRefresh(client: Socket, payload: { token: string }) {
    try {
      const decoded = this.jwtService.verify(payload.token);
      (client as any).user = {
        userId: decoded.sub || decoded.userId,
        tenantId: decoded.tenantId,
        hotelId: decoded.hotelId,
        role: decoded.role,
      };
      client.emit('auth:refreshed', { success: true });
      this.logger.debug(`WS token refreshed for ${client.id}`);
    } catch (error) {
      client.emit('auth:expired', { message: 'Token refresh failed' });
      // Grace period — disconnect after 10s
      setTimeout(() => {
        if (client.connected) {
          client.disconnect();
        }
      }, 10000);
    }
  }

  // ============= PUBLIC API FOR NATS LISTENER =============

  broadcastToStaff(staffId: string, event: any): void {
    this.server.to(`staff:${staffId}`).emit('notification', event);
  }

  broadcastToHotel(hotelId: string, event: any): void {
    this.server.to(`hotel:${hotelId}`).emit('notification', event);
  }

  broadcastToTenant(tenantId: string, event: any): void {
    this.server.to(`tenant:${tenantId}`).emit('notification', event);
  }
}
