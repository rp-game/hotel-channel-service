import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiBody,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource, CasbinAction } from '../casbin/interfaces/casbin.constants';
import { BookingService } from './booking.service';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { firstValueFrom } from 'rxjs';
import {
  ConflictQueryDto,
  DetectConflictDto,
  CreateConflictDto,
  UpdateConflictDto,
} from './dto/conflict-query.dto';

/**
 * Conflict Management Controller
 * Handles all booking conflict detection, resolution, and tracking
 */
@ApiTags('Booking Conflicts')
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('conflicts')
export class ConflictsController {
  constructor(private readonly bookingService: BookingService) {}

  @Get()
  @ApiOperation({
    summary: 'Get all booking conflicts',
    description: 'Retrieve list of booking conflicts with optional filtering by status, severity, hotel, etc.',
  })
  @ApiQuery({
    name: 'tenantId',
    required: false,
    type: String,
    description: 'Filter by tenant ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @ApiQuery({
    name: 'hotelId',
    required: false,
    type: String,
    description: 'Filter by hotel ID',
    example: '123e4567-e89b-12d3-a456-426614174001',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: ['PENDING', 'IN_PROGRESS', 'RESOLVED', 'ESCALATED', 'CANCELLED'],
    description: 'Filter by conflict status',
    example: 'PENDING',
  })
  @ApiQuery({
    name: 'severity',
    required: false,
    enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
    description: 'Filter by severity level',
    example: 'HIGH',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    description: 'Page number for pagination',
    example: 1,
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Number of items per page',
    example: 20,
  })
  @ApiResponse({
    status: 200,
    description: 'List of conflicts retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        data: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string', format: 'uuid' },
              tenantId: { type: 'string', format: 'uuid' },
              hotelId: { type: 'string', format: 'uuid' },
              conflictType: { type: 'string', enum: ['DOUBLE_BOOKING', 'MAINTENANCE_OVERLAP'] },
              severity: { type: 'string', enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] },
              status: { type: 'string', enum: ['PENDING', 'IN_PROGRESS', 'RESOLVED', 'ESCALATED', 'CANCELLED'] },
              roomId: { type: 'string', format: 'uuid' },
              roomNumber: { type: 'string' },
              conflictDate: { type: 'string', format: 'date' },
              primaryBookingId: { type: 'string', format: 'uuid' },
              conflictingBookingIds: { type: 'array', items: { type: 'string', format: 'uuid' } },
              totalGuestsAffected: { type: 'number' },
              hoursUntilImpact: { type: 'number' },
              detectedAt: { type: 'string', format: 'date-time' },
              detectedBy: { type: 'string' },
              resolutionType: { type: 'string', enum: ['UPGRADE', 'RELOCATE', 'COMPENSATE'], nullable: true },
              resolvedAt: { type: 'string', format: 'date-time', nullable: true },
              resolvedBy: { type: 'string', format: 'uuid', nullable: true },
              estimatedCost: { type: 'number', nullable: true },
              actualCost: { type: 'number', nullable: true },
              createdAt: { type: 'string', format: 'date-time' },
              updatedAt: { type: 'string', format: 'date-time' },
            },
          },
        },
        pagination: {
          type: 'object',
          properties: {
            page: { type: 'number' },
            limit: { type: 'number' },
            total: { type: 'number' },
            totalPages: { type: 'number' },
          },
        },
      },
    },
  })
  @Resource(CasbinResource.ROOMS_BOOKING_CONFLICT)
  @Action(CasbinAction.READ)
  async getConflicts(@Query() query: ConflictQueryDto, @Req() req: any) {
    const tenantId = query.tenantId || req.user?.tenantId;
    const hotelId = query.hotelId || req.user?.hotelId;

    const response = await firstValueFrom(
      this.bookingService.getBookingConflicts({ ...query, tenantId, hotelId }),
    );
    return handleNatsResponse(
      response,
      'Failed to get conflicts',
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }

  @Get('pending')
  @ApiOperation({
    summary: 'Get pending conflicts',
    description: 'Retrieve all pending conflicts for a hotel, sorted by priority',
  })
  @ApiQuery({
    name: 'hotelId',
    required: true,
    type: String,
    description: 'Hotel ID',
    example: '123e4567-e89b-12d3-a456-426614174001',
  })
  @ApiResponse({
    status: 200,
    description: 'Pending conflicts retrieved successfully with priority scoring',
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          conflictType: { type: 'string' },
          severity: { type: 'string' },
          status: { type: 'string' },
          roomNumber: { type: 'string' },
          conflictDate: { type: 'string' },
          hoursUntilImpact: { type: 'number' },
          priority: { type: 'number', description: 'Calculated priority score' },
          urgency: { type: 'string', description: 'Urgency level (CRITICAL, HIGH, MEDIUM, LOW)' },
          resolutionDeadline: { type: 'string', format: 'date-time' },
        },
      },
    },
  })
  @Resource(CasbinResource.ROOMS_BOOKING_CONFLICT)
  @Action(CasbinAction.READ)
  async getPendingConflicts(@Query('hotelId') hotelId: string, @Req() req: any) {
    const actualHotelId = hotelId || req.user?.hotelId;
    const response = await firstValueFrom(
      this.bookingService.getPendingConflicts(actualHotelId),
    );
    return handleNatsResponse(
      response,
      'Failed to get pending conflicts',
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }

  @Get('critical')
  @ApiOperation({
    summary: 'Get critical conflicts',
    description: 'Retrieve conflicts with CRITICAL severity that need immediate attention',
  })
  @ApiQuery({
    name: 'hotelId',
    required: true,
    type: String,
    description: 'Hotel ID',
  })
  @ApiResponse({
    status: 200,
    description: 'Critical conflicts retrieved successfully',
  })
  @Resource(CasbinResource.ROOMS_BOOKING_CONFLICT)
  @Action(CasbinAction.READ)
  async getCriticalConflicts(@Query('hotelId') hotelId: string, @Req() req: any) {
    const actualHotelId = hotelId || req.user?.hotelId;
    const response = await firstValueFrom(
      this.bookingService.getCriticalConflicts(actualHotelId),
    );
    return handleNatsResponse(
      response,
      'Failed to get critical conflicts',
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }

  @Get('stats')
  @ApiOperation({
    summary: 'Get conflict statistics',
    description: 'Retrieve conflict statistics for dashboard',
  })
  @ApiQuery({
    name: 'hotelId',
    required: true,
    type: String,
    description: 'Hotel ID',
  })
  @ApiResponse({
    status: 200,
    description: 'Statistics retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        pending: { type: 'number', description: 'Number of pending conflicts' },
        inProgress: { type: 'number', description: 'Number of conflicts in progress' },
        resolved: { type: 'number', description: 'Number of resolved conflicts' },
        critical: { type: 'number', description: 'Number of critical severity conflicts' },
        total: { type: 'number', description: 'Total number of conflicts' },
      },
    },
  })
  @Resource(CasbinResource.ROOMS_BOOKING_CONFLICT)
  @Action(CasbinAction.READ)
  async getConflictStats(@Query('hotelId') hotelId: string, @Req() req: any) {
    const actualHotelId = hotelId || req.user?.hotelId;
    const tenantId = req.user?.tenantId;
    const response = await firstValueFrom(
      this.bookingService.getConflictStats(actualHotelId, tenantId),
    );
    return handleNatsResponse(
      response,
      'Failed to get conflict statistics',
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get conflict by ID',
    description: 'Retrieve detailed information about a specific conflict',
  })
  @ApiParam({
    name: 'id',
    type: String,
    description: 'Conflict ID',
    example: '123e4567-e89b-12d3-a456-426614174002',
  })
  @ApiResponse({
    status: 200,
    description: 'Conflict details retrieved successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'Conflict not found',
  })
  @Resource(CasbinResource.ROOMS_BOOKING_CONFLICT)
  @Action(CasbinAction.READ)
  async getConflictById(@Param('id') id: string) {
    const response = await firstValueFrom(this.bookingService.getConflictById(id));
    return handleNatsResponse(response, 'Conflict not found', HttpStatus.NOT_FOUND);
  }

  @Post('detect')
  @ApiOperation({
    summary: 'Detect booking conflicts',
    description: 'Scan bookings within a date range to detect conflicts and create conflict records',
  })
  @ApiBody({
    type: DetectConflictDto,
    description: 'Conflict detection parameters',
    examples: {
      example1: {
        summary: 'Detect conflicts for a hotel',
        value: {
          tenantId: '123e4567-e89b-12d3-a456-426614174000',
          hotelId: '123e4567-e89b-12d3-a456-426614174001',
          startDate: '2024-07-01',
          endDate: '2024-07-31',
        },
      },
      example2: {
        summary: 'Detect conflicts for specific rooms',
        value: {
          tenantId: '123e4567-e89b-12d3-a456-426614174000',
          hotelId: '123e4567-e89b-12d3-a456-426614174001',
          startDate: '2024-07-01',
          endDate: '2024-07-31',
          roomIds: ['room-uuid-1', 'room-uuid-2'],
        },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: 'Conflicts detected and created successfully',
    schema: {
      type: 'object',
      properties: {
        conflicts: {
          type: 'array',
          items: { type: 'object' },
          description: 'Array of detected conflicts',
        },
        totalConflicts: { type: 'number' },
        highSeverityCount: { type: 'number' },
        summary: {
          type: 'object',
          properties: {
            doubleBookings: { type: 'number' },
            maintenanceOverlaps: { type: 'number' },
            totalRoomsAffected: { type: 'number' },
          },
        },
      },
    },
  })
  @Resource(CasbinResource.ROOMS_BOOKING_CONFLICT)
  @Action(CasbinAction.CREATE)
  async detectConflicts(@Body() dto: DetectConflictDto, @Req() req: any) {
    const tenantId = dto.tenantId || req.user?.tenantId;
    const hotelId = dto.hotelId || req.user?.hotelId;

    const response = await firstValueFrom(
      this.bookingService.detectConflicts(tenantId, hotelId, {
        start: dto.startDate,
        end: dto.endDate,
        roomIds: dto.roomIds,
      }),
    );
    return handleNatsResponse(
      response,
      'Failed to detect conflicts',
      HttpStatus.BAD_REQUEST,
    );
  }

  @Post()
  @ApiOperation({
    summary: 'Create a conflict manually',
    description: 'Manually create a conflict record (usually conflicts are auto-detected)',
  })
  @ApiBody({
    type: CreateConflictDto,
    description: 'Conflict creation data',
  })
  @ApiResponse({
    status: 201,
    description: 'Conflict created successfully',
  })
  @Resource(CasbinResource.ROOMS_BOOKING_CONFLICT)
  @Action(CasbinAction.CREATE)
  async createConflict(@Body() dto: CreateConflictDto, @Req() req: any) {
    const tenantId = dto.tenantId || req.user?.tenantId;
    const response = await firstValueFrom(
      this.bookingService.createConflict({ ...dto, tenantId }),
    );
    return handleNatsResponse(
      response,
      'Failed to create conflict',
      HttpStatus.BAD_REQUEST,
    );
  }

  @Put(':id')
  @ApiOperation({
    summary: 'Update a conflict',
    description: 'Update conflict status, resolution details, or other fields',
  })
  @ApiParam({
    name: 'id',
    type: String,
    description: 'Conflict ID',
  })
  @ApiBody({
    type: UpdateConflictDto,
    description: 'Fields to update',
    examples: {
      example1: {
        summary: 'Mark as resolved',
        value: {
          status: 'RESOLVED',
          resolutionType: 'UPGRADE',
          resolvedBy: 'user-uuid',
          resolutionNotes: 'Guest upgraded to deluxe room',
          actualCost: 150.0,
        },
      },
      example2: {
        summary: 'Update status to in progress',
        value: {
          status: 'IN_PROGRESS',
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Conflict updated successfully',
  })
  @Resource(CasbinResource.ROOMS_BOOKING_CONFLICT)
  @Action(CasbinAction.UPDATE)
  async updateConflict(
    @Param('id') id: string,
    @Body() dto: UpdateConflictDto,
    @Req() req: any,
  ) {
    if (!dto.resolvedBy && req.user?.id) {
      dto.resolvedBy = req.user.id;
    }

    const response = await firstValueFrom(
      this.bookingService.updateConflict(id, dto),
    );
    return handleNatsResponse(
      response,
      'Failed to update conflict',
      HttpStatus.BAD_REQUEST,
    );
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Delete a conflict',
    description: 'Delete a conflict record (use with caution)',
  })
  @ApiParam({
    name: 'id',
    type: String,
    description: 'Conflict ID',
  })
  @ApiResponse({
    status: 200,
    description: 'Conflict deleted successfully',
  })
  @Resource(CasbinResource.ROOMS_BOOKING_CONFLICT)
  @Action(CasbinAction.DELETE)
  async deleteConflict(@Param('id') id: string) {
    const response = await firstValueFrom(this.bookingService.deleteConflict(id));
    return handleNatsResponse(
      response,
      'Failed to delete conflict',
      HttpStatus.BAD_REQUEST,
    );
  }
}
