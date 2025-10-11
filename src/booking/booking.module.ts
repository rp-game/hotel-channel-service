import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { BookingController } from './booking.controller';
import { ConflictsController } from './conflicts.controller';
import { BookingService } from './booking.service';
import { NATS_SERVICE } from '../config/services';
import { PricingModule } from '../pricing/pricing.module';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: NATS_SERVICE,
        imports: [ConfigModule],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.NATS,
          options: {
            servers: [configService.get<string>('NATS_URL', 'nats://localhost:4222')],
            queue: 'booking_queue',
          },
        }),
        inject: [ConfigService],
      },
    ]),
    PricingModule, // Add PricingModule to access PricingService
  ],
  controllers: [ConflictsController, BookingController],
  providers: [BookingService],
  exports: [BookingService],
})
export class BookingModule {}