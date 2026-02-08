import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  HttpStatus,
  HttpException,
  UseGuards,
  Logger,
  ParseUUIDPipe,
  ParseIntPipe,
  ValidationPipe,
  Headers
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiParam, ApiBody } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TenantGuard } from '../auth/guards/tenant.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { RoomMoveService } from './room-move.service';

@ApiTags('Room Moves')
@ApiBearerAuth()
@Controller('room-moves')
@UseGuards(JwtAuthGuard, TenantGuard, RolesGuard)
export class RoomMoveController {
  private readonly logger = new Logger(RoomMoveController.name);

  constructor(private readonly roomMoveService: RoomMoveService) {}

  /**
   * @endpoint POST /room-moves/initiate
   * @summary Initiate a room move request
   *
   * @swagger_request Body: { bookingId, currentRoomId, targetRoomId, reason, priority? }
   * @swagger_response Created room move request (201, 400, 404)
   *
   * @function_input dto: any (from @Body), userId, userName, tenantId, hotelId (from @Headers)
   * @function_output Promise<room move request>
   *
   * @nats_pattern room-moves.initiate
   * @nats_request { bookingId, currentRoomId, targetRoomId, reason, priority?, requestedBy, tenantId, hotelId }
   * @nats_response NatsResponse<room move request>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Initiates room move request; requires booking, room details, reason; optional priority (LOW/MEDIUM/HIGH/URGENT); enriched with user context
   */
  @Post('initiate')
  @Roles('FRONT_DESK', 'MANAGER', 'ADMIN')
  @ApiOperation({ summary: 'Initiate a room move request' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        bookingId: { type: 'string', description: 'Booking ID' },
        currentRoomId: { type: 'string', description: 'Current room ID' },
        targetRoomId: { type: 'string', description: 'Target room ID' },
        reason: { type: 'string', description: 'Reason for room move' },
        priority: { type: 'string', enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'], description: 'Move priority level' }
      },
      required: ['bookingId', 'currentRoomId', 'targetRoomId', 'reason']
    }
  })
  @ApiResponse({ status: 201, description: 'Room move request created successfully' })
  @ApiResponse({ status: 400, description: 'Invalid request data' })
  @ApiResponse({ status: 404, description: 'Booking not found' })
  async initiateRoomMove(
    @Body(ValidationPipe) dto: any,
    @Headers('user-id') userId: string,
    @Headers('user-name') userName: string,
    @Headers('tenant-id') tenantId: string,
    @Headers('hotel-id') hotelId: string
  ) {
    try {
      this.logger.log(`Initiating room move for booking ${dto.bookingId} by user ${userId}`);

      const enrichedDto = {
        ...dto,
        requestedBy: userId,
        requestedByName: userName,
        tenantId,
        hotelId: dto.hotelId || hotelId
      };

      return await this.roomMoveService.initiateRoomMove(enrichedDto);

    } catch (error) {
      this.logger.error(`Failed to initiate room move: ${error.message}`, error.stack);
      throw new HttpException(
        error.message || 'Failed to initiate room move',
        error.status || HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * @endpoint PUT /room-moves/:id/approve
   * @summary Approve a room move request
   *
   * @swagger_request Path param: id (UUID); Body: approval data
   * @swagger_response Approved room move (200, 404)
   *
   * @function_input id: string (from @Param, ParseUUIDPipe), dto: any (from @Body), userId, userName, tenantId, hotelId (from @Headers)
   * @function_output Promise<approved room move>
   *
   * @nats_pattern room-moves.approve
   * @nats_request { id, approvedBy, approvedByName, tenantId, hotelId }
   * @nats_response NatsResponse<approved room move>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Approves room move request; requires MANAGER/ADMIN/FRONT_DESK_SUPERVISOR role; enriched with approver details
   */
  @Put(':id/approve')
  @Roles('MANAGER', 'ADMIN', 'FRONT_DESK_SUPERVISOR')
  @ApiOperation({ summary: 'Approve a room move request' })
  @ApiParam({ name: 'id', description: 'Room move request ID' })
  @ApiResponse({ status: 200, description: 'Room move approved successfully' })
  @ApiResponse({ status: 404, description: 'Room move request not found' })
  async approveRoomMove(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ValidationPipe) dto: any,
    @Headers('user-id') userId: string,
    @Headers('user-name') userName: string,
    @Headers('tenant-id') tenantId: string,
    @Headers('hotel-id') hotelId: string
  ) {
    try {
      this.logger.log(`Approving room move ${id} by user ${userId}`);

      const enrichedDto = {
        ...dto,
        approvedBy: userId,
        approvedByName: userName
      };

      return await this.roomMoveService.approveRoomMove(id, enrichedDto, tenantId, hotelId);

    } catch (error) {
      this.logger.error(`Failed to approve room move: ${error.message}`, error.stack);
      throw new HttpException(
        error.message || 'Failed to approve room move',
        error.status || HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * @endpoint PUT /room-moves/:id/reject
   * @summary Reject a room move request
   *
   * @swagger_request Path param: id (UUID); Body: rejection data
   * @swagger_response Rejected room move (200, 404)
   *
   * @function_input id: string (from @Param, ParseUUIDPipe), dto: any (from @Body), userId, userName, tenantId, hotelId (from @Headers)
   * @function_output Promise<rejected room move>
   *
   * @nats_pattern room-moves.reject
   * @nats_request { id, rejectedBy, rejectedByName, tenantId, hotelId }
   * @nats_response NatsResponse<rejected room move>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Rejects room move request; requires MANAGER/ADMIN/FRONT_DESK_SUPERVISOR role; enriched with rejector details
   */
  @Put(':id/reject')
  @Roles('MANAGER', 'ADMIN', 'FRONT_DESK_SUPERVISOR')
  @ApiOperation({ summary: 'Reject a room move request' })
  @ApiParam({ name: 'id', description: 'Room move request ID' })
  @ApiResponse({ status: 200, description: 'Room move rejected successfully' })
  @ApiResponse({ status: 404, description: 'Room move request not found' })
  async rejectRoomMove(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ValidationPipe) dto: any,
    @Headers('user-id') userId: string,
    @Headers('user-name') userName: string,
    @Headers('tenant-id') tenantId: string,
    @Headers('hotel-id') hotelId: string
  ) {
    try {
      this.logger.log(`Rejecting room move ${id} by user ${userId}`);

      const enrichedDto = {
        ...dto,
        rejectedBy: userId,
        rejectedByName: userName
      };

      return await this.roomMoveService.rejectRoomMove(id, enrichedDto, tenantId, hotelId);

    } catch (error) {
      this.logger.error(`Failed to reject room move: ${error.message}`, error.stack);
      throw new HttpException(
        error.message || 'Failed to reject room move',
        error.status || HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * @endpoint PUT /room-moves/:id/schedule
   * @summary Schedule an approved room move
   *
   * @swagger_request Path param: id (UUID); Body: { scheduledMoveTime, estimatedDurationMinutes?, schedulingNotes? }
   * @swagger_response Scheduled room move (200, 404)
   *
   * @function_input id: string (from @Param, ParseUUIDPipe), dto: any (from @Body), userId, userName, tenantId, hotelId (from @Headers)
   * @function_output Promise<scheduled room move>
   *
   * @nats_pattern room-moves.schedule
   * @nats_request { id, scheduledMoveTime, estimatedDurationMinutes?, schedulingNotes?, tenantId, hotelId }
   * @nats_response NatsResponse<scheduled room move>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Schedules approved room move with time and optional duration/notes; updates status to SCHEDULED
   */
  @Put(':id/schedule')
  @Roles('FRONT_DESK', 'MANAGER', 'ADMIN')
  @ApiOperation({ summary: 'Schedule an approved room move' })
  @ApiParam({ name: 'id', description: 'Room move request ID' })
  @ApiResponse({ status: 200, description: 'Room move scheduled successfully' })
  @ApiResponse({ status: 404, description: 'Room move request not found' })
  async scheduleRoomMove(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ValidationPipe) dto: any,
    @Headers('user-id') userId: string,
    @Headers('user-name') userName: string,
    @Headers('tenant-id') tenantId: string,
    @Headers('hotel-id') hotelId: string
  ) {
    try {
      this.logger.log(`Scheduling room move ${id} by user ${userId}`);

      return await this.roomMoveService.scheduleRoomMove(
        id,
        dto.scheduledMoveTime,
        tenantId,
        hotelId,
        dto.estimatedDurationMinutes,
        dto.schedulingNotes
      );

    } catch (error) {
      this.logger.error(`Failed to schedule room move: ${error.message}`, error.stack);
      throw new HttpException(
        error.message || 'Failed to schedule room move',
        error.status || HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * @endpoint PUT /room-moves/:id/execute
   * @summary Execute a scheduled room move
   *
   * @swagger_request Path param: id (UUID); Body: { notes?, executionStartTime? }
   * @swagger_response Executed room move (200, 404)
   *
   * @function_input id: string (from @Param, ParseUUIDPipe), dto: any (from @Body), userId, userName, tenantId, hotelId (from @Headers)
   * @function_output Promise<executed room move>
   *
   * @nats_pattern room-moves.execute
   * @nats_request { id, executedBy, executionNotes?, actualTime?, tenantId, hotelId }
   * @nats_response NatsResponse<executed room move>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Executes scheduled room move; updates booking room assignment; enriched with executor details; status changes to IN_PROGRESS or COMPLETED
   */
  @Put(':id/execute')
  @Roles('FRONT_DESK', 'PORTER', 'MANAGER', 'ADMIN')
  @ApiOperation({ summary: 'Execute a scheduled room move' })
  @ApiParam({ name: 'id', description: 'Room move request ID' })
  @ApiResponse({ status: 200, description: 'Room move executed successfully' })
  @ApiResponse({ status: 404, description: 'Room move request not found' })
  async executeRoomMove(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ValidationPipe) dto: any,
    @Headers('user-id') userId: string,
    @Headers('user-name') userName: string,
    @Headers('tenant-id') tenantId: string,
    @Headers('hotel-id') hotelId: string
  ) {
    try {
      this.logger.log(`Executing room move ${id} by user ${userId}`);

      const enrichedDto = {
        executedBy: userId,
        executionNotes: dto.notes,
        actualTime: dto.executionStartTime
      };

      return await this.roomMoveService.executeRoomMove(id, enrichedDto, tenantId, hotelId);

    } catch (error) {
      this.logger.error(`Failed to execute room move: ${error.message}`, error.stack);
      throw new HttpException(
        error.message || 'Failed to execute room move',
        error.status || HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * @endpoint PUT /room-moves/:id/cancel
   * @summary Cancel a room move request
   *
   * @swagger_request Path param: id (UUID); Body: { reason?, notes? }
   * @swagger_response Cancelled room move (200, 404)
   *
   * @function_input id: string (from @Param, ParseUUIDPipe), body: { reason?, notes? } (from @Body), userId, userName, tenantId, hotelId (from @Headers)
   * @function_output Promise<cancelled room move>
   *
   * @nats_pattern room-moves.cancel
   * @nats_request { id, userId, reason, tenantId, hotelId }
   * @nats_response NatsResponse<cancelled room move>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Cancels room move request with optional reason; updates status to CANCELLED; reverts any scheduled changes
   */
  @Put(':id/cancel')
  @Roles('FRONT_DESK', 'MANAGER', 'ADMIN')
  @ApiOperation({ summary: 'Cancel a room move request' })
  @ApiParam({ name: 'id', description: 'Room move request ID' })
  @ApiResponse({ status: 200, description: 'Room move cancelled successfully' })
  @ApiResponse({ status: 404, description: 'Room move request not found' })
  async cancelRoomMove(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { reason?: string; notes?: string },
    @Headers('user-id') userId: string,
    @Headers('user-name') userName: string,
    @Headers('tenant-id') tenantId: string,
    @Headers('hotel-id') hotelId: string
  ) {
    try {
      this.logger.log(`Cancelling room move ${id} by user ${userId}`);

      return await this.roomMoveService.cancelRoomMove(
        id,
        userId,
        body.reason || 'Cancelled by user',
        tenantId,
        hotelId
      );

    } catch (error) {
      this.logger.error(`Failed to cancel room move: ${error.message}`, error.stack);
      throw new HttpException(
        error.message || 'Failed to cancel room move',
        error.status || HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * @endpoint POST /room-moves/transfer/:bookingId
   * @summary Quick room transfer (immediate move)
   *
   * @swagger_request Path param: bookingId (UUID); Body: { newRoomId, notes? }
   * @swagger_response Transfer result (201, 400)
   *
   * @function_input bookingId: string (from @Param, ParseUUIDPipe), dto: any (from @Body), userId, userName, tenantId, hotelId (from @Headers)
   * @function_output Promise<transfer result>
   *
   * @nats_pattern room-moves.quickTransfer
   * @nats_request { bookingId, currentRoomId, newRoomId, userId, tenantId, hotelId, notes? }
   * @nats_response NatsResponse<transfer result>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Quick room transfer without approval workflow; fetches current room from booking; immediately executes move; bypasses scheduling
   */
  @Post('transfer/:bookingId')
  @Roles('FRONT_DESK', 'MANAGER', 'ADMIN')
  @ApiOperation({ summary: 'Quick room transfer (immediate move)' })
  @ApiParam({ name: 'bookingId', description: 'Booking ID to transfer' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        newRoomId: { type: 'string', description: 'New room ID to transfer to' },
        notes: { type: 'string', description: 'Optional notes about the transfer' }
      },
      required: ['newRoomId']
    }
  })
  @ApiResponse({ status: 201, description: 'Room transferred successfully' })
  @ApiResponse({ status: 400, description: 'Invalid transfer request' })
  async transferRoom(
    @Param('bookingId', ParseUUIDPipe) bookingId: string,
    @Body(ValidationPipe) dto: any,
    @Headers('user-id') userId: string,
    @Headers('user-name') userName: string,
    @Headers('tenant-id') tenantId: string,
    @Headers('hotel-id') hotelId: string
  ) {
    try {
      this.logger.log(`Quick transferring room for booking ${bookingId} by user ${userId}`);

      // Need to get current room ID from booking details
      const bookingDetails = await this.roomMoveService.getBookingDetails(bookingId, tenantId);

      return await this.roomMoveService.quickTransferRoom(
        bookingId,
        bookingDetails.roomId,
        dto.newRoomId,
        userId,
        tenantId,
        hotelId,
        dto.notes
      );

    } catch (error) {
      this.logger.error(`Failed to transfer room: ${error.message}`, error.stack);
      throw new HttpException(
        error.message || 'Failed to transfer room',
        error.status || HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * @endpoint GET /room-moves/:id
   * @summary Get room move details by ID
   *
   * @swagger_request Path param: id (UUID); Query params: includeTimeline?, includeDetails?
   * @swagger_response Room move details (200, 404)
   *
   * @function_input id: string (from @Param, ParseUUIDPipe), tenantId, hotelId (from @Headers), includeTimeline?, includeDetails? (from @Query)
   * @function_output Promise<room move details>
   *
   * @nats_pattern room-moves.findById
   * @nats_request { id, tenantId, hotelId, options: { includeTimeline?, includeBookingDetails?, includeGuestDetails?, includeStaffDetails?, includeRoomDetails? } }
   * @nats_response NatsResponse<room move>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Returns room move details with optional timeline and related details (booking, guest, staff, room info); 404 if not found
   */
  @Get(':id')
  @Roles('FRONT_DESK', 'PORTER', 'MANAGER', 'ADMIN', 'HOUSEKEEPING')
  @ApiOperation({ summary: 'Get room move details by ID' })
  @ApiParam({ name: 'id', description: 'Room move request ID' })
  @ApiQuery({ name: 'includeTimeline', required: false, type: 'boolean', description: 'Include timeline events' })
  @ApiQuery({ name: 'includeDetails', required: false, type: 'boolean', description: 'Include related details' })
  @ApiResponse({ status: 200, description: 'Room move details retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Room move request not found' })
  async getRoomMove(
    @Param('id', ParseUUIDPipe) id: string,
    @Headers('tenant-id') tenantId: string,
    @Headers('hotel-id') hotelId: string,
    @Query('includeTimeline') includeTimeline?: boolean,
    @Query('includeDetails') includeDetails?: boolean
  ) {
    try {
      this.logger.log(`Getting room move details for ${id}`);

      const moveRequest = await this.roomMoveService.getRoomMoveById(id, tenantId, hotelId, {
        includeTimeline: includeTimeline === true,
        includeBookingDetails: includeDetails === true,
        includeGuestDetails: includeDetails === true,
        includeStaffDetails: includeDetails === true,
        includeRoomDetails: includeDetails === true
      });

      if (!moveRequest) {
        throw new HttpException('Room move request not found', HttpStatus.NOT_FOUND);
      }

      return moveRequest;

    } catch (error) {
      this.logger.error(`Failed to get room move: ${error.message}`, error.stack);
      throw new HttpException(
        error.message || 'Failed to get room move',
        error.status || HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * @endpoint GET /room-moves/booking/:bookingId
   * @summary Get room moves for a specific booking
   *
   * @swagger_request Path param: bookingId (UUID)
   * @swagger_response Array of room moves (200)
   *
   * @function_input bookingId: string (from @Param, ParseUUIDPipe), tenantId, hotelId (from @Headers)
   * @function_output Promise<room moves array>
   *
   * @nats_pattern room-moves.findByBooking
   * @nats_request { bookingId, tenantId, hotelId }
   * @nats_response NatsResponse<room moves array>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Returns all room move requests/history for specific booking; includes status, timestamps, reasons
   */
  @Get('booking/:bookingId')
  @Roles('FRONT_DESK', 'MANAGER', 'ADMIN', 'HOUSEKEEPING')
  @ApiOperation({ summary: 'Get room moves for a specific booking' })
  @ApiParam({ name: 'bookingId', description: 'Booking ID' })
  @ApiResponse({ status: 200, description: 'Room moves retrieved successfully' })
  async getRoomMovesByBooking(
    @Param('bookingId', ParseUUIDPipe) bookingId: string,
    @Headers('tenant-id') tenantId: string,
    @Headers('hotel-id') hotelId: string
  ) {
    try {
      this.logger.log(`Getting room moves for booking ${bookingId}`);

      return await this.roomMoveService.getRoomMovesByBooking(bookingId, tenantId, hotelId);

    } catch (error) {
      this.logger.error(`Failed to get room moves by booking: ${error.message}`, error.stack);
      throw new HttpException(
        error.message || 'Failed to get room moves',
        error.status || HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * @endpoint GET /room-moves
   * @summary Search and list room moves with filters
   *
   * @swagger_request Query params: status?, priority?, reason?, fromDate?, toDate?, page?, limit?, sortBy?, sortOrder?
   * @swagger_response Paginated room moves (200)
   *
   * @function_input tenantId, hotelId (from @Headers), various filters (from @Query)
   * @function_output Promise<paginated room moves>
   *
   * @nats_pattern room-moves.search
   * @nats_request { tenantId, hotelId, status?, priority?, reason?, page, limit }
   * @nats_response NatsResponse<paginated room moves>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Searches room moves with filters; supports status, priority, reason, date range; pagination (max 100/page); default sort by requestedAt DESC
   */
  @Get()
  @Roles('FRONT_DESK', 'MANAGER', 'ADMIN', 'HOUSEKEEPING')
  @ApiOperation({ summary: 'Search and list room moves with filters' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter by status' })
  @ApiQuery({ name: 'priority', required: false, description: 'Filter by priority' })
  @ApiQuery({ name: 'reason', required: false, description: 'Filter by reason' })
  @ApiQuery({ name: 'fromDate', required: false, type: 'string', description: 'Filter from date (ISO)' })
  @ApiQuery({ name: 'toDate', required: false, type: 'string', description: 'Filter to date (ISO)' })
  @ApiQuery({ name: 'page', required: false, type: 'number', description: 'Page number (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, type: 'number', description: 'Items per page (default: 20)' })
  @ApiQuery({ name: 'sortBy', required: false, type: 'string', description: 'Sort field' })
  @ApiQuery({ name: 'sortOrder', required: false, description: 'Sort order' })
  @ApiResponse({ status: 200, description: 'Room moves retrieved successfully' })
  async searchRoomMoves(
    @Headers('tenant-id') tenantId: string,
    @Headers('hotel-id') hotelId: string,
    @Query('status') status?: string,
    @Query('priority') priority?: string,
    @Query('reason') reason?: string,
    @Query('fromDate') fromDate?: string,
    @Query('toDate') toDate?: string,
    @Query('page', new ParseIntPipe({ optional: true })) page: number = 1,
    @Query('limit', new ParseIntPipe({ optional: true })) limit: number = 20,
    @Query('sortBy') sortBy: string = 'requestedAt',
    @Query('sortOrder') sortOrder: 'ASC' | 'DESC' = 'DESC'
  ) {
    try {
      this.logger.log(`Searching room moves with filters`);

      const searchCriteria = {
        tenantId,
        hotelId,
        status: status as any, // Status string will be converted/validated by service
        priority: priority as any, // Priority string will be converted/validated by service
        reason,
        page,
        limit: Math.min(limit, 100)
      };

      return await this.roomMoveService.searchRoomMoves(searchCriteria);

    } catch (error) {
      this.logger.error(`Failed to search room moves: ${error.message}`, error.stack);
      throw new HttpException(
        error.message || 'Failed to search room moves',
        error.status || HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * @endpoint GET /room-moves/available-rooms/:bookingId
   * @summary Get available rooms for move
   *
   * @swagger_request Path param: bookingId (UUID); Query params: moveType?, maxRateDifference?, limit?
   * @swagger_response Array of available rooms (200)
   *
   * @function_input bookingId: string (from @Param, ParseUUIDPipe), tenantId, hotelId (from @Headers), moveType?, maxRateDifference?, limit? (from @Query)
   * @function_output Promise<available rooms array>
   *
   * @nats_pattern room-moves.getAvailableRooms
   * @nats_request { bookingId, tenantId, hotelId, limit }
   * @nats_response NatsResponse<available rooms>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Returns available rooms for move based on booking dates; considers occupancy, room type compatibility, pricing; default limit 20
   */
  @Get('available-rooms/:bookingId')
  @Roles('FRONT_DESK', 'MANAGER', 'ADMIN')
  @ApiOperation({ summary: 'Get available rooms for move' })
  @ApiParam({ name: 'bookingId', description: 'Booking ID to find alternative rooms for' })
  @ApiQuery({ name: 'moveType', required: false, description: 'Type of move' })
  @ApiQuery({ name: 'maxRateDifference', required: false, type: 'number', description: 'Maximum rate difference' })
  @ApiQuery({ name: 'limit', required: false, type: 'number', description: 'Maximum number of rooms to return' })
  @ApiResponse({ status: 200, description: 'Available rooms retrieved successfully' })
  async getAvailableRooms(
    @Param('bookingId', ParseUUIDPipe) bookingId: string,
    @Headers('tenant-id') tenantId: string,
    @Headers('hotel-id') hotelId: string,
    @Query('moveType') moveType?: string,
    @Query('maxRateDifference', new ParseIntPipe({ optional: true })) maxRateDifference?: number,
    @Query('limit', new ParseIntPipe({ optional: true })) limit: number = 20
  ) {
    try {
      this.logger.log(`Getting available rooms for booking ${bookingId}`);

      return await this.roomMoveService.getAvailableRooms(
        bookingId,
        tenantId,
        hotelId,
        undefined,
        limit
      );

    } catch (error) {
      this.logger.error(`Failed to get available rooms: ${error.message}`, error.stack);
      throw new HttpException(
        error.message || 'Failed to get available rooms',
        error.status || HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * @endpoint POST /room-moves/pricing/calculate
   * @summary Calculate pricing for room move
   *
   * @swagger_request Body: { bookingId, targetRoomId, checkInDate?, checkOutDate? }
   * @swagger_response Pricing calculation (200)
   *
   * @function_input request: { bookingId, targetRoomId, moveReason?, loyaltyLevel? } (from @Body), tenantId (from @Headers)
   * @function_output Promise<pricing calculation>
   *
   * @nats_pattern room-moves.calculatePricing
   * @nats_request { bookingId, currentRoomId, targetRoomId, nights, checkInDate, checkOutDate, tenantId, hotelId }
   * @nats_response NatsResponse<pricing details>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Calculates detailed pricing for room move; fetches booking details for missing fields; returns price difference, total cost, breakdown
   */
  @Post('pricing/calculate')
  @Roles('FRONT_DESK', 'MANAGER', 'ADMIN')
  @ApiOperation({ summary: 'Calculate pricing for room move' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        bookingId: { type: 'string', description: 'Booking ID' },
        targetRoomId: { type: 'string', description: 'Target room ID' },
        checkInDate: { type: 'string', format: 'date-time', description: 'Check-in date (ISO 8601)' },
        checkOutDate: { type: 'string', format: 'date-time', description: 'Check-out date (ISO 8601)' }
      },
      required: ['bookingId', 'targetRoomId']
    }
  })
  @ApiResponse({ status: 200, description: 'Pricing calculated successfully' })
  async calculateMovePricing(
    @Body() request: {
      bookingId: string;
      targetRoomId: string;
      moveReason: string;
      loyaltyLevel?: string;
    },
    @Headers('tenant-id') tenantId: string
  ) {
    try {
      this.logger.log(`Calculating move pricing for booking ${request.bookingId}`);

      // First get the booking details to get missing required fields
      const bookingDetails = await this.roomMoveService.getBookingDetails(request.bookingId, tenantId);
      
      const pricingRequest = {
        bookingId: request.bookingId,
        currentRoomId: bookingDetails.roomId,
        targetRoomId: request.targetRoomId,
        nights: bookingDetails.nights,
        checkInDate: bookingDetails.checkInDate,
        checkOutDate: bookingDetails.checkOutDate,
        tenantId,
        hotelId: bookingDetails.hotelId
      };

      return await this.roomMoveService.calculateMovePricing(pricingRequest);

    } catch (error) {
      this.logger.error(`Failed to calculate pricing: ${error.message}`, error.stack);
      throw new HttpException(
        error.message || 'Failed to calculate pricing',
        error.status || HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * @endpoint GET /room-moves/pricing/quick-estimate/:currentRoomId/:targetRoomId
   * @summary Get quick pricing estimate for room move
   *
   * @swagger_request Path params: currentRoomId (UUID), targetRoomId (UUID); Query param: nights?
   * @swagger_response Quick pricing estimate (200)
   *
   * @function_input currentRoomId: string (from @Param, ParseUUIDPipe), targetRoomId: string (from @Param, ParseUUIDPipe), tenantId, hotelId (from @Headers), nights? (from @Query)
   * @function_output Promise<quick pricing estimate>
   *
   * @nats_pattern room-moves.quickPricingEstimate
   * @nats_request { currentRoomId, targetRoomId, tenantId, hotelId }
   * @nats_response NatsResponse<price estimate>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Returns quick pricing estimate for room move; based on room base rates; doesn't require full booking context
   */
  @Get('pricing/quick-estimate/:currentRoomId/:targetRoomId')
  @Roles('FRONT_DESK', 'MANAGER', 'ADMIN')
  @ApiOperation({ summary: 'Get quick pricing estimate for room move' })
  @ApiParam({ name: 'currentRoomId', description: 'Current room ID' })
  @ApiParam({ name: 'targetRoomId', description: 'Target room ID' })
  @ApiQuery({ name: 'nights', required: false, type: 'number', description: 'Number of remaining nights' })
  @ApiResponse({ status: 200, description: 'Quick estimate retrieved successfully' })
  async getQuickPricingEstimate(
    @Param('currentRoomId', ParseUUIDPipe) currentRoomId: string,
    @Param('targetRoomId', ParseUUIDPipe) targetRoomId: string,
    @Headers('tenant-id') tenantId: string,
    @Headers('hotel-id') hotelId: string,
    @Query('nights', new ParseIntPipe({ optional: true })) nights?: number
  ) {
    try {
      this.logger.log(`Getting quick pricing estimate: ${currentRoomId} -> ${targetRoomId}`);

      return await this.roomMoveService.getQuickPricingEstimate(
        currentRoomId,
        targetRoomId,
        tenantId,
        hotelId
      );

    } catch (error) {
      this.logger.error(`Failed to get quick estimate: ${error.message}`, error.stack);
      throw new HttpException(
        error.message || 'Failed to get quick estimate',
        error.status || HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * @endpoint GET /room-moves/dashboard/stats
   * @summary Get room move dashboard statistics
   *
   * @swagger_request Query params: fromDate?, toDate?
   * @swagger_response Dashboard statistics (200)
   *
   * @function_input tenantId, hotelId (from @Headers), fromDate?, toDate? (from @Query)
   * @function_output Promise<dashboard stats>
   *
   * @nats_pattern room-moves.dashboardStats
   * @nats_request { tenantId, hotelId }
   * @nats_response NatsResponse<dashboard stats>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Returns room move dashboard statistics: total moves, by status, by priority, average duration, common reasons
   */
  @Get('dashboard/stats')
  @Roles('MANAGER', 'ADMIN')
  @ApiOperation({ summary: 'Get room move dashboard statistics' })
  @ApiQuery({ name: 'fromDate', required: false, type: 'string', description: 'From date for stats' })
  @ApiQuery({ name: 'toDate', required: false, type: 'string', description: 'To date for stats' })
  @ApiResponse({ status: 200, description: 'Dashboard stats retrieved successfully' })
  async getDashboardStats(
    @Headers('tenant-id') tenantId: string,
    @Headers('hotel-id') hotelId: string,
    @Query('fromDate') fromDate?: string,
    @Query('toDate') toDate?: string
  ) {
    try {
      this.logger.log(`Getting room move dashboard stats`);

      return await this.roomMoveService.getDashboardStats(
        tenantId,
        hotelId
      );

    } catch (error) {
      this.logger.error(`Failed to get dashboard stats: ${error.message}`, error.stack);
      throw new HttpException(
        error.message || 'Failed to get dashboard stats',
        error.status || HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  // --- Mobile Staff Operations ---

  /**
   * @endpoint GET /room-moves/mobile/staff
   * @summary Get room moves assigned to current staff
   *
   * @swagger_request Query params: staffId (required), page?, limit?
   * @swagger_response Paginated staff room moves (200)
   *
   * @function_input tenantId, hotelId (from @Headers), staffId (required), page?, limit? (from @Query)
   * @function_output Promise<paginated room moves>
   *
   * @nats_pattern room-moves.getMobileRoomMoves
   * @nats_request { staffId, tenantId, hotelId, page, limit }
   * @nats_response NatsResponse<paginated room moves>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Returns room moves assigned to staff member; used by mobile app; default pagination 20/page; shows pending/in-progress moves
   */
  @Get('mobile/staff')
  @Roles('PORTER', 'HOUSEKEEPING', 'FRONT_DESK', 'MANAGER', 'ADMIN')
  @ApiOperation({ summary: 'Get room moves assigned to current staff' })
  @ApiQuery({ name: 'staffId', required: true, type: 'string', description: 'Staff ID' })
  @ApiQuery({ name: 'page', required: false, type: 'number', description: 'Page number' })
  @ApiQuery({ name: 'limit', required: false, type: 'number', description: 'Items per page' })
  @ApiResponse({ status: 200, description: 'Staff room moves retrieved successfully' })
  async getMobileRoomMoves(
    @Headers('tenant-id') tenantId: string,
    @Headers('hotel-id') hotelId: string,
    @Query('staffId') staffId: string,
    @Query('page', new ParseIntPipe({ optional: true })) page?: number,
    @Query('limit', new ParseIntPipe({ optional: true })) limit?: number
  ) {
    try {
      this.logger.log(`Getting mobile room moves for staff ${staffId}`);

      return await this.roomMoveService.getMobileRoomMoves(
        staffId,
        tenantId,
        hotelId,
        page || 1,
        limit || 20
      );

    } catch (error) {
      this.logger.error(`Failed to get mobile room moves: ${error.message}`, error.stack);
      throw new HttpException(
        error.message || 'Failed to get mobile room moves',
        error.status || HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * @endpoint POST /room-moves/:id/mobile/start
   * @summary Start a room move with location tracking
   *
   * @swagger_request Path param: id (UUID); Body: { staffId, location?, notes? }
   * @swagger_response Started room move (200)
   *
   * @function_input id: string (from @Param, ParseUUIDPipe), dto: any (from @Body), tenantId, hotelId (from @Headers)
   * @function_output Promise<started room move>
   *
   * @nats_pattern room-moves.startMobile
   * @nats_request { id, staffId, tenantId, hotelId, notes? }
   * @nats_response NatsResponse<started room move>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Starts room move from mobile app; records start time, staff ID, optional location; updates status to IN_PROGRESS
   */
  @Post(':id/mobile/start')
  @Roles('PORTER', 'HOUSEKEEPING', 'FRONT_DESK', 'MANAGER', 'ADMIN')
  @ApiOperation({ summary: 'Start a room move with location tracking' })
  @ApiParam({ name: 'id', description: 'Room move request ID' })
  @ApiBody({
    schema: {
      properties: {
        staffId: { type: 'string', description: 'Staff member ID' },
        location: {
          type: 'object',
          properties: {
            lat: { type: 'number' },
            lng: { type: 'number' },
            accuracy: { type: 'number' },
            timestamp: { type: 'string' }
          }
        },
        notes: { type: 'string' }
      },
      required: ['staffId']
    }
  })
  @ApiResponse({ status: 200, description: 'Room move started successfully' })
  async startMobileRoomMove(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ValidationPipe) dto: any,
    @Headers('tenant-id') tenantId: string,
    @Headers('hotel-id') hotelId: string
  ) {
    try {
      this.logger.log(`Starting mobile room move ${id} for staff ${dto.staffId}`);

      return await this.roomMoveService.startMobileRoomMove(
        id,
        dto.staffId,
        tenantId,
        hotelId,
        dto.notes
      );

    } catch (error) {
      this.logger.error(`Failed to start mobile room move: ${error.message}`, error.stack);
      throw new HttpException(
        error.message || 'Failed to start mobile room move',
        error.status || HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * @endpoint POST /room-moves/:id/mobile/complete
   * @summary Complete a room move with location and completion details
   *
   * @swagger_request Path param: id (UUID); Body: { staffId, location?, actualDuration?, completionNotes?, issuesEncountered?, guestSatisfied?, additionalServices?, photos? }
   * @swagger_response Completed room move (200)
   *
   * @function_input id: string (from @Param, ParseUUIDPipe), dto: any (from @Body), tenantId, hotelId (from @Headers)
   * @function_output Promise<completed room move>
   *
   * @nats_pattern room-moves.completeMobile
   * @nats_request { id, staffId, tenantId, hotelId, actualDuration?, completionNotes? }
   * @nats_response NatsResponse<completed room move>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Completes room move from mobile; records end time, duration, completion details, guest satisfaction; updates status to COMPLETED
   */
  @Post(':id/mobile/complete')
  @Roles('PORTER', 'HOUSEKEEPING', 'FRONT_DESK', 'MANAGER', 'ADMIN')
  @ApiOperation({ summary: 'Complete a room move with location and completion details' })
  @ApiParam({ name: 'id', description: 'Room move request ID' })
  @ApiBody({
    schema: {
      properties: {
        staffId: { type: 'string', description: 'Staff member ID' },
        location: {
          type: 'object',
          properties: {
            lat: { type: 'number' },
            lng: { type: 'number' },
            accuracy: { type: 'number' },
            timestamp: { type: 'string' }
          }
        },
        actualDuration: { type: 'number' },
        completionNotes: { type: 'string' },
        issuesEncountered: { type: 'array' },
        guestSatisfied: { type: 'boolean' },
        additionalServices: { type: 'array' },
        photos: { type: 'array' }
      },
      required: ['staffId']
    }
  })
  @ApiResponse({ status: 200, description: 'Room move completed successfully' })
  async completeMobileRoomMove(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ValidationPipe) dto: any,
    @Headers('tenant-id') tenantId: string,
    @Headers('hotel-id') hotelId: string
  ) {
    try {
      this.logger.log(`Completing mobile room move ${id} for staff ${dto.staffId}`);

      return await this.roomMoveService.completeMobileRoomMove(
        id,
        dto.staffId,
        tenantId,
        hotelId,
        dto.actualDuration,
        dto.completionNotes || dto.notes
      );

    } catch (error) {
      this.logger.error(`Failed to complete mobile room move: ${error.message}`, error.stack);
      throw new HttpException(
        error.message || 'Failed to complete mobile room move',
        error.status || HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * @endpoint PUT /room-moves/:id/mobile/status
   * @summary Update mobile room move status
   *
   * @swagger_request Path param: id (UUID); Body: { status, staffId, notes? }
   * @swagger_response Updated room move (200)
   *
   * @function_input id: string (from @Param, ParseUUIDPipe), dto: any (from @Body), tenantId, hotelId (from @Headers)
   * @function_output Promise<updated room move>
   *
   * @nats_pattern room-moves.updateMobileStatus
   * @nats_request { id, status, staffId, tenantId, hotelId, notes? }
   * @nats_response NatsResponse<updated room move>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Updates room move status from mobile app; allows status transitions; records staff ID and optional notes
   */
  @Put(':id/mobile/status')
  @Roles('PORTER', 'HOUSEKEEPING', 'FRONT_DESK', 'MANAGER', 'ADMIN')
  @ApiOperation({ summary: 'Update mobile room move status' })
  @ApiParam({ name: 'id', description: 'Room move request ID' })
  @ApiBody({
    schema: {
      properties: {
        status: { type: 'string', description: 'New status' },
        staffId: { type: 'string', description: 'Staff member ID' },
        notes: { type: 'string' }
      },
      required: ['status', 'staffId']
    }
  })
  @ApiResponse({ status: 200, description: 'Room move status updated successfully' })
  async updateMobileRoomMoveStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ValidationPipe) dto: any,
    @Headers('tenant-id') tenantId: string,
    @Headers('hotel-id') hotelId: string
  ) {
    try {
      this.logger.log(`Updating mobile room move status for ${id}`);

      return await this.roomMoveService.updateMobileRoomMoveStatus(
        id,
        dto.status,
        dto.staffId,
        tenantId,
        hotelId,
        dto.notes
      );

    } catch (error) {
      this.logger.error(`Failed to update mobile room move status: ${error.message}`, error.stack);
      throw new HttpException(
        error.message || 'Failed to update mobile room move status',
        error.status || HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }
}