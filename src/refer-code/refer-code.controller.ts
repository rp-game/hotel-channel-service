import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  Req,
  UseGuards,
  ValidationPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBody,
  ApiResponse,
  ApiParam,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource, CasbinAction } from '../casbin/interfaces/casbin.constants';
import { ReferCodeService } from './refer-code.service';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import {
  LookupReferCodeRequest,
  LookupReferCodeResponse,
  CreateReferCodeRequest,
  FindReferCodesRequest,
  ReferCodeResponse,
  ReferCodeListResponse,
  DeleteReferCodeResponse,
} from '@hotel/contracts/booking/nats';

@ApiTags('Refer Codes')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Resource(CasbinResource.BOOKING)
@Action(CasbinAction.READ)
@Controller('refer-codes')
export class ReferCodeController {
  constructor(private readonly referCodeService: ReferCodeService) {}

  @Get('lookup')
  @ApiOperation({ summary: 'Lookup a refer code — returns entity type + ID + name' })
  @ApiResponse({ status: 200, description: 'Code resolved', type: LookupReferCodeResponse })
  async lookup(
    @Query('code') code: string,
    @Req() req: any,
  ) {
    const natsRequest: LookupReferCodeRequest = {
      tenantId: req.user.tenantId,
      code,
    };
    const response = await this.referCodeService.lookup(natsRequest);
    return handleNatsResponse(response, 'Code not found');
  }

  @Get()
  @ApiOperation({ summary: 'List all refer codes with filters' })
  @ApiResponse({ status: 200, description: 'Paginated list of refer codes', type: ReferCodeListResponse })
  async findAll(
    @Query(new ValidationPipe({ transform: true })) query: FindReferCodesRequest,
    @Req() req: any,
  ) {
    const natsRequest: FindReferCodesRequest = {
      ...query,
      tenantId: req.user.tenantId,
    };
    const response = await this.referCodeService.findAll(natsRequest);
    return handleNatsResponse(response, 'Failed to list refer codes');
  }

  @Post()
  @Action(CasbinAction.CREATE)
  @ApiOperation({ summary: 'Create a custom refer code' })
  @ApiBody({ type: CreateReferCodeRequest })
  @ApiResponse({ status: 201, description: 'Refer code created', type: ReferCodeResponse })
  async create(
    @Body(new ValidationPipe({ transform: true })) dto: CreateReferCodeRequest,
    @Req() req: any,
  ) {
    const natsRequest: CreateReferCodeRequest = {
      ...dto,
      tenantId: req.user.tenantId,
    };
    const response = await this.referCodeService.create(natsRequest);
    return handleNatsResponse(response, 'Failed to create refer code');
  }

  @Delete(':id')
  @Action(CasbinAction.DELETE)
  @ApiOperation({ summary: 'Delete a custom refer code (auto-generated codes cannot be deleted)' })
  @ApiParam({ name: 'id', description: 'Refer Code ID' })
  @ApiResponse({ status: 200, description: 'Refer code deleted', type: DeleteReferCodeResponse })
  async delete(
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const natsRequest = {
      tenantId: req.user.tenantId,
      id,
    };
    const response = await this.referCodeService.delete(natsRequest);
    return handleNatsResponse(response, 'Failed to delete refer code');
  }
}
