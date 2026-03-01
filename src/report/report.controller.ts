import {
  Controller,
  Get,
  Query,
  UseGuards,
  Req,
  Res,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { Response } from 'express';
import { ReportService } from './report.service';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource, CasbinAction } from '../casbin/interfaces/casbin.constants';
import {
  GetRevenueReportNatsRequest,
  GetOccupancyReportNatsRequest,
  GetGuestAnalyticsReportNatsRequest,
  GetFinancialReportNatsRequest,
  GetPerformanceReportNatsRequest,
  ExportReportNatsRequest,
  GetDashboardDataNatsRequest,
  GetComparativeReportNatsRequest,
  RevenueReportData,
  OccupancyReportData,
  GuestReportData,
  FinancialReportData,
  PerformanceReportData,
  DashboardReportData,
  ComparativeReportData,
} from '@hotel/contracts/report/nats';

@ApiTags('Reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('report')
export class ReportController {
  constructor(private readonly reportService: ReportService) {}

  private getTenantAndHotelId(req: any, query: any): { tenantId: string; hotelId: string } {
    const tenantId = query.tenantId || req.user?.tenantId;
    const hotelId = query.hotelId || req.user?.hotelId;
    return { tenantId, hotelId };
  }

  @Get('revenue')
  @ApiOperation({ summary: 'Get revenue report' })
  @ApiResponse({ status: 200, description: 'Revenue report data', type: RevenueReportData })
  @Resource(CasbinResource.REPORT)
  @Action(CasbinAction.READ)
  async getRevenueReport(@Query() query: GetRevenueReportNatsRequest, @Req() req: any): Promise<RevenueReportData> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.reportService.getRevenueReport({ ...query, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to get revenue report', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('occupancy')
  @ApiOperation({ summary: 'Get occupancy report' })
  @ApiResponse({ status: 200, description: 'Occupancy report data', type: OccupancyReportData })
  @Resource(CasbinResource.REPORT)
  @Action(CasbinAction.READ)
  async getOccupancyReport(@Query() query: GetOccupancyReportNatsRequest, @Req() req: any): Promise<OccupancyReportData> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.reportService.getOccupancyReport({ ...query, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to get occupancy report', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('guest-analytics')
  @ApiOperation({ summary: 'Get guest analytics report' })
  @ApiResponse({ status: 200, description: 'Guest analytics data', type: GuestReportData })
  @Resource(CasbinResource.REPORT)
  @Action(CasbinAction.READ)
  async getGuestAnalyticsReport(@Query() query: GetGuestAnalyticsReportNatsRequest, @Req() req: any): Promise<GuestReportData> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.reportService.getGuestAnalyticsReport({ ...query, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to get guest analytics report', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('financial')
  @ApiOperation({ summary: 'Get financial report' })
  @ApiResponse({ status: 200, description: 'Financial report data', type: FinancialReportData })
  @Resource(CasbinResource.REPORT)
  @Action(CasbinAction.READ)
  async getFinancialReport(@Query() query: GetFinancialReportNatsRequest, @Req() req: any): Promise<FinancialReportData> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.reportService.getFinancialReport({ ...query, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to get financial report', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('performance')
  @ApiOperation({ summary: 'Get performance metrics report' })
  @ApiResponse({ status: 200, description: 'Performance metrics data', type: PerformanceReportData })
  @Resource(CasbinResource.REPORT)
  @Action(CasbinAction.READ)
  async getPerformanceReport(@Query() query: GetPerformanceReportNatsRequest, @Req() req: any): Promise<PerformanceReportData> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.reportService.getPerformanceReport({ ...query, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to get performance report', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('export')
  @ApiOperation({ summary: 'Export report data' })
  @ApiResponse({ status: 200, description: 'Export file' })
  @Resource(CasbinResource.REPORT)
  @Action(CasbinAction.READ)
  async exportReport(
    @Query() query: ExportReportNatsRequest,
    @Req() req: any,
    @Res() res: Response,
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.reportService.exportReport({ ...query, tenantId, hotelId });
    const result = handleNatsResponse(response, 'Failed to export report', HttpStatus.INTERNAL_SERVER_ERROR);

    const { reportType, format } = query;
    const filename = `${reportType}_report.${format === 'excel' ? 'xlsx' : format}`;

    res.set({
      'Content-Type': this.getContentType(format || 'PDF'),
      'Content-Disposition': `attachment; filename="${filename}"`,
    });

    return res.send(result);
  }

  @Get('dashboard')
  @ApiOperation({ summary: 'Get dashboard summary data' })
  @ApiResponse({ status: 200, description: 'Dashboard summary data', type: DashboardReportData })
  @Resource(CasbinResource.REPORT)
  @Action(CasbinAction.READ)
  async getDashboardData(@Query() query: GetDashboardDataNatsRequest, @Req() req: any): Promise<DashboardReportData> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.reportService.getDashboardData({ ...query, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to get dashboard data', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('comparative')
  @ApiOperation({ summary: 'Get comparative analysis report' })
  @ApiResponse({ status: 200, description: 'Comparative analysis data', type: ComparativeReportData })
  @Resource(CasbinResource.REPORT)
  @Action(CasbinAction.READ)
  async getComparativeReport(@Query() query: GetComparativeReportNatsRequest, @Req() req: any): Promise<ComparativeReportData> {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.reportService.getComparativeReport({ ...query, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to get comparative report', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  private getContentType(format: string): string {
    switch (format) {
      case 'pdf':
        return 'application/pdf';
      case 'excel':
        return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
      case 'csv':
        return 'text/csv';
      default:
        return 'application/octet-stream';
    }
  }
}
