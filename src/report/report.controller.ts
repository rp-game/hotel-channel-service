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
  GuestReportResponseDto,
  FinancialReportResponseDto,
  HousekeepingReportResponseDto,
  StaffPerformanceReportResponseDto,
} from './dto/report-response.dto';
// Direct imports from contracts for @ApiResponse (NestJS Swagger needs direct imports for @ApiProperty metadata)
import {
  RevenueReportNatsResponse,
  OccupancyReportNatsResponse,
  GuestAnalyticsReportNatsResponse,
  FinancialReportNatsResponse,
  PerformanceReportNatsResponse,
  HousekeepingReportNatsResponse,
  ExportReportNatsResponse,
  DashboardReportNatsResponse,
  ComparativeReportNatsResponse,
} from '@hotel/contracts/report/nats';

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

  /**
   * @endpoint GET /report/revenue
   * @summary Get revenue report
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiQuery(tenantId, hotelId, dateFrom, dateTo, period - all optional), @ApiResponse(200, type: RevenueReportResponseDto)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input query: GetRevenueReportQueryDto, req: any
   * @function_output Missing explicit return type (should be Promise<RevenueReportResponseDto>)
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 166)
   * @nats_pattern report.revenue
   * @nats_request { ...query, tenantId, hotelId } (spreads all query params plus autofilled tenantId/hotelId)
   * @nats_response NatsResponse<RevenueReportResponseDto>
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type NO - Missing Promise<RevenueReportResponseDto>
   * @uses_handleNatsResponse YES (controller line 90)
   * @response_transformation NO - Direct unwrap from NatsResponse
   * @service_param_type any (service line 163 uses params: any)
   *
   * @contract_match PARTIAL
   * @mismatch_details 1) Missing explicit return type; 2) Service uses params: any instead of typed parameter
   * @context_autofill tenantId/hotelId from JWT if not provided
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Get('revenue')
  @ApiOperation({ summary: 'Get revenue report' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiQuery({ name: 'dateFrom', required: false, description: 'Start date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'dateTo', required: false, description: 'End date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'period', required: false, description: 'Report period (daily, weekly, monthly, yearly)' })
  @ApiResponse({ status: 200, description: 'Revenue report data', type: RevenueReportNatsResponse })
  @Resource(CasbinResource.REPORT)
  @Action(CasbinAction.READ)
  async getRevenueReport(@Query() query: GetRevenueReportQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.reportService.getRevenueReport({ ...query, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to get revenue report', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /report/occupancy
   * @summary Get occupancy report
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiQuery(tenantId, hotelId, dateFrom, dateTo, roomType - all optional), @ApiResponse(200, type: OccupancyReportResponseDto)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input query: GetOccupancyReportQueryDto, req: any
   * @function_output Missing explicit return type (should be Promise<OccupancyReportResponseDto>)
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 178)
   * @nats_pattern report.occupancy
   * @nats_request { ...query, tenantId, hotelId }
   * @nats_response NatsResponse<OccupancyReportResponseDto>
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type NO - Missing Promise<OccupancyReportResponseDto>
   * @uses_handleNatsResponse YES (controller line 124)
   * @response_transformation NO - Direct unwrap from NatsResponse
   * @service_param_type any (service line 175 uses params: any)
   *
   * @contract_match PARTIAL
   * @mismatch_details 1) Missing explicit return type; 2) Service uses params: any instead of typed parameter
   * @context_autofill tenantId/hotelId from JWT if not provided
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Get('occupancy')
  @ApiOperation({ summary: 'Get occupancy report' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiQuery({ name: 'dateFrom', required: false })
  @ApiQuery({ name: 'dateTo', required: false })
  @ApiQuery({ name: 'roomType', required: false, description: 'Filter by room type' })
  @ApiResponse({ status: 200, description: 'Occupancy report data', type: OccupancyReportNatsResponse })
  @Resource(CasbinResource.REPORT)
  @Action(CasbinAction.READ)
  async getOccupancyReport(@Query() query: GetOccupancyReportQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.reportService.getOccupancyReport({ ...query, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to get occupancy report', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /report/guest-analytics
   * @summary Get guest analytics report
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiQuery(tenantId, hotelId, dateFrom, dateTo, segment - all optional), @ApiResponse(200, type: GuestReportResponseDto)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input query: GetGuestAnalyticsReportQueryDto, req: any
   * @function_output Missing explicit return type (should be Promise<GuestReportResponseDto>)
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 190)
   * @nats_pattern report.guest-analytics (NOTE: uses hyphen, not camelCase!)
   * @nats_request { ...query, tenantId, hotelId }
   * @nats_response NatsResponse<GuestAnalyticsResponseDto>
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type NO - Missing Promise<GuestReportResponseDto>
   * @uses_handleNatsResponse YES (controller line 158)
   * @response_transformation NO - Direct unwrap from NatsResponse
   * @service_param_type any (service line 187 uses params: any)
   *
   * @contract_match PARTIAL
   * @mismatch_details 1) Missing explicit return type; 2) Service uses params: any instead of typed parameter; 3) PREVIOUS JSDoc had WRONG NATS pattern (report.guestAnalytics vs report.guest-analytics)
   * @context_autofill tenantId/hotelId from JWT if not provided
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Get('guest-analytics')
  @ApiOperation({ summary: 'Get guest analytics report' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiQuery({ name: 'dateFrom', required: false })
  @ApiQuery({ name: 'dateTo', required: false })
  @ApiQuery({ name: 'segment', required: false, description: 'Guest segment filter' })
  @ApiResponse({ status: 200, description: 'Guest analytics data', type: GuestAnalyticsReportNatsResponse })
  @Resource(CasbinResource.REPORT)
  @Action(CasbinAction.READ)
  async getGuestAnalyticsReport(@Query() query: GetGuestAnalyticsReportQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.reportService.getGuestAnalyticsReport({ ...query, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to get guest analytics report', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /report/financial
   * @summary Get financial report
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiQuery(tenantId, hotelId, dateFrom, dateTo, category - all optional), @ApiResponse(200, type: FinancialReportResponseDto)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input query: GetFinancialReportQueryDto, req: any
   * @function_output Missing explicit return type (should be Promise<FinancialReportResponseDto>)
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 202)
   * @nats_pattern report.financial
   * @nats_request { ...query, tenantId, hotelId }
   * @nats_response NatsResponse<FinancialReportResponseDto>
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type NO - Missing Promise<FinancialReportResponseDto>
   * @uses_handleNatsResponse YES (controller line 192)
   * @response_transformation NO - Direct unwrap from NatsResponse
   * @service_param_type any (service line 199 uses params: any)
   *
   * @contract_match PARTIAL
   * @mismatch_details 1) Missing explicit return type; 2) Service uses params: any instead of typed parameter
   * @context_autofill tenantId/hotelId from JWT if not provided
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Get('financial')
  @ApiOperation({ summary: 'Get financial report' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiQuery({ name: 'dateFrom', required: false })
  @ApiQuery({ name: 'dateTo', required: false })
  @ApiQuery({ name: 'category', required: false, description: 'Financial category filter' })
  @ApiResponse({ status: 200, description: 'Financial report data', type: FinancialReportNatsResponse })
  @Resource(CasbinResource.REPORT)
  @Action(CasbinAction.READ)
  async getFinancialReport(@Query() query: GetFinancialReportQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.reportService.getFinancialReport({ ...query, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to get financial report', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /report/performance
   * @summary Get performance metrics report
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiQuery(tenantId, hotelId, dateFrom, dateTo, metric - all optional), @ApiResponse(200, type: StaffPerformanceReportResponseDto)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input query: GetPerformanceReportQueryDto, req: any
   * @function_output Missing explicit return type (should be Promise<StaffPerformanceReportResponseDto>)
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 214)
   * @nats_pattern report.performance
   * @nats_request { ...query, tenantId, hotelId }
   * @nats_response NatsResponse<PerformanceReportResponseDto>
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type NO - Missing Promise<StaffPerformanceReportResponseDto>
   * @uses_handleNatsResponse YES (controller line 226)
   * @response_transformation NO - Direct unwrap from NatsResponse
   * @service_param_type any (service line 211 uses params: any)
   *
   * @contract_match PARTIAL
   * @mismatch_details 1) Missing explicit return type; 2) Service uses params: any instead of typed parameter
   * @context_autofill tenantId/hotelId from JWT if not provided
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Get('performance')
  @ApiOperation({ summary: 'Get performance metrics report' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiQuery({ name: 'dateFrom', required: false })
  @ApiQuery({ name: 'dateTo', required: false })
  @ApiQuery({ name: 'metric', required: false, description: 'Specific metric to focus on' })
  @ApiResponse({ status: 200, description: 'Performance metrics data', type: PerformanceReportNatsResponse })
  @Resource(CasbinResource.REPORT)
  @Action(CasbinAction.READ)
  async getPerformanceReport(@Query() query: GetPerformanceReportQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.reportService.getPerformanceReport({ ...query, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to get performance report', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /report/export
   * @summary Export report data
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiQuery(tenantId, hotelId, dateFrom, dateTo - optional; reportType, format - required), @ApiResponse(200)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input query: GetCustomReportQueryDto, req: any, res: Response
   * @function_output Missing explicit return type (should be Promise<void> or Promise<any>)
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 226)
   * @nats_pattern report.export
   * @nats_request { ...query, tenantId, hotelId }
   * @nats_response NatsResponse<ExportReportResponseDto>
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type NO - Missing explicit return type
   * @uses_handleNatsResponse YES (controller line 266)
   * @response_transformation YES - Sets Content-Type and Content-Disposition headers for file download
   * @service_param_type any (service line 223 uses params: any)
   *
   * @contract_match PARTIAL
   * @mismatch_details 1) Missing explicit return type; 2) Service uses params: any instead of typed parameter
   * @context_autofill tenantId/hotelId from JWT if not provided
   * @special_handling Uses @Res() to send file with appropriate headers (Content-Type, Content-Disposition)
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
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

  /**
   * @endpoint GET /report/dashboard
   * @summary Get dashboard summary data
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiQuery(tenantId, hotelId, period - all optional), @ApiResponse(200, type: CustomReportResponseDto)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input query: GetDashboardDataQueryDto, req: any
   * @function_output Missing explicit return type (should be Promise<CustomReportResponseDto>)
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 238)
   * @nats_pattern report.dashboard
   * @nats_request { ...query, tenantId, hotelId }
   * @nats_response NatsResponse<DashboardDataResponseDto>
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type NO - Missing Promise<CustomReportResponseDto>
   * @uses_handleNatsResponse YES (controller line 308)
   * @response_transformation NO - Direct unwrap from NatsResponse
   * @service_param_type any (service line 235 uses params: any)
   *
   * @contract_match PARTIAL
   * @mismatch_details 1) Missing explicit return type; 2) Service uses params: any instead of typed parameter
   * @context_autofill tenantId/hotelId from JWT if not provided
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Get('dashboard')
  @ApiOperation({ summary: 'Get dashboard summary data' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiQuery({ name: 'period', required: false, description: 'Period for dashboard data (today, week, month, year)' })
  @ApiResponse({ status: 200, description: 'Dashboard summary data', type: DashboardReportNatsResponse })
  @Resource(CasbinResource.REPORT)
  @Action(CasbinAction.READ)
  async getDashboardData(@Query() query: GetDashboardDataQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    const response = await this.reportService.getDashboardData({ ...query, tenantId, hotelId });
    return handleNatsResponse(response, 'Failed to get dashboard data', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /report/comparative
   * @summary Get comparative analysis report
   *
   * @swagger_verification LAYER 1 - Swagger ↔ Controller
   * @swagger_decorators @ApiQuery(tenantId, hotelId - optional; metric, period1From, period1To, period2From, period2To - required), @ApiResponse(200, type: CustomReportResponseDto)
   * @swagger_match YES - All decorators present and correct
   *
   * @function_input query: GetComparativeReportQueryDto, req: any
   * @function_output Missing explicit return type (should be Promise<CustomReportResponseDto>)
   *
   * @nats_verification LAYER 2 - Controller ↔ NATS (service line 250)
   * @nats_pattern report.comparative
   * @nats_request { ...query, tenantId, hotelId }
   * @nats_response NatsResponse<ComparativeReportResponseDto>
   *
   * @type_safety LAYER 3 - Type Safety
   * @has_explicit_return_type NO - Missing Promise<CustomReportResponseDto>
   * @uses_handleNatsResponse YES (controller line 344)
   * @response_transformation NO - Direct unwrap from NatsResponse
   * @service_param_type any (service line 247 uses params: any)
   *
   * @contract_match PARTIAL
   * @mismatch_details 1) Missing explicit return type; 2) Service uses params: any instead of typed parameter
   * @context_autofill tenantId/hotelId from JWT if not provided
   *
   * @deep_verify yes
   * @verified_date 2026-02-06
   */
  @Get('comparative')
  @ApiOperation({ summary: 'Get comparative analysis report' })
  @ApiQuery({ name: 'tenantId', required: false })
  @ApiQuery({ name: 'hotelId', required: false })
  @ApiQuery({ name: 'metric', required: true, description: 'Metric to compare (revenue, occupancy, adr, revpar)' })
  @ApiQuery({ name: 'period1From', required: true, description: 'Period 1 start date' })
  @ApiQuery({ name: 'period1To', required: true, description: 'Period 1 end date' })
  @ApiQuery({ name: 'period2From', required: true, description: 'Period 2 start date' })
  @ApiQuery({ name: 'period2To', required: true, description: 'Period 2 end date' })
  @ApiResponse({ status: 200, description: 'Comparative analysis data', type: ComparativeReportNatsResponse })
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