import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { NotificationWsGateway } from './notification-ws.gateway';
import { NotificationWsListener } from './notification-ws.listener';

@Module({
  imports: [AuthModule],
  providers: [NotificationWsGateway, NotificationWsListener],
  exports: [NotificationWsGateway],
})
export class NotificationWsModule {}
