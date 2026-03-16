import {
  Controller,
  Get,
  Put,
  Delete,
  Post,
  Body,
  Param,
  Query,
  Req,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
  ApiParam,
} from '@nestjs/swagger';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource, CasbinAction } from '../casbin/interfaces/casbin.constants';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { NotificationServiceClient } from '../staff-mobile/clients/notification-service.client';
import {
  UpsertProviderConfigNatsRequest,
  UpsertProviderConfigNatsResponse,
  GetProviderConfigNatsResponse,
  DeleteProviderConfigNatsResponse,
  ListNotificationProvidersNatsResponse,
  UpsertChannelAddonNatsRequest,
  UpsertChannelAddonNatsResponse,
  GetChannelAddonsNatsResponse,
  CheckChannelAvailabilityNatsResponse,
  SyncTemplatesNatsRequest,
  SyncTemplatesNatsResponse,
  ListZaloTemplatesNatsResponse,
  GetZaloTemplateDetailNatsResponse,
  GetZaloTemplateSampleDataNatsResponse,
} from '@hotel/contracts/notification/nats';
import { NotificationChannel } from '@hotel/contracts/notification/enums';

@ApiTags('notification-config')
@ApiBearerAuth('JWT-auth')
@Controller('notification')
export class NotificationConfigController {
  constructor(
    private readonly notificationClient: NotificationServiceClient,
  ) {}

  // ============= PROVIDER CONFIG (HOTEL_MANAGER / CHAIN_OWNER) =============

  @Put('provider-config')
  @ApiOperation({ summary: 'Upsert notification provider config for tenant/hotel' })
  @ApiResponse({ status: 200, description: 'Provider config saved', type: UpsertProviderConfigNatsResponse })
  @ApiResponse({ status: 400, description: 'Invalid provider config' })
  @Resource(CasbinResource.NOTIFICATION_CONFIG)
  @Action(CasbinAction.UPDATE)
  async upsertProviderConfig(
    @Req() req: any,
    @Body() body: UpsertProviderConfigNatsRequest,
  ): Promise<UpsertProviderConfigNatsResponse> {
    const tenantId = body.tenantId || req.user?.tenantId;
    const hotelId = body.hotelId || req.user?.hotelId;

    const response = await this.notificationClient.upsertProviderConfig({
      ...body,
      tenantId,
      hotelId,
    });
    return handleNatsResponse(response, 'Failed to save provider config', HttpStatus.BAD_REQUEST);
  }

  @Get('provider-config')
  @ApiOperation({ summary: 'Get resolved provider config for a channel' })
  @ApiQuery({ name: 'channel', enum: NotificationChannel, description: 'Notification channel' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID override' })
  @ApiResponse({ status: 200, description: 'Resolved provider config', type: GetProviderConfigNatsResponse })
  @Resource(CasbinResource.NOTIFICATION_CONFIG)
  @Action(CasbinAction.READ)
  async getProviderConfig(
    @Req() req: any,
    @Query('channel') channel: NotificationChannel,
    @Query('hotelId') hotelId?: string,
  ): Promise<GetProviderConfigNatsResponse> {
    const tenantId = req.user?.tenantId;

    const response = await this.notificationClient.getProviderConfig({
      tenantId,
      hotelId: hotelId || req.user?.hotelId,
      channel,
    });
    return handleNatsResponse(response, 'Failed to get provider config', HttpStatus.NOT_FOUND);
  }

  @Delete('provider-config')
  @ApiOperation({ summary: 'Delete provider config for tenant/hotel channel' })
  @ApiQuery({ name: 'channel', enum: NotificationChannel, description: 'Notification channel' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID override' })
  @ApiResponse({ status: 200, description: 'Provider config deleted', type: DeleteProviderConfigNatsResponse })
  @Resource(CasbinResource.NOTIFICATION_CONFIG)
  @Action(CasbinAction.DELETE)
  async deleteProviderConfig(
    @Req() req: any,
    @Query('channel') channel: NotificationChannel,
    @Query('hotelId') hotelId?: string,
  ): Promise<DeleteProviderConfigNatsResponse> {
    const tenantId = req.user?.tenantId;

    const response = await this.notificationClient.deleteProviderConfig({
      tenantId,
      hotelId: hotelId || req.user?.hotelId,
      channel,
    });
    return handleNatsResponse(response, 'Failed to delete provider config', HttpStatus.NOT_FOUND);
  }

  @Get('providers')
  @ApiOperation({ summary: 'List all registered notification providers' })
  @ApiResponse({ status: 200, description: 'Available providers', type: ListNotificationProvidersNatsResponse })
  @Resource(CasbinResource.NOTIFICATION_CONFIG)
  @Action(CasbinAction.READ)
  async listProviders(): Promise<ListNotificationProvidersNatsResponse> {
    const response = await this.notificationClient.listProviders();
    return handleNatsResponse(response, 'Failed to list providers', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  // ============= CHANNEL ADDON (PLATFORM_ADMIN only) =============

  @Put('channel-addon')
  @ApiOperation({ summary: 'Enable or disable a notification channel addon for a tenant (platform admin)' })
  @ApiResponse({ status: 200, description: 'Channel addon updated', type: UpsertChannelAddonNatsResponse })
  @ApiResponse({ status: 400, description: 'Invalid request' })
  @Resource(CasbinResource.NOTIFICATION_ADDON)
  @Action(CasbinAction.UPDATE)
  async upsertChannelAddon(
    @Req() req: any,
    @Body() body: UpsertChannelAddonNatsRequest,
  ): Promise<UpsertChannelAddonNatsResponse> {
    const enabledBy = req.user?.sub || req.user?.id;

    const response = await this.notificationClient.upsertChannelAddon({
      ...body,
      enabledBy,
    });
    return handleNatsResponse(response, 'Failed to update channel addon', HttpStatus.BAD_REQUEST);
  }

  @Get('channel-addon/:tenantId')
  @ApiOperation({ summary: 'Get channel addon statuses for a tenant' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiResponse({ status: 200, description: 'Channel addon statuses', type: GetChannelAddonsNatsResponse })
  @Resource(CasbinResource.NOTIFICATION_ADDON)
  @Action(CasbinAction.READ)
  async getChannelAddons(
    @Param('tenantId') tenantId: string,
  ): Promise<GetChannelAddonsNatsResponse> {
    const response = await this.notificationClient.getChannelAddons({ tenantId });
    return handleNatsResponse(response, 'Failed to get channel addons', HttpStatus.NOT_FOUND);
  }

  @Get('channel-addon/:tenantId/check')
  @ApiOperation({ summary: 'Check if a specific channel is available for a tenant' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiQuery({ name: 'channel', enum: NotificationChannel, description: 'Channel to check' })
  @ApiResponse({ status: 200, description: 'Channel availability', type: CheckChannelAvailabilityNatsResponse })
  @Resource(CasbinResource.NOTIFICATION_ADDON)
  @Action(CasbinAction.READ)
  async checkChannelAvailability(
    @Param('tenantId') tenantId: string,
    @Query('channel') channel: NotificationChannel,
  ): Promise<CheckChannelAvailabilityNatsResponse> {
    const response = await this.notificationClient.checkChannelAvailability({ tenantId, channel });
    return handleNatsResponse(response, 'Failed to check channel availability', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  // ============= TEMPLATE SYNC (HOTEL_MANAGER / CHAIN_OWNER) =============

  @Post('templates/sync')
  @ApiOperation({ summary: 'Sync notification templates from provider (e.g. SendGrid, Zalo ZNS)' })
  @ApiResponse({ status: 200, description: 'Templates synced', type: SyncTemplatesNatsResponse })
  @Resource(CasbinResource.NOTIFICATION_TEMPLATES)
  @Action(CasbinAction.UPDATE)
  async syncTemplates(
    @Req() req: any,
    @Body() body: SyncTemplatesNatsRequest,
  ): Promise<SyncTemplatesNatsResponse> {
    const tenantId = body.tenantId || req.user?.tenantId;
    const hotelId = body.hotelId || req.user?.hotelId;

    const response = await this.notificationClient.syncTemplates({
      ...body,
      tenantId,
      hotelId,
    });
    return handleNatsResponse(response, 'Failed to sync templates', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  // ============= ZALO TEMPLATE MANAGEMENT =============

  @Get('zalo-templates')
  @ApiOperation({ summary: 'List Zalo ZNS templates from Zalo API' })
  @ApiQuery({ name: 'offset', required: false, type: Number, description: 'Pagination offset' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Pagination limit' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter by status (ENABLE, PENDING_REVIEW, REJECT, DISABLE)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID override' })
  @ApiResponse({ status: 200, description: 'Zalo template list', type: ListZaloTemplatesNatsResponse })
  @Resource(CasbinResource.NOTIFICATION_TEMPLATES)
  @Action(CasbinAction.READ)
  async listZaloTemplates(
    @Req() req: any,
    @Query('offset') offset?: number,
    @Query('limit') limit?: number,
    @Query('status') status?: string,
    @Query('hotelId') hotelId?: string,
  ): Promise<ListZaloTemplatesNatsResponse> {
    const tenantId = req.user?.tenantId;

    const response = await this.notificationClient.listZaloTemplates({
      tenantId,
      hotelId: hotelId || req.user?.hotelId,
      offset: offset ? Number(offset) : undefined,
      limit: limit ? Number(limit) : undefined,
      status,
    });
    return handleNatsResponse(response, 'Failed to list Zalo templates', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('zalo-templates/:templateId')
  @ApiOperation({ summary: 'Get Zalo ZNS template detail from Zalo API' })
  @ApiParam({ name: 'templateId', description: 'Zalo template ID' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID override' })
  @ApiResponse({ status: 200, description: 'Zalo template detail', type: GetZaloTemplateDetailNatsResponse })
  @Resource(CasbinResource.NOTIFICATION_TEMPLATES)
  @Action(CasbinAction.READ)
  async getZaloTemplateDetail(
    @Req() req: any,
    @Param('templateId') templateId: string,
    @Query('hotelId') hotelId?: string,
  ): Promise<GetZaloTemplateDetailNatsResponse> {
    const tenantId = req.user?.tenantId;

    const response = await this.notificationClient.getZaloTemplateDetail({
      tenantId,
      hotelId: hotelId || req.user?.hotelId,
      templateId,
    });
    return handleNatsResponse(response, 'Failed to get Zalo template detail', HttpStatus.NOT_FOUND);
  }

  @Get('zalo-templates/:templateId/sample-data')
  @ApiOperation({ summary: 'Get sample data for a Zalo ZNS template' })
  @ApiParam({ name: 'templateId', description: 'Zalo template ID' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID override' })
  @ApiResponse({ status: 200, description: 'Zalo template sample data', type: GetZaloTemplateSampleDataNatsResponse })
  @Resource(CasbinResource.NOTIFICATION_TEMPLATES)
  @Action(CasbinAction.READ)
  async getZaloTemplateSampleData(
    @Req() req: any,
    @Param('templateId') templateId: string,
    @Query('hotelId') hotelId?: string,
  ): Promise<GetZaloTemplateSampleDataNatsResponse> {
    const tenantId = req.user?.tenantId;

    const response = await this.notificationClient.getZaloTemplateSampleData({
      tenantId,
      hotelId: hotelId || req.user?.hotelId,
      templateId,
    });
    return handleNatsResponse(response, 'Failed to get Zalo template sample data', HttpStatus.NOT_FOUND);
  }
}
