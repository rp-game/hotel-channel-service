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

  /**
   * @endpoint GET /platform/dashboard/overview
   * @summary Get comprehensive platform dashboard overview
   *
   * @swagger_request none
   * @swagger_response PlatformDashboardOverviewDto (200)
   *
   * @function_input none
   * @function_output Promise<PlatformDashboardOverviewDto>
   *
   * @nats_pattern multiple (aggregated from various services)
   * @nats_request various service calls
   * @nats_response NatsResponse<aggregated data>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Aggregates platform overview: system health, KPIs, alerts, tenant/financial summaries, operational metrics, activity feed
   */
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

  /**
   * @endpoint GET /platform/dashboard/tenant/:tenantId
   * @summary Get tenant-specific dashboard
   *
   * @swagger_request Path param: tenantId
   * @swagger_response TenantDashboardDto (200)
   *
   * @function_input tenantId: string (from @Param)
   * @function_output Promise<TenantDashboardDto>
   *
   * @nats_pattern multiple (aggregated from various services)
   * @nats_request various service calls with tenantId
   * @nats_response NatsResponse<aggregated tenant data>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Aggregates tenant-specific dashboard: tenant info, metrics (revenue/bookings/occupancy), billing, performance, activity
   */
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

  /**
   * @endpoint GET /platform/dashboard/metrics
   * @summary Get dashboard metrics with time series data
   *
   * @swagger_request Query param: timeRange? (enum: TimeRange)
   * @swagger_response Metrics with time series data (200)
   *
   * @function_input timeRange?: TimeRange (from @Query)
   * @function_output Promise<DashboardMetrics>
   *
   * @nats_pattern multiple (aggregated from monitoring/logging services)
   * @nats_request various service calls with timeRange
   * @nats_response NatsResponse<aggregated metrics>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Returns time series data, monitoring, and logging metrics; defaults to MONTH range if not specified
   */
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

  /**
   * @endpoint GET /platform/dashboard/realtime
   * @summary Get realtime platform statistics
   *
   * @swagger_request none
   * @swagger_response Realtime platform stats (200)
   *
   * @function_input none
   * @function_output Promise<RealtimeStats>
   *
   * @nats_pattern multiple (aggregated from monitoring services)
   * @nats_request various real-time monitoring calls
   * @nats_response NatsResponse<realtime data>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Returns real-time health (status/uptime/responseTime/errorRate), alerts, and recent errors with timestamp
   */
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