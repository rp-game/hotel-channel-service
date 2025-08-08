import { Injectable, Logger, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import {
  SystemLogDto,
  AuditTrailDto,
  LogStatisticsDto,
  AuditStatisticsDto,
  LogExportDto,
  PlatformLoggingOverviewDto,
  GetLogsQueryDto,
  GetAuditQueryDto,
  CreateExportQueryDto,
  LogLevel,
  LogSource,
  AuditAction
} from './dto/platform-logging.dto';

@Injectable()
export class PlatformLoggingService {
  private readonly logger = new Logger(PlatformLoggingService.name);
  private readonly exportJobs = new Map<string, LogExportDto>();

  constructor(
    @Inject('NATS_CLIENT') private natsClient: ClientProxy,
  ) {}

  async getSystemLogs(query: GetLogsQueryDto): Promise<{ logs: SystemLogDto[]; total: number }> {
    this.logger.log(`Getting system logs with query: ${JSON.stringify(query)}`);

    try {
      // TODO: Implement real database queries through NATS services
      // For now, return mock data with basic filtering
      const mockLogs = this.getMockSystemLogs();
      let filteredLogs = mockLogs;
      
      // Apply basic filtering
      if (query.level) {
        filteredLogs = filteredLogs.filter(log => log.level === query.level);
      }
      if (query.source) {
        filteredLogs = filteredLogs.filter(log => log.source === query.source);
      }
      if (query.search) {
        filteredLogs = filteredLogs.filter(log => log.message.toLowerCase().includes(query.search!.toLowerCase()));
      }
      if (query.userId) {
        filteredLogs = filteredLogs.filter(log => log.userId === query.userId);
      }
      if (query.tenantId) {
        filteredLogs = filteredLogs.filter(log => log.tenantId === query.tenantId);
      }
      
      // Apply pagination
      const startIndex = (query.page! - 1) * query.limit!;
      const paginatedLogs = filteredLogs.slice(startIndex, startIndex + query.limit!);

      return {
        logs: paginatedLogs,
        total: filteredLogs.length
      };

    } catch (error) {
      this.logger.error(`Error getting system logs: ${error.message}`, error.stack);
      return {
        logs: this.getMockSystemLogs(),
        total: 1000
      };
    }
  }

  async getAuditTrail(query: GetAuditQueryDto): Promise<{ audits: AuditTrailDto[]; total: number }> {
    this.logger.log(`Getting audit trail with query: ${JSON.stringify(query)}`);

    try {
      // TODO: Implement real database queries through NATS services
      // For now, return mock data with basic filtering
      const mockAudits = this.getMockAuditTrail();
      let filteredAudits = mockAudits;
      
      // Apply basic filtering
      if (query.action) {
        filteredAudits = filteredAudits.filter(audit => audit.action === query.action);
      }
      if (query.resourceType) {
        filteredAudits = filteredAudits.filter(audit => audit.resourceType === query.resourceType);
      }
      if (query.userId) {
        filteredAudits = filteredAudits.filter(audit => audit.userId === query.userId);
      }
      if (query.tenantId) {
        filteredAudits = filteredAudits.filter(audit => audit.tenantId === query.tenantId);
      }
      if (query.onlyFailed) {
        filteredAudits = filteredAudits.filter(audit => !audit.success);
      }
      
      // Apply pagination
      const startIndex = (query.page! - 1) * query.limit!;
      const paginatedAudits = filteredAudits.slice(startIndex, startIndex + query.limit!);

      return {
        audits: paginatedAudits,
        total: filteredAudits.length
      };

    } catch (error) {
      this.logger.error(`Error getting audit trail: ${error.message}`, error.stack);
      return {
        audits: this.getMockAuditTrail(),
        total: 500
      };
    }
  }

  async getLogStatistics(startDate?: string, endDate?: string): Promise<LogStatisticsDto> {
    this.logger.log('Getting log statistics');

    try {
      // TODO: Implement real database queries through NATS services
      return this.getMockLogStatistics();
      
    } catch (error) {
      this.logger.error(`Error getting log statistics: ${error.message}`, error.stack);
      return this.getMockLogStatistics();
    }
  }

  async getAuditStatistics(startDate?: string, endDate?: string): Promise<AuditStatisticsDto> {
    this.logger.log('Getting audit statistics');

    try {
      // TODO: Implement real database queries through NATS services
      return this.getMockAuditStatistics();
      
    } catch (error) {
      this.logger.error(`Error getting audit statistics: ${error.message}`, error.stack);
      return this.getMockAuditStatistics();
    }
  }

  async createExport(query: CreateExportQueryDto): Promise<LogExportDto> {
    this.logger.log(`Creating export job: ${JSON.stringify(query)}`);

    const jobId = `export_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const exportJob: LogExportDto = {
      jobId,
      status: 'pending',
      format: query.format,
      type: query.type,
      recordCount: 0, // Will be updated during processing
      createdAt: new Date().toISOString()
    };

    this.exportJobs.set(jobId, exportJob);

    // Start processing in background
    this.processExportJob(jobId, query).catch(error => {
      this.logger.error(`Export job ${jobId} failed: ${error.message}`, error.stack);
      const job = this.exportJobs.get(jobId);
      if (job) {
        job.status = 'failed';
        job.errorMessage = error.message;
        this.exportJobs.set(jobId, job);
      }
    });

    return exportJob;
  }

  async getExportStatus(jobId: string): Promise<LogExportDto | null> {
    return this.exportJobs.get(jobId) || null;
  }

  async getAllLoggingData(hours: number = 24): Promise<PlatformLoggingOverviewDto> {
    this.logger.log(`Getting complete logging overview for ${hours} hours`);

    const endDate = new Date();
    const startDate = new Date(endDate.getTime() - hours * 60 * 60 * 1000);

    const [
      systemLogsResult,
      auditTrailResult,
      logStatistics,
      auditStatistics
    ] = await Promise.all([
      this.getSystemLogs({
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        page: 1,
        limit: 50,
        sortBy: 'timestamp',
        sortOrder: 'desc'
      }),
      this.getAuditTrail({
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        page: 1,
        limit: 50,
        sortBy: 'timestamp',
        sortOrder: 'desc'
      }),
      this.getLogStatistics(startDate.toISOString(), endDate.toISOString()),
      this.getAuditStatistics(startDate.toISOString(), endDate.toISOString())
    ]);

    // Get active export jobs
    const activeExports = Array.from(this.exportJobs.values())
      .filter(job => job.status === 'pending' || job.status === 'processing')
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return {
      systemLogs: systemLogsResult.logs,
      auditTrail: auditTrailResult.audits,
      logStatistics,
      auditStatistics,
      activeExports,
      generatedAt: new Date().toISOString()
    };
  }

  // Private helper methods
  private async processExportJob(jobId: string, query: CreateExportQueryDto): Promise<void> {
    const job = this.exportJobs.get(jobId);
    if (!job) return;

    try {
      job.status = 'processing';
      this.exportJobs.set(jobId, job);

      // Simulate export processing
      await new Promise(resolve => setTimeout(resolve, 5000)); // 5 second processing

      // Get data count based on type
      let recordCount = 0;
      if (query.type === 'system_logs' || query.type === 'combined') {
        recordCount += 1000; // Mock count
      }
      if (query.type === 'audit_trail' || query.type === 'combined') {
        recordCount += 500; // Mock count
      }

      // Generate mock download URL
      const downloadUrl = `/api/platform/logging/exports/${jobId}/download`;
      const fileSize = recordCount * 150; // Approximate bytes per record

      job.status = 'completed';
      job.recordCount = recordCount;
      job.downloadUrl = downloadUrl;
      job.fileSize = fileSize;
      job.completedAt = new Date().toISOString();
      job.expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(); // 24 hours

      this.exportJobs.set(jobId, job);
      this.logger.log(`Export job ${jobId} completed successfully`);

    } catch (error) {
      job.status = 'failed';
      job.errorMessage = error.message;
      this.exportJobs.set(jobId, job);
      throw error;
    }
  }

  private buildDateFilter(startDate?: string, endDate?: string): { where: string; params: any } {
    const params: any = {};
    let where = '1=1';

    if (startDate) {
      where += ' AND timestamp >= :startDate';
      params.startDate = startDate;
    }
    if (endDate) {
      where += ' AND timestamp <= :endDate';
      params.endDate = endDate;
    }

    return { where, params };
  }

  private async getCommonErrors(dateFilter: { where: string; params: any }): Promise<string[]> {
    // TODO: Implement real database queries through NATS services
    return [
      'Database connection timeout',
      'Invalid JWT token',
      'Service unavailable',
      'Rate limit exceeded',
      'Validation error'
    ];
  }

  private async getPeakHours(dateFilter: { where: string; params: any }): Promise<number[]> {
    // TODO: Implement real database queries through NATS services
    return [14, 10, 16]; // 2 PM, 10 AM, 4 PM
  }

  private async getTopUsers(dateFilter: { where: string; params: any }): Promise<any[]> {
    // TODO: Implement real database queries through NATS services
    return [
      { userId: 'user-1', username: 'admin', actionCount: 150 },
      { userId: 'user-2', username: 'manager', actionCount: 120 },
      { userId: 'user-3', username: 'staff', actionCount: 80 }
    ];
  }

  private async getTopResources(dateFilter: { where: string; params: any }): Promise<any[]> {
    // TODO: Implement real database queries through NATS services
    return [
      { resourceType: 'booking', accessCount: 300 },
      { resourceType: 'customer', accessCount: 250 },
      { resourceType: 'room', accessCount: 200 }
    ];
  }

  private async getTopTenants(dateFilter: { where: string; params: any }): Promise<any[]> {
    // TODO: Implement real database queries through NATS services
    return [
      { tenantId: 'tenant-1', tenantName: 'Luxury Hotels', actionCount: 200 },
      { tenantId: 'tenant-2', tenantName: 'Budget Inns', actionCount: 150 },
      { tenantId: 'tenant-3', tenantName: 'Resort Chain', actionCount: 120 }
    ];
  }

  private formatPeriod(startDate?: string, endDate?: string): string {
    if (!startDate && !endDate) return 'All time';
    if (!startDate) return `Until ${new Date(endDate!).toLocaleDateString()}`;
    if (!endDate) return `From ${new Date(startDate).toLocaleDateString()}`;
    return `${new Date(startDate).toLocaleDateString()} - ${new Date(endDate).toLocaleDateString()}`;
  }

  // Data mappers
  private mapToSystemLogDto(row: any): SystemLogDto {
    return {
      id: row.id,
      timestamp: row.timestamp,
      level: row.level,
      source: row.source,
      message: row.message,
      context: row.context ? JSON.parse(row.context) : undefined,
      requestId: row.requestId,
      userId: row.userId,
      tenantId: row.tenantId,
      hotelId: row.hotelId,
      stackTrace: row.stackTrace,
      duration: row.duration,
      statusCode: row.statusCode,
      method: row.method,
      url: row.url
    };
  }

  private mapToAuditTrailDto(row: any): AuditTrailDto {
    return {
      id: row.id,
      timestamp: row.timestamp,
      userId: row.userId,
      username: row.username,
      userRole: row.userRole,
      action: row.action,
      resourceType: row.resourceType,
      resourceId: row.resourceId,
      resourceName: row.resourceName,
      changes: row.changes ? JSON.parse(row.changes) : undefined,
      tenantId: row.tenantId,
      tenantName: row.tenantName,
      hotelId: row.hotelId,
      hotelName: row.hotelName,
      ipAddress: row.ipAddress,
      userAgent: row.userAgent,
      metadata: row.metadata ? JSON.parse(row.metadata) : undefined,
      success: row.success,
      errorMessage: row.errorMessage
    };
  }

  // Mock data generators for development
  private getMockSystemLogs(): SystemLogDto[] {
    return [
      {
        id: 'log-1',
        timestamp: new Date().toISOString(),
        level: LogLevel.ERROR,
        source: LogSource.API_GATEWAY,
        message: 'Database connection timeout',
        context: { query: 'SELECT * FROM users', duration: 5000 },
        requestId: 'req-123',
        userId: 'user-1',
        tenantId: 'tenant-1',
        duration: 5000,
        statusCode: 500,
        method: 'GET',
        url: '/api/users'
      },
      {
        id: 'log-2',
        timestamp: new Date(Date.now() - 60000).toISOString(),
        level: LogLevel.INFO,
        source: LogSource.USER_SERVICE,
        message: 'User login successful',
        context: { userId: 'user-1', method: 'jwt' },
        requestId: 'req-124',
        userId: 'user-1',
        tenantId: 'tenant-1',
        duration: 250,
        statusCode: 200,
        method: 'POST',
        url: '/api/auth/login'
      }
    ];
  }

  private getMockAuditTrail(): AuditTrailDto[] {
    return [
      {
        id: 'audit-1',
        timestamp: new Date().toISOString(),
        userId: 'user-1',
        username: 'admin@hotel.com',
        userRole: 'PLATFORM_ADMIN',
        action: AuditAction.CREATE,
        resourceType: 'booking',
        resourceId: 'booking-123',
        resourceName: 'Room 101 Booking',
        changes: {
          after: { roomId: 'room-101', checkIn: '2024-01-15', checkOut: '2024-01-17' }
        },
        tenantId: 'tenant-1',
        tenantName: 'Luxury Hotels',
        hotelId: 'hotel-1',
        hotelName: 'Grand Hotel',
        ipAddress: '192.168.1.100',
        userAgent: 'Mozilla/5.0...',
        success: true
      }
    ];
  }

  private getMockLogStatistics(): LogStatisticsDto {
    return {
      totalLogs: 12500,
      byLevel: {
        [LogLevel.DEBUG]: 5000,
        [LogLevel.INFO]: 6000,
        [LogLevel.WARN]: 1200,
        [LogLevel.ERROR]: 280,
        [LogLevel.FATAL]: 20
      },
      bySource: {
        [LogSource.API_GATEWAY]: 4000,
        [LogSource.USER_SERVICE]: 2000,
        [LogSource.BOOKING_SERVICE]: 3000,
        [LogSource.PAYMENT_SERVICE]: 1500,
        [LogSource.INVENTORY_SERVICE]: 1000,
        [LogSource.HOUSEKEEPING_SERVICE]: 500,
        [LogSource.CRM_SERVICE]: 300,
        [LogSource.PRICING_SERVICE]: 100,
        [LogSource.FINANCIAL_SERVICE]: 50,
        [LogSource.REPORT_SERVICE]: 30,
        [LogSource.FRONTEND]: 15,
        [LogSource.SYSTEM]: 5
      },
      errorRate: 2.4,
      avgResponseTime: 245,
      commonErrors: [
        'Database connection timeout',
        'Invalid JWT token',
        'Service unavailable',
        'Rate limit exceeded',
        'Validation error'
      ],
      peakHours: [14, 10, 16],
      period: 'Last 24 hours',
      generatedAt: new Date().toISOString()
    };
  }

  private getMockAuditStatistics(): AuditStatisticsDto {
    return {
      totalAudits: 8500,
      byAction: {
        [AuditAction.CREATE]: 2000,
        [AuditAction.READ]: 4500,
        [AuditAction.UPDATE]: 1500,
        [AuditAction.DELETE]: 200,
        [AuditAction.LOGIN]: 250,
        [AuditAction.LOGOUT]: 40,
        [AuditAction.PERMISSION_DENIED]: 10,
        [AuditAction.CONFIGURATION_CHANGE]: 0,
        [AuditAction.DATA_EXPORT]: 0,
        [AuditAction.DATA_IMPORT]: 0,
        [AuditAction.SYSTEM_MAINTENANCE]: 0
      },
      topUsers: [
        { userId: 'user-1', username: 'admin', actionCount: 150 },
        { userId: 'user-2', username: 'manager', actionCount: 120 },
        { userId: 'user-3', username: 'staff', actionCount: 80 }
      ],
      topResources: [
        { resourceType: 'booking', accessCount: 300 },
        { resourceType: 'customer', accessCount: 250 },
        { resourceType: 'room', accessCount: 200 }
      ],
      failedActions: 85,
      successRate: 99.0,
      topTenants: [
        { tenantId: 'tenant-1', tenantName: 'Luxury Hotels', actionCount: 200 },
        { tenantId: 'tenant-2', tenantName: 'Budget Inns', actionCount: 150 },
        { tenantId: 'tenant-3', tenantName: 'Resort Chain', actionCount: 120 }
      ],
      period: 'Last 24 hours',
      generatedAt: new Date().toISOString()
    };
  }
}