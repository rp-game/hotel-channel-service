import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { HttpModule } from '@nestjs/axios';
import { PlatformOnboardingController } from './platform-onboarding.controller';
import { PlatformOnboardingService } from './platform-onboarding.service';
import { PlatformBillingController } from './platform-billing.controller';
import { PlatformBillingService } from './platform-billing.service';
import { PlatformSubscriptionsController } from './platform-subscriptions.controller';
import { PlatformSubscriptionsService } from './platform-subscriptions.service';
import { PlatformMonitoringController } from './platform-monitoring.controller';
import { PlatformMonitoringService } from './platform-monitoring.service';
import { PlatformAnalyticsController } from './platform-analytics.controller';
import { PlatformAnalyticsService } from './platform-analytics.service';
import { PlatformLoggingController } from './platform-logging.controller';
import { PlatformLoggingService } from './platform-logging.service';
import { PlatformDashboardController } from './platform-dashboard.controller';
import { PlatformDashboardService } from './platform-dashboard.service';
import { PlatformAdminDbController } from './platform-admin-db.controller';
import { PlatformAdminDbService } from './platform-admin-db.service';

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
      {
        name: 'USER_SERVICE',
        transport: Transport.NATS,
        options: {
          servers: [process.env.NATS_URL || 'nats://localhost:4222'],
        },
      },
      {
        name: 'FINANCIAL_SERVICE',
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
    PlatformSubscriptionsController,
    PlatformMonitoringController,
    PlatformAnalyticsController,
    PlatformLoggingController,
    PlatformDashboardController,
    PlatformAdminDbController
  ],
  providers: [
    PlatformOnboardingService,
    PlatformBillingService,
    PlatformSubscriptionsService,
    PlatformMonitoringService,
    PlatformAnalyticsService,
    PlatformLoggingService,
    PlatformDashboardService,
    PlatformAdminDbService
  ],
  exports: [
    PlatformOnboardingService,
    PlatformBillingService,
    PlatformSubscriptionsService,
    PlatformMonitoringService,
    PlatformAnalyticsService,
    PlatformLoggingService,
    PlatformDashboardService,
    PlatformAdminDbService
  ],
})
export class PlatformModule {}