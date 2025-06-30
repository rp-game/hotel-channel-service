import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule } from '@nestjs/config';
import { CasbinModule } from '../casbin/casbin.module';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { TenantsController } from './tenants.controller';
import { TenantsService } from './tenants.service';

@Module({
  imports: [
    HttpModule,
    ConfigModule,
    CasbinModule.register(),
  ],
  controllers: [UsersController, TenantsController],
  providers: [UsersService, TenantsService],
  exports: [UsersService, TenantsService],
})
export class UsersModule {}
