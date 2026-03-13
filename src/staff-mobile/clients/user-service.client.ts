import { Injectable, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { NatsResponse } from '@hotel/contracts/common';
import {
  SubmitFeedbackPayload,
  FeedbackResponseDto,
  ChangePasswordPayload,
  ChangePasswordResponseDto,
  UploadAvatarPayload,
  AvatarUploadResponseDto,
  GetStaffSchedulePayload,
  StaffScheduleResponseDto,
  UpdateStaffProfilePayload,
  StaffPermissionsDto,
  StaffActivityLogDto,
  StaffActivityDetails,
  StaffPerformanceDto,
  StaffPermissionCheckDto,
  StaffTaskStatsDto,
  LogActivityResponseDto,
  UserResponseDto,
  FindStaffRequestDto,
  UpdateStaffStatusRequestDto,
  FindStaffListNatsResponseDto,
} from '@hotel/contracts/user/nats';
import { DashboardStaffInfoDto, UpdateProfileDto, StaffStatus } from '@hotel/contracts/user';


@Injectable()
export class UserServiceClient {
  constructor(
    @Inject('USER_SERVICE') private readonly client: ClientProxy,
  ) {}

  // ==================== STAFF MANAGEMENT ====================

  async getStaffById(staffId: string, tenantId: string, hotelId: string) {
    return firstValueFrom(
      this.client.send<NatsResponse<DashboardStaffInfoDto>, { id: string; tenantId: string; hotelId: string }>('users.staff.findOne', {
        id: staffId,
        tenantId,
        hotelId,
      })
    );
  }

  async getStaffProfile(staffId: string, tenantId: string, hotelId: string) {
    return firstValueFrom(
      this.client.send<NatsResponse<DashboardStaffInfoDto>, { staffId: string; tenantId: string; hotelId: string }>('users.staff.get', {
        staffId,
        tenantId,
        hotelId,
      })
    );
  }

  async updateStaffStatus(staffId: string, status: string, tenantId: string, hotelId: string): Promise<NatsResponse<UserResponseDto>> {
    return firstValueFrom(
      this.client.send<NatsResponse<UserResponseDto>, UpdateStaffStatusRequestDto>('user.staff.updateStatus', {
        id: staffId,
        status: status as StaffStatus,
      })
    );
  }

  async getStaffByRole(role: string, tenantId: string, hotelId: string) {
    return firstValueFrom(
      this.client.send<NatsResponse<DashboardStaffInfoDto[]>, { role: string; tenantId: string; hotelId: string }>('users.staff.findByRole', {
        role,
        tenantId,
        hotelId,
      })
    );
  }

  // ==================== STAFF PERMISSIONS ====================

  async getStaffPermissions(staffId: string, tenantId: string, hotelId: string) {
    return firstValueFrom(
      this.client.send<NatsResponse<StaffPermissionsDto>, { staffId: string; tenantId: string; hotelId: string }>('users.staff.permissions', {
        staffId,
        tenantId,
        hotelId,
      })
    );
  }

  async checkStaffPermission(staffId: string, permission: string, tenantId: string, hotelId: string): Promise<NatsResponse<StaffPermissionCheckDto>> {
    return firstValueFrom(
      this.client.send<NatsResponse<StaffPermissionCheckDto>, { staffId: string; permission: string; tenantId: string; hotelId: string }>('users.staff.checkPermission', {
        staffId,
        permission,
        tenantId,
        hotelId,
      })
    );
  }

  // ==================== STAFF ACTIVITY ====================

  async logStaffActivity(
    staffId: string,
    action: string,
    details: StaffActivityDetails,
    tenantId: string,
    hotelId: string
  ): Promise<NatsResponse<LogActivityResponseDto>> {
    return firstValueFrom(
      this.client.send<NatsResponse<LogActivityResponseDto>, { staffId: string; action: string; details: StaffActivityDetails; tenantId: string; hotelId: string; timestamp: Date }>('users.staff.logActivity', {
        staffId,
        action,
        details,
        tenantId,
        hotelId,
        timestamp: new Date(),
      })
    );
  }

  async getStaffActivityLog(
    staffId: string,
    tenantId: string,
    hotelId: string,
    filters: { startDate?: string; endDate?: string; limit?: number; offset?: number }
  ) {
    return firstValueFrom(
      this.client.send<NatsResponse<StaffActivityLogDto>, { staffId: string; tenantId: string; hotelId: string; startDate?: string; endDate?: string; limit?: number; offset?: number }>('users.staff.activityLog', {
        staffId,
        tenantId,
        hotelId,
        ...filters,
      })
    );
  }

  // ==================== STAFF PERFORMANCE ====================

  async getStaffPerformance(
    staffId: string,
    tenantId: string,
    hotelId: string,
    period: string
  ) {
    return firstValueFrom(
      this.client.send<NatsResponse<StaffPerformanceDto>, { staffId: string; tenantId: string; hotelId: string; period: string }>('users.staff.performance', {
        staffId,
        tenantId,
        hotelId,
        period,
      })
    );
  }

  async getStaffTaskStats(
    staffId: string,
    tenantId: string,
    hotelId: string,
    startDate?: string,
    endDate?: string
  ): Promise<NatsResponse<StaffTaskStatsDto>> {
    return firstValueFrom(
      this.client.send<NatsResponse<StaffTaskStatsDto>, { staffId: string; tenantId: string; hotelId: string; startDate?: string; endDate?: string }>('users.staff.taskStats', {
        staffId,
        tenantId,
        hotelId,
        startDate,
        endDate,
      })
    );
  }

  // ==================== NEW STAFF MOBILE METHODS ====================

  async changePassword(request: ChangePasswordPayload) {
    return firstValueFrom(
      this.client.send<NatsResponse<ChangePasswordResponseDto>, ChangePasswordPayload>('users.staff.changePassword', request)
    );
  }

  async uploadAvatar(request: UploadAvatarPayload) {
    return firstValueFrom(
      this.client.send<NatsResponse<AvatarUploadResponseDto>, UploadAvatarPayload>('users.staff.uploadAvatar', request)
    );
  }

  async getStaffSchedule(request: GetStaffSchedulePayload) {
    return firstValueFrom(
      this.client.send<NatsResponse<StaffScheduleResponseDto>, GetStaffSchedulePayload>('users.staff.getSchedule', request)
    );
  }

  async submitFeedback(request: SubmitFeedbackPayload) {
    return firstValueFrom(
      this.client.send<NatsResponse<FeedbackResponseDto>, SubmitFeedbackPayload>('users.staff.submitFeedback', request)
    );
  }

  // ==================== STAFF LIST & PROFILE UPDATE ====================

  async getStaffList(tenantId: string, hotelId: string, page: number, limit: number, search?: string): Promise<NatsResponse<FindStaffListNatsResponseDto>> {
    const payload: FindStaffRequestDto = { hotelId, tenantId, page, limit, search };
    return firstValueFrom(
      this.client.send<NatsResponse<FindStaffListNatsResponseDto>, FindStaffRequestDto>('user.staff.findAll', payload)
    );
  }

  async updateStaffProfile(staffId: string, tenantId: string, hotelId: string, updateData: UpdateProfileDto) {
    const payload: UpdateStaffProfilePayload = { staffId, tenantId, hotelId, ...updateData };
    return firstValueFrom(
      this.client.send<NatsResponse<DashboardStaffInfoDto>, UpdateStaffProfilePayload>('users.staff.updateProfile', payload)
    );
  }
}
