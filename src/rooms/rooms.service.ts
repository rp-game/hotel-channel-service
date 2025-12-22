import { Injectable, Logger, Inject } from '@nestjs/common';
import type { NatsResponse } from '@hotel/contracts/common';
import { ClientProxy } from '@nestjs/microservices';
import { Observable } from 'rxjs';

// Import room timeline contract types
import {
  GetRoomTimelineRequest,
  GetRoomTimelineNatsResponse,
  GetTimelineStatsRequest,
  GetTimelineStatsNatsResponse,
  UpdateRoomStatusTimelineRequest,
  UpdateRoomStatusTimelineNatsResponse,
  GetRoomStatusHistoryRequest,
  GetRoomStatusHistoryNatsResponse,
  CheckRoomAvailabilityTimelineRequest,
  CheckRoomAvailabilityTimelineNatsResponse,
  GetCleaningConfigRequest,
  GetCleaningConfigNatsResponse,
  UpdateCleaningConfigRequest,
  UpdateCleaningConfigNatsResponse,
  GetOptimizedRoomAssignmentRequest,
  GetOptimizedRoomAssignmentNatsResponse,
  GetRoomMaintenanceRequest,
  GetRoomMaintenanceNatsResponse,
  ScheduleRoomMaintenanceRequest,
  ScheduleRoomMaintenanceNatsResponse,
  GetRoomOccupancyAnalyticsRequest,
  GetRoomOccupancyAnalyticsNatsResponse,
  GetRoomTurnoverAnalyticsRequest,
  GetRoomTurnoverAnalyticsNatsResponse,
  GetComprehensiveAnalyticsRequest,
  GetComprehensiveAnalyticsNatsResponse,
  GetAnalyticsComparisonRequest,
  GetAnalyticsComparisonNatsResponse,
  DetectBookingConflictsRequest,
  DetectBookingConflictsNatsResponse,
  GetConflictAnalysisRequest,
  GetConflictAnalysisNatsResponse,
  GetRoomAssignmentRequest,
  GetRoomAssignmentNatsResponse,
  GetRoomSettingsRequest,
  GetRoomSettingsNatsResponse,
  UpdateRoomSettingsRequest,
  UpdateRoomSettingsNatsResponse,
  GetRoomStatusByDatePaginationRequest,
  GetRoomStatusByDatePaginationNatsResponse,
} from '@hotel/contracts/inventory/nats';

// Import room assignment contract types
import {
  AssignRoomRequest,
  AssignRoomNatsResponse,
  AutoAssignBookingsRequest,
  AutoAssignBookingsNatsResponse,
  GetAvailableRoomsRequest,
  GetAvailableRoomsNatsResponse,
  FindOptimalRoomRequest,
  FindOptimalRoomNatsResponse,
  UnassignRoomRequest,
  UnassignRoomNatsResponse,
} from '@hotel/contracts/inventory/nats';

// NATS Response Interface
export { NatsResponse } from '@hotel/contracts/common';

@Injectable()
export class RoomsService {
  private readonly logger = new Logger(RoomsService.name);

  constructor(@Inject('INVENTORY_SERVICE') private readonly natsClient: ClientProxy) {}

  // Timeline endpoints
  getRoomTimeline(params: GetRoomTimelineRequest): Observable<GetRoomTimelineNatsResponse> {
    return this.natsClient.send<GetRoomTimelineNatsResponse, GetRoomTimelineRequest>(
      'rooms.timeline.get',
      params,
    );
  }

  getTimelineStats(params: GetTimelineStatsRequest): Observable<GetTimelineStatsNatsResponse> {
    return this.natsClient.send<GetTimelineStatsNatsResponse, GetTimelineStatsRequest>(
      'rooms.timeline.stats',
      params,
    );
  }

  // Status endpoints
  updateRoomStatus(params: UpdateRoomStatusTimelineRequest): Observable<UpdateRoomStatusTimelineNatsResponse> {
    return this.natsClient.send<UpdateRoomStatusTimelineNatsResponse, UpdateRoomStatusTimelineRequest>(
      'rooms.status.update',
      params,
    );
  }

  getRoomStatusHistory(params: GetRoomStatusHistoryRequest): Observable<GetRoomStatusHistoryNatsResponse> {
    return this.natsClient.send<GetRoomStatusHistoryNatsResponse, GetRoomStatusHistoryRequest>(
      'rooms.status.history',
      params,
    );
  }

  getRoomStatusByDate(params: GetRoomStatusByDatePaginationRequest): Observable<GetRoomStatusByDatePaginationNatsResponse> {
    return this.natsClient.send<GetRoomStatusByDatePaginationNatsResponse, GetRoomStatusByDatePaginationRequest>(
      'rooms.status.get',
      params,
    );
  }

  // Availability endpoints
  checkRoomAvailability(params: CheckRoomAvailabilityTimelineRequest): Observable<CheckRoomAvailabilityTimelineNatsResponse> {
    return this.natsClient.send<CheckRoomAvailabilityTimelineNatsResponse, CheckRoomAvailabilityTimelineRequest>(
      'rooms.availability.check',
      params,
    );
  }

  // Cleaning configuration endpoints
  getCleaningConfig(params: GetCleaningConfigRequest): Observable<GetCleaningConfigNatsResponse> {
    return this.natsClient.send<GetCleaningConfigNatsResponse, GetCleaningConfigRequest>(
      'rooms.cleaning.config.get',
      params,
    );
  }

  updateCleaningConfig(params: UpdateCleaningConfigRequest): Observable<UpdateCleaningConfigNatsResponse> {
    return this.natsClient.send<UpdateCleaningConfigNatsResponse, UpdateCleaningConfigRequest>(
      'rooms.cleaning.config.update',
      params,
    );
  }

  // Assignment optimization
  getOptimizedRoomAssignment(params: GetOptimizedRoomAssignmentRequest): Observable<GetOptimizedRoomAssignmentNatsResponse> {
    return this.natsClient.send<GetOptimizedRoomAssignmentNatsResponse, GetOptimizedRoomAssignmentRequest>(
      'rooms.assignment.optimize',
      params,
    );
  }

  // Maintenance endpoints
  getRoomMaintenance(params: GetRoomMaintenanceRequest): Observable<GetRoomMaintenanceNatsResponse> {
    return this.natsClient.send<GetRoomMaintenanceNatsResponse, GetRoomMaintenanceRequest>(
      'rooms.maintenance.get',
      params,
    );
  }

  scheduleRoomMaintenance(params: ScheduleRoomMaintenanceRequest): Observable<ScheduleRoomMaintenanceNatsResponse> {
    return this.natsClient.send<ScheduleRoomMaintenanceNatsResponse, ScheduleRoomMaintenanceRequest>(
      'rooms.maintenance.schedule',
      params,
    );
  }

  // Analytics endpoints
  getRoomOccupancyAnalytics(params: GetRoomOccupancyAnalyticsRequest): Observable<GetRoomOccupancyAnalyticsNatsResponse> {
    return this.natsClient.send<GetRoomOccupancyAnalyticsNatsResponse, GetRoomOccupancyAnalyticsRequest>(
      'rooms.analytics.occupancy',
      params,
    );
  }

  getRoomTurnoverAnalytics(params: GetRoomTurnoverAnalyticsRequest): Observable<GetRoomTurnoverAnalyticsNatsResponse> {
    return this.natsClient.send<GetRoomTurnoverAnalyticsNatsResponse, GetRoomTurnoverAnalyticsRequest>(
      'rooms.analytics.turnover',
      params,
    );
  }

  getComprehensiveAnalytics(params: GetComprehensiveAnalyticsRequest): Observable<GetComprehensiveAnalyticsNatsResponse> {
    return this.natsClient.send<GetComprehensiveAnalyticsNatsResponse, GetComprehensiveAnalyticsRequest>(
      'rooms.analytics.comprehensive',
      params,
    );
  }

  getAnalyticsComparison(params: GetAnalyticsComparisonRequest): Observable<GetAnalyticsComparisonNatsResponse> {
    return this.natsClient.send<GetAnalyticsComparisonNatsResponse, GetAnalyticsComparisonRequest>(
      'rooms.analytics.comparison',
      params,
    );
  }

  // Conflict detection
  detectBookingConflicts(params: DetectBookingConflictsRequest): Observable<DetectBookingConflictsNatsResponse> {
    return this.natsClient.send<DetectBookingConflictsNatsResponse, DetectBookingConflictsRequest>(
      'rooms.conflicts.detect',
      params,
    );
  }

  getConflictAnalysis(params: GetConflictAnalysisRequest): Observable<GetConflictAnalysisNatsResponse> {
    return this.natsClient.send<GetConflictAnalysisNatsResponse, GetConflictAnalysisRequest>(
      'rooms.conflicts.analysis',
      params,
    );
  }

  // Room assignment
  getRoomAssignment(params: GetRoomAssignmentRequest): Observable<GetRoomAssignmentNatsResponse> {
    return this.natsClient.send<GetRoomAssignmentNatsResponse, GetRoomAssignmentRequest>(
      'rooms.assignment',
      params,
    );
  }

  // Settings endpoints
  getRoomSettings(params: GetRoomSettingsRequest): Observable<GetRoomSettingsNatsResponse> {
    return this.natsClient.send<GetRoomSettingsNatsResponse, GetRoomSettingsRequest>(
      'rooms.settings.get',
      params,
    );
  }

  updateRoomSettings(params: UpdateRoomSettingsRequest): Observable<UpdateRoomSettingsNatsResponse> {
    return this.natsClient.send<UpdateRoomSettingsNatsResponse, UpdateRoomSettingsRequest>(
      'rooms.settings.update',
      params,
    );
  }

  // Room assignment endpoints (from room-assignment.nats)
  assignRoom(params: AssignRoomRequest): Observable<AssignRoomNatsResponse> {
    return this.natsClient.send<AssignRoomNatsResponse, AssignRoomRequest>(
      'rooms.assignment.assign',
      params,
    );
  }

  autoAssignBookings(params: AutoAssignBookingsRequest): Observable<AutoAssignBookingsNatsResponse> {
    return this.natsClient.send<AutoAssignBookingsNatsResponse, AutoAssignBookingsRequest>(
      'rooms.assignment.auto',
      params,
    );
  }

  getAvailableRooms(params: GetAvailableRoomsRequest): Observable<GetAvailableRoomsNatsResponse> {
    return this.natsClient.send<GetAvailableRoomsNatsResponse, GetAvailableRoomsRequest>(
      'rooms.assignment.available',
      params,
    );
  }

  findOptimalRoom(params: FindOptimalRoomRequest): Observable<FindOptimalRoomNatsResponse> {
    return this.natsClient.send<FindOptimalRoomNatsResponse, FindOptimalRoomRequest>(
      'rooms.assignment.optimal',
      params,
    );
  }

  unassignRoom(params: UnassignRoomRequest): Observable<UnassignRoomNatsResponse> {
    return this.natsClient.send<UnassignRoomNatsResponse, UnassignRoomRequest>(
      'rooms.assignment.unassign',
      params,
    );
  }
}
