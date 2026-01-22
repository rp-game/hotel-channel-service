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
    const response = await firstValueFrom(
      this.bookingService.detectConflicts({
        tenantId,
        hotelId: actualHotelId || '',
        startDate,
        endDate,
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
