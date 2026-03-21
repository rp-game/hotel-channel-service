import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { AuthModule } from '../auth/auth.module';
import { ReferCodeController } from './refer-code.controller';
import { ReferCodeService } from './refer-code.service';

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
  controllers: [ReferCodeController],
  providers: [ReferCodeService],
  exports: [ReferCodeService],
})
export class ReferCodeModule {}
