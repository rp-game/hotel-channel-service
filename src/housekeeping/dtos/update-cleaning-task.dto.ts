import { PartialType } from '@nestjs/swagger';
import { CreateCleaningTaskDto } from './create-cleaning-task.dto';
import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsDateString, IsEnum } from 'class-validator';
import { CleaningTaskStatus } from '../enums/cleaning-task-status.enum';

export class UpdateCleaningTaskDto extends PartialType(CreateCleaningTaskDto) {
    @ApiProperty({ example: '2024-07-16T10:30:00Z', nullable: true, description: 'Timestamp when the task was completed (ISO 8601 format)', required: false })
    @IsOptional()
    @IsDateString()
    completedAt?: string;

    @ApiProperty({ example: 'supervisor-uuid-789', nullable: true, description: 'ID of the staff member who verified the task', required: false })
    @IsOptional()
    @IsString()
    verifiedBy?: string;

    @ApiProperty({ example: '2024-07-16T11:00:00Z', nullable: true, description: 'Timestamp when the task was verified (ISO 8601 format)', required: false })
    @IsOptional()
    @IsDateString()
    verifiedAt?: string;

    @ApiProperty({ enum: CleaningTaskStatus, description: 'Update status of the cleaning task', required: false })
    @IsOptional()
    @IsEnum(CleaningTaskStatus)
    status?: CleaningTaskStatus;
}
