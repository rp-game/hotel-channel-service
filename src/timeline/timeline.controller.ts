import { Controller, Get, Post, Body, Param, Query, UseGuards, Req, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiParam, ApiBearerAuth } from '@nestjs/swagger';
import { TimelineService } from './timeline.service';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource, CasbinAction } from '../casbin/interfaces/casbin.constants';
import { GetWeeklyTimelineQueryDto } from './dto/timeline-query.dto';
import {
  WeeklyTimelineResponseDto
} from './dto/timeline-response.dto';

@ApiTags('Room Timeline')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('timeline')
export class TimelineController {
  constructor(private readonly timelineService: TimelineService) {}

  private getTenantAndHotelId(req: any, query: any): { tenantId: string, hotelId: string } {
    const tenantId = query.tenantId || req.user?.tenantId;
    const hotelId = query.hotelId || req.user?.hotelId;
    return { tenantId, hotelId };
  }

  @Get('weekly')
  @ApiOperation({ summary: 'Get weekly room timeline view' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiQuery({ name: 'startDate', required: false, description: 'Week start date (YYYY-MM-DD), defaults to current week' })
  @ApiQuery({ name: 'endDate', required: false, description: 'Week end date (YYYY-MM-DD), defaults to current week' })
  @ApiQuery({ name: 'weekOffset', required: false, type: Number, description: 'Week offset from current week (e.g., -1 for last week, 1 for next week)' })
  @ApiQuery({ name: 'timezone', required: false, description: 'Hotel timezone', example: 'UTC' })
  @ApiResponse({ status: 200, description: 'Weekly timeline data with room blocks and current time indicator', type: WeeklyTimelineResponseDto })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async getWeeklyTimeline(
    @Query() query: GetWeeklyTimelineQueryDto,
    @Req() req: any,
  ) {
    const { hotelId } = this.getTenantAndHotelId(req, query);
    
    let startDate = query.startDate;
    let endDate = query.endDate;
    const timezone = query.timezone || 'UTC';
    const weekOffset = query.weekOffset || 0;

    // If no dates provided, calculate current week or offset week
    if (!startDate || !endDate) {
      const weekDates = this.timelineService.getWeekDates(weekOffset, timezone);
      startDate = weekDates.startDate;
      endDate = weekDates.endDate;
    }

    const response = await this.timelineService.getWeeklyTimeline(
      hotelId,
      startDate,
      endDate,
      timezone
    );
    return handleNatsResponse(response, 'Failed to get weekly timeline', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Post('rooms/:roomId/actions')
  @ApiOperation({ summary: 'Perform action on room timeline block' })
  @ApiParam({ name: 'roomId', description: 'Room ID' })
  @ApiResponse({ status: 200, description: 'Action performed successfully' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.UPDATE)
  async performRoomAction(
    @Param('roomId') roomId: string,
    @Body() actionData: {
      action: 'confirm' | 'checkin' | 'checkout' | 'cancel' | 'details' | 'modify' | 'extend';
      bookingId?: string;
      data?: {
        notes?: string;
        reason?: string;
        extendToDate?: string;
        guestDetails?: any;
      };
    },
    @Req() req: any
  ) {
    const response = await this.timelineService.performRoomAction(
      roomId,
      actionData.action,
      actionData.bookingId,
      actionData.data
    );
    return handleNatsResponse(response, 'Failed to perform room action', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('rooms/:roomId/details')
  @ApiOperation({ summary: 'Get detailed room timeline information' })
  @ApiParam({ name: 'roomId', description: 'Room ID' })
  @ApiQuery({ name: 'date', required: true, description: 'Date to get room details for (YYYY-MM-DD)' })
  @ApiResponse({ status: 200, description: 'Detailed room timeline information' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async getRoomDetails(
    @Param('roomId') roomId: string,
    @Query('date') date: string,
    @Req() req: any
  ) {
    const response = await this.timelineService.getRoomDetails(roomId, date);
    return handleNatsResponse(response, 'Failed to get room details', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('current-week')
  @ApiOperation({ summary: 'Get current week timeline dates' })
  @ApiQuery({ name: 'timezone', required: false, description: 'Hotel timezone', example: 'UTC' })
  @ApiResponse({ status: 200, description: 'Current week start and end dates' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async getCurrentWeek(
    @Req() req: any,
    @Query('timezone') timezone?: string
  ) {
    const response = await this.timelineService.getCurrentWeekDates(timezone || 'UTC');
    return handleNatsResponse(response, 'Failed to get current week dates', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('week/:weekOffset')
  @ApiOperation({ summary: 'Get specific week timeline dates by offset' })
  @ApiParam({ name: 'weekOffset', description: 'Week offset from current week (e.g., -1, 0, 1)' })
  @ApiQuery({ name: 'timezone', required: false, description: 'Hotel timezone', example: 'UTC' })
  @ApiResponse({ status: 200, description: 'Specific week start and end dates' })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async getWeekByOffset(
    @Param('weekOffset') weekOffset: string,
    @Req() req: any,
    @Query('timezone') timezone?: string
  ) {
    const offset = parseInt(weekOffset);
    const response = await this.timelineService.getWeekDates(offset, timezone || 'UTC');
    return handleNatsResponse(response, 'Failed to get week dates', HttpStatus.INTERNAL_SERVER_ERROR);
  }
}