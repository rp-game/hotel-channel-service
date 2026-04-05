import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { GuestServicesController } from './guest-services.controller';
import { GuestServicesService } from './guest-services.service';
import { AuthModule } from '../auth/auth.module';
import { BOOKING_SERVICE, CRM_SERVICE, SERVICES } from '../config/services';

@Module({
  imports: [
    AuthModule,
ClientsModule.register([
      {
        name: BOOKING_SERVICE,
        transport: Transport.NATS,
        options: {
          servers: [process.env.NATS_URL || 'nats://nats:4222'],
        },
      },
      {
        name: CRM_SERVICE,
        transport: Transport.NATS,
        options: {
          servers: [process.env.NATS_URL || 'nats://nats:4222'],
        },
      },
      {
        name: SERVICES.USER.NAME,
        transport: Transport.NATS,
        options: {
          servers: [process.env.NATS_URL || 'nats://nats:4222'],
        },
      },
      {
        name: SERVICES.HOUSEKEEPING.NAME,
        transport: Transport.NATS,
        options: {
          servers: [process.env.NATS_URL || 'nats://nats:4222'],
        },
      },
    ]),
  ],
  controllers: [GuestServicesController],
  providers: [GuestServicesService],
  exports: [GuestServicesService],
})
export class GuestServicesModule {}