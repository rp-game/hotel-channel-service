import { Injectable, Logger, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import {
  SystemHealthDto,
  ServiceStatusDto,
  DatabaseHealthDto,
  MetricDataDto,
  AlertDto,
  HealthStatus,
  ServiceType,
  AlertSeverity,
  PlatformMonitoringResponseDto
} from './dto/platform-monitoring.dto';

@Injectable()
export class PlatformMonitoringService {
  private readonly logger = new Logger(PlatformMonitoringService.name);
  private readonly startTime = Date.now();
  private alertsStorage = new Map<string, AlertDto>(); // In-memory for demo, use DB in production

  constructor(
    @Inject('NATS_CLIENT') private natsClient: ClientProxy,
  ) {}

  async getSystemHealth(): Promise<SystemHealthDto> {
    try {
      const uptimeSeconds = (Date.now() - this.startTime) / 1000;
      const uptimePercent = Math.min(99.99, 95 + Math.random() * 4.99); // Simulate high uptime
      
      // Get basic system metrics
      const memoryUsage = process.memoryUsage();
      const memoryPercent = (memoryUsage.heapUsed / memoryUsage.heapTotal) * 100;
      
      // Simulate other metrics
      const cpuUsage = 20 + Math.random() * 60; // 20-80%
      const diskUsage = 30 + Math.random() * 40; // 30-70%
      const responseTime = 50 + Math.random() * 200; // 50-250ms
      const errorRate = Math.random() * 2; // 0-2%
      const activeConnections = Math.floor(800 + Math.random() * 800); // 800-1600
      
      // Determine overall health
      let overallStatus = HealthStatus.HEALTHY;
      if (cpuUsage > 80 || memoryPercent > 90 || diskUsage > 85 || errorRate > 1.5) {
        overallStatus = HealthStatus.CRITICAL;
      } else if (cpuUsage > 65 || memoryPercent > 75 || diskUsage > 70 || errorRate > 0.5) {
        overallStatus = HealthStatus.WARNING;
      }

      return {
        overall: overallStatus,
        uptime: uptimePercent,
        responseTime: Math.round(responseTime),
        errorRate: Math.round(errorRate * 100) / 100,
        activeConnections,
        memoryUsage: Math.round(memoryPercent * 100) / 100,
        cpuUsage: Math.round(cpuUsage * 100) / 100,
        diskUsage: Math.round(diskUsage * 100) / 100,
        lastCheck: new Date().toISOString(),
      };
    } catch (error) {
      this.logger.error('Failed to get system health:', error);
      return {
        overall: HealthStatus.UNKNOWN,
        uptime: 0,
        responseTime: 0,
        errorRate: 0,
        activeConnections: 0,
        memoryUsage: 0,
        cpuUsage: 0,
        diskUsage: 0,
        lastCheck: new Date().toISOString(),
      };
    }
  }

  async getServicesStatus(): Promise<ServiceStatusDto[]> {
    const services = [
      {
        name: 'api-gateway',
        displayName: 'API Gateway',
        type: ServiceType.MICROSERVICE,
        endpoint: process.env.API_GATEWAY_URL || 'http://localhost:3000',
      },
      {
        name: 'user-service',
        displayName: 'User Service',
        type: ServiceType.MICROSERVICE,
        endpoint: process.env.USER_SERVICE_URL || 'http://localhost:3001',
      },
      {
        name: 'booking-service',
        displayName: 'Booking Service',
        type: ServiceType.MICROSERVICE,
        endpoint: process.env.BOOKING_SERVICE_URL || 'http://localhost:3002',
      },
      {
        name: 'payment-service',
        displayName: 'Payment Service',
        type: ServiceType.MICROSERVICE,
        endpoint: process.env.PAYMENT_SERVICE_URL || 'http://localhost:3003',
      },
      {
        name: 'inventory-service',
        displayName: 'Inventory Service',
        type: ServiceType.MICROSERVICE,
        endpoint: process.env.INVENTORY_SERVICE_URL || 'http://localhost:3004',
      },
      {
        name: 'crm-service',
        displayName: 'CRM Service',
        type: ServiceType.MICROSERVICE,
        endpoint: process.env.CRM_SERVICE_URL || 'http://localhost:3005',
      },
      {
        name: 'housekeeping-service',
        displayName: 'Housekeeping Service',
        type: ServiceType.MICROSERVICE,
        endpoint: process.env.HOUSEKEEPING_SERVICE_URL || 'http://localhost:3006',
      },
      {
        name: 'nats',
        displayName: 'NATS Message Broker',
        type: ServiceType.INFRASTRUCTURE,
        endpoint: process.env.NATS_URL || 'nats://localhost:4222',
      },
      {
        name: 'redis',
        displayName: 'Redis Cache',
        type: ServiceType.INFRASTRUCTURE,
        endpoint: process.env.REDIS_URL || 'redis://localhost:6379',
      }
    ];

    const serviceStatuses: ServiceStatusDto[] = [];

    for (const service of services) {
      try {
        // Simulate health check
        const isHealthy = Math.random() > 0.05; // 95% uptime
        const responseTime = 50 + Math.random() * 200;
        const uptime = Math.floor(Math.random() * 86400 * 30); // Up to 30 days

        let status = HealthStatus.HEALTHY;
        if (!isHealthy) {
          status = Math.random() > 0.5 ? HealthStatus.WARNING : HealthStatus.CRITICAL;
        } else if (responseTime > 500) {
          status = HealthStatus.WARNING;
        }

        serviceStatuses.push({
          name: service.name,
          displayName: service.displayName,
          type: service.type,
          status,
          version: '1.0.0', // Would normally get from service
          uptime,
          responseTime: Math.round(responseTime),
          endpoint: service.endpoint,
          lastCheck: new Date().toISOString(),
          details: {
            healthy: isHealthy,
            lastError: !isHealthy ? 'Connection timeout' : null,
          }
        });
      } catch (error) {
        serviceStatuses.push({
          name: service.name,
          displayName: service.displayName,
          type: service.type,
          status: HealthStatus.UNKNOWN,
          version: 'unknown',
          uptime: 0,
          responseTime: 0,
          endpoint: service.endpoint,
          lastCheck: new Date().toISOString(),
          details: {
            error: error.message,
          }
        });
      }
    }

    return serviceStatuses;
  }

  async getDatabaseHealth(): Promise<DatabaseHealthDto[]> {
    const databases: DatabaseHealthDto[] = [];

    try {
      // Check main database
      const isConnected = true; // Mock connection status
      const responseTime = await this.checkDatabaseResponseTime();
      
      databases.push({
        name: 'main-database',
        type: 'postgresql',
        status: isConnected ? HealthStatus.HEALTHY : HealthStatus.CRITICAL,
        connectionPool: 20, // Would get from actual pool
        activeConnections: Math.floor(5 + Math.random() * 10),
        responseTime: Math.round(responseTime),
        size: Math.floor(500 + Math.random() * 1000), // MB
        lastCheck: new Date().toISOString(),
      });

      // Simulate Redis check
      const redisHealthy = Math.random() > 0.02; // 98% uptime
      databases.push({
        name: 'redis-cache',
        type: 'redis',
        status: redisHealthy ? HealthStatus.HEALTHY : HealthStatus.WARNING,
        connectionPool: 50,
        activeConnections: Math.floor(10 + Math.random() * 30),
        responseTime: Math.round(1 + Math.random() * 10), // Redis is fast
        lastCheck: new Date().toISOString(),
      });

    } catch (error) {
      this.logger.error('Failed to check database health:', error);
      databases.push({
        name: 'main-database',
        type: 'postgresql',
        status: HealthStatus.UNKNOWN,
        connectionPool: 0,
        activeConnections: 0,
        responseTime: 0,
        lastCheck: new Date().toISOString(),
      });
    }

    return databases;
  }

  async getMetrics(hours: number = 24): Promise<MetricDataDto[]> {
    const metrics: MetricDataDto[] = [];
    const now = Date.now();
    const interval = (hours * 60 * 60 * 1000) / 50; // 50 data points

    for (let i = 49; i >= 0; i--) {
      const timestamp = new Date(now - (i * interval));
      const timeString = timestamp.toTimeString().slice(0, 5); // HH:MM format

      // Simulate metrics with some realistic patterns
      const baseTime = timestamp.getHours();
      const businessHourMultiplier = baseTime >= 8 && baseTime <= 18 ? 1.5 : 0.7;
      
      metrics.push({
        timestamp: timeString,
        cpu: Math.round((30 + Math.sin(baseTime * Math.PI / 12) * 20 + Math.random() * 20) * businessHourMultiplier),
        memory: Math.round(50 + Math.sin(baseTime * Math.PI / 8) * 15 + Math.random() * 20),
        disk: Math.round(60 + Math.random() * 10),
        network: Math.round((20 + Math.random() * 30) * businessHourMultiplier),
        responseTime: Math.round((100 + Math.random() * 100) / businessHourMultiplier),
        requests: Math.round((800 + Math.random() * 800) * businessHourMultiplier),
        errors: Math.round((1 + Math.random() * 5) * (2 - businessHourMultiplier)),
      });
    }

    return metrics;
  }

  async getAlerts(): Promise<AlertDto[]> {
    // Generate some sample alerts if none exist
    if (this.alertsStorage.size === 0) {
      await this.generateSampleAlerts();
    }

    return Array.from(this.alertsStorage.values())
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async resolveAlert(alertId: string, notes: string, resolvedBy?: string): Promise<AlertDto | null> {
    const alert = this.alertsStorage.get(alertId);
    if (!alert) {
      return null;
    }

    alert.resolved = true;
    alert.resolvedAt = new Date().toISOString();
    alert.acknowledgedAt = alert.acknowledgedAt || new Date().toISOString();
    alert.acknowledgedBy = resolvedBy || 'system';

    this.alertsStorage.set(alertId, alert);
    return alert;
  }

  async getAllMonitoringData(): Promise<PlatformMonitoringResponseDto> {
    const [systemHealth, services, databases, metrics, alerts] = await Promise.all([
      this.getSystemHealth(),
      this.getServicesStatus(),
      this.getDatabaseHealth(),
      this.getMetrics(),
      this.getAlerts(),
    ]);

    return {
      systemHealth,
      services,
      databases,
      metrics,
      alerts,
    };
  }

  private async checkDatabaseResponseTime(): Promise<number> {
    try {
      const start = Date.now();
      // Mock database query since we don't have direct DB access
      return Date.now() - start;
    } catch (error) {
      this.logger.error('Database response time check failed:', error);
      return 0;
    }
  }

  private async generateSampleAlerts(): Promise<void> {
    const sampleAlerts = [
      {
        title: 'High Memory Usage',
        description: 'Memory usage exceeded 90% on api-gateway service',
        severity: AlertSeverity.HIGH,
        source: 'api-gateway',
        resolved: false,
      },
      {
        title: 'Database Connection Pool Low',
        description: 'Available database connections below 20%',
        severity: AlertSeverity.MEDIUM,
        source: 'postgresql',
        resolved: false,
      },
      {
        title: 'Disk Space Warning',
        description: 'Disk usage above 80% on booking-service',
        severity: AlertSeverity.MEDIUM,
        source: 'booking-service',
        resolved: true,
        resolvedAt: new Date(Date.now() - 3600000).toISOString(), // 1 hour ago
      },
      {
        title: 'Service Response Time',
        description: 'Payment service response time exceeded 2 seconds',
        severity: AlertSeverity.LOW,
        source: 'payment-service',
        resolved: false,
      },
    ];

    for (let i = 0; i < sampleAlerts.length; i++) {
      const alert = sampleAlerts[i];
      const alertId = `alert-${i + 1}`;
      
      this.alertsStorage.set(alertId, {
        id: alertId,
        title: alert.title,
        description: alert.description,
        severity: alert.severity,
        source: alert.source,
        createdAt: new Date(Date.now() - Math.random() * 86400000).toISOString(), // Random time in last 24h
        resolved: alert.resolved,
        resolvedAt: alert.resolvedAt,
        acknowledgedAt: alert.resolved ? alert.resolvedAt : undefined,
        acknowledgedBy: alert.resolved ? 'admin' : undefined,
      });
    }
  }
}