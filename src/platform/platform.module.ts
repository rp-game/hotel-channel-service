import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { HttpModule } from '@nestjs/axios';
import { PlatformOnboardingController } from './platform-onboarding.controller';
import { PlatformOnboardingService } from './platform-onboarding.service';
import { PlatformBillingController } from './platform-billing.controller';
import { PlatformBillingService } from './platform-billing.service';
import { PlatformSubscriptionsController } from './platform-subscriptions.controller';
import { PlatformSubscriptionsService } from './platform-subscriptions.service';

@Module({
  imports: [
    HttpModule,
    ClientsModule.register([
      {
        name: 'NATS_CLIENT',
        transport: Transport.NATS,
        options: {
          servers: [process.env.NATS_URL || 'nats://localhost:4222'],
        },
      },
    ]),
  ],
  controllers: [
    PlatformOnboardingController, 
    PlatformBillingController, 
    PlatformSubscriptionsController
  ],
  providers: [
    PlatformOnboardingService, 
    PlatformBillingService, 
    PlatformSubscriptionsService
  ],
  exports: [
    PlatformOnboardingService, 
    PlatformBillingService, 
    PlatformSubscriptionsService
  ],
})
export class PlatformModule {}