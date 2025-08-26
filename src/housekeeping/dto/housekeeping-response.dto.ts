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

  @ApiProperty({ description: 'Creation timestamp' })
  createdAt: string;

  @ApiProperty({ description: 'Last update timestamp' })
  updatedAt: string;
}

export class AmenitiesListResponseDto {
  @ApiProperty({ description: 'List of amenities', type: [AmenityDto] })
  amenities: AmenityDto[];

  @ApiProperty({ description: 'Total number of amenities' })
  total: number;

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Number of items per page' })
  limit: number;

  @ApiProperty({ description: 'Total number of pages' })
  totalPages: number;
}

export class AmenityResponseDto {
  @ApiProperty({ description: 'Amenity details', type: AmenityDto })
  amenity: AmenityDto;

  @ApiPropertyOptional({ description: 'Success message' })
  message?: string;
}

// Cleaning Task DTOs
export class CleaningTaskDto {
  @ApiProperty({ description: 'Task ID' })
  id: string;

  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID' })
  hotelId: string;

  @ApiProperty({ description: 'Room ID' })
  roomId: string;

  @ApiPropertyOptional({ description: 'Room number' })
  roomNumber?: string;

  @ApiProperty({ description: 'Task type' })
  type: string;

  @ApiProperty({ description: 'Task status' })
  status: string;

  @ApiProperty({ description: 'Task priority' })
  priority: string;

  @ApiPropertyOptional({ description: 'Task description' })
  description?: string;

  @ApiPropertyOptional({ description: 'Assigned staff ID' })
  assignedTo?: string;

  @ApiPropertyOptional({ description: 'Assigned staff name' })
  assignedToName?: string;

  @ApiPropertyOptional({ description: 'Estimated duration in minutes' })
  estimatedDuration?: number;

  @ApiPropertyOptional({ description: 'Actual duration in minutes' })
  actualDuration?: number;

  @ApiPropertyOptional({ description: 'Scheduled start time' })
  scheduledStartTime?: string;

  @ApiPropertyOptional({ description: 'Actual start time' })
  actualStartTime?: string;

  @ApiPropertyOptional({ description: 'Actual end time' })
  actualEndTime?: string;

  @ApiPropertyOptional({ description: 'Task completion notes' })
  notes?: string;

  @ApiPropertyOptional({ description: 'Quality score' })
  qualityScore?: number;

  @ApiProperty({ description: 'Creation timestamp' })
  createdAt: string;

  @ApiProperty({ description: 'Last update timestamp' })
  updatedAt: string;

  @ApiPropertyOptional({ description: 'Created by user ID' })
  createdBy?: string;

  @ApiPropertyOptional({ description: 'Last updated by user ID' })
  updatedBy?: string;
}

export class CleaningTasksListResponseDto {
  @ApiProperty({ description: 'List of cleaning tasks', type: [CleaningTaskDto] })
  tasks: CleaningTaskDto[];

  @ApiProperty({ description: 'Total number of tasks' })
  total: number;

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Number of items per page' })
  limit: number;

  @ApiProperty({ description: 'Total number of pages' })
  totalPages: number;
}

export class CleaningTaskResponseDto {
  @ApiProperty({ description: 'Cleaning task details', type: CleaningTaskDto })
  task: CleaningTaskDto;

  @ApiPropertyOptional({ description: 'Success message' })
  message?: string;
}

export class CleaningTaskStatsDto {
  @ApiProperty({ description: 'Total tasks count' })
  totalTasks: number;

  @ApiProperty({ description: 'Completed tasks count' })
  completedTasks: number;

  @ApiProperty({ description: 'Pending tasks count' })
  pendingTasks: number;

  @ApiProperty({ description: 'In progress tasks count' })
  inProgressTasks: number;

  @ApiProperty({ description: 'Cancelled tasks count' })
  cancelledTasks: number;

  @ApiProperty({ description: 'Average completion time in minutes' })
  averageCompletionTime: number;

  @ApiProperty({ description: 'Average quality score' })
  averageQualityScore: number;

  @ApiProperty({ description: 'Tasks by priority breakdown' })
  tasksByPriority: any;

  @ApiProperty({ description: 'Tasks by type breakdown' })
  tasksByType: any;

  @ApiPropertyOptional({ description: 'Daily statistics' })
  dailyStats?: any[];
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
  staff: HousekeepingStaffDto[];

  @ApiProperty({ description: 'Total number of staff members' })
  total: number;

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Number of items per page' })
  limit: number;

  @ApiProperty({ description: 'Total number of pages' })
  totalPages: number;
}

export class HousekeepingStaffResponseDto {
  @ApiProperty({ description: 'Staff member details', type: HousekeepingStaffDto })
  staff: HousekeepingStaffDto;

  @ApiPropertyOptional({ description: 'Success message' })
  message?: string;
}

// Automation Response DTOs
export class AutomationStatusDto {
  @ApiProperty({ description: 'Tenant ID' })
  tenantId: string;

  @ApiProperty({ description: 'Hotel ID' })
  hotelId: string;

  @ApiProperty({ description: 'Checkout automation enabled' })
  checkoutAutomationEnabled: boolean;

  @ApiProperty({ description: 'Checkin automation enabled' })
  checkinAutomationEnabled: boolean;

  @ApiProperty({ description: 'Auto-assignment enabled' })
  autoAssignmentEnabled: boolean;

  @ApiProperty({ description: 'Auto-task creation enabled' })
  autoTaskCreationEnabled: boolean;

  @ApiPropertyOptional({ description: 'Last automation execution' })
  lastAutomationExecution?: string;

  @ApiPropertyOptional({ description: 'Automation statistics' })
  automationStats?: any;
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
  standards: QualityStandardDto[];

  @ApiProperty({ description: 'Total number of standards' })
  total: number;

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Number of items per page' })
  limit: number;

  @ApiProperty({ description: 'Total number of pages' })
  totalPages: number;
}

export class QualityStandardResponseDto {
  @ApiProperty({ description: 'Quality standard details', type: QualityStandardDto })
  standard: QualityStandardDto;

  @ApiPropertyOptional({ description: 'Success message' })
  message?: string;
}

export class QualityStandardsStatisticsDto {
  @ApiProperty({ description: 'Total quality standards' })
  totalStandards: number;

  @ApiProperty({ description: 'Active standards' })
  activeStandards: number;

  @ApiProperty({ description: 'Standards by room type' })
  standardsByRoomType: any;

  @ApiProperty({ description: 'Average compliance score' })
  averageComplianceScore: number;

  @ApiPropertyOptional({ description: 'Compliance trends' })
  complianceTrends?: any[];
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

  @ApiProperty({ description: 'Staff role' })
  role: string;

  @ApiProperty({ description: 'Staff status' })
  status: string;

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
  staff: StaffDto[];

  @ApiProperty({ description: 'Total number of staff members' })
  total: number;

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Number of items per page' })
  limit: number;

  @ApiProperty({ description: 'Total number of pages' })
  totalPages: number;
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
  photos: TaskPhotoDto[];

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
  tasks: HousekeepingTaskDto[];

  @ApiProperty({ description: 'Total number of tasks' })
  total: number;

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Number of items per page' })
  limit: number;

  @ApiProperty({ description: 'Total number of pages' })
  totalPages: number;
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
  timers: TaskTimerDto[];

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
  notifications: NotificationDto[];

  @ApiProperty({ description: 'Total number of notifications' })
  total: number;

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Number of items per page' })
  limit: number;

  @ApiProperty({ description: 'Total number of pages' })
  totalPages: number;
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