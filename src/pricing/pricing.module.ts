import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { CasbinModule } from '../casbin/casbin.module';
import { PricingController } from './pricing.controller';
import { PricingService } from './pricing.service';

@Module({
  imports: [HttpModule, CasbinModule.register()],
  controllers: [PricingController],
  providers: [PricingService],
})
export class PricingModule {}
