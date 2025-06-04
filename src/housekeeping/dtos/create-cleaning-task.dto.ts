import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsEnum, IsOptional, IsDateString } from 'class-validator';
import { CleaningTaskType } from '../enums/cleaning-task-type.enum';
import { CleaningTaskStatus } from '../enums/cleaning-task-status.enum';
import { Priority } from '../enums/priority.enum';

export class CreateCleaningTaskDto {
  @ApiProperty({ example: 'room-uuid-789', description: 'ID of the room requiring cleaning' })
  @IsNotEmpty()
  @IsString()
  roomId: string;

  @ApiProperty({ example: 'staff-uuid-123', nullable: true, description: 'ID of the staff member assigned to this task', required: false })
  @IsOptional()
  @IsString()
  assignedToId?: string;

  @ApiProperty({ enum: CleaningTaskType, example: CleaningTaskType.REGULAR, description: 'Type of cleaning task', required: false })
  @IsOptional()
  @IsEnum(CleaningTaskType)
  taskType?: CleaningTaskType;

  @ApiProperty({ enum: CleaningTaskStatus, example: CleaningTaskStatus.PENDING, description: 'Current status of the cleaning task', required: false })
  @IsOptional()
  @IsEnum(CleaningTaskStatus)
  status?: CleaningTaskStatus;

  @ApiProperty({ enum: Priority, example: Priority.MEDIUM, description: 'Priority of the task', required: false })
  @IsOptional()
  @IsEnum(Priority)
  priority?: Priority;

  @ApiProperty({ example: 'Clean the windows and dust the furniture.', nullable: true, description: 'Specific instructions for the task', required: false })
  @IsOptional()
  @IsString()
  instructions?: string;

  @ApiProperty({ example: '2024-07-16T09:00:00Z', nullable: true, description: 'Deadline for task completion (ISO 8601 format)', required: false })
  @IsOptional()
  @IsDateString()
  deadline?: string;

  @ApiProperty({ example: 'tenant-uuid-123', description: 'Tenant ID' })
  @IsNotEmpty()
  @IsString()
  tenantId: string;

  @ApiProperty({ example: 'hotel-uuid-456', description: 'Hotel ID' })
  @IsNotEmpty()
  @IsString()
  hotelId: string;
}
