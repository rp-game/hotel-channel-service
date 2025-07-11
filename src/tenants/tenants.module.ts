import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { TenantsController } from './tenants.controller';
import { TenantsService } from './tenants.service';
import { HotelsController } from './hotels.controller';
import { HotelsService } from './hotels.service';
import { HotelChainsController } from './hotel-chains.controller';
import { HotelChainsService } from './hotel-chains.service';

@Module({
  imports: [
    ClientsModule.register([
      {
        name: 'USER_SERVICE',
        transport: Transport.NATS,
        options: {
          servers: [process.env.NATS_URL || 'nats://localhost:4222'],
        },
      },
      {
        name: 'INVENTORY_SERVICE',
        transport: Transport.NATS,
        options: {
          servers: [process.env.NATS_URL || 'nats://localhost:4222'],
        },
      },
      {
        name: 'CRM_SERVICE',
        transport: Transport.NATS,
        options: {
          servers: [process.env.NATS_URL || 'nats://localhost:4222'],
        },
      },
    ]),
  ],
  controllers: [
    TenantsController,
    HotelsController,
    HotelChainsController,
  ],
  providers: [
    TenantsService,
    HotelsService,
    HotelChainsService,
  ],
  exports: [
    TenantsService,
    HotelsService,
    HotelChainsService,
  ],
})
export class TenantsModule {}