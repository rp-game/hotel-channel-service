import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { RoomsController } from './rooms.controller';
import { RoomsConflictsController } from './rooms-conflicts.controller';
import { RoomsService } from './rooms.service';
import { BookingService } from '../booking/booking.service';
import { SERVICES, NATS_SERVICE } from '../config/services';

@Module({
  imports: [
    ClientsModule.register([
      {
        name: SERVICES.INVENTORY.NAME,
        transport: Transport.NATS,
        options: {
          servers: [process.env.NATS_URL || 'nats://localhost:4222'],
        },
      },
      {
        name: SERVICES.BOOKING.NAME,
        transport: Transport.NATS,
        options: {
          servers: [process.env.NATS_URL || 'nats://localhost:4222'],
        },
      },
      {
        name: NATS_SERVICE,
        transport: Transport.NATS,
        options: {
          servers: [process.env.NATS_URL || 'nats://localhost:4222'],
        },
      },
    ]),
  ],
  controllers: [RoomsController, RoomsConflictsController],
  providers: [RoomsService, BookingService],
})
export class RoomsModule {}