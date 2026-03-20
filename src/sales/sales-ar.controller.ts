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
  BadRequestException,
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
import {
  CreateARTransactionDto,
  FindARTransactionsQueryDto,
  GenerateStatementQueryDto,
  ARTransactionResponseDto,
  ARTransactionListResponseDto,
  ARSummaryResponseDto,
} from '@hotel/contracts/sales/rest';
import { ARTransactionType } from '@hotel/contracts/sales/enums';
import type {
  CreateARTransactionNatsRequest,
  FindARTransactionsNatsRequest,
  GetARSummaryNatsRequest,
  GenerateARStatementNatsRequest,
} from '@hotel/contracts/sales/nats';

@ApiTags('Sales - Corporate AR')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('sales/corporate-accounts/:corporateAccountId/ar')
export class SalesARController {
  constructor(private readonly salesService: SalesService) {}

  @Post()
  @Resource(CasbinResource.CORPORATE_AR)
  @Action(CasbinAction.CREATE)
  @ApiOperation({ summary: 'Create AR transaction (PAYMENT/ADJUSTMENT/WRITE_OFF only)' })
  @ApiParam({ name: 'corporateAccountId', description: 'Corporate Account ID' })
  @ApiResponse({ status: 201, type: ARTransactionResponseDto })
  async createTransaction(
    @Param('corporateAccountId') corporateAccountId: string,
    @Body(new ValidationPipe({ transform: true })) dto: CreateARTransactionDto,
    @Req() req: any,
  ) {
    // Reject CHARGE type — auto-generated only
    if (dto.transactionType === ARTransactionType.CHARGE) {
      throw new BadRequestException(
        'CHARGE transactions are auto-generated on checkout. Use PAYMENT, ADJUSTMENT, or WRITE_OFF.',
      );
    }

    const natsRequest: CreateARTransactionNatsRequest = {
      ...dto,
      corporateAccountId,
      tenantId: req.user.tenantId,
      createdBy: req.user.sub || req.user.id,
      createdByName: req.user.name || req.user.email,
    };
    const response = await this.salesService.createARTransaction(natsRequest);
    return handleNatsResponse(response, 'Failed to create AR transaction');
  }

  @Get('transactions')
  @Resource(CasbinResource.CORPORATE_AR)
  @Action(CasbinAction.LIST)
  @ApiOperation({ summary: 'List AR transactions with filters' })
  @ApiParam({ name: 'corporateAccountId', description: 'Corporate Account ID' })
  @ApiResponse({ status: 200, type: ARTransactionListResponseDto })
  async findTransactions(
    @Param('corporateAccountId') corporateAccountId: string,
    @Query(new ValidationPipe({ transform: true })) query: FindARTransactionsQueryDto,
    @Req() req: any,
  ) {
    const natsRequest: FindARTransactionsNatsRequest = {
      ...query,
      corporateAccountId,
      tenantId: req.user.tenantId,
    };
    const response = await this.salesService.findARTransactions(natsRequest);
    return handleNatsResponse(response, 'Failed to find AR transactions');
  }

  @Get('summary')
  @Resource(CasbinResource.CORPORATE_AR)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get AR summary with FIFO aging breakdown' })
  @ApiParam({ name: 'corporateAccountId', description: 'Corporate Account ID' })
  @ApiResponse({ status: 200, type: ARSummaryResponseDto })
  async getSummary(
    @Param('corporateAccountId') corporateAccountId: string,
    @Req() req: any,
  ) {
    const natsRequest: GetARSummaryNatsRequest = {
      corporateAccountId,
      tenantId: req.user.tenantId,
    };
    const response = await this.salesService.getARSummary(natsRequest);
    return handleNatsResponse(response, 'Failed to get AR summary');
  }

  @Get('statement')
  @Resource(CasbinResource.CORPORATE_AR)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Generate Statement of Account (HTML)' })
  @ApiParam({ name: 'corporateAccountId', description: 'Corporate Account ID' })
  @ApiResponse({ status: 200, description: 'HTML statement with opening/closing balances' })
  async generateStatement(
    @Param('corporateAccountId') corporateAccountId: string,
    @Query(new ValidationPipe({ transform: true })) query: GenerateStatementQueryDto,
    @Req() req: any,
  ) {
    const natsRequest: GenerateARStatementNatsRequest = {
      corporateAccountId,
      tenantId: req.user.tenantId,
      dateFrom: query.dateFrom,
      dateTo: query.dateTo,
    };
    const response = await this.salesService.generateARStatement(natsRequest);
    return handleNatsResponse(response, 'Failed to generate AR statement');
  }
}
