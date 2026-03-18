import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  Req,
  UseGuards,
  ValidationPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBody,
  ApiResponse,
  ApiParam,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource, CasbinAction } from '../casbin/interfaces/casbin.constants';
import { GroupBookingService } from './group-booking.service';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import {
  CreateGroupBlockDto,
  UpdateGroupBlockDto,
  UpdateGroupBlockStatusDto,
  CreateBlockAllocationDto,
  UpdateBlockAllocationDto,
  FindGroupBlocksQueryDto,
  BatchCheckInDto,
  BatchRoomAssignDto,
  BatchPickupDto,
  RecordGroupDepositDto,
  VoidGroupDepositDto,
  PostGroupMasterChargeDto,
  VoidGroupMasterChargeDto,
  RecordGroupPaymentDto,
  VoidGroupPaymentDto,
} from '@hotel/contracts/group-booking/rest';
import {
  GroupBlockListResponseDto,
  GroupBlockResponseDto,
  GroupBlockBookingSummaryDto,
  BatchCheckInResultDto,
  BatchRoomAssignResultDto,
  BatchPickupResultDto,
  GroupMasterFolioDto,
  GroupDepositListResponseDto,
  GroupPaymentListResponseDto,
} from '@hotel/contracts/group-booking/rest';
import type {
  CreateGroupBlockNatsRequest,
  UpdateGroupBlockNatsRequest,
  FindGroupBlocksNatsRequest,
  UpdateGroupBlockStatusNatsRequest,
  AddAllocationNatsRequest,
  UpdateAllocationNatsRequest,
  RemoveAllocationNatsRequest,
  GetGroupBlockBookingsNatsRequest,
  BatchCheckInNatsRequest,
  BatchRoomAssignNatsRequest,
  BatchPickupNatsRequest,
  GetGroupMasterFolioNatsRequest,
  RecordGroupDepositNatsRequest,
  VoidGroupDepositNatsRequest,
  ListGroupDepositsNatsRequest,
  PostGroupMasterChargeNatsRequest,
  VoidGroupMasterChargeNatsRequest,
  RecordGroupPaymentNatsRequest,
  VoidGroupPaymentNatsRequest,
  ListGroupPaymentsNatsRequest,
} from '@hotel/contracts/group-booking/nats';

@ApiTags('Group Bookings')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('group-bookings')
export class GroupBookingController {
  constructor(private readonly groupBookingService: GroupBookingService) {}

  @Post()
  @Resource(CasbinResource.GROUP_BLOCK)
  @Action(CasbinAction.CREATE)
  @ApiOperation({ summary: 'Create a new group block' })
  @ApiBody({ type: CreateGroupBlockDto })
  @ApiResponse({ status: 201, description: 'Group block created', type: GroupBlockResponseDto })
  async create(
    @Body(new ValidationPipe({ transform: true })) dto: CreateGroupBlockDto,
    @Req() req: any,
  ) {
    const natsRequest: CreateGroupBlockNatsRequest = {
      ...dto,
      tenantId: req.user.tenantId,
      hotelId: dto.hotelId || req.user.hotelId,
      createdBy: req.user.sub || req.user.id,
      createdByName: req.user.name || req.user.email,
    };
    const response = await this.groupBookingService.createGroupBlock(natsRequest);
    return handleNatsResponse(response, 'Failed to create group block');
  }

  @Get()
  @Resource(CasbinResource.GROUP_BLOCK)
  @Action(CasbinAction.LIST)
  @ApiOperation({ summary: 'List group blocks with filters and pagination' })
  @ApiResponse({ status: 200, description: 'Paginated list of group blocks', type: GroupBlockListResponseDto })
  async findAll(
    @Query(new ValidationPipe({ transform: true })) query: FindGroupBlocksQueryDto,
    @Req() req: any,
  ) {
    const natsRequest: FindGroupBlocksNatsRequest = {
      ...query,
      tenantId: req.user.tenantId,
      hotelId: query.hotelId || req.user.hotelId,
    };
    const response = await this.groupBookingService.findGroupBlocks(natsRequest);
    return handleNatsResponse(response, 'Failed to find group blocks');
  }

  @Get('stats')
  @Resource(CasbinResource.GROUP_BLOCK)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get group block statistics' })
  async getStats(@Req() req: any) {
    const response = await this.groupBookingService.getGroupBlockStats({
      tenantId: req.user.tenantId,
      hotelId: req.query?.hotelId || req.user.hotelId,
    });
    return handleNatsResponse(response, 'Failed to get group block stats');
  }

  // =================== DEPOSIT PAYMENTS ===================

  @Post(':id/deposit-payment')
  @Resource(CasbinResource.GROUP_BLOCK)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Record a deposit payment for a group block' })
  @ApiParam({ name: 'id', description: 'Group block ID' })
  @ApiBody({ type: RecordGroupDepositDto })
  async recordDepositPayment(
    @Param('id') id: string,
    @Body(new ValidationPipe({ transform: true })) dto: RecordGroupDepositDto,
    @Req() req: any,
  ) {
    const natsRequest: RecordGroupDepositNatsRequest = {
      tenantId: req.user.tenantId,
      hotelId: req.user.hotelId,
      groupBlockId: id,
      amount: dto.amount,
      paymentMethod: dto.paymentMethod,
      reference: dto.reference,
      notes: dto.notes,
      userId: req.user.sub || req.user.id,
      userName: req.user.name || req.user.email,
    };
    const response = await this.groupBookingService.recordDepositPayment(natsRequest);
    return handleNatsResponse(response, 'Failed to record deposit payment');
  }

  @Post(':id/deposit-payment/:pid/void')
  @Resource(CasbinResource.GROUP_BLOCK)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Void a deposit payment' })
  @ApiParam({ name: 'id', description: 'Group block ID' })
  @ApiParam({ name: 'pid', description: 'Deposit payment ID' })
  @ApiBody({ type: VoidGroupDepositDto })
  async voidDepositPayment(
    @Param('id') id: string,
    @Param('pid') pid: string,
    @Body(new ValidationPipe({ transform: true })) dto: VoidGroupDepositDto,
    @Req() req: any,
  ) {
    const natsRequest: VoidGroupDepositNatsRequest = {
      tenantId: req.user.tenantId,
      hotelId: req.user.hotelId,
      groupBlockId: id,
      depositPaymentId: pid,
      reason: dto.reason,
      userId: req.user.sub || req.user.id,
      userName: req.user.name || req.user.email,
    };
    const response = await this.groupBookingService.voidDepositPayment(natsRequest);
    return handleNatsResponse(response, 'Failed to void deposit payment');
  }

  @Get(':id/deposit-payments')
  @Resource(CasbinResource.GROUP_BLOCK)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'List deposit payments for a group block' })
  @ApiParam({ name: 'id', description: 'Group block ID' })
  @ApiResponse({ status: 200, type: GroupDepositListResponseDto })
  async listDepositPayments(
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const natsRequest: ListGroupDepositsNatsRequest = {
      tenantId: req.user.tenantId,
      hotelId: req.user.hotelId,
      groupBlockId: id,
    };
    const response = await this.groupBookingService.listDepositPayments(natsRequest);
    return handleNatsResponse(response, 'Failed to list deposit payments');
  }

  // =================== MASTER CHARGES ===================

  @Post(':id/master-folio/charges')
  @Resource(CasbinResource.GROUP_BLOCK)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Post a charge to the group master folio' })
  @ApiParam({ name: 'id', description: 'Group block ID' })
  @ApiBody({ type: PostGroupMasterChargeDto })
  async postMasterCharge(
    @Param('id') id: string,
    @Body(new ValidationPipe({ transform: true })) dto: PostGroupMasterChargeDto,
    @Req() req: any,
  ) {
    const natsRequest: PostGroupMasterChargeNatsRequest = {
      tenantId: req.user.tenantId,
      hotelId: req.user.hotelId,
      groupBlockId: id,
      category: dto.category,
      description: dto.description,
      amount: dto.amount,
      date: dto.date,
      taxRate: dto.taxRate,
      reference: dto.reference,
      userId: req.user.sub || req.user.id,
      userName: req.user.name || req.user.email,
    };
    const response = await this.groupBookingService.postMasterCharge(natsRequest);
    return handleNatsResponse(response, 'Failed to post master charge');
  }

  @Post(':id/master-folio/charges/:chargeId/void')
  @Resource(CasbinResource.GROUP_BLOCK)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Void a master charge' })
  @ApiParam({ name: 'id', description: 'Group block ID' })
  @ApiParam({ name: 'chargeId', description: 'Charge ID' })
  @ApiBody({ type: VoidGroupMasterChargeDto })
  async voidMasterCharge(
    @Param('id') id: string,
    @Param('chargeId') chargeId: string,
    @Body(new ValidationPipe({ transform: true })) dto: VoidGroupMasterChargeDto,
    @Req() req: any,
  ) {
    const natsRequest: VoidGroupMasterChargeNatsRequest = {
      tenantId: req.user.tenantId,
      hotelId: req.user.hotelId,
      groupBlockId: id,
      chargeId,
      reason: dto.reason,
      userId: req.user.sub || req.user.id,
      userName: req.user.name || req.user.email,
    };
    const response = await this.groupBookingService.voidMasterCharge(natsRequest);
    return handleNatsResponse(response, 'Failed to void master charge');
  }

  // =================== UNIFIED PAYMENTS ===================

  @Post(':id/payments')
  @Resource(CasbinResource.GROUP_BLOCK)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Record a payment (deposit or settlement) for a group block' })
  @ApiParam({ name: 'id', description: 'Group block ID' })
  @ApiBody({ type: RecordGroupPaymentDto })
  async recordPayment(
    @Param('id') id: string,
    @Body(new ValidationPipe({ transform: true })) dto: RecordGroupPaymentDto,
    @Req() req: any,
  ) {
    const natsRequest: RecordGroupPaymentNatsRequest = {
      tenantId: req.user.tenantId,
      hotelId: req.user.hotelId,
      groupBlockId: id,
      amount: dto.amount,
      paymentMethod: dto.paymentMethod,
      type: dto.type || 'PAYMENT',
      reference: dto.reference,
      notes: dto.notes,
      userId: req.user.sub || req.user.id,
      userName: req.user.name || req.user.email,
    };
    const response = await this.groupBookingService.recordPayment(natsRequest);
    return handleNatsResponse(response, 'Failed to record payment');
  }

  @Post(':id/payments/:pid/void')
  @Resource(CasbinResource.GROUP_BLOCK)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Void a payment' })
  @ApiParam({ name: 'id', description: 'Group block ID' })
  @ApiParam({ name: 'pid', description: 'Payment ID' })
  @ApiBody({ type: VoidGroupPaymentDto })
  async voidPayment(
    @Param('id') id: string,
    @Param('pid') pid: string,
    @Body(new ValidationPipe({ transform: true })) dto: VoidGroupPaymentDto,
    @Req() req: any,
  ) {
    const natsRequest: VoidGroupPaymentNatsRequest = {
      tenantId: req.user.tenantId,
      hotelId: req.user.hotelId,
      groupBlockId: id,
      paymentId: pid,
      reason: dto.reason,
      userId: req.user.sub || req.user.id,
      userName: req.user.name || req.user.email,
    };
    const response = await this.groupBookingService.voidPayment(natsRequest);
    return handleNatsResponse(response, 'Failed to void payment');
  }

  @Get(':id/payments')
  @Resource(CasbinResource.GROUP_BLOCK)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'List payments for a group block' })
  @ApiParam({ name: 'id', description: 'Group block ID' })
  @ApiResponse({ status: 200, type: GroupPaymentListResponseDto })
  async listPayments(
    @Param('id') id: string,
    @Query('type') type: 'DEPOSIT' | 'PAYMENT' | undefined,
    @Req() req: any,
  ) {
    const natsRequest: ListGroupPaymentsNatsRequest = {
      tenantId: req.user.tenantId,
      hotelId: req.user.hotelId,
      groupBlockId: id,
      type,
    };
    const response = await this.groupBookingService.listPayments(natsRequest);
    return handleNatsResponse(response, 'Failed to list payments');
  }

  @Get(':id')
  @Resource(CasbinResource.GROUP_BLOCK)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get group block details' })
  @ApiParam({ name: 'id', description: 'Group block ID' })
  @ApiResponse({ status: 200, description: 'Group block details', type: GroupBlockResponseDto })
  async findOne(@Param('id') id: string, @Req() req: any) {
    const response = await this.groupBookingService.getGroupBlockById({
      id,
      tenantId: req.user.tenantId,
      hotelId: req.user.hotelId,
    });
    return handleNatsResponse(response, 'Failed to get group block');
  }

  @Put(':id')
  @Resource(CasbinResource.GROUP_BLOCK)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Update group block details' })
  @ApiParam({ name: 'id', description: 'Group block ID' })
  @ApiBody({ type: UpdateGroupBlockDto })
  @ApiResponse({ status: 200, description: 'Group block updated', type: GroupBlockResponseDto })
  async update(
    @Param('id') id: string,
    @Body(new ValidationPipe({ transform: true })) dto: UpdateGroupBlockDto,
    @Req() req: any,
  ) {
    const natsRequest: UpdateGroupBlockNatsRequest = {
      ...dto,
      id,
      tenantId: req.user.tenantId,
      hotelId: req.user.hotelId,
      userId: req.user.sub || req.user.id,
      userName: req.user.name || req.user.email,
    };
    const response = await this.groupBookingService.updateGroupBlock(natsRequest);
    return handleNatsResponse(response, 'Failed to update group block');
  }

  @Patch(':id/status')
  @Resource(CasbinResource.GROUP_BLOCK)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Update group block status (state machine transition)' })
  @ApiParam({ name: 'id', description: 'Group block ID' })
  @ApiBody({ type: UpdateGroupBlockStatusDto })
  @ApiResponse({ status: 200, description: 'Status updated', type: GroupBlockResponseDto })
  async updateStatus(
    @Param('id') id: string,
    @Body(new ValidationPipe({ transform: true })) dto: UpdateGroupBlockStatusDto,
    @Req() req: any,
  ) {
    const natsRequest: UpdateGroupBlockStatusNatsRequest = {
      id,
      tenantId: req.user.tenantId,
      hotelId: req.user.hotelId,
      newStatus: dto.newStatus,
      reason: dto.reason,
      userId: req.user.sub || req.user.id,
      userName: req.user.name || req.user.email,
    };
    const response = await this.groupBookingService.updateGroupBlockStatus(natsRequest);
    return handleNatsResponse(response, 'Failed to update group block status');
  }

  @Post(':id/allocations')
  @Resource(CasbinResource.GROUP_BLOCK)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Add room type allocation to group block' })
  @ApiParam({ name: 'id', description: 'Group block ID' })
  @ApiBody({ type: CreateBlockAllocationDto })
  async addAllocation(
    @Param('id') id: string,
    @Body(new ValidationPipe({ transform: true })) dto: CreateBlockAllocationDto,
    @Req() req: any,
  ) {
    const natsRequest: AddAllocationNatsRequest = {
      ...dto,
      groupBlockId: id,
      tenantId: req.user.tenantId,
      hotelId: req.user.hotelId,
      userId: req.user.sub || req.user.id,
      userName: req.user.name || req.user.email,
    };
    const response = await this.groupBookingService.addAllocation(natsRequest);
    return handleNatsResponse(response, 'Failed to add allocation');
  }

  @Put(':id/allocations/:allocId')
  @Resource(CasbinResource.GROUP_BLOCK)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Update a block allocation' })
  @ApiParam({ name: 'id', description: 'Group block ID' })
  @ApiParam({ name: 'allocId', description: 'Allocation ID' })
  @ApiBody({ type: UpdateBlockAllocationDto })
  async updateAllocation(
    @Param('id') id: string,
    @Param('allocId') allocId: string,
    @Body(new ValidationPipe({ transform: true })) dto: UpdateBlockAllocationDto,
    @Req() req: any,
  ) {
    const natsRequest: UpdateAllocationNatsRequest = {
      ...dto,
      allocationId: allocId,
      groupBlockId: id,
      tenantId: req.user.tenantId,
      hotelId: req.user.hotelId,
      userId: req.user.sub || req.user.id,
      userName: req.user.name || req.user.email,
    };
    const response = await this.groupBookingService.updateAllocation(natsRequest);
    return handleNatsResponse(response, 'Failed to update allocation');
  }

  @Delete(':id/allocations/:allocId')
  @Resource(CasbinResource.GROUP_BLOCK)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Remove a block allocation' })
  @ApiParam({ name: 'id', description: 'Group block ID' })
  @ApiParam({ name: 'allocId', description: 'Allocation ID' })
  async removeAllocation(
    @Param('id') id: string,
    @Param('allocId') allocId: string,
    @Req() req: any,
  ) {
    const natsRequest: RemoveAllocationNatsRequest = {
      allocationId: allocId,
      groupBlockId: id,
      tenantId: req.user.tenantId,
      hotelId: req.user.hotelId,
      userId: req.user.sub || req.user.id,
      userName: req.user.name || req.user.email,
    };
    const response = await this.groupBookingService.removeAllocation(natsRequest);
    return handleNatsResponse(response, 'Failed to remove allocation');
  }

  // =================== GROUP BOOKINGS LIST ===================

  @Get(':id/bookings')
  @Resource(CasbinResource.GROUP_BLOCK)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get bookings linked to a group block' })
  @ApiParam({ name: 'id', description: 'Group block ID' })
  @ApiResponse({ status: 200, type: [GroupBlockBookingSummaryDto] })
  async getGroupBlockBookings(
    @Param('id') id: string,
    @Query('status') status: string,
    @Req() req: any,
  ) {
    const natsRequest: GetGroupBlockBookingsNatsRequest = {
      groupBlockId: id,
      tenantId: req.user.tenantId,
      hotelId: req.user.hotelId,
      status,
    };
    const response = await this.groupBookingService.getGroupBlockBookings(natsRequest);
    return handleNatsResponse(response, 'Failed to get group block bookings');
  }

  // =================== BATCH ROOM ASSIGNMENT ===================

  @Post(':id/batch-room-assign')
  @Resource(CasbinResource.GROUP_BLOCK)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Batch assign rooms to group bookings' })
  @ApiParam({ name: 'id', description: 'Group block ID' })
  @ApiBody({ type: BatchRoomAssignDto })
  @ApiResponse({ status: 201, type: BatchRoomAssignResultDto })
  async batchRoomAssign(
    @Param('id') id: string,
    @Body(new ValidationPipe({ transform: true })) dto: BatchRoomAssignDto,
    @Req() req: any,
  ) {
    const natsRequest: BatchRoomAssignNatsRequest = {
      tenantId: req.user.tenantId,
      hotelId: req.user.hotelId,
      groupBlockId: id,
      assignments: dto.assignments,
      userId: req.user.sub || req.user.id,
      userName: req.user.name || req.user.email,
    };
    const response = await this.groupBookingService.batchRoomAssign(natsRequest);
    return handleNatsResponse(response, 'Failed to batch room assign');
  }

  // =================== BATCH PICKUP ===================

  @Post(':id/batch-pickup')
  @Resource(CasbinResource.GROUP_BLOCK)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Batch pickup — create multiple bookings from a group block allocation' })
  @ApiParam({ name: 'id', description: 'Group block ID' })
  @ApiBody({ type: BatchPickupDto })
  @ApiResponse({ status: 201, type: BatchPickupResultDto })
  async batchPickup(
    @Param('id') id: string,
    @Body(new ValidationPipe({ transform: true })) dto: BatchPickupDto,
    @Req() req: any,
  ) {
    const natsRequest: BatchPickupNatsRequest = {
      tenantId: req.user.tenantId,
      hotelId: req.user.hotelId,
      groupBlockId: id,
      blockAllocationId: dto.blockAllocationId,
      numberOfRooms: dto.numberOfRooms,
      guests: dto.guests || [],
      userId: req.user.sub || req.user.id,
      userName: req.user.name || req.user.email,
    };
    const response = await this.groupBookingService.batchPickup(natsRequest);
    return handleNatsResponse(response, 'Failed to batch pickup');
  }

  // =================== BATCH CHECK-IN ===================

  @Post(':id/batch-check-in')
  @Resource(CasbinResource.GROUP_BLOCK)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Batch check-in multiple bookings from a group block' })
  @ApiParam({ name: 'id', description: 'Group block ID' })
  @ApiBody({ type: BatchCheckInDto })
  @ApiResponse({ status: 201, type: BatchCheckInResultDto })
  async batchCheckIn(
    @Param('id') id: string,
    @Body(new ValidationPipe({ transform: true })) dto: BatchCheckInDto,
    @Req() req: any,
  ) {
    const natsRequest: BatchCheckInNatsRequest = {
      tenantId: req.user.tenantId,
      hotelId: req.user.hotelId,
      groupBlockId: id,
      bookingIds: dto.bookingIds,
      checkedInBy: req.user.sub || req.user.id,
      checkedInByName: req.user.name || req.user.email,
      notes: dto.notes,
      mode: dto.mode,
    };
    const response = await this.groupBookingService.batchCheckIn(natsRequest);
    return handleNatsResponse(response, 'Failed to batch check-in');
  }

  // =================== MASTER FOLIO ===================

  @Get(':id/master-folio')
  @Resource(CasbinResource.GROUP_BLOCK)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get aggregated master folio for a group block' })
  @ApiParam({ name: 'id', description: 'Group block ID' })
  @ApiResponse({ status: 200, type: GroupMasterFolioDto })
  async getMasterFolio(
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const natsRequest: GetGroupMasterFolioNatsRequest = {
      groupBlockId: id,
      tenantId: req.user.tenantId,
      hotelId: req.user.hotelId,
    };
    const response = await this.groupBookingService.getGroupMasterFolio(natsRequest);
    return handleNatsResponse(response, 'Failed to get master folio');
  }
}
