import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { PaymentController, GatewaysController } from './payment.controller';
import { CashierShiftController } from './cashier-shift.controller';
import { PaymentService } from './payment.service';
import { TenantsModule } from '../tenants/tenants.module';

@Module({
  imports: [
    HttpModule,
    ConfigModule,
    TenantsModule,
    ClientsModule.register([
      {
        name: 'PAYMENT_SERVICE',
        transport: Transport.NATS,
        options: {
          servers: [process.env.NATS_URL || 'nats://localhost:4222'],
        },
      },
    ]),
  ],
  controllers: [PaymentController, GatewaysController, CashierShiftController],
  providers: [PaymentService],
  exports: [PaymentService],
})
export class PaymentModule {}
