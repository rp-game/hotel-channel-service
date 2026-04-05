import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  Req,
  UseGuards,
  ValidationPipe,
  HttpCode,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource, CasbinAction } from '../casbin/interfaces/casbin.constants';
import { SalesService } from './sales.service';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { parseOptionalId } from '../common/utils/parse-optional-id.util';
import {
  MarkWonDto,
  MarkLostDto,
  ReportFiltersDto,
} from '@hotel/contracts/sales/rest';
import {
  WinLossSummaryReport,
  LossAnalysisReport,
  WinAnalysisReport,
  PipelineForecastReport,
  PerformanceScorecardReport,
} from '@hotel/contracts/sales/types';
import { SalesLeadResponse } from '@hotel/contracts/sales/rest';

@ApiTags('Sales - Win/Loss Reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('sales')
export class SalesReportsController {
  constructor(private readonly salesService: SalesService) {}

  @Post('leads/:id/mark-won')
  @HttpCode(200)
  @Resource(CasbinResource.SALES_LEAD)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Mark a sales lead as won' })
  @ApiParam({ name: 'id', description: 'Sales Lead ID' })
  @ApiResponse({ status: 200, description: 'Lead marked as won', type: SalesLeadResponse })
  @ApiResponse({ status: 400, description: 'Lead is not in PENDING status' })
  @ApiResponse({ status: 404, description: 'Lead not found' })
  async markWon(
    @Param('id') leadId: string,
    @Body(new ValidationPipe({ transform: true })) dto: MarkWonDto,
    @Req() req: any,
  ) {
    dto.tenantId = req.user.tenantId;
    dto.leadId = leadId;
    const response = await this.salesService.markWon(dto);
    return handleNatsResponse(response, 'Failed to mark lead as won');
  }

  @Post('leads/:id/mark-lost')
  @HttpCode(200)
  @Resource(CasbinResource.SALES_LEAD)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Mark a sales lead as lost' })
  @ApiParam({ name: 'id', description: 'Sales Lead ID' })
  @ApiResponse({ status: 200, description: 'Lead marked as lost', type: SalesLeadResponse })
  @ApiResponse({ status: 400, description: 'Lead is not in PENDING status' })
  @ApiResponse({ status: 404, description: 'Lead or loss reason not found' })
  async markLost(
    @Param('id') leadId: string,
    @Body(new ValidationPipe({ transform: true })) dto: MarkLostDto,
    @Req() req: any,
  ) {
    dto.tenantId = req.user.tenantId;
    dto.leadId = leadId;
    const response = await this.salesService.markLost(dto);
    return handleNatsResponse(response, 'Failed to mark lead as lost');
  }

  @Get('loss-reasons')
  @Resource(CasbinResource.SALES_LEAD)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get available loss reasons' })
  @ApiResponse({ status: 200, description: 'Loss reasons list' })
  async getLossReasons(@Req() req: any) {
    const response = await this.salesService.getLossReasons({
      tenantId: req.user.tenantId,
    });
    return handleNatsResponse(response, 'Failed to get loss reasons');
  }

  @Get('reports/win-loss-summary')
  @Resource(CasbinResource.SALES_DASHBOARD)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get win/loss summary report' })
  @ApiResponse({ status: 200, description: 'Win/loss summary', type: WinLossSummaryReport })
  async getWinLossSummary(
    @Query(new ValidationPipe({ transform: true })) filters: ReportFiltersDto,
    @Req() req: any,
  ) {
    filters.tenantId = req.user.tenantId;
    const response = await this.salesService.getWinLossSummary(filters);
    return handleNatsResponse(response, 'Failed to get win/loss summary');
  }

  @Get('reports/loss-analysis')
  @Resource(CasbinResource.SALES_DASHBOARD)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get loss analysis report' })
  @ApiResponse({ status: 200, description: 'Loss analysis', type: LossAnalysisReport })
  async getLossAnalysis(
    @Query(new ValidationPipe({ transform: true })) filters: ReportFiltersDto,
    @Req() req: any,
  ) {
    filters.tenantId = req.user.tenantId;
    const response = await this.salesService.getLossAnalysis(filters);
    return handleNatsResponse(response, 'Failed to get loss analysis');
  }

  @Get('reports/win-analysis')
  @Resource(CasbinResource.SALES_DASHBOARD)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get win analysis report' })
  @ApiResponse({ status: 200, description: 'Win analysis', type: WinAnalysisReport })
  async getWinAnalysis(
    @Query(new ValidationPipe({ transform: true })) filters: ReportFiltersDto,
    @Req() req: any,
  ) {
    filters.tenantId = req.user.tenantId;
    const response = await this.salesService.getWinAnalysis(filters);
    return handleNatsResponse(response, 'Failed to get win analysis');
  }

  @Get('reports/pipeline-forecast')
  @Resource(CasbinResource.SALES_DASHBOARD)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get pipeline forecast report' })
  @ApiResponse({ status: 200, description: 'Pipeline forecast', type: PipelineForecastReport })
  async getPipelineForecast(
    @Query(new ValidationPipe({ transform: true })) filters: ReportFiltersDto,
    @Req() req: any,
  ) {
    filters.tenantId = req.user.tenantId;
    const response = await this.salesService.getPipelineForecast(filters);
    return handleNatsResponse(response, 'Failed to get pipeline forecast');
  }

  @Get('reports/performance-scorecard')
  @Resource(CasbinResource.SALES_DASHBOARD)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get performance scorecard report' })
  @ApiResponse({ status: 200, description: 'Performance scorecard', type: PerformanceScorecardReport })
  async getPerformanceScorecard(
    @Query(new ValidationPipe({ transform: true })) filters: ReportFiltersDto,
    @Req() req: any,
  ) {
    filters.tenantId = req.user.tenantId;
    const response = await this.salesService.getPerformanceScorecard(filters);
    return handleNatsResponse(response, 'Failed to get performance scorecard');
  }
}
