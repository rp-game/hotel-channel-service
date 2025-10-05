import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { CasbinModule } from '../casbin/casbin.module';
import { PricingController } from './pricing.controller';
import { RatePlansController } from './rate-plans.controller';
import { SeasonalAdjustmentsController } from './seasonal-adjustments.controller';
import { PricingService } from './pricing.service';

@Module({
  imports: [
    ClientsModule.register([
      {
        name: 'PRICING_SERVICE',
        transport: Transport.NATS,
        options: {
          servers: [process.env.NATS_URL || 'nats://nats:4222'],
        },
      },
    ]),
    CasbinModule.register()
  ],
  controllers: [PricingController, RatePlansController, SeasonalAdjustmentsController],
  providers: [PricingService],
  exports: [PricingService], // Export PricingService for use in other modules
})
export class PricingModule {}
