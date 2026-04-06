import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { CasbinModule } from '../casbin/casbin.module';
import { PricingController } from './pricing.controller';
import { RatePlansController } from './rate-plans.controller';
import { SeasonalAdjustmentsController } from './seasonal-adjustments.controller';
import { DateSpecificRatesController } from './date-specific-rates.controller';
import { ExtraPersonChargesController } from './extra-person-charges.controller';
import { MealPlanRatesController } from './meal-plan-rates.controller';
import { LosDiscountsController } from './los-discounts.controller';
import { ChannelPricingController } from './channel-pricing.controller';
import { VouchersController } from './vouchers.controller';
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
      {
        name: 'BOOKING_SERVICE',
        transport: Transport.NATS,
        options: {
          servers: [process.env.NATS_URL || 'nats://nats:4222'],
        },
      },
      {
        name: 'INVENTORY_SERVICE',
        transport: Transport.NATS,
        options: {
          servers: [process.env.NATS_URL || 'nats://nats:4222'],
        },
      },
    ]),
    CasbinModule.register()
  ],
  controllers: [
    PricingController,
    RatePlansController,
    SeasonalAdjustmentsController,
    DateSpecificRatesController,
    ExtraPersonChargesController,
    MealPlanRatesController,
    LosDiscountsController,
    ChannelPricingController,
    VouchersController,
  ],
  providers: [PricingService],
  exports: [PricingService], // Export PricingService for use in other modules
})
export class PricingModule {}
