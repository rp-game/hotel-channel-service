import { Controller, Get, Post, Body, Param, Query, UseGuards, Req, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiParam, ApiBearerAuth, ApiBody } from '@nestjs/swagger';
import { TimelineService } from './timeline.service';
import { hotelTimezoneCache } from '@hotel/contracts';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource, CasbinAction } from '../casbin/interfaces/casbin.constants';
import {
  GetWeeklyTimelineQueryDto,
  WeeklyTimelineResponseDto,
} from '@hotel/contracts/booking/nats';
import {
  TimelineActionResponseDto,
  TimelineRoomDetailsDto,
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

  /**
   * @endpoint GET /timeline/weekly
   * @summary Get weekly room timeline view
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiQuery(hotelId, startDate, endDate, weekOffset, timezone - all optional), @ApiResponse(200, type: WeeklyTimelineResponseDto)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input query: GetWeeklyTimelineQueryDto, req: any
   * @function_output Missing explicit return type (should be Promise<WeeklyTimelineResponseDto>)
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 64)
   * @nats_pattern booking.timeline.weekly
   * @nats_request { hotelId, startDate, endDate, timezone }
   * @nats_response NatsResponse<WeeklyTimelineResponseDto>
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type NO - Missing Promise<WeeklyTimelineResponseDto>
   * @uses_handleNatsResponse YES (controller line 90)
   * @response_transformation NO - Direct unwrap from NatsResponse
   *
   * @contract_match PARTIAL
   * @mismatch_details Missing explicit return type in controller function signature
   * @context_autofill hotelId from JWT if not provided
   * @business_logic Calculates current week or offset week if startDate/endDate not provided; timezone defaults to Asia/Ho_Chi_Minh
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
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
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const tz = await hotelTimezoneCache.getTimezone(hotelId);

    let startDate = query.startDate;
    let endDate = query.endDate;
    const timezone = query.timezone || tz;
    const weekOffset = query.weekOffset || 0;

    // If no dates provided, calculate current week or offset week
    if (!startDate || !endDate) {
      const weekDates = this.timelineService.getWeekDates(weekOffset, tz);
      startDate = weekDates.startDate;
      endDate = weekDates.endDate;
    }

    const response = await this.timelineService.getWeeklyTimeline(tenantId, hotelId, startDate, endDate, timezone);
    return handleNatsResponse(response, 'Failed to get weekly timeline', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint POST /timeline/rooms/:roomId/actions
   * @summary Perform action on room timeline block
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiParam(roomId), @ApiBody(inline schema with action enum), @ApiResponse(200, type: TimelineActionResponseDto)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input roomId: string, actionData: PerformRoomActionDto, req: any
   * @function_output Missing explicit return type (should be Promise<TimelineActionResponseDto>)
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 91)
   * @nats_pattern booking.timeline.action
   * @nats_request { roomId, action, bookingId, actionData }
   * @nats_response PerformTimelineActionNatsResponse (NatsResponse)
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type NO - Missing Promise<TimelineActionResponseDto>
   * @uses_handleNatsResponse YES (controller line 172)
   * @response_transformation NO - Direct unwrap from NatsResponse
   *
   * @contract_match PARTIAL
   * @mismatch_details Missing explicit return type in controller function signature
   * @business_logic Performs actions on room timeline: confirm, checkin, checkout, cancel, details, modify, extend; requires action type and optional bookingId/metadata
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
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

  /**
   * @endpoint GET /timeline/rooms/:roomId/details
   * @summary Get detailed room timeline information
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiParam(roomId), @ApiQuery(date, required: true), @ApiResponse(200, type: TimelineRoomDetailsDto)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input roomId: string, date: string, req: any
   * @function_output Missing explicit return type (should be Promise<TimelineRoomDetailsDto>)
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 112)
   * @nats_pattern booking.timeline.room-details
   * @nats_request { roomId, date }
   * @nats_response GetRoomDetailsTimelineNatsResponse (NatsResponse)
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type NO - Missing Promise<TimelineRoomDetailsDto>
   * @uses_handleNatsResponse YES (controller line 206)
   * @response_transformation NO - Direct unwrap from NatsResponse
   *
   * @contract_match PARTIAL
   * @mismatch_details Missing explicit return type in controller function signature
   * @business_logic Returns detailed room timeline info for specific date including bookings, status, availability
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Get('rooms/:roomId/details')
  @ApiOperation({ summary: 'Get detailed room timeline information' })
  @ApiParam({ name: 'roomId', description: 'Room ID' })
  @ApiQuery({ name: 'date', required: true, description: 'Date to get room details for (YYYY-MM-DD)' })
  @ApiResponse({
    status: 200,
    description: 'Detailed room timeline information',
    type: TimelineRoomDetailsDto,
  })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async getRoomDetails(@Param('roomId') roomId: string, @Query('date') date: string, @Req() req: any) {
    const response = await this.timelineService.getRoomDetails(roomId, date);
    return handleNatsResponse(response, 'Failed to get room details', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /timeline/current-week
   * @summary Get current week timeline dates
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiResponse(200, type: CurrentWeekResponseDto)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input none
   * @function_output Missing explicit return type (should be CurrentWeekResponseDto)
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS
   * @nats_pattern none (local computation in service line 126)
   * @nats_request none
   * @nats_response none
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type NO - Missing CurrentWeekResponseDto
   * @uses_handleNatsResponse NO - Local computation, no NATS call
   * @response_transformation NO - Direct return from service
   *
   * @contract_match PARTIAL
   * @mismatch_details Missing explicit return type in controller function signature
   * @business_logic Returns current week start and end dates (Monday to Sunday); local calculation without NATS
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Get('current-week')
  @ApiOperation({ summary: 'Get current week timeline dates' })
  @ApiResponse({
    status: 200,
    description: 'Current week start and end dates',
    type: CurrentWeekResponseDto,
  })
  @Resource(CasbinResource.BOOKING)
  @Action(CasbinAction.READ)
  async getCurrentWeek(@Req() req: any) {
    const hotelId = req?.user?.hotelId;
    const tz = await hotelTimezoneCache.getTimezone(hotelId);
    const response = this.timelineService.getCurrentWeekDates(tz);
    return response;
  }

  /**
   * @endpoint GET /timeline/week/:weekOffset
   * @summary Get specific week timeline dates by offset
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiParam(weekOffset), @ApiResponse(200, type: WeekOffsetResponseDto)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input weekOffset: string, req: any
   * @function_output Missing explicit return type (should be WeekOffsetResponseDto)
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS
   * @nats_pattern none (local computation in service line 147)
   * @nats_request none
   * @nats_response none
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type NO - Missing WeekOffsetResponseDto
   * @uses_handleNatsResponse NO - Local computation, no NATS call
   * @response_transformation YES - Adds weekOffset field to service response
   *
   * @contract_match PARTIAL
   * @mismatch_details Missing explicit return type in controller function signature
   * @business_logic Returns week dates by offset from current week (e.g., -1=last week, 0=current, 1=next week); local calculation without NATS
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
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
  async getWeekByOffset(@Param('weekOffset') weekOffset: string, @Req() req: any) {
    const hotelId = req?.user?.hotelId;
    const tz = await hotelTimezoneCache.getTimezone(hotelId);
    const offset = parseInt(weekOffset);
    const response = this.timelineService.getWeekDates(offset, tz);
    return { ...response, weekOffset: offset };
  }
}
