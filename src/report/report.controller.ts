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
  ApiQuery,
  ApiBearerAuth 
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
  GetRevenueReportQueryDto,
  GetOccupancyReportQueryDto,
  GetGuestAnalyticsReportQueryDto,
  GetFinancialReportQueryDto,
  GetPerformanceReportQueryDto,
  GetCustomReportQueryDto,
  GetDashboardDataQueryDto,
  GetComparativeReportQueryDto
} from './dto/report-query.dto';
import {
  OccupancyReportResponseDto,
  RevenueReportResponseDto,
  BookingReportResponseDto,
  GuestReportResponseDto,
  FinancialReportResponseDto,
  HousekeepingReportResponseDto,
  InventoryReportResponseDto,
  StaffPerformanceReportResponseDto,
  CustomReportResponseDto
} from './dto/report-response.dto';

@ApiTags('Reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('report')
export class ReportController {
  constructor(private readonly reportService: ReportService) {}

  private getTenantAndHotelId(req: any, query: any): { tenantId: string, hotelId: string } {
    const tenantId = query.tenantId || req.user?.tenantId;
    const hotelId = query.hotelId || req.user?.hotelId;
    return { tenantId, hotelId };
  }

  @Get('revenue')
  @ApiOperation({ summary: 'Get revenue report' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiQuery({ name: 'dateFrom', required: false, description: 'Start date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'dateTo', required: false, description: 'End date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'period', required: false, description: 'Report period (daily, weekly, monthly, yearly)' })
  @ApiResponse({ status: 200, description: 'Revenue report data', type: RevenueReportResponseDto })
  @Resource(CasbinResource.REPORT)
  @Action(CasbinAction.READ)
  async getRevenueReport(@Query() query: GetRevenueReportQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.reportService.getRevenueReport({ ...query, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to get revenue report', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('occupancy')
  @ApiOperation({ summary: 'Get occupancy report' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiQuery({ name: 'dateFrom', required: false })
  @ApiQuery({ name: 'dateTo', required: false })
  @ApiQuery({ name: 'roomType', required: false, description: 'Filter by room type' })
  @ApiResponse({ status: 200, description: 'Occupancy report data', type: OccupancyReportResponseDto })
  @Resource(CasbinResource.REPORT)
  @Action(CasbinAction.READ)
  async getOccupancyReport(@Query() query: GetOccupancyReportQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.reportService.getOccupancyReport({ ...query, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to get occupancy report', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('guest-analytics')
  @ApiOperation({ summary: 'Get guest analytics report' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiQuery({ name: 'dateFrom', required: false })
  @ApiQuery({ name: 'dateTo', required: false })
  @ApiQuery({ name: 'segment', required: false, description: 'Guest segment filter' })
  @ApiResponse({ status: 200, description: 'Guest analytics data', type: GuestReportResponseDto })
  @Resource(CasbinResource.REPORT)
  @Action(CasbinAction.READ)
  async getGuestAnalyticsReport(@Query() query: GetGuestAnalyticsReportQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.reportService.getGuestAnalyticsReport({ ...query, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to get guest analytics report', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('financial')
  @ApiOperation({ summary: 'Get financial report' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiQuery({ name: 'dateFrom', required: false })
  @ApiQuery({ name: 'dateTo', required: false })
  @ApiQuery({ name: 'category', required: false, description: 'Financial category filter' })
  @ApiResponse({ status: 200, description: 'Financial report data', type: FinancialReportResponseDto })
  @Resource(CasbinResource.REPORT)
  @Action(CasbinAction.READ)
  async getFinancialReport(@Query() query: GetFinancialReportQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.reportService.getFinancialReport({ ...query, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to get financial report', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('performance')
  @ApiOperation({ summary: 'Get performance metrics report' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiQuery({ name: 'dateFrom', required: false })
  @ApiQuery({ name: 'dateTo', required: false })
  @ApiQuery({ name: 'metric', required: false, description: 'Specific metric to focus on' })
  @ApiResponse({ status: 200, description: 'Performance metrics data', type: StaffPerformanceReportResponseDto })
  @Resource(CasbinResource.REPORT)
  @Action(CasbinAction.READ)
  async getPerformanceReport(@Query() query: GetPerformanceReportQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.reportService.getPerformanceReport({ ...query, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to get performance report', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('export')
  @ApiOperation({ summary: 'Export report data' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiQuery({ name: 'reportType', required: true, description: 'Type of report (revenue, occupancy, guest-analytics, financial)' })
  @ApiQuery({ name: 'format', required: true, description: 'Export format (pdf, excel, csv)' })
  @ApiQuery({ name: 'dateFrom', required: false })
  @ApiQuery({ name: 'dateTo', required: false })
  @ApiResponse({ status: 200, description: 'Export file' })
  @Resource(CasbinResource.REPORT)
  @Action(CasbinAction.READ)
  async exportReport(
    @Query() query: GetCustomReportQueryDto, 
    @Req() req: any,
    @Res() res: Response
  ) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.reportService.exportReport({ ...query, tenantId, hotelId });
    const result = handleNatsResponse(response, 'Failed to export report', HttpStatus.INTERNAL_SERVER_ERROR);
    
    // Set appropriate headers for file download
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
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiQuery({ name: 'period', required: false, description: 'Period for dashboard data (today, week, month, year)' })
  @ApiResponse({ status: 200, description: 'Dashboard summary data', type: CustomReportResponseDto })
  @Resource(CasbinResource.REPORT)
  @Action(CasbinAction.READ)
  async getDashboardData(@Query() query: GetDashboardDataQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.reportService.getDashboardData({ ...query, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to get dashboard data', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('comparative')
  @ApiOperation({ summary: 'Get comparative analysis report' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiQuery({ name: 'metric', required: true, description: 'Metric to compare (revenue, occupancy, adr, revpar)' })
  @ApiQuery({ name: 'period1From', required: true, description: 'Period 1 start date' })
  @ApiQuery({ name: 'period1To', required: true, description: 'Period 1 end date' })
  @ApiQuery({ name: 'period2From', required: true, description: 'Period 2 start date' })
  @ApiQuery({ name: 'period2To', required: true, description: 'Period 2 end date' })
  @ApiResponse({ status: 200, description: 'Comparative analysis data', type: CustomReportResponseDto })
  @Resource(CasbinResource.REPORT)
  @Action(CasbinAction.READ)
  async getComparativeReport(@Query() query: GetComparativeReportQueryDto, @Req() req: any) {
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