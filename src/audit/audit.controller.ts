import {
  Controller,
  Get,
  Query,
  UseGuards,
  Req,
  Param,
  HttpStatus,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam } from '@nestjs/swagger';
import { AuditService } from './audit.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource } from '../casbin/interfaces/casbin.constants';
import { CasbinAction } from '../casbin/interfaces/casbin.constants';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { firstValueFrom } from 'rxjs';
import {
  FindAuditLogsQueryDto,
  AuditLogListResponseDto,
} from '@hotel/contracts/audit';

@ApiTags('audit-logs')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('audit-logs')
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  /**
   * @endpoint GET /audit-logs
   * @summary List audit logs with filters
   *
   * @swagger_request FindAuditLogsQueryDto (query params)
   * @swagger_response AuditLogListResponseDto (200)
   *
   * @nats_pattern audit.activity.find_all
   * @nats_request { tenantId, hotelId, ...query }
   * @nats_response NatsResponse<AuditLogListResponseDto>
   */
  @Get()
  @ApiOperation({ summary: 'List audit logs with filters' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Audit logs retrieved successfully',
    type: AuditLogListResponseDto,
  })
  @Resource(CasbinResource.AUDIT_LOG)
  @Action(CasbinAction.LIST)
  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  async findAll(
    @Query() query: FindAuditLogsQueryDto,
    @Req() req: any,
  ): Promise<AuditLogListResponseDto> {
    const tenantId = req.user?.tenantId;
    const hotelId = req.user?.hotelId;

    const response = await firstValueFrom(
      this.auditService.findAll({ ...query, tenantId, hotelId }),
    );
    return handleNatsResponse(response, 'Failed to retrieve audit logs');
  }

  /**
   * @endpoint GET /audit-logs/users/:userId
   * @summary Get audit logs for a specific user
   *
   * @swagger_request FindAuditLogsQueryDto (query params) + userId (path param)
   * @swagger_response AuditLogListResponseDto (200)
   *
   * @nats_pattern audit.activity.find_by_user
   * @nats_request { tenantId, hotelId, userId, ...query }
   * @nats_response NatsResponse<AuditLogListResponseDto>
   */
  @Get('users/:userId')
  @ApiOperation({ summary: 'Get audit logs for a specific user' })
  @ApiParam({ name: 'userId', description: 'User ID to filter audit logs' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'User audit logs retrieved successfully',
    type: AuditLogListResponseDto,
  })
  @Resource(CasbinResource.AUDIT_LOG)
  @Action(CasbinAction.READ)
  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  async findByUser(
    @Param('userId') userId: string,
    @Query() query: FindAuditLogsQueryDto,
    @Req() req: any,
  ): Promise<AuditLogListResponseDto> {
    const tenantId = req.user?.tenantId;
    const hotelId = req.user?.hotelId;

    const response = await firstValueFrom(
      this.auditService.findByUser({ ...query, userId, tenantId, hotelId }),
    );
    return handleNatsResponse(response, 'Failed to retrieve user audit logs');
  }
}
