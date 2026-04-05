import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { AuthModule } from '../auth/auth.module';
import { SalesController } from './sales.controller';
import { SalesActivitiesController } from './sales-activities.controller';
import { SalesTargetsController } from './sales-targets.controller';
import { SalesDashboardController } from './sales-dashboard.controller';
import { SalesARController, SalesAROverviewController } from './sales-ar.controller';
import { SalesLeadsController } from './sales-leads.controller';
import { SalesCommissionController } from './sales-commission.controller';
import { SalesAllotmentController } from './sales-allotment.controller';
import { SalesReportsController } from './sales-reports.controller';
import { SalesService } from './sales.service';
import { S3UploadService } from './s3-upload.service';

@Module({
  imports: [
    AuthModule,
    ConfigModule,
    ClientsModule.register([
      {
        name: 'BOOKING_SERVICE',
        transport: Transport.NATS,
        options: {
          servers: [process.env.NATS_URL || 'nats://nats:4222'],
        },
      },
    ]),
  ],
  controllers: [
    SalesController,
    SalesActivitiesController,
    SalesTargetsController,
    SalesDashboardController,
    SalesARController,
    SalesAROverviewController,
    SalesLeadsController,
    SalesCommissionController,
    SalesAllotmentController,
    SalesReportsController,
  ],
  providers: [SalesService, S3UploadService],
  exports: [SalesService],
})
export class SalesModule {}
