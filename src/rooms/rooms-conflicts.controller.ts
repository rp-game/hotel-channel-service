import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  Req,
  UseGuards,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBody,
  ApiQuery,
} from '@nestjs/swagger';
import { firstValueFrom } from 'rxjs';
import { hotelTimezoneCache, todayInTimezone, addDaysInTimezone } from '@hotel/contracts';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource, CasbinAction } from '../casbin/interfaces/casbin.constants';
import {
  ConflictListResponseDto,
  ConflictResponseDto,
  ConflictStatsResponseDto,
  ResolutionType,
  ConflictStatus,
} from '@hotel/contracts/booking';
import {
  ConflictSwaggerDto,
  ConflictListSwaggerDto,
  ConflictStatsSwaggerDto,
} from '../booking/dto/conflict-swagger.dto';
import { ResolveConflictDto, AutoResolveDto } from './dto/resolve-conflict.dto';
import { BookingService } from '../booking/booking.service';
import { ConflictQueryDto } from '../booking/dto/conflict-query.dto';

/**
 * Room Conflicts Controller
 * Handles room-specific conflict detection, resolution, and analysis
 */
@ApiTags('Room Conflicts')
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('rooms/conflicts')
export class RoomsConflictsController {
  constructor(private readonly bookingService: BookingService) {}

  /**
   * @endpoint GET /rooms/conflicts/detect
   * @summary Detect room conflicts
   *
   * @swagger_request Query params: tenantId (required), hotelId?, startDate?, endDate?, roomIds?
   * @swagger_response ConflictListSwaggerDto (200)
   *
   * @function_input tenantId: string, hotelId?: string, startDate?: string, endDate?: string, roomIds?: string | string[], req?: any
   * @function_output Promise<ConflictListResponseDto>
   *
   * @nats_pattern booking.conflicts.detect
   * @nats_request { tenantId, hotelId?, startDate?, endDate?, roomIds? }
   * @nats_response NatsResponse<{ conflicts, totalConflicts }>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Scans rooms for booking conflicts; optional date range and room filtering; converts roomIds to array
   */
  @Get('detect')
  @ApiOperation({
    summary: 'Detect room conflicts',
    description: 'Scan rooms for booking conflicts within a date range',
  })
  @ApiQuery({
    name: 'tenantId',
    required: true,
    type: String,
    description: 'Tenant ID',
  })
  @ApiQuery({
    name: 'hotelId',
    required: false,
    type: String,
    description: 'Hotel ID',
  })
  @ApiQuery({
    name: 'startDate',
    required: false,
    type: String,
    description: 'Start date (ISO format)',
  })
  @ApiQuery({
    name: 'endDate',
    required: false,
    type: String,
    description: 'End date (ISO format)',
  })
  @ApiQuery({
    name: 'roomIds',
    required: false,
    isArray: true,
    type: String,
    description: 'Room IDs to check',
  })
  @ApiResponse({
    status: 200,
    description: 'Conflicts detected successfully',
    type: ConflictListSwaggerDto,
  })
  @Resource(CasbinResource.ROOMS_BOOKING_CONFLICT)
  @Action(CasbinAction.READ)
  async detectRoomConflicts(
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('roomIds') roomIds?: string | string[],
    @Req() req?: any,
  ): Promise<ConflictListResponseDto> {
    const actualHotelId = hotelId || req?.user?.hotelId;
    const tz = await hotelTimezoneCache.getTimezone(actualHotelId || '');
    const response = await firstValueFrom(
      this.bookingService.detectConflicts({
        tenantId,
        hotelId: actualHotelId || '',
        startDate: startDate || todayInTimezone(tz),
        endDate: endDate || addDaysInTimezone(30, tz),
        roomIds: roomIds ? (Array.isArray(roomIds) ? roomIds : [roomIds]) : undefined,
      }),
    );

    if (response.success && response.data?.conflicts) {
      return {
        data: response.data.conflicts,
        total: response.data.totalConflicts,
        page: 1,
        limit: response.data.conflicts.length,
      };
    }
    return { data: [], total: 0, page: 1, limit: 0 };
  }

  /**
   * @endpoint GET /rooms/conflicts/:conflictId/resolutions
   * @summary Get available resolution options
   *
   * @swagger_request Path param: conflictId
   * @swagger_response Array of ResolutionType (200)
   *
   * @function_input conflictId: string (from @Param)
   * @function_output Promise<ResolutionType[]>
   *
   * @nats_pattern none (local computation)
   * @nats_request none
   * @nats_response none
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Returns available resolution types: UPGRADE, RELOCATE, COMPENSATE, CANCEL, SPLIT_BOOKING, MANUAL
   */
  @Get(':conflictId/resolutions')
  @ApiOperation({
    summary: 'Get available resolution options',
    description: 'Retrieve available resolution types for a conflict',
  })
  @ApiParam({
    name: 'conflictId',
    type: String,
    description: 'Conflict ID',
  })
  @ApiResponse({
    status: 200,
    description: 'Resolution options retrieved successfully',
    type: [String],
    schema: {
      type: 'array',
      items: {
        type: 'string',
        enum: Object.values(ResolutionType),
      },
    },
  })
  @Resource(CasbinResource.ROOMS_BOOKING_CONFLICT)
  @Action(CasbinAction.READ)
  async getResolutionOptions(
    @Param('conflictId') conflictId: string,
  ): Promise<ResolutionType[]> {
    // Return available resolution options
    return [
      ResolutionType.UPGRADE,
      ResolutionType.RELOCATE,
      ResolutionType.COMPENSATE,
      ResolutionType.CANCEL,
      ResolutionType.SPLIT_BOOKING,
      ResolutionType.MANUAL,
    ];
  }

  /**
   * @endpoint GET /rooms/conflicts/analysis
   * @summary Analyze conflict patterns
   *
   * @swagger_request Query params: tenantId (required), hotelId?, startDate?, endDate?
   * @swagger_response ConflictStatsSwaggerDto (200)
   *
   * @function_input tenantId: string, hotelId?: string, startDate?: string, endDate?: string
   * @function_output Promise<ConflictStatsResponseDto>
   *
   * @nats_pattern booking.conflicts.stats
   * @nats_request { tenantId, hotelId?, startDate?, endDate? }
   * @nats_response NatsResponse<ConflictStatsData>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Retrieves conflict statistics for pattern identification; optional date range filtering
   */
  @Get('analysis')
  @ApiOperation({
    summary: 'Analyze conflict patterns',
    description: 'Retrieve conflict statistics and analysis for pattern identification',
  })
  @ApiQuery({
    name: 'tenantId',
    required: true,
    type: String,
    description: 'Tenant ID',
  })
  @ApiQuery({
    name: 'hotelId',
    required: false,
    type: String,
    description: 'Hotel ID',
  })
  @ApiQuery({
    name: 'startDate',
    required: false,
    type: String,
    description: 'Start date (ISO format)',
  })
  @ApiQuery({
    name: 'endDate',
    required: false,
    type: String,
    description: 'End date (ISO format)',
  })
  @ApiResponse({
    status: 200,
    description: 'Conflict analysis retrieved successfully',
    type: ConflictStatsSwaggerDto,
  })
  @Resource(CasbinResource.ROOMS_BOOKING_CONFLICT)
  @Action(CasbinAction.READ)
  async analyzeConflicts(
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ): Promise<ConflictStatsResponseDto> {
    const response = await firstValueFrom(
      this.bookingService.getConflictStats({
        tenantId,
        hotelId,
        startDate,
        endDate,
      }),
    );
    return handleNatsResponse(
      response,
      'Failed to analyze conflicts',
      HttpStatus.INTERNAL_SERVER_ERROR,
    ) as unknown as ConflictStatsResponseDto;
  }

  /**
   * @endpoint POST /rooms/conflicts/resolve
   * @summary Resolve a conflict
   *
   * @swagger_request ResolveConflictDto
   * @swagger_response ConflictSwaggerDto (200)
   *
   * @function_input dto: ResolveConflictDto (from @Body)
   * @function_output Promise<ConflictResponseDto>
   *
   * @nats_pattern booking.conflict.update
   * @nats_request { conflictId, tenantId, status, resolutionType, notes }
   * @nats_response NatsResponse<ConflictData>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Manually resolves conflict by applying resolution type; updates status to RESOLVED
   */
  @Post('resolve')
  @ApiOperation({
    summary: 'Resolve a conflict',
    description: 'Manually resolve a conflict by applying a resolution type',
  })
  @ApiBody({
    type: ResolveConflictDto,
    description: 'Conflict resolution details',
  })
  @ApiResponse({
    status: 200,
    description: 'Conflict resolved successfully',
    type: ConflictSwaggerDto,
  })
  @Resource(CasbinResource.ROOMS_BOOKING_CONFLICT)
  @Action(CasbinAction.UPDATE)
  async resolveConflict(
    @Body() dto: ResolveConflictDto,
  ): Promise<ConflictResponseDto> {
    const response = await firstValueFrom(
      this.bookingService.updateConflict(dto.conflictId, {
        tenantId: dto.tenantId,
        status: ConflictStatus.RESOLVED,
        resolutionType: dto.resolutionType,
        notes: dto.notes,
      }),
    );
    return handleNatsResponse(
      response,
      'Failed to resolve conflict',
      HttpStatus.BAD_REQUEST,
    ) as unknown as ConflictResponseDto;
  }

  /**
   * @endpoint POST /rooms/conflicts/auto-resolve
   * @summary Auto-resolve conflicts
   *
   * @swagger_request AutoResolveDto
   * @swagger_response ConflictListSwaggerDto (200)
   *
   * @function_input dto: AutoResolveDto (from @Body)
   * @function_output Promise<ConflictListResponseDto>
   *
   * @nats_pattern booking.conflicts.autoResolve
   * @nats_request { tenantId, hotelId?, dryRun? }
   * @nats_response NatsResponse<{ conflicts, totalConflicts }>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Automatically resolves conflicts based on predefined rules; supports dry-run mode
   */
  @Post('auto-resolve')
  @ApiOperation({
    summary: 'Auto-resolve conflicts',
    description: 'Automatically resolve conflicts based on predefined rules',
  })
  @ApiBody({
    type: AutoResolveDto,
    description: 'Auto-resolve parameters',
  })
  @ApiResponse({
    status: 200,
    description: 'Conflicts auto-resolved successfully',
    type: ConflictListSwaggerDto,
  })
  @Resource(CasbinResource.ROOMS_BOOKING_CONFLICT)
  @Action(CasbinAction.UPDATE)
  async autoResolveConflicts(
    @Body() dto: AutoResolveDto,
  ): Promise<ConflictListResponseDto> {
    const response = await firstValueFrom(
      this.bookingService.autoResolveConflicts({
        tenantId: dto.tenantId,
        hotelId: dto.hotelId,
        dryRun: dto.dryRun,
      }),
    );

    if (response.success && response.data?.conflicts) {
      return {
        data: response.data.conflicts,
        total: response.data.totalConflicts,
        page: 1,
        limit: response.data.conflicts.length,
      };
    }
    return { data: [], total: 0, page: 1, limit: 0 };
  }
}
