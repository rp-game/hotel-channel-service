import { Injectable, Logger, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import {
  PlatformKPIDto,
  CrossTenantMetricDto,
  TimeSeriesMetricDto,
  TimeSeriesDataPointDto,
  TenantPerformanceDto,
  PlatformAnalyticsOverviewDto,
  GetAnalyticsQueryDto,
  MetricType,
  TimeRange
} from './dto/platform-analytics.dto';

@Injectable()
export class PlatformAnalyticsService {
  private readonly logger = new Logger(PlatformAnalyticsService.name);

  constructor(
    @Inject('NATS_CLIENT') private natsClient: ClientProxy,
  ) {}

  async getPlatformKPIs(timeRange: TimeRange = TimeRange.MONTH): Promise<PlatformKPIDto[]> {
    this.logger.log(`Getting platform KPIs for time range: ${timeRange}`);

    const kpis: PlatformKPIDto[] = [];
    
    try {
      // Total Platform Revenue
      const revenueKPI = await this.calculateRevenueKPI(timeRange);
      kpis.push(revenueKPI);

      // Total Bookings
      const bookingsKPI = await this.calculateBookingsKPI(timeRange);
      kpis.push(bookingsKPI);

      // Average Occupancy Rate
      const occupancyKPI = await this.calculateOccupancyKPI(timeRange);
      kpis.push(occupancyKPI);

      // Active Tenants
      const tenantsKPI = await this.calculateActiveTenantsKPI(timeRange);
      kpis.push(tenantsKPI);

      // Platform Growth Rate
      const growthKPI = await this.calculateGrowthRateKPI(timeRange);
      kpis.push(growthKPI);

    } catch (error) {
      this.logger.error(`Error calculating platform KPIs: ${error.message}`, error.stack);
      // Return mock data for demo
      kpis.push(...this.getMockPlatformKPIs(timeRange));
    }

    return kpis;
  }

  async getCrossTenantMetrics(tenantIds?: string[]): Promise<CrossTenantMetricDto[]> {
    this.logger.log('Getting cross-tenant metrics');

    try {
      // TODO: Implement real database queries through NATS services
      // For now, return mock data with filtering by tenantIds if provided
      const mockData = this.getMockCrossTenantMetrics();
      
      if (tenantIds && tenantIds.length > 0) {
        return mockData.filter(metric => tenantIds.includes(metric.tenantId));
      }
      
      return mockData;

    } catch (error) {
      this.logger.error(`Error getting cross-tenant metrics: ${error.message}`, error.stack);
      return this.getMockCrossTenantMetrics();
    }
  }

  async getTimeSeriesMetrics(query: GetAnalyticsQueryDto): Promise<TimeSeriesMetricDto[]> {
    this.logger.log(`Getting time series metrics for range: ${query.timeRange}`);

    const metrics: TimeSeriesMetricDto[] = [];
    const requestedMetrics = query.metrics || [MetricType.REVENUE, MetricType.BOOKINGS, MetricType.OCCUPANCY];

    try {
      for (const metricType of requestedMetrics) {
        const metric = await this.generateTimeSeriesMetric(metricType, query);
        if (metric) {
          metrics.push(metric);
        }
      }
    } catch (error) {
      this.logger.error(`Error generating time series metrics: ${error.message}`, error.stack);
      return this.getMockTimeSeriesMetrics(query.timeRange || TimeRange.MONTH);
    }

    return metrics;
  }

  async getTenantPerformance(): Promise<TenantPerformanceDto[]> {
    this.logger.log('Getting tenant performance rankings');

    try {
      // TODO: Implement real database queries through NATS services
      return this.getMockTenantPerformance();
      
    } catch (error) {
      this.logger.error(`Error getting tenant performance: ${error.message}`, error.stack);
      return this.getMockTenantPerformance();
    }
  }

  async getAllAnalytics(query: GetAnalyticsQueryDto): Promise<PlatformAnalyticsOverviewDto> {
    this.logger.log('Getting complete platform analytics overview');

    const [
      platformKPIs,
      crossTenantMetrics,
      timeSeriesMetrics,
      tenantPerformance
    ] = await Promise.all([
      this.getPlatformKPIs(query.timeRange),
      this.getCrossTenantMetrics(query.tenantIds),
      this.getTimeSeriesMetrics(query),
      this.getTenantPerformance()
    ]);

    return {
      platformKPIs,
      crossTenantMetrics,
      timeSeriesMetrics,
      tenantPerformance,
      generatedAt: new Date().toISOString()
    };
  }

  // Helper methods for KPI calculations
  private async calculateRevenueKPI(timeRange: TimeRange): Promise<PlatformKPIDto> {
    // TODO: Implement real database queries through NATS services
    // For now, return mock data
    const mockValue = 2450000000;
    const mockPrevious = 2280000000;
    const changePercent = ((mockValue - mockPrevious) / mockPrevious) * 100;

    return {
      name: 'Total Platform Revenue',
      value: mockValue,
      previousValue: mockPrevious,
      changePercent: Math.round(changePercent * 100) / 100,
      trend: changePercent > 5 ? 'up' : changePercent < -5 ? 'down' : 'stable',
      unit: 'VND',
      category: 'Revenue',
      period: timeRange,
      lastUpdated: new Date().toISOString()
    };
  }

  private async calculateBookingsKPI(timeRange: TimeRange): Promise<PlatformKPIDto> {
    // Similar implementation for bookings
    const mockValue = 1250;
    const mockPrevious = 1180;
    const changePercent = ((mockValue - mockPrevious) / mockPrevious) * 100;

    return {
      name: 'Total Bookings',
      value: mockValue,
      previousValue: mockPrevious,
      changePercent: Math.round(changePercent * 100) / 100,
      trend: changePercent > 0 ? 'up' : changePercent < 0 ? 'down' : 'stable',
      unit: 'bookings',
      category: 'Operations',
      period: timeRange,
      lastUpdated: new Date().toISOString()
    };
  }

  private async calculateOccupancyKPI(timeRange: TimeRange): Promise<PlatformKPIDto> {
    // Mock implementation
    const mockValue = 78.5;
    const mockPrevious = 75.2;
    const changePercent = ((mockValue - mockPrevious) / mockPrevious) * 100;

    return {
      name: 'Average Occupancy Rate',
      value: mockValue,
      previousValue: mockPrevious,
      changePercent: Math.round(changePercent * 100) / 100,
      trend: changePercent > 0 ? 'up' : changePercent < 0 ? 'down' : 'stable',
      unit: '%',
      category: 'Performance',
      period: timeRange,
      lastUpdated: new Date().toISOString()
    };
  }

  private async calculateActiveTenantsKPI(timeRange: TimeRange): Promise<PlatformKPIDto> {
    // Mock implementation
    const mockValue = 45;
    const mockPrevious = 42;
    const changePercent = ((mockValue - mockPrevious) / mockPrevious) * 100;

    return {
      name: 'Active Tenants',
      value: mockValue,
      previousValue: mockPrevious,
      changePercent: Math.round(changePercent * 100) / 100,
      trend: changePercent > 0 ? 'up' : changePercent < 0 ? 'down' : 'stable',
      unit: 'tenants',
      category: 'Growth',
      period: timeRange,
      lastUpdated: new Date().toISOString()
    };
  }

  private async calculateGrowthRateKPI(timeRange: TimeRange): Promise<PlatformKPIDto> {
    // Mock implementation
    const mockValue = 12.8;
    const mockPrevious = 8.5;
    const changePercent = ((mockValue - mockPrevious) / mockPrevious) * 100;

    return {
      name: 'Platform Growth Rate',
      value: mockValue,
      previousValue: mockPrevious,
      changePercent: Math.round(changePercent * 100) / 100,
      trend: changePercent > 0 ? 'up' : changePercent < 0 ? 'down' : 'stable',
      unit: '%',
      category: 'Growth',
      period: timeRange,
      lastUpdated: new Date().toISOString()
    };
  }

  private async generateTimeSeriesMetric(metricType: MetricType, query: GetAnalyticsQueryDto): Promise<TimeSeriesMetricDto> {
    const dataPoints = this.generateMockTimeSeriesData(query.timeRange || TimeRange.MONTH, metricType);
    const values = dataPoints.map(p => p.value);
    const total = values.reduce((sum, val) => sum + val, 0);
    const average = total / values.length;
    const peak = Math.max(...values);
    const peakIndex = values.indexOf(peak);

    return {
      name: `Platform ${metricType.charAt(0).toUpperCase() + metricType.slice(1)}`,
      type: metricType,
      timeRange: query.timeRange || TimeRange.MONTH,
      dataPoints,
      total: Math.round(total * 100) / 100,
      average: Math.round(average * 100) / 100,
      peak: Math.round(peak * 100) / 100,
      peakTimestamp: dataPoints[peakIndex]?.timestamp || new Date().toISOString()
    };
  }

  // Helper methods for date range calculations
  private getDateRangeForTimeRange(timeRange: TimeRange): { startDate: Date; endDate: Date } {
    const endDate = new Date();
    const startDate = new Date();

    switch (timeRange) {
      case TimeRange.HOUR:
        startDate.setHours(startDate.getHours() - 1);
        break;
      case TimeRange.DAY:
        startDate.setDate(startDate.getDate() - 1);
        break;
      case TimeRange.WEEK:
        startDate.setDate(startDate.getDate() - 7);
        break;
      case TimeRange.MONTH:
        startDate.setMonth(startDate.getMonth() - 1);
        break;
      case TimeRange.QUARTER:
        startDate.setMonth(startDate.getMonth() - 3);
        break;
      case TimeRange.YEAR:
        startDate.setFullYear(startDate.getFullYear() - 1);
        break;
    }

    return { startDate, endDate };
  }

  private getPreviousDateRangeForTimeRange(timeRange: TimeRange): { startDate: Date; endDate: Date } {
    const currentRange = this.getDateRangeForTimeRange(timeRange);
    const duration = currentRange.endDate.getTime() - currentRange.startDate.getTime();
    
    return {
      startDate: new Date(currentRange.startDate.getTime() - duration),
      endDate: currentRange.startDate
    };
  }

  // Mock data generators
  private getMockPlatformKPIs(timeRange: TimeRange): PlatformKPIDto[] {
    return [
      {
        name: 'Total Platform Revenue',
        value: 2450000000,
        previousValue: 2280000000,
        changePercent: 7.46,
        trend: 'up',
        unit: 'VND',
        category: 'Revenue',
        period: timeRange,
        lastUpdated: new Date().toISOString()
      }
    ];
  }

  private getMockCrossTenantMetrics(): CrossTenantMetricDto[] {
    return [
      {
        tenantId: 'tenant-1',
        tenantName: 'Luxury Hotels Group',
        hotelCount: 5,
        revenue: 850000000,
        bookings: 320,
        occupancyRate: 85.5,
        totalRooms: 450,
        activeGuests: 280,
        subscriptionTier: 'PREMIUM',
        joinDate: '2023-01-15T00:00:00Z',
        lastActivity: new Date().toISOString()
      }
    ];
  }

  private getMockTimeSeriesMetrics(timeRange: TimeRange): TimeSeriesMetricDto[] {
    return [
      {
        name: 'Platform Revenue',
        type: MetricType.REVENUE,
        timeRange,
        dataPoints: this.generateMockTimeSeriesData(timeRange, MetricType.REVENUE),
        total: 2450000000,
        average: 81666666.67,
        peak: 95000000,
        peakTimestamp: new Date().toISOString()
      }
    ];
  }

  private getMockTenantPerformance(): TenantPerformanceDto[] {
    return [
      {
        tenantId: 'tenant-1',
        tenantName: 'Luxury Hotels Group',
        performanceScore: 92,
        revenueRank: 1,
        occupancyRank: 2,
        satisfactionScore: 4.8,
        growthRate: 15.2,
        strengths: ['High occupancy rate', 'Excellent customer service', 'Strong revenue growth'],
        improvements: ['Marketing reach', 'Seasonal optimization'],
        lastEvaluated: new Date().toISOString()
      }
    ];
  }

  private generateMockTimeSeriesData(timeRange: TimeRange, metricType: MetricType): TimeSeriesDataPointDto[] {
    const dataPoints: TimeSeriesDataPointDto[] = [];
    const pointCount = this.getDataPointCount(timeRange);
    const baseValue = this.getBaseValue(metricType);

    for (let i = 0; i < pointCount; i++) {
      const timestamp = new Date();
      timestamp.setHours(timestamp.getHours() - (pointCount - 1 - i));
      
      dataPoints.push({
        timestamp: timestamp.toISOString(),
        value: baseValue * (0.8 + Math.random() * 0.4),
        metadata: {
          period: i,
          metricType
        }
      });
    }

    return dataPoints;
  }

  private getDataPointCount(timeRange: TimeRange): number {
    switch (timeRange) {
      case TimeRange.HOUR: return 60;
      case TimeRange.DAY: return 24;
      case TimeRange.WEEK: return 7;
      case TimeRange.MONTH: return 30;
      case TimeRange.QUARTER: return 90;
      case TimeRange.YEAR: return 365;
      default: return 30;
    }
  }

  private getBaseValue(metricType: MetricType): number {
    switch (metricType) {
      case MetricType.REVENUE: return 80000000;
      case MetricType.BOOKINGS: return 40;
      case MetricType.OCCUPANCY: return 75;
      case MetricType.GUESTS: return 120;
      case MetricType.SERVICES: return 25;
      case MetricType.PAYMENTS: return 45;
      case MetricType.CANCELLATIONS: return 5;
      default: return 50;
    }
  }

  private generateStrengths(occupancyRate: number, satisfactionScore: number): string[] {
    const strengths: string[] = [];
    if (occupancyRate > 80) strengths.push('High occupancy rate');
    if (satisfactionScore > 4.5) strengths.push('Excellent customer service');
    if (Math.random() > 0.5) strengths.push('Strong revenue growth');
    return strengths.length > 0 ? strengths : ['Consistent operations'];
  }

  private generateImprovements(occupancyRate: number, satisfactionScore: number): string[] {
    const improvements: string[] = [];
    if (occupancyRate < 70) improvements.push('Occupancy optimization');
    if (satisfactionScore < 4.0) improvements.push('Customer service quality');
    if (Math.random() > 0.5) improvements.push('Marketing reach');
    return improvements.length > 0 ? improvements : ['Seasonal optimization'];
  }
}