import { Injectable, HttpException, HttpStatus, Logger, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom, timeout, catchError, throwError } from 'rxjs';
import type { NatsResponse } from '@hotel/contracts/common';
import {
  CreateGroupBlockNatsRequest,
  UpdateGroupBlockNatsRequest,
  FindGroupBlocksNatsRequest,
  GetGroupBlockNatsRequest,
  UpdateGroupBlockStatusNatsRequest,
  AddAllocationNatsRequest,
  UpdateAllocationNatsRequest,
  RemoveAllocationNatsRequest,
  GroupBlockStatsNatsRequest,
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

@Injectable()
export class GroupBookingService {
  private readonly logger = new Logger(GroupBookingService.name);

  constructor(
    @Inject('BOOKING_SERVICE') private readonly bookingClient: ClientProxy,
  ) {}

  async createGroupBlock(dto: CreateGroupBlockNatsRequest) {
    try {
      this.logger.log(`Forwarding group block creation to booking service`);
      return await firstValueFrom(
        this.bookingClient.send<NatsResponse, CreateGroupBlockNatsRequest>('group-block.create', dto).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this)),
        ),
      );
    } catch (error) {
      this.logger.error(`Failed to create group block: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async findGroupBlocks(dto: FindGroupBlocksNatsRequest) {
    try {
      return await firstValueFrom(
        this.bookingClient.send<NatsResponse, FindGroupBlocksNatsRequest>('group-block.find_all', dto).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this)),
        ),
      );
    } catch (error) {
      this.logger.error(`Failed to find group blocks: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async getGroupBlockById(dto: GetGroupBlockNatsRequest) {
    try {
      return await firstValueFrom(
        this.bookingClient.send<NatsResponse, GetGroupBlockNatsRequest>('group-block.find_one', dto).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this)),
        ),
      );
    } catch (error) {
      this.logger.error(`Failed to get group block: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async updateGroupBlock(dto: UpdateGroupBlockNatsRequest) {
    try {
      return await firstValueFrom(
        this.bookingClient.send<NatsResponse, UpdateGroupBlockNatsRequest>('group-block.update', dto).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this)),
        ),
      );
    } catch (error) {
      this.logger.error(`Failed to update group block: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async updateGroupBlockStatus(dto: UpdateGroupBlockStatusNatsRequest) {
    try {
      return await firstValueFrom(
        this.bookingClient.send<NatsResponse, UpdateGroupBlockStatusNatsRequest>('group-block.update_status', dto).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this)),
        ),
      );
    } catch (error) {
      this.logger.error(`Failed to update group block status: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async addAllocation(dto: AddAllocationNatsRequest) {
    try {
      return await firstValueFrom(
        this.bookingClient.send<NatsResponse, AddAllocationNatsRequest>('group-block.allocation.add', dto).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this)),
        ),
      );
    } catch (error) {
      this.logger.error(`Failed to add allocation: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async updateAllocation(dto: UpdateAllocationNatsRequest) {
    try {
      return await firstValueFrom(
        this.bookingClient.send<NatsResponse, UpdateAllocationNatsRequest>('group-block.allocation.update', dto).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this)),
        ),
      );
    } catch (error) {
      this.logger.error(`Failed to update allocation: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async removeAllocation(dto: RemoveAllocationNatsRequest) {
    try {
      return await firstValueFrom(
        this.bookingClient.send<NatsResponse, RemoveAllocationNatsRequest>('group-block.allocation.remove', dto).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this)),
        ),
      );
    } catch (error) {
      this.logger.error(`Failed to remove allocation: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async getGroupBlockStats(dto: GroupBlockStatsNatsRequest) {
    try {
      return await firstValueFrom(
        this.bookingClient.send<NatsResponse, GroupBlockStatsNatsRequest>('group-block.stats', dto).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this)),
        ),
      );
    } catch (error) {
      this.logger.error(`Failed to get group block stats: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async getGroupBlockBookings(dto: GetGroupBlockBookingsNatsRequest) {
    try {
      return await firstValueFrom(
        this.bookingClient.send<NatsResponse, GetGroupBlockBookingsNatsRequest>('group-block.bookings', dto).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this)),
        ),
      );
    } catch (error) {
      this.logger.error(`Failed to get group block bookings: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async batchRoomAssign(dto: BatchRoomAssignNatsRequest) {
    try {
      return await firstValueFrom(
        this.bookingClient.send<NatsResponse, BatchRoomAssignNatsRequest>('group-block.batch_room_assign', dto).pipe(
          timeout(30000),
          catchError(this.handleNatsError.bind(this)),
        ),
      );
    } catch (error) {
      this.logger.error(`Failed to batch room assign: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async batchPickup(dto: BatchPickupNatsRequest) {
    try {
      return await firstValueFrom(
        this.bookingClient.send<NatsResponse, BatchPickupNatsRequest>('group-block.batch_pickup', dto).pipe(
          timeout(30000),
          catchError(this.handleNatsError.bind(this)),
        ),
      );
    } catch (error) {
      this.logger.error(`Failed to batch pickup: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async batchCheckIn(dto: BatchCheckInNatsRequest) {
    try {
      return await firstValueFrom(
        this.bookingClient.send<NatsResponse, BatchCheckInNatsRequest>('group-block.batch_check_in', dto).pipe(
          timeout(30000), // longer timeout for batch operations
          catchError(this.handleNatsError.bind(this)),
        ),
      );
    } catch (error) {
      this.logger.error(`Failed to batch check-in: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async getGroupMasterFolio(dto: GetGroupMasterFolioNatsRequest) {
    try {
      return await firstValueFrom(
        this.bookingClient.send<NatsResponse, GetGroupMasterFolioNatsRequest>('group-block.master_folio', dto).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this)),
        ),
      );
    } catch (error) {
      this.logger.error(`Failed to get master folio: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async recordDepositPayment(dto: RecordGroupDepositNatsRequest) {
    try {
      return await firstValueFrom(
        this.bookingClient.send<NatsResponse, RecordGroupDepositNatsRequest>('group-block.deposit_payment', dto).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this)),
        ),
      );
    } catch (error) {
      this.logger.error(`Failed to record deposit: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async voidDepositPayment(dto: VoidGroupDepositNatsRequest) {
    try {
      return await firstValueFrom(
        this.bookingClient.send<NatsResponse, VoidGroupDepositNatsRequest>('group-block.deposit_void', dto).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this)),
        ),
      );
    } catch (error) {
      this.logger.error(`Failed to void deposit: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async listDepositPayments(dto: ListGroupDepositsNatsRequest) {
    try {
      return await firstValueFrom(
        this.bookingClient.send<NatsResponse, ListGroupDepositsNatsRequest>('group-block.deposit_list', dto).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this)),
        ),
      );
    } catch (error) {
      this.logger.error(`Failed to list deposits: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  // =================== MASTER CHARGES ===================

  async postMasterCharge(dto: PostGroupMasterChargeNatsRequest) {
    try {
      return await firstValueFrom(
        this.bookingClient.send<NatsResponse, PostGroupMasterChargeNatsRequest>('group-block.master_charge.create', dto).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this)),
        ),
      );
    } catch (error) {
      this.logger.error(`Failed to post master charge: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async voidMasterCharge(dto: VoidGroupMasterChargeNatsRequest) {
    try {
      return await firstValueFrom(
        this.bookingClient.send<NatsResponse, VoidGroupMasterChargeNatsRequest>('group-block.master_charge.void', dto).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this)),
        ),
      );
    } catch (error) {
      this.logger.error(`Failed to void master charge: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  // =================== UNIFIED PAYMENTS ===================

  async recordPayment(dto: RecordGroupPaymentNatsRequest) {
    try {
      return await firstValueFrom(
        this.bookingClient.send<NatsResponse, RecordGroupPaymentNatsRequest>('group-block.payment.create', dto).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this)),
        ),
      );
    } catch (error) {
      this.logger.error(`Failed to record payment: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async voidPayment(dto: VoidGroupPaymentNatsRequest) {
    try {
      return await firstValueFrom(
        this.bookingClient.send<NatsResponse, VoidGroupPaymentNatsRequest>('group-block.payment.void', dto).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this)),
        ),
      );
    } catch (error) {
      this.logger.error(`Failed to void payment: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  async listPayments(dto: ListGroupPaymentsNatsRequest) {
    try {
      return await firstValueFrom(
        this.bookingClient.send<NatsResponse, ListGroupPaymentsNatsRequest>('group-block.payment.list', dto).pipe(
          timeout(10000),
          catchError(this.handleNatsError.bind(this)),
        ),
      );
    } catch (error) {
      this.logger.error(`Failed to list payments: ${error.message}`);
      throw this.handleServiceError(error);
    }
  }

  private handleServiceError(error: any): HttpException {
    if (error instanceof HttpException) {
      return error;
    }
    if (error.response) {
      const status = error.response.status || HttpStatus.INTERNAL_SERVER_ERROR;
      const message = error.response.data?.message || 'Service error occurred';
      return new HttpException(message, status);
    }
    if (error.code === 'ECONNREFUSED') {
      return new HttpException('Booking service unavailable', HttpStatus.SERVICE_UNAVAILABLE);
    }
    return new HttpException(
      error.message || 'Internal server error',
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }

  private handleNatsError(error: any) {
    this.logger.error('NATS communication error:', error);
    if (error.code === 'TIMEOUT') {
      return throwError(() => new HttpException('Booking service timeout', HttpStatus.GATEWAY_TIMEOUT));
    }
    if (error.code === 'NO_RESPONDERS') {
      return throwError(() => new HttpException('Booking service unavailable', HttpStatus.SERVICE_UNAVAILABLE));
    }
    return throwError(() => new HttpException(
      error.message || 'Service communication error',
      HttpStatus.INTERNAL_SERVER_ERROR,
    ));
  }
}
