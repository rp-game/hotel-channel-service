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

interface TaskData {
  id: string;
  title?: string;
  description?: string;
  roomId: string;
  status?: string;
  assignedToId?: string;
  tenantId: string;
  hotelId: string;
}

interface TaskStatsData {
  total: number;
  completed: number;
  pending: number;
  inProgress: number;
}

interface ShiftData {
  id: string;
  staffId: string;
  tenantId: string;
  hotelId: string;
  clockInTime?: string;
  clockOutTime?: string;
  status: string;
  hoursWorked?: number;
}

interface TimerData {
  taskId: string;
  staffId: string;
  startTime: string;
  endTime?: string;
  status: string;
}

@Injectable()
export class HousekeepingServiceClient {
  constructor(
    @Inject('HOUSEKEEPING_SERVICE') private readonly client: ClientProxy,
  ) {}

  // ==================== CLEANING TASKS ====================

  async findTaskById(taskId: string, tenantId: string, hotelId: string) {
    return firstValueFrom(
      this.client.send<NatsResponse<TaskData>, { id: string; tenantId: string; hotelId: string }>('housekeeping.cleaning-tasks.findOne', {
        id: taskId,
        tenantId,
        hotelId,
      })
    );
  }

  async findTasks(tenantId: string, hotelId: string, filters: any) {
    return firstValueFrom(
      this.client.send<NatsResponse<{ data: TaskData[]; total: number; page: number; limit: number }>, { tenantId: string; hotelId: string; [key: string]: any }>('housekeeping.cleaning-tasks.findAll', {
        tenantId,
        hotelId,
        ...filters,
      })
    );
  }

  async getTaskStats(tenantId: string, hotelId: string, staffId?: string) {
    return firstValueFrom(
      this.client.send<NatsResponse<TaskStatsData>, { tenantId: string; hotelId: string; staffId?: string }>('housekeeping.cleaning-tasks.stats', {
        tenantId,
        hotelId,
        staffId,
      })
    );
  }

  async getRecentTasks(tenantId: string, hotelId: string, staffId: string, limit: number = 5) {
    return firstValueFrom(
      this.client.send<NatsResponse<TaskData[]>, { tenantId: string; hotelId: string; staffId: string; limit: number }>('housekeeping.tasks.recent', {
        tenantId,
        hotelId,
        staffId,
        limit,
      })
    );
  }

  async searchTasks(tenantId: string, hotelId: string, query: string, filters: any) {
    return firstValueFrom(
      this.client.send<NatsResponse<{ data: TaskData[]; total: number }>, { tenantId: string; hotelId: string; query: string; [key: string]: any }>('housekeeping.tasks.search', {
        tenantId,
        hotelId,
        query,
        ...filters,
      })
    );
  }

  async getRoomTasks(tenantId: string, hotelId: string, roomNumber: string) {
    return firstValueFrom(
      this.client.send<NatsResponse<TaskData[]>, { tenantId: string; hotelId: string; roomNumber: string }>('housekeeping.tasks.byRoom', {
        tenantId,
        hotelId,
        roomNumber,
      })
    );
  }

  // ==================== TASK TIMERS ====================

  async startTimer(taskId: string, staffId: string, tenantId: string, hotelId: string) {
    return firstValueFrom(
      this.client.send<NatsResponse<TimerData>, { taskId: string; staffId: string; tenantId: string; hotelId: string }>('housekeeping.timers.start', {
        taskId,
        staffId,
        tenantId,
        hotelId,
      })
    );
  }

  async pauseTimer(taskId: string, staffId: string, tenantId: string, hotelId: string, notes?: string) {
    return firstValueFrom(
      this.client.send<NatsResponse<TimerData>, { taskId: string; staffId: string; tenantId: string; hotelId: string; notes?: string }>('housekeeping.timers.pause', {
        taskId,
        staffId,
        tenantId,
        hotelId,
        notes,
      })
    );
  }

  async resumeTimer(taskId: string, staffId: string, tenantId: string, hotelId: string) {
    return firstValueFrom(
      this.client.send<NatsResponse<TimerData>, { taskId: string; staffId: string; tenantId: string; hotelId: string }>('housekeeping.timers.resume', {
        taskId,
        staffId,
        tenantId,
        hotelId,
      })
    );
  }

  async addTaskNotes(taskId: string, staffId: string, tenantId: string, hotelId: string, notes: string, photos?: string[]) {
    return firstValueFrom(
      this.client.send<NatsResponse<{ success: boolean; message: string }>, { taskId: string; staffId: string; tenantId: string; hotelId: string; notes: string; photos?: string[] }>('housekeeping.tasks.addNotes', {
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

  async getCurrentShift(staffId: string, tenantId: string, hotelId: string) {
    return firstValueFrom(
      this.client.send<NatsResponse<ShiftData>, { staffId: string; tenantId: string; hotelId: string }>('housekeeping.shifts.current', {
        staffId,
        tenantId,
        hotelId,
      })
    );
  }

  async clockIn(staffId: string, tenantId: string, hotelId: string) {
    return firstValueFrom(
      this.client.send<NatsResponse<ShiftData>, { staffId: string; tenantId: string; hotelId: string; clockInTime: Date }>('housekeeping.shifts.clockIn', {
        staffId,
        tenantId,
        hotelId,
        clockInTime: new Date(),
      })
    );
  }

  async clockOut(staffId: string, tenantId: string, hotelId: string) {
    return firstValueFrom(
      this.client.send<NatsResponse<ShiftData>, { staffId: string; tenantId: string; hotelId: string; clockOutTime: Date }>('housekeeping.shifts.clockOut', {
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
  }) {
    return firstValueFrom(
      this.client.send<NatsResponse<{ success: boolean; taskId: string; completedAt: string; message: string }>, { taskId: string; staffId: string; tenantId: string; hotelId: string; notes?: string; qualityRating?: number; photos?: string[]; completedAt?: string }>('housekeeping.tasks.quickComplete', request)
    );
  }

  async updateTask(taskId: string, staffId: string, tenantId: string, hotelId: string, updateData: any) {
    return firstValueFrom(
      this.client.send<NatsResponse<TaskData>, { id: string; tenantId: string; hotelId: string; staffId: string; [key: string]: any }>('housekeeping.cleaning-tasks.update', {
        id: taskId,
        tenantId,
        hotelId,
        staffId,
        ...updateData,
      })
    );
  }
}