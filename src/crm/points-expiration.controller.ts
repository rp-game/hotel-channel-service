import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
  ParseUUIDPipe,
  ParseIntPipe,
  Request,
  BadRequestException,
  HttpStatus
} from '@nestjs/common';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery, ApiBody, ApiBearerAuth, ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsUUID, IsOptional, IsNumber, IsBoolean, IsEnum, IsArray, IsDateString } from 'class-validator';
import { ClientProxy } from '@nestjs/microservices';
import { Inject } from '@nestjs/common';
import { firstValueFrom } from 'rxjs';
import { NATS_SERVICE } from '../config/services';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Permissions } from '../casbin/decorators/permissions.decorator';
import {
  GetPointsExpirationStatsNatsRequest,
  GetPointsExpirationStatsNatsResponse,
  GetExpirationScheduleNatsRequest,
  GetExpirationScheduleNatsResponse,
  GetMemberSegmentStatsNatsRequest,
  GetMemberSegmentStatsNatsResponse,
  GetRetentionOpportunitiesNatsRequest,
  GetRetentionOpportunitiesNatsResponse,
  GetNotificationEffectivenessNatsRequest,
  GetNotificationEffectivenessNatsResponse,
  GetExpirationRulesNatsRequest,
  GetExpirationRulesNatsResponse,
  CreateExpirationRuleNatsRequest,
  CreateExpirationRuleNatsResponse,
  GetExpirationSettingsNatsRequest,
  GetExpirationSettingsNatsResponse,
  UpdateExpirationSettingsNatsRequest,
  UpdateExpirationSettingsNatsResponse,
  ProcessExpirationsNatsRequest,
  ProcessExpirationsNatsResponse,
  GetBatchHistoryNatsRequest,
  GetBatchHistoryNatsResponse,
  ExtendPointsExpirationNatsRequest,
  ExtendPointsExpirationNatsResponse,
  SendBatchNotificationsNatsRequest,
  SendBatchNotificationsNatsResponse,
  GetMemberExpiringPointsNatsRequest,
  GetMemberExpiringPointsNatsResponse,
  SendNotificationNatsRequest,
  SendNotificationNatsResponse,
  GetNotificationHistoryNatsRequest,
  GetNotificationHistoryNatsResponse,
  DailyProcessingJobNatsRequest,
  DailyProcessingJobNatsResponse,
  NotificationRemindersJobNatsRequest,
  NotificationRemindersJobNatsResponse,
} from '@hotel/contracts/loyalty/nats';
import { ExpirationScheduleItemDto } from './dto/crm-response.dto';

// DTOs
class GetExpirationStatsQueryDto {
  @IsUUID()
  tenantId: string;
}

class GetExpirationScheduleQueryDto {
  @IsUUID()
  tenantId: string;

  @IsOptional()
  @IsArray()
  periodDays?: number[];
}

class CreateExpirationRuleDto {
  @IsString()
  rule_name: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsNumber()
  expiration_days: number;

  @IsEnum(['ALL', 'TRANSACTION_TYPE', 'TIER', 'CAMPAIGN'])
  application_type: 'ALL' | 'TRANSACTION_TYPE' | 'TIER' | 'CAMPAIGN';

  @IsString()
  @IsOptional()
  applies_to_transaction_type?: string;

  @IsString()
  @IsOptional()
  applies_to_tier?: string;

  @IsUUID()
  @IsOptional()
  applies_to_campaign_id?: string;

  @IsBoolean()
  @IsOptional()
  allow_extension?: boolean;

  @IsNumber()
  @IsOptional()
  max_extensions?: number;

  @IsNumber()
  @IsOptional()
  extension_days?: number;

  @IsOptional()
  extension_conditions?: any;
}

class UpdateExpirationSettingsDto {
  @IsBoolean()
  @IsOptional()
  enable_expiration?: boolean;

  @IsBoolean()
  @IsOptional()
  enable_notifications?: boolean;

  @IsArray()
  @IsOptional()
  notification_schedule?: any[];

  @IsBoolean()
  @IsOptional()
  enable_auto_extension?: boolean;

  @IsArray()
  @IsOptional()
  auto_extension_rules?: any[];

  @IsString()
  @IsOptional()
  daily_processing_time?: string;

  @IsString()
  @IsOptional()
  timezone?: string;

  @IsBoolean()
  @IsOptional()
  grace_period_enabled?: boolean;

  @IsNumber()
  @IsOptional()
  grace_period_days?: number;
}

class ProcessExpirationsDto {
  @IsDateString()
  @IsOptional()
  processing_date?: string;

  @IsBoolean()
  @IsOptional()
  dry_run?: boolean;

  @IsBoolean()
  @IsOptional()
  force_process?: boolean;
}

class SendNotificationsBatchDto {
  @ApiPropertyOptional({ type: Number, description: 'Number of days before expiration to send notifications (default: 30)' })
  @IsNumber()
  @IsOptional()
  daysBefore?: number;
}

class ExtendPointsDto {
  @IsNumber()
  extension_days: number;

  @IsString()
  reason: string;
}

class SendNotificationDto {
  @IsEnum(['EMAIL', 'SMS', 'PUSH', 'IN_APP'])
  notification_type: string;

  @IsNumber()
  days_before_expiry: number;

  @IsString()
  @IsOptional()
  template_id?: string;

  @IsOptional()
  personalization?: any;
}

@ApiTags('CRM - Points Expiration')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('crm/points-expiration')
export class PointsExpirationController {
  constructor(
    @Inject(NATS_SERVICE) private readonly natsClient: ClientProxy,
  ) {}

  private async sendRequest<T extends any = any, R extends any = any>(
    pattern: string,
    data: R,
  ) {
    try {
      const result = await firstValueFrom(this.natsClient.send<T, R>(pattern, data));
      return handleNatsResponse(result as any, 'Service request failed', HttpStatus.BAD_REQUEST);
    } catch (error) {
      console.error(`NATS request failed for pattern: ${pattern}`, error);
      throw error;
    }
  }

  // === Statistics and Analytics ===

  @Get('tenants/:tenantId/stats')
  @Permissions('crm.loyalty.points_expiration.stats.read')
  @ApiOperation({ summary: 'Get points expiration statistics overview' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiResponse({ status: 200, description: 'Points expiration statistics retrieved successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Insufficient permissions' })
  async getPointsExpirationStats(@Param('tenantId', ParseUUIDPipe) tenantId: string) {
    const payload: GetPointsExpirationStatsNatsRequest = { tenantId };
    return this.sendRequest<GetPointsExpirationStatsNatsResponse>('crm.loyalty.points_expiration.stats', payload);
  }

  @Get('tenants/:tenantId/schedule')
  @Permissions('crm.loyalty.points_expiration.schedule.read')
  @ApiOperation({ summary: 'Get points expiration schedule for specified periods' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiQuery({ name: 'periodDays', required: false, type: [Number], description: 'Days to look ahead (e.g., 30,60,90)' })
  @ApiResponse({ status: 200, description: 'Points expiration schedule retrieved successfully', type: [ExpirationScheduleItemDto] })
  async getExpirationSchedule(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('periodDays') periodDays?: string,
  ) {
    const periods = periodDays ? periodDays.split(',').map(d => parseInt(d.trim())) : [30, 60, 90];
    const payload: GetExpirationScheduleNatsRequest = { tenantId, periodDays: periods };
    return this.sendRequest<GetExpirationScheduleNatsResponse>('crm.loyalty.points_expiration.schedule', payload);
  }

  @Get('tenants/:tenantId/member-segments')
  @Permissions('crm.loyalty.points_expiration.segments.read')
  @ApiOperation({ summary: 'Get expiring points statistics by member tier segments' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiResponse({ status: 200, description: 'Member segment statistics retrieved successfully' })
  async getMemberSegmentStats(@Param('tenantId', ParseUUIDPipe) tenantId: string) {
    const payload: GetMemberSegmentStatsNatsRequest = { tenantId };
    return this.sendRequest<GetMemberSegmentStatsNatsResponse>('crm.loyalty.points_expiration.member_segments', payload);
  }

  @Get('tenants/:tenantId/retention-opportunities')
  @Permissions('crm.loyalty.points_expiration.retention.read')
  @ApiOperation({ summary: 'Get retention opportunities and recommendations' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiResponse({ status: 200, description: 'Retention opportunities retrieved successfully' })
  async getRetentionOpportunities(@Param('tenantId', ParseUUIDPipe) tenantId: string) {
    const payload: GetRetentionOpportunitiesNatsRequest = { tenantId };
    return this.sendRequest<GetRetentionOpportunitiesNatsResponse>('crm.loyalty.points_expiration.retention_opportunities', payload);
  }

  @Get('tenants/:tenantId/notification-effectiveness')
  @Permissions('crm.loyalty.points_expiration.analytics.read')
  @ApiOperation({ summary: 'Get notification effectiveness analytics' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiResponse({ status: 200, description: 'Notification effectiveness analytics retrieved successfully' })
  async getNotificationEffectiveness(@Param('tenantId', ParseUUIDPipe) tenantId: string) {
    const payload: GetNotificationEffectivenessNatsRequest = { tenantId };
    return this.sendRequest<GetNotificationEffectivenessNatsResponse>('crm.loyalty.points_expiration.notification_effectiveness', payload);
  }

  // === Rules Management ===

  @Get('tenants/:tenantId/rules')
  @Permissions('crm.loyalty.points_expiration.rules.read')
  @ApiOperation({ summary: 'Get active expiration rules for tenant' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiResponse({ status: 200, description: 'Expiration rules retrieved successfully' })
  async getExpirationRules(@Param('tenantId', ParseUUIDPipe) tenantId: string) {
    const payload: GetExpirationRulesNatsRequest = { tenantId };
    return this.sendRequest<GetExpirationRulesNatsResponse>('crm.loyalty.points_expiration.rules.get', payload);
  }

  @Post('tenants/:tenantId/rules')
  @Permissions('crm.loyalty.points_expiration.rules.create')
  @ApiOperation({ summary: 'Create new expiration rule' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiBody({ type: CreateExpirationRuleDto })
  @ApiResponse({ status: 201, description: 'Expiration rule created successfully' })
  async createExpirationRule(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() ruleData: CreateExpirationRuleDto,
    @Request() req: any,
  ) {
    const payload: CreateExpirationRuleNatsRequest = {
      tenant_id: tenantId,
      rule_name: ruleData.rule_name,
      expiration_days: ruleData.expiration_days,
      application_type: ruleData.application_type,
      conditions: ruleData.extension_conditions,
      is_active: ruleData.allow_extension,
    };
    return this.sendRequest<CreateExpirationRuleNatsResponse>('crm.loyalty.points_expiration.rules.create', payload);
  }

  // === Settings Management ===

  @Get('tenants/:tenantId/settings')
  @Permissions('crm.loyalty.points_expiration.settings.read')
  @ApiOperation({ summary: 'Get expiration settings for tenant' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiResponse({ status: 200, description: 'Expiration settings retrieved successfully' })
  async getExpirationSettings(@Param('tenantId', ParseUUIDPipe) tenantId: string) {
    const payload: GetExpirationSettingsNatsRequest = { tenantId };
    return this.sendRequest<GetExpirationSettingsNatsResponse>('crm.loyalty.points_expiration.settings.get', payload);
  }

  @Put('tenants/:tenantId/settings')
  @Permissions('crm.loyalty.points_expiration.settings.update')
  @ApiOperation({ summary: 'Update expiration settings for tenant' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiBody({ type: UpdateExpirationSettingsDto })
  @ApiResponse({ status: 200, description: 'Expiration settings updated successfully' })
  async updateExpirationSettings(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() settingsData: UpdateExpirationSettingsDto,
    @Request() req: any,
  ) {
    const payload: UpdateExpirationSettingsNatsRequest = {
      tenantId,
      ...settingsData,
      updated_by: req.user?.sub,
    };
    return this.sendRequest<UpdateExpirationSettingsNatsResponse>('crm.loyalty.points_expiration.settings.update', payload);
  }

  // === Processing and Batch Operations ===

  @Post('tenants/:tenantId/process')
  @Permissions('crm.loyalty.points_expiration.process.execute')
  @ApiOperation({ summary: 'Process points expirations for tenant' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiBody({ type: ProcessExpirationsDto })
  @ApiResponse({ status: 200, description: 'Points expiration processing started successfully' })
  async processExpirations(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() processData: ProcessExpirationsDto,
    @Request() req: any,
  ) {
    const payload: ProcessExpirationsNatsRequest = {
      tenant_id: tenantId,
      ...processData,
      triggered_by: req.user?.sub,
    };
    return this.sendRequest<ProcessExpirationsNatsResponse>('crm.loyalty.points_expiration.process', payload);
  }

  @Post('tenants/:tenantId/notifications/send-batch')
  @Permissions('crm.loyalty.points_expiration.notifications.send')
  @ApiOperation({ summary: 'Send expiration notification reminders in batch' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiBody({ type: SendNotificationsBatchDto })
  @ApiResponse({ status: 200, description: 'Notification batch processing started successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Insufficient permissions' })
  async sendExpirationNotifications(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body() notificationData: SendNotificationsBatchDto,
  ) {
    const payload: SendBatchNotificationsNatsRequest = {
      tenantId,
      daysBefore: notificationData.daysBefore || 30,
    };
    return this.sendRequest<SendBatchNotificationsNatsResponse>('crm.loyalty.points_expiration.notifications.send_batch', payload);
  }

  @Get('tenants/:tenantId/batches')
  @Permissions('crm.loyalty.points_expiration.batches.read')
  @ApiOperation({ summary: 'Get batch processing history' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of records to return' })
  @ApiResponse({ status: 200, description: 'Batch history retrieved successfully' })
  async getBatchHistory(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('limit', ParseIntPipe) limit: number = 10,
  ) {
    const payload: GetBatchHistoryNatsRequest = { tenantId, limit };
    return this.sendRequest<GetBatchHistoryNatsResponse>('crm.loyalty.points_expiration.batch_history', payload);
  }

  // === Member-specific Operations ===

  @Get('tenants/:tenantId/members/:memberId/expiring-points')
  @Permissions('crm.loyalty.points_expiration.member.read')
  @ApiOperation({ summary: 'Get expiring points for specific member' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiParam({ name: 'memberId', description: 'Member ID' })
  @ApiResponse({ status: 200, description: 'Member expiring points retrieved successfully' })
  async getExpiringPointsForMember(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('memberId', ParseUUIDPipe) memberId: string,
  ) {
    const payload: GetMemberExpiringPointsNatsRequest = { tenantId, memberId };
    return this.sendRequest<GetMemberExpiringPointsNatsResponse>('crm.loyalty.points_expiration.member.get', payload);
  }

  @Patch('expiration/:expirationId/extend')
  @Permissions('crm.loyalty.points_expiration.extend')
  @ApiOperation({ summary: 'Extend points expiration date' })
  @ApiParam({ name: 'expirationId', description: 'Points expiration ID' })
  @ApiBody({ type: ExtendPointsDto })
  @ApiResponse({ status: 200, description: 'Points expiration extended successfully' })
  async extendPointsExpiration(
    @Param('expirationId', ParseUUIDPipe) expirationId: string,
    @Body() extendData: ExtendPointsDto,
    @Request() req: any,
  ) {
    const payload: ExtendPointsExpirationNatsRequest = {
      expiration_id: expirationId,
      extension_days: extendData.extension_days,
      reason: extendData.reason,
    };
    return this.sendRequest<ExtendPointsExpirationNatsResponse>('crm.loyalty.points_expiration.extend', payload);
  }

  @Post('expiration/:expirationId/notify')
  @Permissions('crm.loyalty.points_expiration.notifications.send')
  @ApiOperation({ summary: 'Send notification for specific expiration' })
  @ApiParam({ name: 'expirationId', description: 'Points expiration ID' })
  @ApiBody({ type: SendNotificationDto })
  @ApiResponse({ status: 200, description: 'Notification sent successfully' })
  async sendNotification(
    @Param('expirationId', ParseUUIDPipe) expirationId: string,
    @Body() notificationData: SendNotificationDto,
    @Request() req: any,
  ) {
    const payload: SendNotificationNatsRequest = {
      expiration_id: expirationId,
      ...notificationData,
      tenant_id: req.user?.tenantId, // Get from JWT token
    };
    return this.sendRequest<SendNotificationNatsResponse>('crm.loyalty.points_expiration.notifications.send', payload);
  }

  @Get('tenants/:tenantId/notifications/history')
  @Permissions('crm.loyalty.points_expiration.notifications.read')
  @ApiOperation({ summary: 'Get notification history' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiQuery({ name: 'memberId', required: false, description: 'Filter by member ID' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of records to return' })
  @ApiResponse({ status: 200, description: 'Notification history retrieved successfully' })
  async getNotificationHistory(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('memberId') memberId?: string,
    @Query('limit', ParseIntPipe) limit: number = 50,
  ) {
    const payload: GetNotificationHistoryNatsRequest = {
      tenantId,
      memberId,
      limit,
    };
    return this.sendRequest<GetNotificationHistoryNatsResponse>('crm.loyalty.points_expiration.notifications.history', payload);
  }

  // === System/Admin Operations ===

  @Post('tenants/:tenantId/jobs/daily-processing')
  @Permissions('crm.loyalty.points_expiration.jobs.execute')
  @ApiOperation({ summary: 'Trigger daily expiration processing job' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiQuery({ name: 'processingDate', required: false, description: 'Date to process (YYYY-MM-DD)' })
  @ApiResponse({ status: 200, description: 'Daily processing job started successfully' })
  async triggerDailyProcessing(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('processingDate') processingDate?: string,
  ) {
    const payload: DailyProcessingJobNatsRequest = {
      tenantId,
      processingDate,
    };
    return this.sendRequest<DailyProcessingJobNatsResponse>('crm.loyalty.points_expiration.job.daily_processing', payload);
  }

  @Post('tenants/:tenantId/jobs/notification-reminders')
  @Permissions('crm.loyalty.points_expiration.jobs.execute')
  @ApiOperation({ summary: 'Trigger notification reminder job' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiQuery({ name: 'daysBefore', required: false, description: 'Days before expiration to send reminders (comma-separated)' })
  @ApiResponse({ status: 200, description: 'Notification reminder job started successfully' })
  async triggerNotificationReminders(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('daysBefore') daysBefore?: string,
  ) {
    const days = daysBefore ? daysBefore.split(',').map(d => parseInt(d.trim())) : [30, 14, 7, 1];
    const payload: NotificationRemindersJobNatsRequest = {
      tenantId,
      daysBefore: days,
    };
    return this.sendRequest<NotificationRemindersJobNatsResponse>('crm.loyalty.points_expiration.job.notification_reminders', payload);
  }
}