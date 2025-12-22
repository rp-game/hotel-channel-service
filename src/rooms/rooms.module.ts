import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { RoomsController } from './rooms.controller';
import { RoomsService } from './rooms.service';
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
        name: NATS_SERVICE,
        transport: Transport.NATS,
        options: {
          servers: [process.env.NATS_URL || 'nats://localhost:4222'],
        },
      },
    ]),
  ],
  controllers: [RoomsController],
  providers: [RoomsService],
})
export class RoomsModule {}