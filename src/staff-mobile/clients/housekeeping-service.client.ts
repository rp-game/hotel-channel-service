import { Injectable, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class HousekeepingServiceClient {
  constructor(
    @Inject('HOUSEKEEPING_SERVICE') private readonly client: ClientProxy,
  ) {}

  // ==================== CLEANING TASKS ====================

  async findTaskById(taskId: string, tenantId: string, hotelId: string): Promise<any> {
    return firstValueFrom(
      this.client.send('housekeeping.cleaning-tasks.findOne', {
        id: taskId,
        tenantId,
        hotelId,
      })
    );
  }

  async findTasks(tenantId: string, hotelId: string, filters: any): Promise<any> {
    return firstValueFrom(
      this.client.send('housekeeping.cleaning-tasks.findAll', {
        tenantId,
        hotelId,
        ...filters,
      })
    );
  }

  async getTaskStats(tenantId: string, hotelId: string, staffId?: string): Promise<any> {
    return firstValueFrom(
      this.client.send('housekeeping.cleaning-tasks.stats', {
        tenantId,
        hotelId,
        staffId,
      })
    );
  }

  async getRecentTasks(tenantId: string, hotelId: string, staffId: string, limit: number = 5): Promise<any> {
    return firstValueFrom(
      this.client.send('housekeeping.tasks.recent', {
        tenantId,
        hotelId,
        staffId,
        limit,
      })
    );
  }

  async searchTasks(tenantId: string, hotelId: string, query: string, filters: any): Promise<any> {
    return firstValueFrom(
      this.client.send('housekeeping.tasks.search', {
        tenantId,
        hotelId,
        query,
        ...filters,
      })
    );
  }

  async getRoomTasks(tenantId: string, hotelId: string, roomNumber: string): Promise<any> {
    return firstValueFrom(
      this.client.send('housekeeping.tasks.byRoom', {
        tenantId,
        hotelId,
        roomNumber,
      })
    );
  }

  // ==================== TASK TIMERS ====================

  async startTimer(taskId: string, staffId: string, tenantId: string, hotelId: string): Promise<any> {
    return firstValueFrom(
      this.client.send('housekeeping.timers.start', {
        taskId,
        staffId,
        tenantId,
        hotelId,
      })
    );
  }

  async pauseTimer(taskId: string, staffId: string, tenantId: string, hotelId: string, notes?: string): Promise<any> {
    return firstValueFrom(
      this.client.send('housekeeping.timers.pause', {
        taskId,
        staffId,
        tenantId,
        hotelId,
        notes,
      })
    );
  }

  async resumeTimer(taskId: string, staffId: string, tenantId: string, hotelId: string): Promise<any> {
    return firstValueFrom(
      this.client.send('housekeeping.timers.resume', {
        taskId,
        staffId,
        tenantId,
        hotelId,
      })
    );
  }

  async addTaskNotes(taskId: string, staffId: string, tenantId: string, hotelId: string, notes: string, photos?: string[]): Promise<any> {
    return firstValueFrom(
      this.client.send('housekeeping.tasks.addNotes', {
        taskId,
        staffId,
        tenantId,
        hotelId,
        notes,
        photos,
      })
    );
  }

  // ==================== STAFF SHIFTS ====================

  async getCurrentShift(staffId: string, tenantId: string, hotelId: string): Promise<any> {
    return firstValueFrom(
      this.client.send('housekeeping.shifts.current', {
        staffId,
        tenantId,
        hotelId,
      })
    );
  }

  async clockIn(staffId: string, tenantId: string, hotelId: string): Promise<any> {
    return firstValueFrom(
      this.client.send('housekeeping.shifts.clockIn', {
        staffId,
        tenantId,
        hotelId,
        clockInTime: new Date(),
      })
    );
  }

  async clockOut(staffId: string, tenantId: string, hotelId: string): Promise<any> {
    return firstValueFrom(
      this.client.send('housekeeping.shifts.clockOut', {
        staffId,
        tenantId,
        hotelId,
        clockOutTime: new Date(),
      })
    );
  }

  async quickCompleteTask(request: {
    taskId: string;
    staffId: string;
    tenantId: string;
    hotelId: string;
    notes?: string;
    qualityRating?: number;
    photos?: string[];
    completedAt?: string;
  }): Promise<any> {
    return firstValueFrom(
      this.client.send('housekeeping.tasks.quickComplete', request)
    );
  }

  async updateTask(taskId: string, staffId: string, tenantId: string, hotelId: string, updateData: any): Promise<any> {
    return firstValueFrom(
      this.client.send('housekeeping.cleaning-tasks.update', {
        id: taskId,
        tenantId,
        hotelId,
        staffId,
        ...updateData,
      })
    );
  }
}