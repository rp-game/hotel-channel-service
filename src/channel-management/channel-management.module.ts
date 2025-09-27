import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ChannelManagementController } from './channel-management.controller';
import { ChannelManagementService } from './channel-management.service';

@Module({
  imports: [ConfigModule],
  controllers: [ChannelManagementController],
  providers: [ChannelManagementService],
  exports: [ChannelManagementService],
})
export class ChannelManagementModule {}