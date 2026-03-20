import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { AuthModule } from '../auth/auth.module';
import { TravelAgentController } from './travel-agent.controller';
import { TravelAgentService } from './travel-agent.service';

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
  controllers: [TravelAgentController],
  providers: [TravelAgentService],
  exports: [TravelAgentService],
})
export class TravelAgentModule {}
