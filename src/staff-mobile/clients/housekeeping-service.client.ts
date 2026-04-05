import { Injectable, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { NatsResponse } from '@hotel/contracts/common';
import {
  // Request types
  FindTaskByIdNatsRequest,
  FindAllCleaningTasksNatsRequest,
  TaskStatsPayload,
  GetRecentTasksNatsRequest,
  SearchTasksNatsRequest,
  GetRoomTasksNatsRequest,
  AddTaskNotesNatsRequest,
  GetCurrentShiftNatsRequest,
  ClockInNatsRequest, ClockOutNatsRequest,
  StartTimerNatsRequest, PauseTimerNatsRequest, ResumeTimerNatsRequest,
  QuickCompleteTaskNatsRequest,
  UpdateCleaningTaskNatsRequest,
  UpdateCleaningTaskFieldsDto,
  FindSupervisorAmenityRequestsNatsRequest,
  UpdateAmenityRequestStatusNatsRequest,
  AmenityRequestWithSLAStatus,
  // Response types
  FindAllCleaningTasksNatsResponseType,
  CleaningTaskStatsNatsResponse,
  SearchTasksNatsResponse,
  AddTaskNotesNatsResponse,
  GetCurrentShiftNatsResponse,
  ClockInNatsResponse, ClockOutNatsResponse,
  StartTimerNatsResponse, PauseTimerNatsResponse, ResumeTimerNatsResponse,
  QuickCompleteTaskNatsResponse,
  // Data types
  CleaningTaskNatsResponse, ShiftData,
  SearchTasksFilters,
} from '@hotel/contracts/housekeeping';

@Injectable()
export class HousekeepingServiceClient {
  constructor(
    @Inject('HOUSEKEEPING_SERVICE') private readonly client: ClientProxy,
  ) {}

  // ==================== CLEANING TASKS ====================

  async findTaskById(taskId: string, tenantId: string, hotelId: string) {
    return firstValueFrom(
      this.client.send<NatsResponse<CleaningTaskNatsResponse>, FindTaskByIdNatsRequest>('housekeeping.cleaning-tasks.findOne', {
        id: taskId,
        tenantId,
        hotelId,
      })
    );
  }

  async findTasks(tenantId: string, hotelId: string, filters: Record<string, unknown>) {
    return firstValueFrom(
      this.client.send<FindAllCleaningTasksNatsResponseType, FindAllCleaningTasksNatsRequest>('housekeeping.cleaning-tasks.findAll', {
        tenantId,
        hotelId,
        ...filters,
      } as FindAllCleaningTasksNatsRequest)
    );
  }

  async getTaskStats(tenantId: string, hotelId: string, staffId?: string) {
    return firstValueFrom(
      this.client.send<CleaningTaskStatsNatsResponse, TaskStatsPayload>('housekeeping.cleaning-tasks.stats', {
        tenantId,
        hotelId,
        staffId,
      })
    );
  }

  async getRecentTasks(tenantId: string, hotelId: string, staffId: string, limit: number = 5) {
    return firstValueFrom(
      this.client.send<NatsResponse<CleaningTaskNatsResponse[]>, GetRecentTasksNatsRequest>('housekeeping.tasks.recent', {
        tenantId,
        hotelId,
        staffId,
        limit,
      })
    );
  }

  async searchTasks(tenantId: string, hotelId: string, query: string, filters: SearchTasksFilters) {
    return firstValueFrom(
      this.client.send<SearchTasksNatsResponse, SearchTasksNatsRequest>('housekeeping.tasks.search', {
        tenantId,
        hotelId,
        query,
        filters,
      })
    );
  }

  async getRoomTasks(tenantId: string, hotelId: string, roomNumber: string, staffId?: string) {
    return firstValueFrom(
      this.client.send<NatsResponse<CleaningTaskNatsResponse[]>, GetRoomTasksNatsRequest>('housekeeping.tasks.byRoom', {
        tenantId,
        hotelId,
        roomNumber,
        staffId,
      })
    );
  }

  // ==================== TASK TIMERS ====================

  async startTimer(taskId: string, staffId: string, tenantId: string, hotelId: string) {
    return firstValueFrom(
      this.client.send<StartTimerNatsResponse, StartTimerNatsRequest>('housekeeping.timers.start', {
        taskId,
        staffId,
        tenantId,
        hotelId,
      })
    );
  }

  async pauseTimer(taskId: string, staffId: string, tenantId: string, hotelId: string, notes?: string) {
    return firstValueFrom(
      this.client.send<PauseTimerNatsResponse, PauseTimerNatsRequest>('housekeeping.timers.pause', {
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
      this.client.send<ResumeTimerNatsResponse, ResumeTimerNatsRequest>('housekeeping.timers.resume', {
        taskId,
        staffId,
        tenantId,
        hotelId,
      })
    );
  }

  async addTaskNotes(taskId: string, staffId: string, tenantId: string, hotelId: string, notes: string, photos?: string[]) {
    return firstValueFrom(
      this.client.send<AddTaskNotesNatsResponse, AddTaskNotesNatsRequest>('housekeeping.tasks.addNotes', {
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
      this.client.send<GetCurrentShiftNatsResponse, GetCurrentShiftNatsRequest>('housekeeping.shifts.current', {
        staffId,
        tenantId,
        hotelId,
      })
    );
  }

  async clockIn(staffId: string, tenantId: string, hotelId: string) {
    return firstValueFrom(
      this.client.send<ClockInNatsResponse, ClockInNatsRequest>('housekeeping.shifts.clockIn', {
        staffId,
        tenantId,
        hotelId,
      })
    );
  }

  async clockOut(staffId: string, tenantId: string, hotelId: string) {
    return firstValueFrom(
      this.client.send<ClockOutNatsResponse, ClockOutNatsRequest>('housekeeping.shifts.clockOut', {
        staffId,
        tenantId,
        hotelId,
      })
    );
  }

  async quickCompleteTask(request: QuickCompleteTaskNatsRequest) {
    return firstValueFrom(
      this.client.send<QuickCompleteTaskNatsResponse, QuickCompleteTaskNatsRequest>('housekeeping.tasks.quickComplete', request)
    );
  }

  async updateTask(taskId: string, staffId: string, tenantId: string, hotelId: string, updateData: UpdateCleaningTaskFieldsDto) {
    return firstValueFrom(
      this.client.send<NatsResponse<CleaningTaskNatsResponse>, UpdateCleaningTaskNatsRequest>('housekeeping.cleaning-tasks.update', {
        id: taskId,
        tenantId,
        hotelId,
        updates: updateData,
      })
    );
  }

  // ==================== AMENITY REQUESTS ====================

  async findSupervisorAmenityRequests(
    tenantId: string,
    hotelId: string,
    filters?: Record<string, unknown>
  ) {
    return firstValueFrom(
      this.client.send<NatsResponse<any>, any>(
        'housekeeping.amenity-requests.findSupervisor',
        {
          tenantId,
          hotelId,
          ...filters,
        }
      )
    );
  }

  async updateAmenityRequest(
    tenantId: string,
    hotelId: string,
    id: string,
    updates: Record<string, unknown>
  ) {
    return firstValueFrom(
      this.client.send<NatsResponse<any>, any>(
        'housekeeping.amenity-requests.update',
        {
          id,
          tenantId,
          hotelId,
          ...updates,
        }
      )
    );
  }
}
