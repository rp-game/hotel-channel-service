import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { AuthModule } from '../auth/auth.module';
import { GroupBookingController } from './group-booking.controller';
import { GroupBookingService } from './group-booking.service';

@Module({
  imports: [
    AuthModule,
    ConfigModule,
    ClientsModule.register([
      {
        name: 'BOOKING_SERVICE',
        transport: Transport.NATS,
        options: {
          servers: [process.env.NATS_URL || 'nats://nats:4222'],
        },
      },
    ]),
  ],
  controllers: [GroupBookingController],
  providers: [GroupBookingService],
  exports: [GroupBookingService],
})
export class GroupBookingModule {}
