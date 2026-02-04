import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { CasbinModule } from '../casbin/casbin.module';
import { CmsController } from './cms.controller';
import { CmsService } from './cms.service';
import { HotelCacheService } from './hotel-cache.service';
import { CmsProtobufService } from './cms-protobuf.service';
import { CMS_SERVICE, USER_SERVICE, NATS_CLIENT } from './cms.constants';

@Module({
  imports: [
    CasbinModule.register(),
    ClientsModule.registerAsync([
      {
        name: CMS_SERVICE,
        imports: [ConfigModule],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.NATS,
          options: {
            servers: [configService.get<string>('NATS_URL', 'nats://localhost:4222')],
            queue: 'cms-queue',
            maxReconnectAttempts: 10,
            reconnectTimeWait: 1000,
          },
        }),
        inject: [ConfigService],
      },
      {
        name: USER_SERVICE,
        imports: [ConfigModule],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.NATS,
          options: {
            servers: [configService.get<string>('NATS_URL', 'nats://localhost:4222')],
            queue: 'user-queue',
            maxReconnectAttempts: 10,
            reconnectTimeWait: 1000,
          },
        }),
        inject: [ConfigService],
      },
      {
        name: NATS_CLIENT,
        imports: [ConfigModule],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.NATS,
          options: {
            servers: [configService.get<string>('NATS_URL', 'nats://localhost:4222')],
            maxReconnectAttempts: 10,
            reconnectTimeWait: 1000,
          },
        }),
        inject: [ConfigService],
      },
    ]),
  ],
  controllers: [CmsController],
  providers: [CmsService, HotelCacheService, CmsProtobufService],
  exports: [CmsService, HotelCacheService, CmsProtobufService],
})
export class CmsModule {}
