import {
  Controller,
  Get,
  Patch,
  Body,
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
  ApiBody,
} from '@nestjs/swagger';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource, CasbinAction } from '../casbin/interfaces/casbin.constants';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { NotificationServiceClient } from '../staff-mobile/clients/notification-service.client';

@ApiTags('notifications')
@ApiBearerAuth('JWT-auth')
@Controller('notifications')
export class NotificationsController {
  constructor(
    private readonly notificationClient: NotificationServiceClient,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Get notifications for current user' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: HttpStatus.OK, description: 'List of notifications with unread count' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden' })
  @Resource(CasbinResource.NOTIFICATION)
  @Action(CasbinAction.READ)
  async getNotifications(
    @Req() req: any,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    const result = await this.notificationClient.getNotifications({
      staffId: req.user.sub,
      tenantId: req.user.tenantId,
      hotelId: req.user.hotelId,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 20,
    });
    return handleNatsResponse(result);
  }

  @Get('unread-count')
  @ApiOperation({ summary: 'Get unread notification count for current user' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Unread count' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden' })
  @Resource(CasbinResource.NOTIFICATION)
  @Action(CasbinAction.READ)
  async getUnreadCount(@Req() req: any) {
    const result = await this.notificationClient.getUnreadCount({
      staffId: req.user.sub,
      tenantId: req.user.tenantId,
      hotelId: req.user.hotelId,
    });
    return handleNatsResponse(result);
  }

  @Patch('read')
  @ApiOperation({ summary: 'Mark specific notifications as read' })
  @ApiBody({ schema: { properties: { notificationIds: { type: 'array', items: { type: 'string' } } } } })
  @ApiResponse({ status: HttpStatus.OK, description: 'Notifications marked as read' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden' })
  @Resource(CasbinResource.NOTIFICATION)
  @Action(CasbinAction.UPDATE)
  async markRead(
    @Req() req: any,
    @Body() body: { notificationIds: string[] },
  ) {
    const result = await this.notificationClient.markNotificationsRead({
      staffId: req.user.sub,
      tenantId: req.user.tenantId,
      notificationIds: body.notificationIds,
    });
    return handleNatsResponse(result);
  }

  @Patch('read-all')
  @ApiOperation({ summary: 'Mark all notifications as read' })
  @ApiResponse({ status: HttpStatus.OK, description: 'All notifications marked as read' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden' })
  @Resource(CasbinResource.NOTIFICATION)
  @Action(CasbinAction.UPDATE)
  async markAllRead(@Req() req: any) {
    const result = await this.notificationClient.markAllRead({
      staffId: req.user.sub,
      tenantId: req.user.tenantId,
      timestamp: new Date().toISOString(),
    });
    return handleNatsResponse(result);
  }
}
