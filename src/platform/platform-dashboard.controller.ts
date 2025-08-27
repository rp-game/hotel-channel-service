import { Controller, Get, Query, Param, UseGuards, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery, ApiParam } from '@nestjs/swagger';
import { PlatformDashboardService, PlatformDashboardOverviewDto, TenantDashboardDto } from './platform-dashboard.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource, CasbinAction } from '../casbin/interfaces/casbin.constants';
import { TimeRange } from './dto/platform-analytics.dto';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { firstValueFrom } from 'rxjs';

@ApiTags('Platform Dashboard')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('platform/dashboard')
export class PlatformDashboardController {
  constructor(private readonly dashboardService: PlatformDashboardService) {}

  @Get('overview')
  @ApiOperation({ summary: 'Get comprehensive platform dashboard overview' })
  @ApiResponse({ 
    status: 200, 
    description: 'Platform dashboard overview with all key metrics',
    schema: {
      type: 'object',
      properties: {
        systemHealth: { type: 'object' },
        platformKPIs: { type: 'array' },
        recentAlerts: { type: 'array' },
        tenantSummary: { 
          type: 'object',
          properties: {
            totalTenants: { type: 'number' },
            activeTenants: { type: 'number' },
            newTenants: { type: 'number' },
            churnRate: { type: 'number' }
          }
        },
        financialSummary: {
          type: 'object',
          properties: {
            monthlyRevenue: { type: 'number' },
            totalRevenue: { type: 'number' },
            outstandingInvoices: { type: 'number' },
            paymentSuccess: { type: 'number' }
          }
        },
        operationalMetrics: {
          type: 'object',
          properties: {
            systemUptime: { type: 'number' },
            avgResponseTime: { type: 'number' },
            errorRate: { type: 'number' },
            activeConnections: { type: 'number' }
          }
        },
        activityFeed: { type: 'array' },
        generatedAt: { type: 'string', format: 'date-time' }
      }
    }
  })
  @Resource(CasbinResource.PLATFORM)
  @Action(CasbinAction.READ)
  async getPlatformDashboard(): Promise<PlatformDashboardOverviewDto> {
    return this.dashboardService.getPlatformDashboard();
  }

  @Get('tenant/:tenantId')
  @ApiOperation({ summary: 'Get tenant-specific dashboard' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiResponse({ 
    status: 200, 
    description: 'Tenant-specific dashboard with metrics and billing info',
    schema: {
      type: 'object',
      properties: {
        tenant: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            name: { type: 'string' },
            status: { type: 'string' },
            subscription: { type: 'object' }
          }
        },
        metrics: {
          type: 'object',
          properties: {
            revenue: { type: 'number' },
            bookings: { type: 'number' },
            occupancy: { type: 'number' },
            guests: { type: 'number' }
          }
        },
        billing: {
          type: 'object',
          properties: {
            currentMonth: { type: 'number' },
            lastInvoice: { type: 'object' },
            paymentStatus: { type: 'string' },
            nextBilling: { type: 'string' }
          }
        },
        performance: {
          type: 'object',
          properties: {
            uptimePercent: { type: 'number' },
            avgResponseTime: { type: 'number' },
            errorCount: { type: 'number' }
          }
        },
        recentActivity: { type: 'array' },
        generatedAt: { type: 'string', format: 'date-time' }
      }
    }
  })
  @Resource(CasbinResource.PLATFORM)
  @Action(CasbinAction.READ)
  async getTenantDashboard(@Param('tenantId') tenantId: string): Promise<TenantDashboardDto> {
    return this.dashboardService.getTenantDashboard(tenantId);
  }

  @Get('metrics')
  @ApiOperation({ summary: 'Get dashboard metrics with time series data' })
  @ApiQuery({ 
    name: 'timeRange', 
    required: false, 
    description: 'Time range for metrics',
    enum: TimeRange
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Dashboard metrics including time series and monitoring data',
    schema: {
      type: 'object',
      properties: {
        timeSeries: { type: 'array' },
        monitoring: { type: 'object' },
        logging: { type: 'object' },
        generatedAt: { type: 'string', format: 'date-time' }
      }
    }
  })
  @Resource(CasbinResource.PLATFORM)
  @Action(CasbinAction.READ)
  async getDashboardMetrics(@Query('timeRange') timeRange?: TimeRange) {
    return this.dashboardService.getDashboardMetrics(timeRange || TimeRange.MONTH);
  }

  @Get('realtime')
  @ApiOperation({ summary: 'Get realtime platform statistics' })
  @ApiResponse({ 
    status: 200, 
    description: 'Realtime platform health and activity stats',
    schema: {
      type: 'object',
      properties: {
        health: {
          type: 'object',
          properties: {
            status: { type: 'string' },
            uptime: { type: 'number' },
            responseTime: { type: 'number' },
            errorRate: { type: 'number' }
          }
        },
        alerts: {
          type: 'object',
          properties: {
            total: { type: 'number' },
            critical: { type: 'number' },
            recent: { type: 'array' }
          }
        },
        errors: {
          type: 'object',
          properties: {
            recent: { type: 'array' },
            count: { type: 'number' }
          }
        },
        timestamp: { type: 'string', format: 'date-time' }
      }
    }
  })
  @Resource(CasbinResource.PLATFORM)
  @Action(CasbinAction.READ)
  async getRealtimeStats() {
    return this.dashboardService.getRealtimeStats();
  }
}