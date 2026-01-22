import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

// Base Response DTOs
export class HousekeepingOperationResponseDto {
  @ApiProperty({ description: 'Operation success status' })
  success: boolean;

  @ApiProperty({ description: 'Operation result message' })
  message: string;

  @ApiPropertyOptional({ description: 'Additional operation data' })
  data?: any;
}

/**
 * Simple operation result for POST endpoints that just need success/error
 * Returns directly as response body (not wrapped)
 */
export class OperationResultDto {
  @ApiProperty({ description: 'Operation success status' })
  success: boolean;

  @ApiProperty({ description: 'Operation result message' })
  message: string;

  @ApiPropertyOptional({ description: 'Additional operation data' })
  data?: any;
}

// Amenity DTOs
export class AmenityDto {
  @ApiProperty({ description: 'Amenity ID' })
  id: string;

  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID' })
  hotelId: string;

  @ApiProperty({ description: 'Amenity name' })
  name: string;

  @ApiPropertyOptional({ description: 'Amenity description' })
  description?: string;

  @ApiPropertyOptional({ description: 'Amenity category' })
  category?: string;

  @ApiPropertyOptional({ description: 'Is amenity available' })
  isAvailable?: boolean;

  @ApiPropertyOptional({ description: 'Amenity cost' })
  cost?: number;

  @ApiPropertyOptional({ description: 'Estimated time in minutes' })
  estimatedTime?: number;

  @ApiProperty({ description: 'Creation timestamp' })
  createdAt: string;

  @ApiProperty({ description: 'Last update timestamp' })
  updatedAt: string;
}

export class AmenitiesListResponseDto {
  @ApiProperty({ description: 'List of amenities', type: [AmenityDto] })
  data: AmenityDto[];

  @ApiProperty({ description: 'Total number of amenities' })
  total: number;

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Number of items per page' })
  limit: number;
}

// Single amenity response matches AmenityDto structure
export class AmenityResponseDto extends AmenityDto {}

// Import shared types for consistency
import { CleaningTaskType, CleaningTaskStatus, CleaningTaskPriority, AssignedStaff } from '../../shared-types/housekeeping';

// Cleaning Task DTOs - Updated to match shared types
export class AssignedStaffDto {
  @ApiProperty({ description: 'Staff ID' })
  id: string;

  @ApiProperty({ description: 'Staff full name' })
  fullName: string;

  @ApiPropertyOptional({ description: 'Staff avatar URL' })
  avatar?: string;
}

export class CleaningTaskDto {
  @ApiProperty({ description: 'Task ID' })
  id: string;

  @ApiProperty({ description: 'Room ID' })
  roomId: string;

  @ApiPropertyOptional({ description: 'Room number' })
  roomNumber?: string;

  @ApiProperty({ description: 'Task type', enum: ['CLEANING', 'MAINTENANCE', 'INSPECTION', 'DEEP_CLEAN'] })
  taskType: CleaningTaskType;

  @ApiProperty({ description: 'Task status', enum: ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'] })
  status: CleaningTaskStatus;

  @ApiProperty({ description: 'Task priority', enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] })
  priority: CleaningTaskPriority;

  @ApiProperty({ description: 'Task description' })
  description: string;

  @ApiPropertyOptional({ description: 'Task completion notes' })
  notes?: string;

  @ApiProperty({ description: 'Estimated duration in minutes' })
  estimatedDuration: number;

  @ApiProperty({ description: 'Scheduled start time (ISO datetime)' })
  scheduledFor: string;

  @ApiPropertyOptional({ description: 'Assigned staff ID' })
  assignedToId?: string;

  @ApiPropertyOptional({ description: 'Assigned staff details', type: AssignedStaffDto })
  assignedStaff?: AssignedStaffDto;

  @ApiProperty({ description: 'Creation timestamp (ISO datetime)' })
  createdAt: string;

  @ApiProperty({ description: 'Last update timestamp (ISO datetime)' })
  updatedAt: string;

  @ApiPropertyOptional({ description: 'Completion timestamp (ISO datetime)' })
  completedAt?: string;

  @ApiPropertyOptional({ description: 'Actual duration in minutes' })
  actualDuration?: number;
}

export class CleaningTasksListResponseDto {
  @ApiProperty({ description: 'List of cleaning tasks', type: [CleaningTaskDto] })
  data: CleaningTaskDto[];

  @ApiProperty({ description: 'Total number of tasks' })
  total: number;

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Number of items per page' })
  limit: number;
}

export class CleaningTaskResponseDto {
  @ApiProperty({ description: 'Cleaning task details', type: CleaningTaskDto })
  task: CleaningTaskDto;

  @ApiPropertyOptional({ description: 'Success message' })
  message?: string;
}

export class CleaningTaskStatsDto {
  @ApiProperty({ description: 'Total tasks count' })
  total: number;

  @ApiProperty({ description: 'Completed tasks count' })
  completed: number;

  @ApiProperty({ description: 'In progress tasks count' })
  inProgress: number;

  @ApiProperty({ description: 'Pending tasks count' })
  pending: number;

  @ApiProperty({ description: 'Overdue tasks count' })
  overdue: number;

  @ApiProperty({ description: 'Task completion rate percentage (0-100)' })
  completionRate: number;

  @ApiProperty({ description: 'Average task duration in minutes' })
  averageDuration: number;
}

// Staff DTOs
export class HousekeepingStaffDto {
  @ApiProperty({ description: 'Staff ID' })
  id: string;

  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID' })
  hotelId: string;

  @ApiProperty({ description: 'Staff name' })
  name: string;

  @ApiPropertyOptional({ description: 'Staff email' })
  email?: string;

  @ApiPropertyOptional({ description: 'Staff phone number' })
  phone?: string;

  @ApiProperty({ description: 'Staff role' })
  role: string;

  @ApiProperty({ description: 'Employment status' })
  status: string;

  @ApiPropertyOptional({ description: 'Department' })
  department?: string;

  @ApiPropertyOptional({ description: 'Shift schedule' })
  shift?: string;

  @ApiPropertyOptional({ description: 'Skills and certifications' })
  skills?: string[];

  @ApiProperty({ description: 'Hire date' })
  hireDate: string;

  @ApiProperty({ description: 'Creation timestamp' })
  createdAt: string;

  @ApiProperty({ description: 'Last update timestamp' })
  updatedAt: string;

  @ApiPropertyOptional({ description: 'Performance metrics' })
  performanceMetrics?: any;
}

export class HousekeepingStaffListResponseDto {
  @ApiProperty({ description: 'List of housekeeping staff', type: [HousekeepingStaffDto] })
  data: HousekeepingStaffDto[];

  @ApiProperty({ description: 'Total number of staff members' })
  total: number;

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Number of items per page' })
  limit: number;
}

export class HousekeepingStaffResponseDto {
  @ApiProperty({ description: 'Staff member details', type: HousekeepingStaffDto })
  staff: HousekeepingStaffDto;

  @ApiPropertyOptional({ description: 'Success message' })
  message?: string;
}

// Automation Response DTOs - Last Run Times
export class LastRunTimesDto {
  @ApiProperty({ description: 'Last auto-assignment run time (ISO datetime)', nullable: true })
  autoAssignment: string | null;

  @ApiProperty({ description: 'Last task creation run time (ISO datetime)', nullable: true })
  taskCreation: string | null;

  @ApiProperty({ description: 'Last overdue processing run time (ISO datetime)', nullable: true })
  overdueProcessing: string | null;
}

// Automation Response DTOs - Active Rules
export class ActiveRulesDto {
  @ApiProperty({ description: 'Checkout automation enabled' })
  checkoutAutomation: boolean;

  @ApiProperty({ description: 'Checkin automation enabled' })
  checkinAutomation: boolean;

  @ApiProperty({ description: 'Auto-assignment enabled' })
  autoAssignment: boolean;

  @ApiProperty({ description: 'Overdue monitoring enabled' })
  overdueMonitoring: boolean;
}

// Automation Response DTOs - Statistics
export class AutomationStatsDto {
  @ApiProperty({ description: 'Tasks auto-assigned today' })
  tasksAutoAssigned: number;

  @ApiProperty({ description: 'Tasks auto-created today' })
  tasksAutoCreated: number;

  @ApiProperty({ description: 'Overdue tasks processed today' })
  overdueTasksProcessed: number;

  @ApiProperty({ description: 'Automation success rate percentage (0-100)' })
  automationSuccessRate: number;
}

// Automation Status Response
export class AutomationStatusDto {
  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID' })
  hotelId: string;

  @ApiProperty({ description: 'Automation enabled status' })
  automationEnabled: boolean;

  @ApiProperty({ description: 'Last run times for different automation types', type: LastRunTimesDto })
  lastRunTimes: LastRunTimesDto;

  @ApiProperty({ description: 'Active automation rules and their enablement status', type: ActiveRulesDto })
  activeRules: ActiveRulesDto;

  @ApiProperty({ description: 'Today\'s automation statistics', type: AutomationStatsDto })
  stats: AutomationStatsDto;
}

export class AutomationSettingsDto {
  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID' })
  hotelId: string;

  @ApiProperty({ description: 'Automation configuration' })
  settings: any;

  @ApiPropertyOptional({ description: 'Last updated timestamp' })
  lastUpdated?: string;

  @ApiPropertyOptional({ description: 'Updated by user ID' })
  updatedBy?: string;
}

export class AutomationStatisticsDto {
  @ApiProperty({ description: 'Total automated tasks created' })
  totalAutomatedTasks: number;

  @ApiProperty({ description: 'Tasks created by checkout automation' })
  checkoutAutomatedTasks: number;

  @ApiProperty({ description: 'Tasks created by checkin automation' })
  checkinAutomatedTasks: number;

  @ApiProperty({ description: 'Tasks auto-assigned' })
  autoAssignedTasks: number;

  @ApiProperty({ description: 'Automation success rate' })
  automationSuccessRate: number;

  @ApiProperty({ description: 'Average time saved per automation' })
  averageTimeSaved: number;

  @ApiPropertyOptional({ description: 'Daily automation statistics' })
  dailyStats?: any[];

  @ApiPropertyOptional({ description: 'Automation errors' })
  errors?: any[];
}

// Performance Metrics DTOs
export class PerformanceMetricsDto {
  @ApiProperty({ description: 'Staff ID' })
  staffId: string;

  @ApiProperty({ description: 'Staff name' })
  staffName: string;

  @ApiProperty({ description: 'Metrics period start' })
  periodStart: string;

  @ApiProperty({ description: 'Metrics period end' })
  periodEnd: string;

  @ApiProperty({ description: 'Tasks completed count' })
  tasksCompleted: number;

  @ApiProperty({ description: 'Average task completion time' })
  averageCompletionTime: number;

  @ApiProperty({ description: 'Average quality score' })
  averageQualityScore: number;

  @ApiProperty({ description: 'Productivity score' })
  productivityScore: number;

  @ApiProperty({ description: 'Efficiency score' })
  efficiencyScore: number;

  @ApiPropertyOptional({ description: 'Task type performance breakdown' })
  taskTypePerformance?: any;

  @ApiPropertyOptional({ description: 'Daily performance trends' })
  dailyTrends?: any[];
}

// Quality Standards DTOs
export class QualityStandardDto {
  @ApiProperty({ description: 'Quality standard ID' })
  id: string;

  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID' })
  hotelId: string;

  @ApiProperty({ description: 'Standard name' })
  name: string;

  @ApiPropertyOptional({ description: 'Standard description' })
  description?: string;

  @ApiProperty({ description: 'Room type' })
  roomType: string;

  @ApiProperty({ description: 'Requirements and checklist' })
  requirements: any;

  @ApiPropertyOptional({ description: 'Minimum score required' })
  minimumScore?: number;

  @ApiProperty({ description: 'Is active' })
  isActive: boolean;

  @ApiPropertyOptional({ description: 'Tags' })
  tags?: string[];

  @ApiProperty({ description: 'Creation timestamp' })
  createdAt: string;

  @ApiProperty({ description: 'Last update timestamp' })
  updatedAt: string;
}

export class QualityStandardsListResponseDto {
  @ApiProperty({ description: 'List of quality standards', type: [QualityStandardDto] })
  data: QualityStandardDto[];

  @ApiProperty({ description: 'Total number of standards' })
  total: number;

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Number of items per page' })
  limit: number;

}

export class QualityStandardResponseDto {
  @ApiProperty({ description: 'Quality standard details', type: QualityStandardDto })
  standard: QualityStandardDto;

  @ApiPropertyOptional({ description: 'Success message' })
  message?: string;
}


// Timer DTOs that were missing
export class TaskTimerStatsDto {
  @ApiProperty({ description: 'Task ID' })
  taskId: string;

  @ApiProperty({ description: 'Total duration in minutes' })
  totalDuration: number;

  @ApiProperty({ description: 'Average duration per session' })
  averageSessionDuration: number;

  @ApiProperty({ description: 'Number of timer sessions' })
  sessionCount: number;

  @ApiPropertyOptional({ description: 'Timer sessions' })
  sessions?: any[];
}

export class TimerReportDto {
  @ApiProperty({ description: 'Report period start' })
  periodStart: string;

  @ApiProperty({ description: 'Report period end' })
  periodEnd: string;

  @ApiProperty({ description: 'Total tasks timed' })
  totalTasksTimed: number;

  @ApiProperty({ description: 'Total time tracked in minutes' })
  totalTimeTracked: number;

  @ApiProperty({ description: 'Average task duration' })
  averageTaskDuration: number;

  @ApiProperty({ description: 'Staff performance breakdown' })
  staffPerformance: any[];

  @ApiPropertyOptional({ description: 'Task type duration breakdown' })
  taskTypeDurations?: any;

  @ApiPropertyOptional({ description: 'Daily timing statistics' })
  dailyStats?: any[];
}

export class UnreadNotificationCountDto {
  @ApiProperty({ description: 'Recipient ID' })
  recipientId: string;

  @ApiProperty({ description: 'Unread notifications count' })
  unreadCount: number;
}

export class NotificationStatsDto {
  @ApiProperty({ description: 'Recipient ID' })
  recipientId: string;

  @ApiProperty({ description: 'Total notifications' })
  totalNotifications: number;

  @ApiProperty({ description: 'Unread notifications' })
  unreadNotifications: number;

  @ApiProperty({ description: 'Read notifications' })
  readNotifications: number;

  @ApiPropertyOptional({ description: 'Notifications by type' })
  notificationsByType?: any;

  @ApiPropertyOptional({ description: 'Notifications by priority' })
  notificationsByPriority?: any;
}

// Analytics DTOs
export class AnalyticsDashboardSummaryDto {
  @ApiProperty({ description: 'Dashboard period' })
  period: string;

  @ApiProperty({ description: 'Total tasks' })
  totalTasks: number;

  @ApiProperty({ description: 'Completed tasks' })
  completedTasks: number;

  @ApiProperty({ description: 'Active staff count' })
  activeStaff: number;

  @ApiProperty({ description: 'Average task completion time' })
  averageCompletionTime: number;

  @ApiProperty({ description: 'Overall quality score' })
  overallQualityScore: number;

  @ApiPropertyOptional({ description: 'Key performance indicators' })
  kpis?: any;

  @ApiPropertyOptional({ description: 'Recent trends' })
  trends?: any[];
}

export class AnalyticsKPIsDto {
  @ApiProperty({ description: 'KPI calculation period' })
  period: string;

  @ApiProperty({ description: 'Key performance indicators' })
  kpis: any;

  @ApiPropertyOptional({ description: 'KPI trends' })
  trends?: any;

  @ApiPropertyOptional({ description: 'Benchmarks' })
  benchmarks?: any;
}

export class PerformanceReportDto {
  @ApiProperty({ description: 'Report type' })
  reportType: string;

  @ApiProperty({ description: 'Report period start' })
  periodStart: string;

  @ApiProperty({ description: 'Report period end' })
  periodEnd: string;

  @ApiProperty({ description: 'Report data' })
  reportData: any;

  @ApiPropertyOptional({ description: 'Staff details' })
  staffDetails?: any[];

  @ApiPropertyOptional({ description: 'Charts and visualizations' })
  charts?: any[];

  @ApiPropertyOptional({ description: 'Report download URL' })
  downloadUrl?: string;
}

export class AnalyticsTrendsDto {
  @ApiProperty({ description: 'Metric type' })
  metricType: string;

  @ApiProperty({ description: 'Trend period start' })
  periodStart: string;

  @ApiProperty({ description: 'Trend period end' })
  periodEnd: string;

  @ApiProperty({ description: 'Trend data points' })
  dataPoints: any[];

  @ApiPropertyOptional({ description: 'Trend analysis' })
  trendAnalysis?: any;

  @ApiPropertyOptional({ description: 'Forecasting data' })
  forecast?: any[];
}

export class AnalyticsComparisonDto {
  @ApiProperty({ description: 'Comparison type' })
  comparisonType: string;

  @ApiProperty({ description: 'Period 1 data' })
  period1Data: any;

  @ApiProperty({ description: 'Period 2 data' })
  period2Data: any;

  @ApiProperty({ description: 'Comparison metrics' })
  comparisonMetrics: any;

  @ApiPropertyOptional({ description: 'Percentage changes' })
  percentageChanges?: any;

  @ApiPropertyOptional({ description: 'Statistical significance' })
  significance?: any;
}

export class CalculatedMetricDto {
  @ApiProperty({ description: 'Metric type' })
  metricType: string;

  @ApiProperty({ description: 'Calculation period start' })
  periodStart: string;

  @ApiProperty({ description: 'Calculation period end' })
  periodEnd: string;

  @ApiProperty({ description: 'Calculated value' })
  value: number;

  @ApiPropertyOptional({ description: 'Metric unit' })
  unit?: string;

  @ApiPropertyOptional({ description: 'Additional metric data' })
  metadata?: any;
}

export class MetricsQueryResultDto {
  @ApiProperty({ description: 'Query expression' })
  query: string;

  @ApiProperty({ description: 'Query execution time' })
  executionTime: number;

  @ApiProperty({ description: 'Result data' })
  resultData: any[];

  @ApiPropertyOptional({ description: 'Result metadata' })
  metadata?: any;
}

// Staff Response DTOs
export class StaffDto {
  @ApiProperty({ description: 'Staff ID' })
  id: string;

  @ApiProperty({ description: 'Staff name' })
  name: string;

  @ApiProperty({ description: 'Staff email' })
  email: string;

  @ApiPropertyOptional({ description: 'Staff phone number' })
  phone?: string;

  @ApiProperty({ description: 'Staff role' })
  role: string;

  @ApiPropertyOptional({ description: 'Staff position' })
  position?: string;

  @ApiProperty({ description: 'Staff status' })
  status: string;

  @ApiProperty({ description: 'Staff is active' })
  isActive: boolean;

  @ApiProperty({ description: 'Department' })
  department: string;
}

export class StaffResponseDto {
  @ApiProperty({ description: 'Staff member details', type: StaffDto })
  staff: StaffDto;

  @ApiPropertyOptional({ description: 'Success message' })
  message?: string;
}

export class StaffListResponseDto {
  @ApiProperty({ description: 'List of staff members', type: [StaffDto] })
  data: StaffDto[];

  @ApiProperty({ description: 'Total number of staff members' })
  total: number;

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Number of items per page' })
  limit: number;

}

// Task Assignment Response DTOs
export class TaskAssignmentResponseDto {
  @ApiProperty({ description: 'Assignment result' })
  success: boolean;

  @ApiProperty({ description: 'Assigned task ID' })
  taskId: string;

  @ApiProperty({ description: 'Assigned staff ID' })
  staffId: string;

  @ApiPropertyOptional({ description: 'Assignment message' })
  message?: string;
}

// Task Photo Response DTOs
export class TaskPhotoDto {
  @ApiProperty({ description: 'Photo ID' })
  id: string;

  @ApiProperty({ description: 'Photo URL' })
  url: string;

  @ApiProperty({ description: 'Photo description' })
  description: string;

  @ApiProperty({ description: 'Photo metadata' })
  metadata: any;
}

export class TaskPhotoResponseDto {
  @ApiProperty({ description: 'Task photo details', type: TaskPhotoDto })
  photo: TaskPhotoDto;

  @ApiPropertyOptional({ description: 'Success message' })
  message?: string;
}

export class TaskPhotosResponseDto {
  @ApiProperty({ description: 'Upload results' })
  success: boolean;

  @ApiProperty({ description: 'Uploaded photos', type: [TaskPhotoDto] })
  photos: TaskPhotoDto[];

  @ApiPropertyOptional({ description: 'Upload message' })
  message?: string;
}

export class TaskPhotosListResponseDto {
  @ApiProperty({ description: 'List of task photos', type: [TaskPhotoDto] })
  data: TaskPhotoDto[];

  @ApiProperty({ description: 'Total number of photos' })
  total: number;
}

// Housekeeping Tasks Response DTOs
export class HousekeepingTaskDto {
  @ApiProperty({ description: 'Task ID' })
  id: string;

  @ApiProperty({ description: 'Task type' })
  type: string;

  @ApiProperty({ description: 'Room ID' })
  roomId: string;

  @ApiProperty({ description: 'Task status' })
  status: string;

  @ApiProperty({ description: 'Assigned staff ID' })
  assignedTo?: string;
}

export class HousekeepingTasksListResponseDto {
  @ApiProperty({ description: 'List of housekeeping tasks', type: [HousekeepingTaskDto] })
  data: HousekeepingTaskDto[];

  @ApiProperty({ description: 'Total number of tasks' })
  total: number;

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Number of items per page' })
  limit: number;

}

// Timer Response DTOs
export class TaskTimerDto {
  @ApiProperty({ description: 'Timer ID' })
  id: string;

  @ApiProperty({ description: 'Task ID' })
  taskId: string;

  @ApiProperty({ description: 'Staff ID' })
  staffId: string;

  @ApiProperty({ description: 'Start time' })
  startTime: string;

  @ApiProperty({ description: 'End time' })
  endTime?: string;

  @ApiProperty({ description: 'Duration in seconds' })
  duration?: number;

  @ApiProperty({ description: 'Timer status' })
  status: string;
}

export class TaskTimerResponseDto {
  @ApiProperty({ description: 'Timer details', type: TaskTimerDto })
  timer: TaskTimerDto;

  @ApiPropertyOptional({ description: 'Success message' })
  message?: string;
}

export class TaskTimerStatsResponseDto {
  @ApiProperty({ description: 'Total time spent' })
  totalTime: number;

  @ApiProperty({ description: 'Average time per task' })
  averageTime: number;

  @ApiProperty({ description: 'Number of tasks completed' })
  tasksCompleted: number;

  @ApiPropertyOptional({ description: 'Additional statistics' })
  additionalStats?: any;
}

export class TaskTimersListResponseDto {
  @ApiProperty({ description: 'List of task timers', type: [TaskTimerDto] })
  data: TaskTimerDto[];

  @ApiProperty({ description: 'Total number of timers' })
  total: number;
}

export class TimerReportResponseDto {
  @ApiProperty({ description: 'Report data' })
  reportData: any;

  @ApiProperty({ description: 'Report period' })
  period: string;

  @ApiProperty({ description: 'Generated at' })
  generatedAt: string;
}

// Notification Response DTOs
export class NotificationDto {
  @ApiProperty({ description: 'Notification ID' })
  id: string;

  @ApiProperty({ description: 'Recipient ID' })
  recipientId: string;

  @ApiProperty({ description: 'Notification title' })
  title: string;

  @ApiProperty({ description: 'Notification message' })
  message: string;

  @ApiProperty({ description: 'Notification type' })
  type: string;

  @ApiProperty({ description: 'Priority level' })
  priority: string;

  @ApiProperty({ description: 'Read status' })
  isRead: boolean;

  @ApiProperty({ description: 'Created at' })
  createdAt: string;
}

export class NotificationResponseDto {
  @ApiProperty({ description: 'Notification details', type: NotificationDto })
  notification: NotificationDto;

  @ApiPropertyOptional({ description: 'Success message' })
  message?: string;
}

export class NotificationsListResponseDto {
  @ApiProperty({ description: 'List of notifications', type: [NotificationDto] })
  data: NotificationDto[];

  @ApiProperty({ description: 'Total number of notifications' })
  total: number;

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Number of items per page' })
  limit: number;

}

export class BulkNotificationResponseDto {
  @ApiProperty({ description: 'Number of notifications processed' })
  processed: number;

  @ApiProperty({ description: 'Number of successful operations' })
  successful: number;

  @ApiProperty({ description: 'Number of failed operations' })
  failed: number;

  @ApiPropertyOptional({ description: 'Operation message' })
  message?: string;
}

export class NotificationCountResponseDto {
  @ApiProperty({ description: 'Unread notification count' })
  unreadCount: number;

  @ApiProperty({ description: 'Total notification count' })
  totalCount: number;
}

export class NotificationStatsResponseDto {
  @ApiProperty({ description: 'Total notifications' })
  total: number;

  @ApiProperty({ description: 'Read notifications' })
  read: number;

  @ApiProperty({ description: 'Unread notifications' })
  unread: number;

  @ApiProperty({ description: 'Notifications by type' })
  byType: any;

  @ApiProperty({ description: 'Notifications by priority' })
  byPriority: any;
}

// Analytics Response DTOs
export class MetricResponseDto {
  @ApiProperty({ description: 'Metric value' })
  value: number;

  @ApiProperty({ description: 'Metric type' })
  type: string;

  @ApiProperty({ description: 'Calculation period' })
  period: string;

  @ApiPropertyOptional({ description: 'Metric metadata' })
  metadata?: any;
}

export class MetricsQueryResponseDto {
  @ApiProperty({ description: 'Query results', type: [MetricsQueryResultDto] })
  results: MetricsQueryResultDto[];

  @ApiProperty({ description: 'Total results count' })
  totalResults: number;

  @ApiProperty({ description: 'Query execution time' })
  executionTime: number;
}

export class DashboardSummaryResponseDto {
  @ApiProperty({ description: 'Key performance indicators' })
  kpis: any;

  @ApiProperty({ description: 'Summary statistics' })
  stats: any;

  @ApiProperty({ description: 'Dashboard period' })
  period: string;

  @ApiProperty({ description: 'Last updated' })
  lastUpdated: string;
}

export class KPIsResponseDto {
  @ApiProperty({ description: 'Key performance indicators' })
  kpis: any[];

  @ApiProperty({ description: 'KPI period' })
  period: string;

  @ApiProperty({ description: 'Generated at' })
  generatedAt: string;
}

export class PerformanceReportResponseDto {
  @ApiProperty({ description: 'Report data' })
  reportData: any;

  @ApiProperty({ description: 'Report type' })
  reportType: string;

  @ApiProperty({ description: 'Report period' })
  period: string;

  @ApiProperty({ description: 'Generated at' })
  generatedAt: string;
}

export class TrendsResponseDto {
  @ApiProperty({ description: 'Trend data points' })
  trendData: any[];

  @ApiProperty({ description: 'Metric type' })
  metricType: string;

  @ApiProperty({ description: 'Analysis period' })
  period: string;

  @ApiProperty({ description: 'Trend direction' })
  direction: string;
}

export class ComparisonResponseDto {
  @ApiProperty({ description: 'Comparison data' })
  comparisonData: any;

  @ApiProperty({ description: 'Comparison type' })
  comparisonType: string;

  @ApiProperty({ description: 'Comparison period' })
  period: string;
}

// Automation Toggle Result DTO
export class AutomationToggleResultDto {
  @ApiProperty({ description: 'Operation success status' })
  success: boolean;

  @ApiProperty({ description: 'New automation enabled state' })
  enabled: boolean;

  @ApiPropertyOptional({ description: 'Operation message' })
  message?: string;
}

// Automation Rule Toggle Result DTO
export class AutomationRuleToggleResultDto {
  @ApiProperty({ description: 'Operation success status' })
  success: boolean;

  @ApiProperty({ description: 'Rule key that was toggled' })
  ruleKey: string;

  @ApiProperty({ description: 'New enabled state of the rule' })
  enabled: boolean;

  @ApiPropertyOptional({ description: 'Operation message' })
  message?: string;
}

// Quality Standards Statistics DTO
export class QualityStandardsStatisticsDto {
  @ApiProperty({ description: 'Total number of quality standards' })
  totalStandards: number;

  @ApiProperty({ description: 'Number of active quality standards' })
  activeStandards: number;

  @ApiProperty({ description: 'Average quality score across all standards' })
  averageScore: number;
}

// Analytics Metric Response DTOs - Record types documented in schemas

export class MetricResultDto {
  @ApiProperty({ description: 'Metric type' })
  metricType: string;

  @ApiProperty({ description: 'Metric value' })
  value: number;

  @ApiPropertyOptional({ description: 'Unit of measurement' })
  unit?: string;

  @ApiPropertyOptional({ description: 'Metric breakdown details' })
  breakdown?: Record<string, any>;
}

export class QueryMetricsResultDto {
  @ApiProperty({ description: 'List of metrics', type: [MetricResultDto] })
  metrics: MetricResultDto[];

  @ApiPropertyOptional({ description: 'Grouping dimension (if applied)' })
  groupedBy?: string;
}

export class TrendAnalysisDto {
  @ApiProperty({ description: 'Linear regression slope' })
  slope: number;

  @ApiProperty({ description: 'Linear regression intercept' })
  intercept: number;

  @ApiProperty({ description: 'Trend direction', enum: ['INCREASING', 'DECREASING', 'STABLE'] })
  trend: 'INCREASING' | 'DECREASING' | 'STABLE';

  @ApiProperty({
    description: 'Trend data points',
    type: 'array',
    items: {
      type: 'object',
      properties: {
        date: { type: 'string', description: 'Data point date (YYYY-MM-DD)' },
        value: { type: 'number', description: 'Data point value' }
      }
    }
  })
  dataPoints: Array<{ date: string; value: number }>;
}

export class ComparisonMetricDto {
  @ApiProperty({ description: 'Metric type' })
  metricType: string;

  @ApiProperty({ description: 'Number of metric records' })
  count: number;
}

export class ComparisonTrendDto {
  @ApiProperty({ description: 'Trend direction', enum: ['UP', 'DOWN', 'STABLE'] })
  direction: 'UP' | 'DOWN' | 'STABLE';

  @ApiProperty({ description: 'Absolute change value' })
  change: number;

  @ApiProperty({ description: 'Percentage change' })
  changePercentage: number;
}

export class ComparisonResultDto {
  @ApiProperty({ description: 'Total number of metrics in period' })
  totalMetrics: number;

  @ApiProperty({ description: 'Number of days/periods covered' })
  periodsCovered: number;

  @ApiProperty({
    description: 'Count of metrics by type',
    example: { 'TASK_COMPLETION_RATE': 5, 'QUALITY_SCORE': 5 }
  })
  metricTypes: Record<string, number>;

  @ApiProperty({
    description: 'Average values by metric type',
    example: { 'TASK_COMPLETION_RATE': 85.5, 'QUALITY_SCORE': 88.2 }
  })
  averageValues: Record<string, number>;

  @ApiProperty({
    description: 'Trend analysis by metric type',
    type: 'object',
    additionalProperties: true,
    example: {
      'TASK_COMPLETION_RATE': { direction: 'UP', change: 2.5, changePercentage: 3.2 }
    }
  })
  trends: Record<string, ComparisonTrendDto>;
}