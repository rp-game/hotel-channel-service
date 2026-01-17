import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { CasbinModule } from '../casbin/casbin.module';
import { CrmController, CrmGuestController } from './crm.controller';
import { PointsExpirationController } from './points-expiration.controller';
import { HotelsAnalyticsController } from './hotels-analytics.controller';
import { NATS_SERVICE } from '../config/services';

@Module({
  imports: [
    CasbinModule.register(),
    ClientsModule.registerAsync([
      {
        name: NATS_SERVICE, // Assuming CRM service is part of the general NATS_SERVICE pool
        imports: [ConfigModule],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.NATS,
          options: {
            servers: [configService.get<string>('NATS_URL', 'nats://localhost:4222')],
            queue: 'crm_queue', // Optional: specific queue for CRM service consumers
          },
        }),
        inject: [ConfigService],
      },
    ]),
  ],
  controllers: [CrmController, CrmGuestController, PointsExpirationController, HotelsAnalyticsController],
  providers: [], // No new providers needed here, controller uses injected client
})
export class CrmModule {}
