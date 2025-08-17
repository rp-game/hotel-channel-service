import { Injectable, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class UserServiceClient {
  constructor(
    @Inject('USER_SERVICE') private readonly client: ClientProxy,
  ) {}

  // ==================== STAFF MANAGEMENT ====================

  async getStaffById(staffId: string, tenantId: string, hotelId: string): Promise<any> {
    return firstValueFrom(
      this.client.send('users.staff.findOne', {
        id: staffId,
        tenantId,
        hotelId,
      })
    );
  }

  async getStaffProfile(staffId: string, tenantId: string, hotelId: string): Promise<any> {
    return firstValueFrom(
      this.client.send('users.staff.get', {
        staffId,
        tenantId,
        hotelId,
      })
    );
  }

  async updateStaffStatus(staffId: string, status: string, tenantId: string, hotelId: string): Promise<any> {
    return firstValueFrom(
      this.client.send('users.staff.updateStatus', {
        staffId,
        status,
        tenantId,
        hotelId,
      })
    );
  }

  async getStaffByRole(role: string, tenantId: string, hotelId: string): Promise<any> {
    return firstValueFrom(
      this.client.send('users.staff.findByRole', {
        role,
        tenantId,
        hotelId,
      })
    );
  }

  // ==================== STAFF PERMISSIONS ====================

  async getStaffPermissions(staffId: string, tenantId: string, hotelId: string): Promise<any> {
    return firstValueFrom(
      this.client.send('users.staff.permissions', {
        staffId,
        tenantId,
        hotelId,
      })
    );
  }

  async checkStaffPermission(staffId: string, permission: string, tenantId: string, hotelId: string): Promise<any> {
    return firstValueFrom(
      this.client.send('users.staff.checkPermission', {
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
  ): Promise<any> {
    return firstValueFrom(
      this.client.send('users.staff.logActivity', {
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
  ): Promise<any> {
    return firstValueFrom(
      this.client.send('users.staff.activityLog', {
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
  ): Promise<any> {
    return firstValueFrom(
      this.client.send('users.staff.performance', {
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
  ): Promise<any> {
    return firstValueFrom(
      this.client.send('users.staff.taskStats', {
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
  }): Promise<any> {
    return firstValueFrom(
      this.client.send('users.staff.changePassword', request)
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
  }): Promise<any> {
    return firstValueFrom(
      this.client.send('users.staff.uploadAvatar', request)
    );
  }

  async getStaffSchedule(request: {
    staffId: string;
    tenantId: string;
    hotelId: string;
    startDate: string;
    endDate: string;
  }): Promise<any> {
    return firstValueFrom(
      this.client.send('users.staff.getSchedule', request)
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
  }): Promise<any> {
    return firstValueFrom(
      this.client.send('users.staff.submitFeedback', request)
    );
  }
}