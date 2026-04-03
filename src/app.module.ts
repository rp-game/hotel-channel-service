import { Module, NestModule, MiddlewareConsumer, RequestMethod } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { TenantsModule } from './tenants/tenants.module';
import { HousekeepingModule } from './housekeeping/housekeeping.module';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { JwtExtractionMiddleware } from './auth/middleware/jwt-extraction.middleware';
import { CasbinModule } from './casbin/casbin.module';
import { CasbinAuthorizationGuard } from './casbin/guards/casbin-authorization.guard';
import { TenantFilterMiddleware } from './casbin/middleware/tenant-filter.middleware';
import { InventoryModule } from './inventory/inventory.module';
import { BookingModule } from './booking/booking.module';
import { CrmModule } from './crm/crm.module';
import { PricingModule } from './pricing/pricing.module';
import { FinancialModule } from './financial/financial.module';
import { PaymentModule } from './payment/payment.module';
import { ReportModule } from './report/report.module';
import { RoomsModule } from './rooms/rooms.module';
import { TimelineModule } from './timeline/timeline.module';
import { PlatformModule } from './platform/platform.module';
import { BillingModule } from './billing/billing.module';
import { GuestServicesModule } from './guest-services/guest-services.module';
import { StaffMobileModule } from './staff-mobile/staff-mobile.module';
import { RoomMoveModule } from './room-move/room-move.module';
import { GroupBookingModule } from './group-booking/group-booking.module';
import { WebhooksController } from './webhooks/webhooks.controller';
import { HttpModule } from '@nestjs/axios';
import { WelcomePackageModule } from './welcome-package/welcome-package.module';
import { ChannelManagementModule } from './channel-management/channel-management.module';
import { CmsModule } from './cms/cms.module';
import { NotificationWsModule } from './notification-ws/notification-ws.module';
import { NotificationConfigModule } from './notification-config/notification-config.module';
import { OnboardingModule } from './onboarding/onboarding.module';
import { EInvoiceModule } from './einvoice/einvoice.module';
import { StockModule } from './stock/stock.module';
import { TravelAgentModule } from './travel-agent/travel-agent.module';
import { SalesModule } from './sales/sales.module';
import { ReferCodeModule } from './refer-code/refer-code.module';
import { AuditModule } from './audit/audit.module';
import { NotificationsModule } from './notifications/notifications.module';
@Module({
  imports: [
    // Configuration
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    HttpModule,

    // Feature Modules
    AuthModule,
    UsersModule,
    TenantsModule,
    CasbinModule.register(),
    InventoryModule,
    BookingModule,
    HousekeepingModule,
    CrmModule,
    PricingModule,
    FinancialModule,
    PaymentModule,
    ReportModule,
    RoomsModule,
    TimelineModule,
    PlatformModule,
    BillingModule,
    GuestServicesModule,
    StaffMobileModule,
    RoomMoveModule,
    GroupBookingModule,
    WelcomePackageModule,
    ChannelManagementModule,
    CmsModule,
    NotificationWsModule,
    NotificationConfigModule,
    NotificationsModule,
    OnboardingModule,
    EInvoiceModule,
    StockModule,
    TravelAgentModule,
    SalesModule,
    ReferCodeModule,
    AuditModule,
  ],
  controllers: [AppController, WebhooksController],
  providers: [
    AppService,
    // Áp dụng JwtAuthGuard toàn cục
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    // Áp dụng CasbinAuthorizationGuard toàn cục
    {
      provide: APP_GUARD,
      useClass: CasbinAuthorizationGuard,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // Áp dụng JwtExtractionMiddleware cho tất cả các routes
    // TEMPORARY DISABLE - Causing JWT verification conflicts
    // consumer
    //   .apply(JwtExtractionMiddleware)
    //   .forRoutes({ path: '*', method: RequestMethod.ALL });
      
    // Áp dụng TenantFilterMiddleware cho tất cả các routes
    consumer
      .apply(TenantFilterMiddleware)
      .forRoutes({ path: '*', method: RequestMethod.ALL });
  }
}
