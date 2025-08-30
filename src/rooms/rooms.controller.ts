import { Controller, Inject, OnModuleInit, Get, Post, Patch, Delete, Param, Body, Query, UseGuards, HttpCode, HttpStatus, ParseUUIDPipe, BadRequestException, Request } from '@nestjs/common';
import { IsString, IsUUID, IsOptional, IsNumber, IsEnum, IsArray, IsDateString } from 'class-validator';
import { ClientProxy } from '@nestjs/microservices';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBody, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { firstValueFrom } from 'rxjs';
import { NATS_SERVICE } from '../config/services';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Permissions } from '../casbin/decorators/permissions.decorator';
import {
  RoomTimelineResponseDto,
  RoomStatusUpdateResponseDto,
  OptimizedRoomAssignmentResponseDto,
  MaintenanceResponseDto,
  RoomAssignmentResponseDto,
  AutoAssignmentResponseDto,
  RoomUnassignmentResponseDto,
  UpdateCleaningConfigurationResponseDto,
  RoomSettingsResponseDto,
  UpdateRoomSettingsResponseDto
} from './dto/rooms-response.dto';
import {
  RoomAssignmentOptimizationDto,
  RoomMaintenanceDto,
  RoomAssignmentDto,
  AutoAssignmentDto,
  RoomUnassignmentDto,
  RoomSettingsDto
} from './dto/rooms-request.dto';

// DTOs for room timeline
class RoomTimelineQueryDto {
  @IsDateString()
  date: string;

  @IsEnum(['day', 'week', 'month'])
  viewType: 'day' | 'week' | 'month';

  @IsUUID()
  hotelId: string;

  @IsOptional()
  @IsArray()
  roomIds?: string[];

  @IsOptional()
  @IsArray()
  floors?: number[];
}

class QuickBookingDto {
  @IsUUID()
  roomId: string;

  @IsString()
  guestName: string;

  @IsNumber()
  guestCount: number;

  @IsDateString()
  checkIn: string;

  @IsDateString()
  checkOut: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsArray()
  specialRequests?: string[];
}

class UpdateRoomStatusDto {
  @IsEnum(['AVAILABLE', 'OCCUPIED', 'CHECKOUT_PENDING', 'CLEANING', 'CLEANING_REQUIRED', 'INSPECTION', 'MAINTENANCE', 'OUT_OF_ORDER'])
  status: string;

  @IsOptional()
  @IsString()
  reason?: string;

  @IsOptional()
  @IsNumber()
  estimatedDuration?: number; // minutes
}

class CleaningTimeConfigDto {
  @IsUUID()
  hotelId: string;

  @IsNumber()
  defaultCleaningTime: number; // minutes

  @IsOptional()
  @IsNumber()
  checkoutCleanTime?: number;

  @IsOptional()
  @IsNumber()
  maintenanceCleanTime?: number;

  @IsOptional()
  @IsNumber()
  deepCleanTime?: number;
}

@ApiTags('Rooms')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('rooms')
export class RoomsController implements OnModuleInit {
  constructor(
    @Inject(NATS_SERVICE) private readonly natsClient: ClientProxy,
  ) {}

  onModuleInit() {
    this.natsClient.connect();
  }

  private async sendRequest(pattern: string, data: any, errorMessage = 'Service request failed') {
    try {
      const result = await firstValueFrom(this.natsClient.send(pattern, data));
      return handleNatsResponse(result, errorMessage, HttpStatus.BAD_REQUEST);
    } catch (error) {
      console.error(`NATS request failed for pattern: ${pattern}`, error);
      throw new BadRequestException(error.message || errorMessage);
    }
  }

  // === ROOM TIMELINE ENDPOINTS ===

  @Get('timeline')
  @Permissions('rooms.timeline.read')
  @ApiOperation({ summary: 'Get room timeline data for calendar view' })
  @ApiQuery({ name: 'date', required: true, description: 'Date for timeline (YYYY-MM-DD)' })
  @ApiQuery({ name: 'viewType', required: true, enum: ['day', 'week', 'month'] })
  @ApiQuery({ name: 'hotelId', required: true })
  @ApiQuery({ name: 'roomIds', required: false, type: [String] })
  @ApiQuery({ name: 'floors', required: false, type: [Number] })
  @ApiResponse({ status: 200, description: 'Room timeline data retrieved successfully.', type: RoomTimelineResponseDto })
  async getRoomTimeline(
    @Query('date') date: string,
    @Query('viewType') viewType: 'day' | 'week' | 'month',
    @Query('hotelId', ParseUUIDPipe) hotelId: string,
    @Query('roomIds') roomIds?: string | string[],
    @Query('floors') floors?: string | string[],
  ) {
    return this.sendRequest('rooms.timeline.get', {
      date,
      viewType,
      hotelId,
      roomIds: roomIds ? (Array.isArray(roomIds) ? roomIds : [roomIds]) : undefined,
      floors: floors ? (Array.isArray(floors) ? floors.map(f => parseInt(String(f))) : [parseInt(String(floors))]) : undefined,
    });
  }

  @Get('timeline/stats')
  @Permissions('rooms.timeline.read_stats')
  @ApiOperation({ summary: 'Get timeline statistics (occupancy, availability, etc.)' })
  @ApiQuery({ name: 'date', required: true })
  @ApiQuery({ name: 'hotelId', required: true })
  async getTimelineStats(
    @Query('date') date: string,
    @Query('hotelId', ParseUUIDPipe) hotelId: string,
  ) {
    return this.sendRequest('rooms.timeline.stats', { date, hotelId });
  }

  // === ROOM STATUS MANAGEMENT ===

  @Patch(':roomId/status')
  @Permissions('rooms.status.update')
  @ApiOperation({ summary: 'Update room status' })
  @ApiParam({ name: 'roomId', description: 'Room ID' })
  @ApiBody({ type: UpdateRoomStatusDto })
  @ApiResponse({ status: 200, description: 'Room status updated successfully.', type: RoomStatusUpdateResponseDto })
  async updateRoomStatus(
    @Param('roomId', ParseUUIDPipe) roomId: string,
    @Body() updateDto: UpdateRoomStatusDto,
  ) {
    return this.sendRequest('rooms.status.update', {
      roomId,
      ...updateDto,
    });
  }

  @Get(':roomId/status-history')
  @Permissions('rooms.status.read_history')
  @ApiOperation({ summary: 'Get room status transition history' })
  @ApiParam({ name: 'roomId', description: 'Room ID' })
  @ApiQuery({ name: 'from', required: false, description: 'Start date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'to', required: false, description: 'End date (YYYY-MM-DD)' })
  async getRoomStatusHistory(
    @Param('roomId', ParseUUIDPipe) roomId: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.sendRequest('rooms.status.history', {
      roomId,
      from,
      to,
    });
  }

  @Get('status-overview')
  @Permissions('rooms.status.read')
  @ApiOperation({ summary: 'Get comprehensive room status overview for hotel with search and filter options' })
  @ApiQuery({ name: 'hotelId', required: true, description: 'Hotel ID' })
  @ApiQuery({ name: 'date', required: false, description: 'Date for status overview (YYYY-MM-DD), defaults to today' })
  @ApiQuery({ name: 'roomNumber', required: false, description: 'Search by room number (partial match)' })
  @ApiQuery({ name: 'roomType', required: false, description: 'Filter by room type name or ID' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter by room status (AVAILABLE, OCCUPIED, CLEANING, MAINTENANCE, OUT_OF_ORDER)' })
  @ApiResponse({
    status: 200,
    description: 'Room status overview retrieved successfully.',
    schema: {
      type: 'object',
      properties: {
        date: { type: 'string', format: 'date' },
        hotelId: { type: 'string', format: 'uuid' },
        summary: {
          type: 'object',
          properties: {
            totalRooms: { type: 'number' },
            available: { type: 'number' },
            occupied: { type: 'number' },
            outOfOrder: { type: 'number' },
            cleaning: { type: 'number' },
            maintenance: { type: 'number' }
          }
        },
        roomsByStatus: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              roomId: { type: 'string', format: 'uuid' },
              roomNumber: { type: 'string' },
              floor: { type: 'number' },
              roomType: { type: 'string' },
              status: { type: 'string' },
              currentBooking: { type: 'object' },
              nextBooking: { type: 'object' },
              cleaningStatus: { type: 'string' },
              maintenanceScheduled: { type: 'boolean' }
            }
          }
        }
      }
    }
  })
  async getRoomStatusOverview(
    @Query('hotelId', ParseUUIDPipe) hotelId: string,
    @Query('date') date?: string,
    @Query('roomNumber') roomNumber?: string,
    @Query('roomType') roomType?: string,
    @Query('status') status?: string,
  ) {
    return this.sendRequest('rooms.status.overview', {
      hotelId,
      date: date || new Date().toISOString().split('T')[0],
      roomNumber,
      roomType,
      status,
    });
  }

  // === QUICK BOOKING ENDPOINTS ===

  @Post('quick-booking')
  @Permissions('bookings.create')
  @ApiOperation({ summary: 'Create quick booking from timeline' })
  @ApiBody({ type: QuickBookingDto })
  @ApiResponse({ status: 201, description: 'Quick booking created successfully.' })
  async createQuickBooking(@Body() bookingDto: QuickBookingDto) {
    return this.sendRequest('bookings.quick.create', bookingDto);
  }

  @Get('availability/check')
  @Permissions('rooms.availability.check')
  @ApiOperation({ summary: 'Check room availability for specific time period' })
  @ApiQuery({ name: 'roomId', required: true })
  @ApiQuery({ name: 'checkIn', required: true, description: 'Check-in datetime (ISO)' })
  @ApiQuery({ name: 'checkOut', required: true, description: 'Check-out datetime (ISO)' })
  async checkRoomAvailability(
    @Query('roomId', ParseUUIDPipe) roomId: string,
    @Query('checkIn') checkIn: string,
    @Query('checkOut') checkOut: string,
  ) {
    return this.sendRequest('rooms.availability.check', {
      roomId,
      checkIn,
      checkOut,
    });
  }

  // === CLEANING TIME CONFIGURATION ===

  @Get('cleaning-config/:hotelId')
  @Permissions('rooms.cleaning.read_config')
  @ApiOperation({ summary: 'Get hotel cleaning time configuration' })
  @ApiParam({ name: 'hotelId', description: 'Hotel ID' })
  async getCleaningConfig(@Param('hotelId', ParseUUIDPipe) hotelId: string) {
    return this.sendRequest('rooms.cleaning.config.get', { hotelId });
  }

  @Post('cleaning-config')
  @Permissions('rooms.cleaning.update_config')
  @ApiOperation({ summary: 'Update hotel cleaning time configuration' })
  @ApiBody({ type: CleaningTimeConfigDto })
  @ApiResponse({ status: 200, description: 'Cleaning configuration updated successfully.', type: UpdateCleaningConfigurationResponseDto })
  async updateCleaningConfig(@Body() configDto: CleaningTimeConfigDto) {
    return this.sendRequest('rooms.cleaning.config.update', configDto);
  }

  // === ROOM ASSIGNMENT OPTIMIZATION ===

  @Post('assign/optimize')
  @Permissions('rooms.assignment.optimize')
  @ApiOperation({ summary: 'Get optimized room assignment suggestions' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        hotelId: { type: 'string', format: 'uuid' },
        checkIn: { type: 'string', format: 'date-time' },
        checkOut: { type: 'string', format: 'date-time' },
        guestCount: { type: 'number' },
        guestPreferences: { type: 'array', items: { type: 'string' } },
        roomType: { type: 'string' },
      },
    },
  })
  async getOptimizedRoomAssignment(@Body() assignmentData: RoomAssignmentOptimizationDto) {
    return this.sendRequest('rooms.assignment.optimize', assignmentData);
  }

  // === MAINTENANCE SCHEDULING ===

  @Get(':roomId/maintenance')
  @Permissions('rooms.maintenance.read')
  @ApiOperation({ summary: 'Get room maintenance schedule' })
  @ApiParam({ name: 'roomId', description: 'Room ID' })
  async getRoomMaintenance(@Param('roomId', ParseUUIDPipe) roomId: string) {
    return this.sendRequest('rooms.maintenance.get', { roomId });
  }

  @Post(':roomId/maintenance')
  @Permissions('rooms.maintenance.schedule')
  @ApiOperation({ summary: 'Schedule room maintenance' })
  @ApiParam({ name: 'roomId', description: 'Room ID' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        type: { type: 'string', enum: ['ROUTINE', 'REPAIR', 'DEEP_CLEAN', 'INSPECTION'] },
        scheduledDate: { type: 'string', format: 'date-time' },
        estimatedDuration: { type: 'number' },
        description: { type: 'string' },
        priority: { type: 'string', enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] },
      },
    },
  })
  async scheduleRoomMaintenance(
    @Param('roomId', ParseUUIDPipe) roomId: string,
    @Body() maintenanceData: RoomMaintenanceDto,
  ) {
    return this.sendRequest('rooms.maintenance.schedule', {
      ...maintenanceData,
      roomId, // Override DTO roomId with URL parameter roomId
    });
  }

  // === ROOM ANALYTICS ===

  @Get('analytics/occupancy')
  @Permissions('rooms.analytics.read')
  @ApiOperation({ summary: 'Get room occupancy analytics' })
  @ApiQuery({ name: 'hotelId', required: true })
  @ApiQuery({ name: 'from', required: false, description: 'Start date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'to', required: false, description: 'End date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'groupBy', required: false, enum: ['hour', 'day', 'week', 'month'] })
  async getRoomOccupancyAnalytics(
    @Query('hotelId', ParseUUIDPipe) hotelId: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('groupBy') groupBy?: 'hour' | 'day' | 'week' | 'month',
  ) {
    return this.sendRequest('rooms.analytics.occupancy', {
      hotelId,
      from,
      to,
      groupBy: groupBy || 'day',
    });
  }

  @Get('analytics/turnover')
  @Permissions('rooms.analytics.read')
  @ApiOperation({ summary: 'Get room turnover time analytics' })
  @ApiQuery({ name: 'hotelId', required: true })
  @ApiQuery({ name: 'from', required: false })
  @ApiQuery({ name: 'to', required: false })
  async getRoomTurnoverAnalytics(
    @Query('hotelId', ParseUUIDPipe) hotelId: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.sendRequest('rooms.analytics.turnover', {
      hotelId,
      from,
      to,
    });
  }

  @Get('analytics/comprehensive')
  @Permissions('rooms.analytics.read')
  @ApiOperation({ summary: 'Get comprehensive room analytics with overview, trends, and performance metrics' })
  @ApiQuery({ name: 'hotelId', required: true })
  @ApiQuery({ name: 'startDate', required: true, description: 'Start date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'endDate', required: true, description: 'End date (YYYY-MM-DD)' })
  @ApiResponse({
    status: 200,
    description: 'Comprehensive room analytics retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        overview: {
          type: 'object',
          properties: {
            totalRooms: { type: 'number' },
            availableRooms: { type: 'number' },
            occupiedRooms: { type: 'number' },
            outOfOrderRooms: { type: 'number' },
            occupancyRate: { type: 'number' },
            adr: { type: 'number', description: 'Average Daily Rate' },
            revpar: { type: 'number', description: 'Revenue Per Available Room' },
            totalRevenue: { type: 'number' },
            avgLengthOfStay: { type: 'number' },
            checkoutOnTime: { type: 'number' },
            cleaningEfficiency: { type: 'number' }
          }
        },
        trends: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              date: { type: 'string' },
              occupancyRate: { type: 'number' },
              adr: { type: 'number' },
              revpar: { type: 'number' },
              revenue: { type: 'number' },
              availableRooms: { type: 'number' },
              occupiedRooms: { type: 'number' }
            }
          }
        },
        roomTypePerformance: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              roomType: { type: 'object' },
              totalRooms: { type: 'number' },
              occupancyRate: { type: 'number' },
              adr: { type: 'number' },
              revpar: { type: 'number' },
              revenue: { type: 'number' },
              avgBookingValue: { type: 'number' }
            }
          }
        }
      }
    }
  })
  async getComprehensiveAnalytics(
    @Query('hotelId', ParseUUIDPipe) hotelId: string,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
  ) {
    return this.sendRequest('rooms.analytics.comprehensive', {
      hotelId,
      startDate,
      endDate,
    });
  }

  @Get('analytics/comparison')
  @Permissions('rooms.analytics.read')
  @ApiOperation({ summary: 'Get analytics comparison between current and previous periods' })
  @ApiQuery({ name: 'hotelId', required: true })
  @ApiQuery({ name: 'startDate', required: true, description: 'Current period start date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'endDate', required: true, description: 'Current period end date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'comparisonPeriod', required: true, enum: ['previous_period', 'previous_year', 'previous_month'] })
  @ApiResponse({
    status: 200,
    description: 'Analytics comparison retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        current: {
          type: 'object',
          properties: {
            occupancyRate: { type: 'number' },
            adr: { type: 'number' },
            revpar: { type: 'number' },
            revenue: { type: 'number' }
          }
        },
        previous: {
          type: 'object',
          properties: {
            occupancyRate: { type: 'number' },
            adr: { type: 'number' },
            revpar: { type: 'number' },
            revenue: { type: 'number' }
          }
        },
        growth: {
          type: 'object',
          properties: {
            occupancyRate: { type: 'number' },
            adr: { type: 'number' },
            revpar: { type: 'number' },
            revenue: { type: 'number' }
          }
        }
      }
    }
  })
  async getAnalyticsComparison(
    @Query('hotelId', ParseUUIDPipe) hotelId: string,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Query('comparisonPeriod') comparisonPeriod: 'previous_period' | 'previous_year' | 'previous_month',
  ) {
    return this.sendRequest('rooms.analytics.comparison', {
      hotelId,
      startDate,
      endDate,
      comparisonPeriod,
    });
  }

  // === ROOM ASSIGNMENT ENDPOINTS ===

  @Post('assignment/assign')
  @Permissions('rooms.assignment.manual')
  @ApiOperation({ summary: 'Assign a specific room to a booking' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        bookingId: { type: 'string', format: 'uuid' },
        roomId: { type: 'string', format: 'uuid' },
      },
      required: ['bookingId', 'roomId']
    }
  })
  async assignRoom(@Body() assignmentData: RoomAssignmentDto, @Request() req: any) {
    return this.sendRequest('rooms.assignment.assign', {
      ...assignmentData,
      assignedBy: req.user?.sub || '00000000-0000-0000-0000-000000000000', // Get user ID from JWT token
    });
  }

  @Post('assignment/auto')
  @Permissions('rooms.assignment.auto')
  @ApiOperation({ summary: 'Auto assign multiple bookings to optimal rooms' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        bookings: { type: 'array', items: { type: 'string', format: 'uuid' } },
        hotelId: { type: 'string', format: 'uuid' },
      },
      required: ['bookings', 'hotelId']
    }
  })
  async autoAssignBookings(@Body() autoAssignmentData: AutoAssignmentDto, @Request() req: any) {
    return this.sendRequest('rooms.assignment.auto', {
      ...autoAssignmentData,
      assignedBy: req.user?.sub || '00000000-0000-0000-0000-000000000000', // Get user ID from JWT token
    });
  }

  @Get('assignment/available')
  @Permissions('rooms.assignment.view')
  @ApiOperation({ summary: 'Get available rooms for manual assignment' })
  @ApiQuery({ name: 'roomTypeId', required: true })
  @ApiQuery({ name: 'hotelId', required: true })
  @ApiQuery({ name: 'checkIn', required: true, description: 'Check-in datetime (ISO)' })
  @ApiQuery({ name: 'checkOut', required: true, description: 'Check-out datetime (ISO)' })
  async getAvailableRooms(
    @Query('roomTypeId', ParseUUIDPipe) roomTypeId: string,
    @Query('hotelId', ParseUUIDPipe) hotelId: string,
    @Query('checkIn') checkIn: string,
    @Query('checkOut') checkOut: string,
  ) {
    return this.sendRequest('rooms.assignment.available', {
      roomTypeId,
      hotelId,
      checkIn,
      checkOut,
    });
  }

  @Post('assignment/unassign')
  @Permissions('rooms.assignment.manual')
  @ApiOperation({ summary: 'Unassign a room from a booking' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        bookingId: { type: 'string', format: 'uuid' },
      },
      required: ['bookingId']
    }
  })
  async unassignRoom(@Body() unassignmentData: RoomUnassignmentDto, @Request() req: any) {
    return this.sendRequest('rooms.assignment.unassign', {
      ...unassignmentData,
      unassignedBy: req.user?.sub || '00000000-0000-0000-0000-000000000000', // Get user ID from JWT token
    });
  }

  // === UNASSIGNED BOOKINGS ENDPOINTS ===

  @Get('unassigned-bookings')
  @Permissions('rooms.assignment.view')
  @ApiOperation({ summary: 'Get unassigned bookings for a hotel' })
  @ApiQuery({ name: 'hotelId', required: true })
  @ApiQuery({ name: 'startDate', required: false, description: 'Start date filter (YYYY-MM-DD)' })
  @ApiQuery({ name: 'endDate', required: false, description: 'End date filter (YYYY-MM-DD)' })
  async getUnassignedBookings(
    @Query('hotelId', ParseUUIDPipe) hotelId: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.sendRequest('bookings.unassigned.get', {
      hotelId,
      startDate,
      endDate,
    });
  }

  // === ROOM SETTINGS ENDPOINTS ===

  @Get('settings/:hotelId')
  @Permissions('rooms.settings.read')
  @ApiOperation({ summary: 'Get room management settings for a hotel' })
  @ApiParam({ name: 'hotelId', description: 'Hotel ID' })
  @ApiResponse({ status: 200, description: 'Room settings retrieved successfully.', type: RoomSettingsResponseDto })
  async getRoomSettings(@Param('hotelId', ParseUUIDPipe) hotelId: string) {
    return this.sendRequest('rooms.settings.get', { hotelId });
  }

  @Post('settings')
  @Permissions('rooms.settings.update')
  @ApiOperation({ summary: 'Update room management settings for a hotel' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        hotelId: { type: 'string', format: 'uuid' },
        defaultCleaningTime: { type: 'number', description: 'Default cleaning time in minutes' },
        checkoutCleanTime: { type: 'number', description: 'Checkout cleaning time in minutes' },
        maintenanceCleanTime: { type: 'number', description: 'Maintenance cleaning time in minutes' },
        deepCleanTime: { type: 'number', description: 'Deep cleaning time in minutes' },
        workingHours: {
          type: 'object',
          properties: {
            start: { type: 'string', example: '06:00' },
            end: { type: 'string', example: '23:00' }
          }
        },
        statusColors: {
          type: 'object',
          description: 'Custom status colors configuration'
        },
        viewPreferences: {
          type: 'object',
          properties: {
            defaultView: { type: 'string', enum: ['day', 'week', 'month'] },
            showGuestNames: { type: 'boolean' },
            showCleaningTimes: { type: 'boolean' },
            showUnassignedBookings: { type: 'boolean' },
            showRoomTypeCapacity: { type: 'boolean' }
          }
        },
        notificationSettings: {
          type: 'object',
          properties: {
            enableRealTime: { type: 'boolean' },
            occupancyThreshold: { type: 'number' },
            maintenanceAlerts: { type: 'boolean' },
            checkoutReminders: { type: 'boolean' }
          }
        }
      },
      required: ['hotelId']
    }
  })
  @ApiResponse({ status: 200, description: 'Room settings updated successfully.', type: UpdateRoomSettingsResponseDto })
  async updateRoomSettings(@Body() settingsData: RoomSettingsDto) {
    return this.sendRequest('rooms.settings.update', settingsData);
  }
}