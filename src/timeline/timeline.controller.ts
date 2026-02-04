import { Controller, Get, Post, Body, Param, Query, UseGuards, Req, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiParam, ApiBearerAuth, ApiBody } from '@nestjs/swagger';
import { TimelineService } from './timeline.service';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource, CasbinAction } from '../casbin/interfaces/casbin.constants';
import { GetWeeklyTimelineQueryDto } from './dto/timeline-query.dto';
import {
  WeeklyTimelineResponseDto,
  TimelineActionResponseDto,
  RoomDetailsResponseDto,
  CurrentWeekResponseDto,
  WeekOffsetResponseDto,
} from './dto/timeline-response.dto';
import { PerformRoomActionDto } from './dto/perform-room-action.dto';

@ApiTags('Room Timeline')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('timeline')
export class TimelineController {
  constructor(private readonly timelineService: TimelineService) {}

  private getTenantAndHotelId(req: any, query: any): { tenantId: string; hotelId: string } {
    const tenantId = query.tenantId || req.user?.tenantId;
    const hotelId = query.hotelId || req.user?.hotelId;
    return { tenantId, hotelId };
  }

  @Get('weekly')
  @ApiOperation({ summary: 'Get weekly room timeline view' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiQuery({
    name: 'startDate',
    required: false,
    description: 'Week start date (YYYY-MM-DD), defaults to current week',
  })
  @ApiQuery({ name: 'endDate', required: false, description: 'Week end date (YYYY-MM-DD), defaults to current week' })
  @ApiQuery({
    name: 'weekOffset',
    required: false,
    type: Number,
    description: 'Week offset from current week (e.g., -1 for last week, 1 for next week)',
  })
  @ApiQuery({ name: 'timezone', required: false, description: 'Hotel timezone', example: 'Asia/Ho_Chi_Minh' })
  @ApiResponse({
    status: 200,
    description: 'Weekly timeline data with room blocks and current time indicator',
    type: WeeklyTimelineResponseDto,
    isArray: false,
  })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async getWeeklyTimeline(@Query() query: GetWeeklyTimelineQueryDto, @Req() req: any) {
    const { hotelId } = this.getTenantAndHotelId(req, query);

    let startDate = query.startDate;
    let endDate = query.endDate;
    const timezone = query.timezone || 'Asia/Ho_Chi_Minh';
    const weekOffset = query.weekOffset || 0;

    // If no dates provided, calculate current week or offset week
    if (!startDate || !endDate) {
      const weekDates = this.timelineService.getWeekDates(weekOffset);
      startDate = weekDates.startDate;
      endDate = weekDates.endDate;
    }

    const response = await this.timelineService.getWeeklyTimeline(hotelId, startDate, endDate, timezone);
    return handleNatsResponse(response, 'Failed to get weekly timeline', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Post('rooms/:roomId/actions')
  @ApiOperation({ summary: 'Perform action on room timeline block' })
  @ApiParam({ name: 'roomId', description: 'Room ID' })
  @ApiBody({
    description: 'Room action details with action type and optional metadata',
    schema: {
      type: 'object',
      required: ['action'],
      properties: {
        action: {
          type: 'string',
          enum: ['confirm', 'checkin', 'checkout', 'cancel', 'details', 'modify', 'extend'],
          description: 'Type of action to perform on the room'
        },
        bookingId: {
          type: 'string',
          description: 'Associated booking ID for the action'
        },
        data: {
          type: 'object',
          description: 'Additional action metadata',
          properties: {
            notes: {
              type: 'string',
              description: 'Optional notes for the action'
            },
            reason: {
              type: 'string',
              description: 'Reason for the action (e.g., cancellation reason)'
            },
            extendToDate: {
              type: 'string',
              description: 'Date to extend booking to (YYYY-MM-DD format)'
            },
            guestDetails: {
              type: 'object',
              description: 'Guest information object'
            }
          }
        }
      }
    }
  })
  @ApiResponse({
    status: 200,
    description: 'Action performed successfully',
    type: TimelineActionResponseDto,
  })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.UPDATE)
  async performRoomAction(
    @Param('roomId') roomId: string,
    @Body() actionData: PerformRoomActionDto,
    @Req() req: any,
  ) {
    const response = await this.timelineService.performRoomAction(
      roomId,
      actionData.action,
      actionData.bookingId,
      actionData.data,
    );
    return handleNatsResponse(response, 'Failed to perform room action', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('rooms/:roomId/details')
  @ApiOperation({ summary: 'Get detailed room timeline information' })
  @ApiParam({ name: 'roomId', description: 'Room ID' })
  @ApiQuery({ name: 'date', required: true, description: 'Date to get room details for (YYYY-MM-DD)' })
  @ApiResponse({
    status: 200,
    description: 'Detailed room timeline information',
    type: RoomDetailsResponseDto,
  })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async getRoomDetails(@Param('roomId') roomId: string, @Query('date') date: string, @Req() req: any) {
    const response = await this.timelineService.getRoomDetails(roomId, date);
    return handleNatsResponse(response, 'Failed to get room details', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('current-week')
  @ApiOperation({ summary: 'Get current week timeline dates' })
  @ApiResponse({
    status: 200,
    description: 'Current week start and end dates',
    type: CurrentWeekResponseDto,
  })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  getCurrentWeek() {
    const response = this.timelineService.getCurrentWeekDates();
    return response;
  }

  @Get('week/:weekOffset')
  @ApiOperation({ summary: 'Get specific week timeline dates by offset' })
  @ApiParam({ name: 'weekOffset', description: 'Week offset from current week (e.g., -1, 0, 1)' })
  @ApiResponse({
    status: 200,
    description: 'Specific week start and end dates',
    type: WeekOffsetResponseDto,
  })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  getWeekByOffset(@Param('weekOffset') weekOffset: string, @Req() req: any) {
    const offset = parseInt(weekOffset);
    const response = this.timelineService.getWeekDates(offset);
    return { ...response, weekOffset: offset };
  }
}
