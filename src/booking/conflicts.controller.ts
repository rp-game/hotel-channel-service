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
import {
  ConflictSwaggerDto,
  ConflictListSwaggerDto,
  ConflictStatsSwaggerDto,
} from './dto/conflict-swagger.dto';
import {
  ConflictListResponseDto,
  ConflictResponseDto,
  ConflictStatsResponseDto,
} from '@hotel/contracts/booking';

/**
 * Conflict Management Controller
 * Handles all booking conflict detection, resolution, and tracking
 */
@ApiTags('Booking Conflicts')
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('conflicts')
export class ConflictsController {
  constructor(private readonly bookingService: BookingService) {}

  /**
   * @endpoint GET /conflicts
   * @summary Get all booking conflicts
   *
   * @swagger_request Query params: tenantId?, hotelId?, status?, severity?, page?, limit?
   * @swagger_response ConflictListSwaggerDto (200)
   *
   * @function_input query: ConflictQueryDto (from @Query), req: any
   * @function_output Promise<ConflictListResponseDto>
   *
   * @nats_pattern booking.conflicts.get
   * @nats_request { tenantId?, hotelId?, status?, page?, limit? }
   * @nats_response GetConflictsNatsResponse
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Controller manually maps NATS response to DTO format (response.data.data and response.data.pagination)
   */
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
    type: ConflictListSwaggerDto,
  })
  @Resource(CasbinResource.ROOMS_BOOKING_CONFLICT)
  @Action(CasbinAction.READ)
  async getConflicts(@Query() query: ConflictQueryDto, @Req() req: any): Promise<ConflictListResponseDto> {
    const tenantId = query.tenantId || req.user?.tenantId;
    const hotelId = query.hotelId || req.user?.hotelId;

    const response = await firstValueFrom(
      this.bookingService.getBookingConflicts({ ...query, tenantId, hotelId }),
    );
    // Map NATS response to DTO
    if (response.success && response.data?.data && response.data?.pagination) {
      return {
        data: response.data.data,
        total: response.data.pagination.total,
        page: response.data.pagination.page,
        limit: response.data.pagination.limit,
      } as unknown as ConflictListResponseDto;
    }
    return { data: [], total: 0, page: 1, limit: 0 } as unknown as ConflictListResponseDto;
  }

  /**
   * @endpoint GET /conflicts/pending
   * @summary Get pending conflicts
   *
   * @swagger_request Query params: hotelId (required)
   * @swagger_response ConflictListSwaggerDto (200)
   *
   * @function_input hotelId: string (from @Query), req: any
   * @function_output Promise<ConflictListResponseDto>
   *
   * @nats_pattern booking.conflicts.pending
   * @nats_request { tenantId?, hotelId? }
   * @nats_response GetPendingConflictsNatsResponse
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Controller manually maps NATS response, auto-injects tenantId from JWT
   */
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
    type: ConflictListSwaggerDto,
  })
  @Resource(CasbinResource.ROOMS_BOOKING_CONFLICT)
  @Action(CasbinAction.READ)
  async getPendingConflicts(@Query('hotelId') hotelId: string, @Req() req: any): Promise<ConflictListResponseDto> {
    const actualHotelId = hotelId || req.user?.hotelId;
    const tenantId = req.user?.tenantId;
    const response = await firstValueFrom(
      this.bookingService.getPendingConflicts({ hotelId: actualHotelId, tenantId }),
    );
    if (response.success && response.data?.data && response.data?.pagination) {
      return {
        data: response.data.data,
        total: response.data.pagination.total,
        page: response.data.pagination.page,
        limit: response.data.pagination.limit,
      } as unknown as ConflictListResponseDto;
    }
    return { data: [], total: 0, page: 1, limit: 0 } as unknown as ConflictListResponseDto;
  }

  /**
   * @endpoint GET /conflicts/critical
   * @summary Get critical conflicts
   *
   * @swagger_request Query params: hotelId (required)
   * @swagger_response ConflictListSwaggerDto (200)
   *
   * @function_input hotelId: string (from @Query), req: any
   * @function_output Promise<ConflictListResponseDto>
   *
   * @nats_pattern booking.conflicts.critical
   * @nats_request { tenantId?, hotelId? }
   * @nats_response GetCriticalConflictsNatsResponse
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Controller manually maps NATS response, auto-injects tenantId from JWT
   */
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
    type: ConflictListSwaggerDto,
  })
  @Resource(CasbinResource.ROOMS_BOOKING_CONFLICT)
  @Action(CasbinAction.READ)
  async getCriticalConflicts(@Query('hotelId') hotelId: string, @Req() req: any): Promise<ConflictListResponseDto> {
    const actualHotelId = hotelId || req.user?.hotelId;
    const tenantId = req.user?.tenantId;
    const response = await firstValueFrom(
      this.bookingService.getCriticalConflicts({ hotelId: actualHotelId, tenantId }),
    );
    if (response.success && response.data?.data && response.data?.pagination) {
      return {
        data: response.data.data,
        total: response.data.pagination.total,
        page: response.data.pagination.page,
        limit: response.data.pagination.limit,
      } as unknown as ConflictListResponseDto;
    }
    return { data: [], total: 0, page: 1, limit: 0 } as unknown as ConflictListResponseDto;
  }

  /**
   * @endpoint GET /conflicts/stats
   * @summary Get conflict statistics
   *
   * @swagger_request Query params: hotelId (required)
   * @swagger_response ConflictStatsSwaggerDto (200)
   *
   * @function_input hotelId: string (from @Query), req: any
   * @function_output Promise<ConflictStatsResponseDto>
   *
   * @nats_pattern booking.conflicts.stats
   * @nats_request { tenantId?, hotelId?, startDate?, endDate? }
   * @nats_response GetConflictStatsNatsResponse
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Controller directly returns response.data as ConflictStatsResponseDto
   */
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
    type: ConflictStatsSwaggerDto,
  })
  @Resource(CasbinResource.ROOMS_BOOKING_CONFLICT)
  @Action(CasbinAction.READ)
  async getConflictStats(@Query('hotelId') hotelId: string, @Req() req: any): Promise<ConflictStatsResponseDto> {
    const actualHotelId = hotelId || req.user?.hotelId;
    const tenantId = req.user?.tenantId;
    const response = await firstValueFrom(
      this.bookingService.getConflictStats({ hotelId: actualHotelId, tenantId }),
    );
    return handleNatsResponse(response, 'Failed to get conflict stats', HttpStatus.INTERNAL_SERVER_ERROR) as unknown as ConflictStatsResponseDto;
  }

  /**
   * @endpoint GET /conflicts/:id
   * @summary Get conflict by ID
   *
   * @swagger_request Path param: id (required)
   * @swagger_response ConflictSwaggerDto (200), 404
   *
   * @function_input id: string (from @Param), req: any
   * @function_output Promise<ConflictResponseDto>
   *
   * @nats_pattern booking.conflict.get_by_id
   * @nats_request { id, tenantId? }
   * @nats_response GetConflictByIdNatsResponse
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Controller directly returns response.data as ConflictResponseDto
   */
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
    type: ConflictSwaggerDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Conflict not found',
  })
  @Resource(CasbinResource.ROOMS_BOOKING_CONFLICT)
  @Action(CasbinAction.READ)
  async getConflictById(@Param('id') id: string, @Req() req: any): Promise<ConflictResponseDto> {
    const tenantId = req.user?.tenantId;
    const response = await firstValueFrom(this.bookingService.getConflictById({ id, tenantId }));
    return handleNatsResponse(response, 'Conflict not found', HttpStatus.NOT_FOUND) as unknown as ConflictResponseDto;
  }

  /**
   * @endpoint POST /conflicts/detect
   * @summary Detect booking conflicts
   *
   * @swagger_request Body: DetectConflictDto
   * @swagger_response ConflictListSwaggerDto (201)
   *
   * @function_input dto: DetectConflictDto (from @Body), req: any
   * @function_output Promise<ConflictListResponseDto>
   *
   * @nats_pattern booking.conflicts.detect
   * @nats_request { tenantId, hotelId, startDate?, endDate?, roomIds? }
   * @nats_response DetectConflictsNatsResponse
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Controller manually maps response.data.conflicts to ConflictListResponseDto format
   */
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
    type: ConflictListSwaggerDto,
  })
  @Resource(CasbinResource.ROOMS_BOOKING_CONFLICT)
  @Action(CasbinAction.CREATE)
  async detectConflicts(@Body() dto: DetectConflictDto, @Req() req: any): Promise<ConflictListResponseDto> {
    const tenantId = dto.tenantId || req.user?.tenantId;
    const hotelId = dto.hotelId || req.user?.hotelId;

    const response = await firstValueFrom(
      this.bookingService.detectConflicts({
        tenantId,
        hotelId,
        startDate: dto.startDate,
        endDate: dto.endDate,
        roomIds: dto.roomIds,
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
   * @endpoint POST /conflicts
   * @summary Create a conflict manually
   *
   * @swagger_request Body: CreateConflictDto
   * @swagger_response ConflictSwaggerDto (201)
   *
   * @function_input dto: CreateConflictDto (from @Body), req: any
   * @function_output Promise<ConflictResponseDto>
   *
   * @nats_pattern booking.conflict.create
   * @nats_request CreateConflictDto (any type in service)
   * @nats_response CreateConflictNatsResponse
   *
   * @contract_match PARTIAL
   * @mismatch_details Service uses 'any' type for request params instead of strongly typed DTO.
   * @verified_date 2026-02-05
   * @notes Controller auto-injects tenantId from JWT
   */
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
    type: ConflictSwaggerDto,
  })
  @Resource(CasbinResource.ROOMS_BOOKING_CONFLICT)
  @Action(CasbinAction.CREATE)
  async createConflict(@Body() dto: CreateConflictDto, @Req() req: any): Promise<ConflictResponseDto> {
    const tenantId = dto.tenantId || req.user?.tenantId;
    const response = await firstValueFrom(
      this.bookingService.createConflict({ ...dto, tenantId }),
    );
    return handleNatsResponse(response, 'Failed to create conflict', HttpStatus.BAD_REQUEST) as unknown as ConflictResponseDto;
  }

  /**
   * @endpoint PUT /conflicts/:id
   * @summary Update a conflict
   *
   * @swagger_request Path param: id (required); Body: UpdateConflictDto
   * @swagger_response ConflictSwaggerDto (200)
   *
   * @function_input id: string (from @Param), dto: UpdateConflictDto (from @Body), req: any
   * @function_output Promise<ConflictResponseDto>
   *
   * @nats_pattern booking.conflict.update
   * @nats_request { id, ...params } (any type in service)
   * @nats_response UpdateConflictNatsResponse
   *
   * @contract_match PARTIAL
   * @mismatch_details Service uses 'any' type for params instead of strongly typed DTO.
   * @verified_date 2026-02-05
   * @notes Controller auto-injects resolvedBy from JWT if not provided
   */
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
    type: ConflictSwaggerDto,
  })
  @Resource(CasbinResource.ROOMS_BOOKING_CONFLICT)
  @Action(CasbinAction.UPDATE)
  async updateConflict(
    @Param('id') id: string,
    @Body() dto: UpdateConflictDto,
    @Req() req: any,
  ): Promise<ConflictResponseDto> {
    if (!dto.resolvedBy && req.user?.id) {
      dto.resolvedBy = req.user.id;
    }

    const response = await firstValueFrom(
      this.bookingService.updateConflict(id, dto),
    );
    return handleNatsResponse(response, 'Failed to update conflict', HttpStatus.NOT_FOUND) as unknown as ConflictResponseDto;
  }

  /**
   * @endpoint DELETE /conflicts/:id
   * @summary Delete a conflict
   *
   * @swagger_request Path param: id (required)
   * @swagger_response { deleted: boolean } (200)
   *
   * @function_input id: string (from @Param), req: any
   * @function_output Promise<{ deleted: boolean }>
   *
   * @nats_pattern booking.conflict.delete
   * @nats_request { id, tenantId }
   * @nats_response DeleteConflictNatsResponse
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Controller auto-injects tenantId from JWT, uses handleNatsResponse utility
   */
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
    schema: { type: 'object', properties: { deleted: { type: 'boolean' } } },
  })
  @Resource(CasbinResource.ROOMS_BOOKING_CONFLICT)
  @Action(CasbinAction.DELETE)
  async deleteConflict(@Param('id') id: string, @Req() req: any): Promise<{ deleted: boolean }> {
    const tenantId = req.user?.tenantId;
    const response = await firstValueFrom(this.bookingService.deleteConflict(id, tenantId));
    return handleNatsResponse(
      response,
      'Failed to delete conflict',
      HttpStatus.BAD_REQUEST,
    );
  }
}
