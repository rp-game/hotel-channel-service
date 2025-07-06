import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { CasbinModule } from '../casbin/casbin.module';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { TenantsController } from './tenants.controller';
import { TenantsService } from './tenants.service';
import { NATS_SERVICE } from '../config/services';

@Module({
  imports: [
    ConfigModule,
    ClientsModule.registerAsync([
      {
        name: NATS_SERVICE,
        imports: [ConfigModule],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.NATS,
          options: {
            servers: [configService.get<string>('NATS_URL', 'nats://nats:4222')],
          },
        }),
        inject: [ConfigService],
      },
    ]),
    CasbinModule.register(),
  ],
  controllers: [UsersController, TenantsController],
  providers: [UsersService, TenantsService],
  exports: [UsersService, TenantsService],
})
export class UsersModule {}
