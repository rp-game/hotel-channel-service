import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  Req,
  UseGuards,
  ValidationPipe,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiBody,
  ApiResponse,
  ApiParam,
  ApiBearerAuth,
  ApiConsumes,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { Resource } from '../casbin/decorators/resource.decorator';
import { Action } from '../casbin/decorators/action.decorator';
import { CasbinResource, CasbinAction } from '../casbin/interfaces/casbin.constants';
import { SalesService } from './sales.service';
import { S3UploadService } from './s3-upload.service';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import {
  CreateCorporateAccountDto,
  UpdateCorporateAccountDto,
  FindCorporateAccountsQueryDto,
  CorporateAccountResponseDto,
  CorporateAccountListResponseDto,
} from '@hotel/contracts/sales/rest';
import type {
  CreateCorporateAccountNatsRequest,
  UpdateCorporateAccountNatsRequest,
  FindCorporateAccountsNatsRequest,
  GetCorporateAccountNatsRequest,
  DeleteCorporateAccountNatsRequest,
} from '@hotel/contracts/sales/nats';

@ApiTags('Sales - Corporate Accounts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
@Controller('sales/corporate-accounts')
export class SalesController {
  constructor(
    private readonly salesService: SalesService,
    private readonly s3UploadService: S3UploadService,
  ) {}

  @Post()
  @Resource(CasbinResource.CORPORATE_ACCOUNT)
  @Action(CasbinAction.CREATE)
  @ApiOperation({ summary: 'Create a new corporate account' })
  @ApiBody({ type: CreateCorporateAccountDto })
  @ApiResponse({ status: 201, description: 'Corporate account created', type: CorporateAccountResponseDto })
  async create(
    @Body(new ValidationPipe({ transform: true })) dto: CreateCorporateAccountDto,
    @Req() req: any,
  ) {
    const natsRequest: CreateCorporateAccountNatsRequest = {
      ...dto,
      tenantId: req.user.tenantId,
      createdBy: req.user.sub || req.user.id,
      createdByName: req.user.name || req.user.email,
    };
    const response = await this.salesService.createCorporateAccount(natsRequest);
    return handleNatsResponse(response, 'Failed to create corporate account');
  }

  @Get()
  @Resource(CasbinResource.CORPORATE_ACCOUNT)
  @Action(CasbinAction.LIST)
  @ApiOperation({ summary: 'List corporate accounts with filters and pagination' })
  @ApiResponse({ status: 200, description: 'Paginated list of corporate accounts', type: CorporateAccountListResponseDto })
  async findAll(
    @Query(new ValidationPipe({ transform: true })) query: FindCorporateAccountsQueryDto,
    @Req() req: any,
  ) {
    const natsRequest: FindCorporateAccountsNatsRequest = {
      ...query,
      tenantId: req.user.tenantId,
      ...(req.isOwnerOnly ? { salesPersonId: req.user.sub || req.user.id } : {}),
    };
    const response = await this.salesService.findCorporateAccounts(natsRequest);
    return handleNatsResponse(response, 'Failed to find corporate accounts');
  }

  @Get(':id')
  @Resource(CasbinResource.CORPORATE_ACCOUNT)
  @Action(CasbinAction.READ)
  @ApiOperation({ summary: 'Get a corporate account by ID' })
  @ApiParam({ name: 'id', description: 'Corporate Account ID' })
  @ApiResponse({ status: 200, description: 'Corporate account details', type: CorporateAccountResponseDto })
  async findOne(
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const natsRequest: GetCorporateAccountNatsRequest = {
      tenantId: req.user.tenantId,
      corporateAccountId: id,
    };
    const response = await this.salesService.getCorporateAccount(natsRequest);
    return handleNatsResponse(response, 'Corporate account not found');
  }

  @Put(':id')
  @Resource(CasbinResource.CORPORATE_ACCOUNT)
  @Action(CasbinAction.UPDATE)
  @ApiOperation({ summary: 'Update a corporate account' })
  @ApiParam({ name: 'id', description: 'Corporate Account ID' })
  @ApiBody({ type: UpdateCorporateAccountDto })
  @ApiResponse({ status: 200, description: 'Corporate account updated', type: CorporateAccountResponseDto })
  async update(
    @Param('id') id: string,
    @Body(new ValidationPipe({ transform: true })) dto: UpdateCorporateAccountDto,
    @Req() req: any,
  ) {
    const natsRequest: UpdateCorporateAccountNatsRequest = {
      ...dto,
      tenantId: req.user.tenantId,
      corporateAccountId: id,
      updatedBy: req.user.sub || req.user.id,
    };
    const response = await this.salesService.updateCorporateAccount(natsRequest);
    return handleNatsResponse(response, 'Failed to update corporate account');
  }

  @Post(':id/contract-file')
  @Resource(CasbinResource.CORPORATE_ACCOUNT)
  @Action(CasbinAction.UPDATE)
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload contract file for a corporate account' })
  @ApiParam({ name: 'id', description: 'Corporate Account ID' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @ApiResponse({ status: 200, description: 'Contract file uploaded' })
  async uploadContractFile(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @Req() req: any,
  ) {
    if (!file) {
      throw new BadRequestException('File is required');
    }

    // Validate file type
    const allowedMimes = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'image/jpeg',
      'image/png',
    ];
    if (!allowedMimes.includes(file.mimetype)) {
      throw new BadRequestException('Only PDF, DOCX, JPG, and PNG files are allowed');
    }

    // Validate file size (10MB)
    if (file.size > 10 * 1024 * 1024) {
      throw new BadRequestException('File size must not exceed 10MB');
    }

    const tenantId = req.user.tenantId;
    const timestamp = Date.now();
    const safeFilename = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    const key = `contracts/${tenantId}/${id}/${timestamp}-${safeFilename}`;

    const contractFileUrl = await this.s3UploadService.upload(key, file.buffer, file.mimetype);

    // Update corporate account with contract file URL
    const natsRequest: UpdateCorporateAccountNatsRequest = {
      tenantId,
      corporateAccountId: id,
      contractFileUrl,
      updatedBy: req.user.sub || req.user.id,
    };
    const response = await this.salesService.updateCorporateAccount(natsRequest);
    handleNatsResponse(response, 'Failed to update contract file URL');

    return { contractFileUrl };
  }

  @Delete(':id')
  @Resource(CasbinResource.CORPORATE_ACCOUNT)
  @Action(CasbinAction.DELETE)
  @ApiOperation({ summary: 'Delete (soft) a corporate account' })
  @ApiParam({ name: 'id', description: 'Corporate Account ID' })
  async delete(
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const natsRequest: DeleteCorporateAccountNatsRequest = {
      tenantId: req.user.tenantId,
      corporateAccountId: id,
      deletedBy: req.user.sub || req.user.id,
    };
    const response = await this.salesService.deleteCorporateAccount(natsRequest);
    return handleNatsResponse(response, 'Failed to delete corporate account');
  }
}
