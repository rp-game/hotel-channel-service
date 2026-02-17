import { Injectable, Logger, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { PlatformMonitoringService } from './platform-monitoring.service';
import { PlatformAnalyticsService } from './platform-analytics.service';
import { PlatformBillingService } from './platform-billing.service';
import { PlatformSubscriptionsService } from './platform-subscriptions.service';
import { PlatformLoggingService } from './platform-logging.service';
import { TimeRange } from './dto/platform-analytics.dto';
import { LogLevel } from './dto/platform-logging.dto';
import { AlertSeverity } from './dto/platform-monitoring.dto';

export interface PlatformDashboardOverviewDto {
  systemHealth: any;
  platformKPIs: any[];
  recentAlerts: any[];
  tenantSummary: {
    totalTenants: number;
    activeTenants: number;
    newTenants: number;
    churnRate: number;
  };
  financialSummary: {
    monthlyRevenue: number;
    totalRevenue: number;
    outstandingInvoices: number;
    paymentSuccess: number;
  };
  operationalMetrics: {
    systemUptime: number;
    avgResponseTime: number;
    errorRate: number;
    activeConnections: number;
  };
  activityFeed: any[];
  generatedAt: string;
}

export interface TenantDashboardDto {
  tenant: {
    id: string;
    name: string;
    status: string;
    subscription: any;
  };
  metrics: {
    revenue: number;
    bookings: number;
    occupancy: number;
    guests: number;
  };
  billing: {
    currentMonth: number;
    lastInvoice: any;
    paymentStatus: string;
    nextBilling: string;
  };
  performance: {
    uptimePercent: number;
    avgResponseTime: number;
    errorCount: number;
  };
  recentActivity: any[];
  generatedAt: string;
}

@Injectable()
export class PlatformDashboardService {
  private readonly logger = new Logger(PlatformDashboardService.name);

  constructor(
    @Inject('NATS_CLIENT') private natsClient: ClientProxy,
    private readonly monitoringService: PlatformMonitoringService,
    private readonly analyticsService: PlatformAnalyticsService,
    private readonly billingService: PlatformBillingService,
    private readonly subscriptionsService: PlatformSubscriptionsService,
    private readonly loggingService: PlatformLoggingService,
  ) {}

  async getPlatformDashboard(): Promise<PlatformDashboardOverviewDto> {
    this.logger.log('Generating comprehensive platform dashboard');

    try {
      // Fetch all dashboard data in parallel for better performance
      const [
        systemHealth,
        platformKPIs,
        billingOverview,
        subscriptionAnalytics,
        recentAlerts,
        recentLogs
      ] = await Promise.all([
        this.monitoringService.getSystemHealth(),
        this.analyticsService.getPlatformKPIs(TimeRange.MONTH),
        this.billingService.getDashboardOverview(),
        this.subscriptionsService.getSubscriptionAnalytics(),
        this.monitoringService.getAlerts(),
        this.loggingService.getSystemLogs({
          page: 1,
          limit: 10,
          sortBy: 'timestamp',
          sortOrder: 'desc'
        })
      ]);

      // Calculate tenant summary
      const tenantSummary = this.calculateTenantSummary(subscriptionAnalytics);

      // Calculate financial summary
      const financialSummary = this.calculateFinancialSummary(billingOverview);

      // Extract operational metrics
      const operationalMetrics = {
        systemUptime: systemHealth.uptime,
        avgResponseTime: systemHealth.responseTime,
        errorRate: systemHealth.errorRate,
        activeConnections: systemHealth.activeConnections
      };

      // Get recent alerts (top 5 unresolved)
      const recentAlertsSummary = recentAlerts
        .filter(alert => !alert.resolved)
        .slice(0, 5)
        .map(alert => ({
          id: alert.id,
          title: alert.title,
          severity: alert.severity,
          source: alert.source,
          createdAt: alert.createdAt
        }));

      // Create activity feed from recent logs and alerts
      const activityFeed = this.createActivityFeed(recentLogs.logs, recentAlerts);

      return {
        systemHealth,
        platformKPIs,
        recentAlerts: recentAlertsSummary,
        tenantSummary,
        financialSummary,
        operationalMetrics,
        activityFeed,
        generatedAt: new Date().toISOString()
      };

    } catch (error) {
      this.logger.error('Failed to generate platform dashboard:', error);
      throw error;
    }
  }

  async getTenantDashboard(tenantId: string): Promise<TenantDashboardDto> {
    this.logger.log(`Generating tenant dashboard for ${tenantId}`);

    try {
      // Fetch tenant-specific data
      const [
        tenantBilling,
        tenantSubscription,
        tenantAnalytics,
        tenantLogs
      ] = await Promise.all([
        this.billingService.getTenantBilling(tenantId),
        this.subscriptionsService.getTenantSubscription(tenantId),
        this.analyticsService.getCrossTenantMetrics([tenantId]),
        this.loggingService.getSystemLogs({
          tenantId,
          page: 1,
          limit: 10,
          sortBy: 'timestamp',
          sortOrder: 'desc'
        })
      ]);

      const tenantMetrics = tenantAnalytics.length > 0 ? tenantAnalytics[0] : null;

      // Build tenant info
      const tenant = {
        id: tenantId,
        name: tenantMetrics?.tenantName || tenantSubscription?.tenant?.name || 'Unknown Tenant',
        status: tenantSubscription?.status || 'unknown',
        subscription: tenantSubscription
      };

      // Extract metrics
      const metrics = {
        revenue: tenantMetrics?.revenue || 0,
        bookings: tenantMetrics?.bookings || 0,
        occupancy: tenantMetrics?.occupancyRate || 0,
        guests: tenantMetrics?.activeGuests || 0
      };

      // Extract billing info
      const billing = {
        currentMonth: tenantBilling?.currentMonthTotal || 0,
        lastInvoice: tenantBilling?.lastInvoice || null,
        paymentStatus: tenantBilling?.paymentStatus || 'unknown',
        nextBilling: tenantBilling?.nextBillingDate || null
      };

      // Calculate performance metrics for tenant
      const performance = {
        uptimePercent: 99.5, // Would come from monitoring service
        avgResponseTime: 150, // Would come from monitoring service
        errorCount: tenantLogs.logs.filter(log => log.level === LogLevel.ERROR).length
      };

      // Recent activity from logs
      const recentActivity = tenantLogs.logs.slice(0, 5).map(log => ({
        id: log.id,
        type: 'log',
        level: log.level,
        message: log.message,
        timestamp: log.timestamp,
        source: log.source
      }));

      return {
        tenant,
        metrics,
        billing,
        performance,
        recentActivity,
        generatedAt: new Date().toISOString()
      };

    } catch (error) {
      this.logger.error(`Failed to generate tenant dashboard for ${tenantId}:`, error);
      throw error;
    }
  }

  async getDashboardMetrics(timeRange: TimeRange = TimeRange.MONTH) {
    this.logger.log(`Getting dashboard metrics for time range: ${timeRange}`);

    try {
      const [
        timeSeriesMetrics,
        monitoringData,
        loggingStats
      ] = await Promise.all([
        this.analyticsService.getTimeSeriesMetrics({ timeRange }),
        this.monitoringService.getAllMonitoringData(),
        this.loggingService.getLogStatistics()
      ]);

      return {
        timeSeries: timeSeriesMetrics,
        monitoring: monitoringData,
        logging: loggingStats,
        generatedAt: new Date().toISOString()
      };

    } catch (error) {
      this.logger.error('Failed to get dashboard metrics:', error);
      throw error;
    }
  }

  async getRealtimeStats() {
    this.logger.log('Getting realtime platform statistics');

    try {
      const [
        systemHealth,
        activeAlerts,
        recentErrors
      ] = await Promise.all([
        this.monitoringService.getSystemHealth(),
        this.monitoringService.getAlerts(),
        this.loggingService.getSystemLogs({
          level: LogLevel.ERROR,
          page: 1,
          limit: 5,
          sortBy: 'timestamp',
          sortOrder: 'desc'
        })
      ]);

      const activeAlertCount = activeAlerts.filter(alert => !alert.resolved).length;
      const criticalAlerts = activeAlerts.filter(alert => 
        !alert.resolved && alert.severity === AlertSeverity.HIGH
      ).length;

      return {
        health: {
          status: systemHealth.overall,
          uptime: systemHealth.uptime,
          responseTime: systemHealth.responseTime,
          errorRate: systemHealth.errorRate
        },
        alerts: {
          total: activeAlertCount,
          critical: criticalAlerts,
          recent: activeAlerts.slice(0, 3)
        },
        errors: {
          recent: recentErrors.logs,
          count: recentErrors.total
        },
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      this.logger.error('Failed to get realtime stats:', error);
      throw error;
    }
  }

  private calculateTenantSummary(subscriptionAnalytics: any): any {
    // Extract tenant metrics from subscription analytics
    return {
      totalTenants: subscriptionAnalytics?.totalSubscriptions || 0,
      activeTenants: subscriptionAnalytics?.activeSubscriptions || 0,
      newTenants: subscriptionAnalytics?.newThisMonth || 0,
      churnRate: subscriptionAnalytics?.churnRate || 0
    };
  }

  private calculateFinancialSummary(billingOverview: any): any {
    // Extract financial metrics from billing overview
    return {
      monthlyRevenue: billingOverview?.monthlyRevenue || 0,
      totalRevenue: billingOverview?.totalRevenue || 0,
      outstandingInvoices: billingOverview?.outstandingInvoices || 0,
      paymentSuccess: billingOverview?.paymentSuccessRate || 0
    };
  }

  private createActivityFeed(logs: any[], alerts: any[]): any[] {
    const activities: any[] = [];

    // Add recent logs as activities
    logs.slice(0, 3).forEach(log => {
      activities.push({
        id: `log-${log.id}`,
        type: 'log',
        title: `${log.level}: ${log.message}`,
        source: log.source,
        timestamp: log.timestamp,
        severity: log.level
      });
    });

    // Add recent alerts as activities
    alerts.slice(0, 3).forEach(alert => {
      activities.push({
        id: `alert-${alert.id}`,
        type: 'alert',
        title: alert.title,
        source: alert.source,
        timestamp: alert.createdAt,
        severity: alert.severity
      });
    });

    // Sort by timestamp and return top 5
    return activities
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 5);
  }
}