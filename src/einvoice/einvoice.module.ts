import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { EInvoiceController } from './einvoice.controller';
import { EInvoiceService } from './einvoice.service';

@Module({
  imports: [
    ConfigModule,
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
  controllers: [EInvoiceController],
  providers: [EInvoiceService],
  exports: [EInvoiceService],
})
export class EInvoiceModule {}
