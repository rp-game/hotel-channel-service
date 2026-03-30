import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { CasbinModule } from '../casbin/casbin.module';
import { CmsModule } from '../cms/cms.module';
import { NATS_SERVICE } from '../config/services';
import { OnboardingController } from './onboarding.controller';
import { OnboardingService } from './onboarding.service';
import { OnboardingValidatorService } from './onboarding-validator.service';
import { OnboardingMapperService } from './onboarding-mapper.service';
import { TenantStep } from './steps/tenant.step';
import { HotelStep } from './steps/hotel.step';
import { RoomTypeStep } from './steps/room-type.step';
import { PricingStep } from './steps/pricing.step';
import { HousekeepingStep } from './steps/housekeeping.step';
import { LoyaltyStep } from './steps/loyalty.step';
import { StaffStep } from './steps/staff.step';
import { CmsStep } from './steps/cms.step';
import { SegmentationStep } from './steps/segmentation.step';
import { EInvoiceStep } from './steps/einvoice.step';
import { PaymentMethodStep } from './steps/payment-method.step';
import { CorporateAccountStep } from './steps/corporate-account.step';
import { WarehouseStep } from './steps/warehouse.step';
import { StockItemStep } from './steps/stock-item.step';
import { PromotionStep } from './steps/promotion.step';
import { GuestServiceStep } from './steps/guest-service.step';
import { NotificationTemplateStep } from './steps/notification-template.step';
import { ExportController } from './export/export.controller';
import { ExportService } from './export/export.service';
import { ExportDataCollectorService } from './export/export-data-collector.service';
import { ExportReverseMapperService } from './export/export-reverse-mapper.service';

@Module({
  imports: [
    CasbinModule.register(),
    CmsModule,
    ClientsModule.registerAsync([
      {
        name: NATS_SERVICE,
        imports: [ConfigModule],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.NATS,
          options: {
            servers: [
              configService.get<string>('NATS_URL', 'nats://localhost:4222'),
            ],
            queue: 'onboarding_queue',
          },
        }),
        inject: [ConfigService],
      },
    ]),
  ],
  controllers: [OnboardingController, ExportController],
  providers: [
    OnboardingService,
    OnboardingValidatorService,
    OnboardingMapperService,
    TenantStep,
    HotelStep,
    RoomTypeStep,
    PricingStep,
    HousekeepingStep,
    LoyaltyStep,
    StaffStep,
    CmsStep,
    SegmentationStep,
    EInvoiceStep,
    PaymentMethodStep,
    CorporateAccountStep,
    WarehouseStep,
    StockItemStep,
    PromotionStep,
    GuestServiceStep,
    NotificationTemplateStep,
    ExportService,
    ExportDataCollectorService,
    ExportReverseMapperService,
  ],
})
export class OnboardingModule {}
