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