// Data Transformation Utilities for Housekeeping
// Handles mapping between NATS service responses and API Gateway DTOs

import { CleaningTask } from '../../shared-types/housekeeping';
import { AssignedStaffDto } from '../dto/housekeeping-response.dto';
import { CleaningTaskNatsResponse } from '@hotel/contracts/housekeeping/nats';

export class HousekeepingDataTransform {
  /**
   * Transform NATS CleaningTask response to API Gateway DTO
   */
  static transformCleaningTask(task: CleaningTask, staffInfo?: any): CleaningTaskNatsResponse {
    const dto = new CleaningTaskNatsResponse();

    dto.id = task.id;
    dto.roomId = task.roomId;
    dto.roomNumber = task.roomNumber;
    dto.taskType = task.taskType;
    dto.status = task.status;
    dto.priority = task.priority;
    dto.description = task.description;
    dto.notes = task.notes;
    dto.estimatedDuration = task.estimatedDuration;
    dto.scheduledFor = task.scheduledFor;
    dto.assignedToId = task.assignedToId;
    dto.createdAt = task.createdAt;
    dto.updatedAt = task.updatedAt;
    dto.completedAt = task.completedAt;
    dto.actualDuration = task.actualDuration;

    // Transform staff information if available
    if (staffInfo && task.assignedToId) {
      dto.assignedStaff = this.transformStaffInfo(staffInfo);
    }

    return dto;
  }

  /**
   * Transform staff information to AssignedStaffDto
   */
  static transformStaffInfo(staffInfo: any): AssignedStaffDto {
    const dto = new AssignedStaffDto();
    dto.id = staffInfo.id;
    dto.fullName = staffInfo.fullName || `${staffInfo.firstName || ''} ${staffInfo.lastName || ''}`.trim();
    dto.avatar = staffInfo.avatar;
    return dto;
  }

  /**
   * Transform array of CleaningTask objects
   */
  static transformCleaningTaskList(tasks: CleaningTask[], staffInfoMap: Record<string, any> = {}): CleaningTaskNatsResponse[] {
    return tasks.map((task) => {
      const staffInfo = task.assignedToId ? staffInfoMap[task.assignedToId] : undefined;
      return this.transformCleaningTask(task, staffInfo);
    });
  }

  /**
   * Transform legacy TaskData fields to CleaningTask format
   * Used for backward compatibility during migration
   */
  static transformLegacyTaskData(legacyTask: any): CleaningTask {
    return {
      id: legacyTask.id,
      roomId: legacyTask.roomId,
      roomNumber: legacyTask.roomNumber,
      taskType: legacyTask.taskType,
      status: legacyTask.status,
      priority: legacyTask.priority,
      description: legacyTask.description || legacyTask.instructions,
      notes: legacyTask.notes,
      estimatedDuration: legacyTask.estimatedMinutes || legacyTask.estimatedDuration || 45,
      scheduledFor: legacyTask.scheduledFor || legacyTask.scheduledDate || legacyTask.createdAt,
      assignedToId: legacyTask.assignedToId,
      assignedStaff: legacyTask.assignedStaff,
      createdAt: legacyTask.createdAt,
      updatedAt: legacyTask.updatedAt,
      completedAt: legacyTask.completedAt,
      actualDuration: legacyTask.actualMinutes || legacyTask.actualDuration,
    };
  }

  /**
   * Extract room number from room ID or other sources
   */
  static extractRoomNumber(roomId: string, roomInfo?: any): string {
    if (roomInfo?.roomNumber) {
      return roomInfo.roomNumber;
    }

    // Try to extract room number from room ID patterns
    const match = roomId.match(/room[_-]?(\d+)/i);
    if (match) {
      return match[1];
    }

    // Fallback to room ID
    return roomId.substring(0, 8);
  }

  /**
   * Validate required fields for CleaningTask
   */
  static validateCleaningTask(task: Partial<CleaningTask>): string[] {
    const errors: string[] = [];

    if (!task.roomId) errors.push('Room ID is required');
    if (!task.taskType) errors.push('Task type is required');
    if (!task.priority) errors.push('Priority is required');
    if (!task.description) errors.push('Description is required');
    if (!task.estimatedDuration || task.estimatedDuration <= 0) {
      errors.push('Estimated duration must be greater than 0');
    }
    if (!task.scheduledFor) errors.push('Scheduled time is required');

    return errors;
  }
}
