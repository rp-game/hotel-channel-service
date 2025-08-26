import { 
  Controller, 
  Get, 
  Query, 
  UseGuards, 
  Req 
} from '@nestjs/common';
import { 
  ApiTags, 
  ApiOperation, 
  ApiResponse, 
  ApiQuery, 
  ApiBearerAuth 
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource, CasbinAction } from '../casbin/interfaces/casbin.constants';
import { PaymentService } from '../payment/payment.service';
import {
  GetPaymentGatewaysQueryDto,
  GetHotelPaymentGatewaysQueryDto,
  GetChainPaymentGatewaysQueryDto
} from './dto/gateways-query.dto';

@ApiTags('Payment Gateways')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('gateways')
export class GatewaysController {
  constructor(private readonly paymentService: PaymentService) {}

  private getTenantAndHotelId(req: any, queryOrBody: any): { tenantId: string, hotelId: string } {
    const tenantId = queryOrBody.tenantId || req.user?.tenantId;
    const hotelId = queryOrBody.hotelId || req.user?.hotelId;
    return { tenantId, hotelId };
  }

  @Get()
  @ApiOperation({ summary: 'Get payment gateways' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 200, description: 'List of payment gateways' })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.READ)
  getPaymentGateways(@Query() query: GetPaymentGatewaysQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.paymentService.getPaymentGateways({ tenantId, hotelId });
  }

  @Get('hotel')
  @ApiOperation({ summary: 'Get hotel-level payment gateways' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'hotelId', required: false, description: 'Hotel ID (defaults to user context)' })
  @ApiResponse({ status: 200, description: 'List of hotel-level payment gateways' })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.READ)
  getHotelPaymentGateways(@Query() query: GetHotelPaymentGatewaysQueryDto, @Req() req: any) {
    const { tenantId, hotelId } = this.getTenantAndHotelId(req, query);
    return this.paymentService.getHotelPaymentGateways({ tenantId, hotelId });
  }

  @Get('chain')
  @ApiOperation({ summary: 'Get chain-level payment gateways' })
  @ApiQuery({ name: 'tenantId', required: false, description: 'Tenant ID (defaults to user context)' })
  @ApiQuery({ name: 'chainId', required: false, description: 'Chain ID (defaults to user context)' })
  @ApiResponse({ status: 200, description: 'List of chain-level payment gateways' })
  @Resource(CasbinResource.PAYMENT)
  @Action(CasbinAction.READ)
  getChainPaymentGateways(@Query() query: GetChainPaymentGatewaysQueryDto, @Req() req: any) {
    const { tenantId } = this.getTenantAndHotelId(req, query);
    const chainId = query.chainId || req.user?.chainId;
    return this.paymentService.getChainPaymentGateways({ tenantId, chainId });
  }
}