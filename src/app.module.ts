import { Module, NestModule, MiddlewareConsumer, RequestMethod } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { HousekeepingModule } from './housekeeping/housekeeping.module';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { RolesGuard } from './auth/guards/roles.guard';
import { JwtExtractionMiddleware } from './auth/middleware/jwt-extraction.middleware';
import { CasbinModule } from './casbin/casbin.module';
import { CasbinAuthorizationGuard } from './casbin/guards/casbin-authorization.guard';
import { TenantFilterMiddleware } from './casbin/middleware/tenant-filter.middleware';
import { InventoryModule } from './inventory/inventory.module';
import { CrmModule } from './crm/crm.module';
import { PricingModule } from './pricing/pricing.module';
import { HttpModule } from '@nestjs/axios';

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
    CasbinModule.register(),
    InventoryModule,
    HousekeepingModule,
    CrmModule,
    PricingModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    // Áp dụng JwtAuthGuard toàn cục
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    // Áp dụng RolesGuard toàn cục
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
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
    consumer
      .apply(JwtExtractionMiddleware)
      .forRoutes({ path: '*', method: RequestMethod.ALL });
      
    // Áp dụng TenantFilterMiddleware cho tất cả các routes
    consumer
      .apply(TenantFilterMiddleware)
      .forRoutes({ path: '*', method: RequestMethod.ALL });
  }
}
