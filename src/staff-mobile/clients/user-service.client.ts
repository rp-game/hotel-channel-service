import { Injectable, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';

// Response Types
interface NatsResponse<T = any> {
  data?: T;
  status?: string;
  message?: string;
  error?: string;
}

interface StaffData {
  id: string;
  tenantId: string;
  hotelId?: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  status: string;
  avatar?: string;
}

interface PermissionData {
  permissions: string[];
  roles: string[];
}

interface ActivityLogData {
  activities: any[];
  total: number;
  page: number;
  limit: number;
}

interface PerformanceData {
  performanceData: {
    tasksCompleted: number;
    averageRating: number;
    productivity: number;
    punctuality: number;
  };
}

interface ScheduleData {
  schedules: any[];
  total: number;
}

@Injectable()
export class UserServiceClient {
  constructor(
    @Inject('USER_SERVICE') private readonly client: ClientProxy,
  ) {}

  // ==================== STAFF MANAGEMENT ====================

  async getStaffById(staffId: string, tenantId: string, hotelId: string) {
    return firstValueFrom(
      this.client.send<NatsResponse<StaffData>, { id: string; tenantId: string; hotelId: string }>('users.staff.findOne', {
        id: staffId,
        tenantId,
        hotelId,
      })
    );
  }

  async getStaffProfile(staffId: string, tenantId: string, hotelId: string) {
    return firstValueFrom(
      this.client.send<NatsResponse<StaffData>, { staffId: string; tenantId: string; hotelId: string }>('users.staff.get', {
        staffId,
        tenantId,
        hotelId,
      })
    );
  }

  async updateStaffStatus(staffId: string, status: string, tenantId: string, hotelId: string) {
    return firstValueFrom(
      this.client.send<NatsResponse<{ success: boolean; message: string }>, { staffId: string; status: string; tenantId: string; hotelId: string }>('users.staff.updateStatus', {
        staffId,
        status,
        tenantId,
        hotelId,
      })
    );
  }

  async getStaffByRole(role: string, tenantId: string, hotelId: string) {
    return firstValueFrom(
      this.client.send<NatsResponse<StaffData[]>, { role: string; tenantId: string; hotelId: string }>('users.staff.findByRole', {
        role,
        tenantId,
        hotelId,
      })
    );
  }

  // ==================== STAFF PERMISSIONS ====================

  async getStaffPermissions(staffId: string, tenantId: string, hotelId: string) {
    return firstValueFrom(
      this.client.send<NatsResponse<PermissionData>, { staffId: string; tenantId: string; hotelId: string }>('users.staff.permissions', {
        staffId,
        tenantId,
        hotelId,
      })
    );
  }

  async checkStaffPermission(staffId: string, permission: string, tenantId: string, hotelId: string) {
    return firstValueFrom(
      this.client.send<NatsResponse<{ hasPermission: boolean }>, { staffId: string; permission: string; tenantId: string; hotelId: string }>('users.staff.checkPermission', {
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
    details: any, 
    tenantId: string, 
    hotelId: string
  ) {
    return firstValueFrom(
      this.client.send<NatsResponse<{ success: boolean; activityId: string }>, { staffId: string; action: string; details: any; tenantId: string; hotelId: string; timestamp: Date }>('users.staff.logActivity', {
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
    filters: any
  ) {
    return firstValueFrom(
      this.client.send<NatsResponse<ActivityLogData>, { staffId: string; tenantId: string; hotelId: string; [key: string]: any }>('users.staff.activityLog', {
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
      this.client.send<NatsResponse<PerformanceData>, { staffId: string; tenantId: string; hotelId: string; period: string }>('users.staff.performance', {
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
  ) {
    return firstValueFrom(
      this.client.send<NatsResponse<{ totalTasks: number; completedTasks: number; averageTime: number }>, { staffId: string; tenantId: string; hotelId: string; startDate?: string; endDate?: string }>('users.staff.taskStats', {
        staffId,
        tenantId,
        hotelId,
        startDate,
        endDate,
      })
    );
  }

  // ==================== NEW STAFF MOBILE METHODS ====================

  async changePassword(request: {
    staffId: string;
    tenantId: string;
    currentPassword: string;
    newPassword: string;
  }) {
    return firstValueFrom(
      this.client.send<NatsResponse<{ success: boolean; message: string }>, { staffId: string; tenantId: string; currentPassword: string; newPassword: string }>('users.staff.changePassword', request)
    );
  }

  async uploadAvatar(request: {
    staffId: string;
    tenantId: string;
    file: {
      buffer: Buffer;
      originalname: string;
      mimetype: string;
      size: number;
    };
  }) {
    return firstValueFrom(
      this.client.send<NatsResponse<{ avatarUrl: string; message: string }>, { staffId: string; tenantId: string; file: { buffer: Buffer; originalname: string; mimetype: string; size: number } }>('users.staff.uploadAvatar', request)
    );
  }

  async getStaffSchedule(request: {
    staffId: string;
    tenantId: string;
    hotelId: string;
    startDate: string;
    endDate: string;
  }) {
    return firstValueFrom(
      this.client.send<NatsResponse<ScheduleData>, { staffId: string; tenantId: string; hotelId: string; startDate: string; endDate: string }>('users.staff.getSchedule', request)
    );
  }

  async submitFeedback(request: {
    staffId: string;
    tenantId: string;
    type: string;
    subject: string;
    description: string;
    priority: string;
    contactEmail: string;
    userAgent: string;
    appVersion: string;
  }) {
    return firstValueFrom(
      this.client.send<NatsResponse<{ success: boolean; feedbackId: string; message: string }>, { staffId: string; tenantId: string; type: string; subject: string; description: string; priority: string; contactEmail: string; userAgent: string; appVersion: string }>('users.staff.submitFeedback', request)
    );
  }
}