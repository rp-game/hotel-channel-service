import { Controller, Logger } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { NotificationWsGateway } from './notification-ws.gateway';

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

@Controller()
export class NotificationWsListener {
  private readonly logger = new Logger(NotificationWsListener.name);

  constructor(private readonly wsGateway: NotificationWsGateway) {}

  @EventPattern('notification.ws_broadcast')
  handleWsBroadcast(@Payload() payload: WsBroadcastPayload) {
    this.logger.log(
      `NATS ws_broadcast: staff=${payload.staffId || 'all'}, hotel=${payload.hotelId}, type=${payload.event.type}`,
    );

    if (payload.staffId) {
      // Personal notification
      this.wsGateway.broadcastToStaff(payload.staffId, payload.event);
    } else {
      // Hotel-wide broadcast
      this.wsGateway.broadcastToHotel(payload.hotelId, payload.event);
    }
  }
}
