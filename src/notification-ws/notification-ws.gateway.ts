import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
} from '@nestjs/websockets';
import { Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Server, Socket } from 'socket.io';
import { connect, NatsConnection, Subscription, JSONCodec } from 'nats';

interface WsBroadcastPayload {
  staffId?: string;
  hotelId: string;
  tenantId: string;
  event: {
    notificationId: string;
    type: string;
    title: string;
    body: string;
    priority: string;
    data?: Record<string, any>;
    timestamp: string;
  };
}

@WebSocketGateway({
  namespace: '/notifications',
  cors: {
    origin: '*',
    credentials: true,
  },
})
export class NotificationWsGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect, OnModuleInit, OnModuleDestroy
{
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(NotificationWsGateway.name);
  private nc: NatsConnection | null = null;
  private sub: Subscription | null = null;
  private readonly jc = JSONCodec<WsBroadcastPayload>();

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  afterInit() {
    this.logger.log('Notification WebSocket Gateway initialized on /notifications');
  }

  async onModuleInit() {
    const natsUrl = this.configService.get<string>('NATS_URL') || 'nats://nats:4222';
    try {
      // Connect WITHOUT queue group — all instances receive fanout
      this.nc = await connect({ servers: natsUrl });
      this.logger.log(`NATS raw connection established: ${natsUrl}`);

      // Subscribe without queue group = fanout to all api-gateway instances
      this.sub = this.nc.subscribe('notification.ws_broadcast');
      this.logger.log('Subscribed to notification.ws_broadcast (fanout, no queue group)');

      // Process messages in background
      (async () => {
        for await (const msg of this.sub!) {
          try {
            const raw = this.jc.decode(msg.data) as any;
            // NestJS ClientProxy wraps messages as { pattern, data } — unwrap
            const payload = raw?.data ?? raw;
            this.handleWsBroadcast(payload);
          } catch (err) {
            this.logger.warn(`Failed to decode notification.ws_broadcast: ${(err as Error).message}`);
          }
        }
      })();
    } catch (err) {
      this.logger.error(`Failed to connect to NATS: ${(err as Error).message}`);
    }
  }

  async onModuleDestroy() {
    this.sub?.unsubscribe();
    await this.nc?.drain();
  }

  private handleWsBroadcast(payload: WsBroadcastPayload) {
    this.logger.log(
      `notification.ws_broadcast: staff=${payload.staffId || 'all'}, hotel=${payload.hotelId}, type=${payload.event?.type}`,
    );

    if (payload.staffId) {
      this.broadcastToStaff(payload.staffId, payload.event);
    } else {
      this.broadcastToHotel(payload.hotelId, payload.event);
      if (payload.tenantId) {
        this.broadcastToTenant(payload.tenantId, payload.event);
      }
    }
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
      setTimeout(() => {
        if (client.connected) {
          client.disconnect();
        }
      }, 10000);
    }
  }

  // ============= PUBLIC API =============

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
