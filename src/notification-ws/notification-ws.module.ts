import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { NotificationWsGateway } from './notification-ws.gateway';

@Module({
  imports: [AuthModule],
  providers: [NotificationWsGateway],
  exports: [NotificationWsGateway],
})
export class NotificationWsModule {}
