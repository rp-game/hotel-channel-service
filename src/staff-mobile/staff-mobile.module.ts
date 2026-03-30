import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { StaffMobileController } from './staff-mobile.controller';
import { StaffMobileService } from './staff-mobile.service';
import { HousekeepingServiceClient } from './clients/housekeeping-service.client';
import { BookingServiceClient } from './clients/booking-service.client';
import { UserServiceClient } from './clients/user-service.client';
import { NotificationServiceClient } from './clients/notification-service.client';
import { StockServiceClient } from './clients/stock-service.client';

@Module({
  imports: [
    HttpModule,
    ClientsModule.registerAsync([
      {
        name: 'HOUSEKEEPING_SERVICE',
        imports: [ConfigModule],
        useFactory: async (configService: ConfigService) => ({
          transport: Transport.NATS,
          options: {
            servers: [configService.get<string>('NATS_URL') || 'nats://localhost:4222'],
          },
        }),
        inject: [ConfigService],
      },
      {
        name: 'BOOKING_SERVICE',
        imports: [ConfigModule],
        useFactory: async (configService: ConfigService) => ({
          transport: Transport.NATS,
          options: {
            servers: [configService.get<string>('NATS_URL') || 'nats://localhost:4222'],
          },
        }),
        inject: [ConfigService],
      },
      {
        name: 'USER_SERVICE',
        imports: [ConfigModule],
        useFactory: async (configService: ConfigService) => ({
          transport: Transport.NATS,
          options: {
            servers: [configService.get<string>('NATS_URL') || 'nats://localhost:4222'],
          },
        }),
        inject: [ConfigService],
      },
      {
        name: 'NOTIFICATION_SERVICE',
        imports: [ConfigModule],
        useFactory: async (configService: ConfigService) => ({
          transport: Transport.NATS,
          options: {
            servers: [configService.get<string>('NATS_URL') || 'nats://localhost:4222'],
          },
        }),
        inject: [ConfigService],
      },
      {
        name: 'STOCK_SERVICE',
        imports: [ConfigModule],
        useFactory: async (configService: ConfigService) => ({
          transport: Transport.NATS,
          options: {
            servers: [configService.get<string>('NATS_URL') || 'nats://localhost:4222'],
          },
        }),
        inject: [ConfigService],
      },
    ]),
  ],
  controllers: [StaffMobileController],
  providers: [
    StaffMobileService,
    HousekeepingServiceClient,
    BookingServiceClient,
    UserServiceClient,
    NotificationServiceClient,
    StockServiceClient,
  ],
  exports: [StaffMobileService],
})
export class StaffMobileModule {}