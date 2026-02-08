import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query,
  UseInterceptors,
  UploadedFile,
  ParseUUIDPipe,
  HttpStatus,
  HttpCode
} from '@nestjs/common';
import { handleNatsResponse } from '../common/utils/nats-response.util';
import { firstValueFrom } from 'rxjs';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiConsumes, ApiBody } from '@nestjs/swagger';
import { PlatformOnboardingService } from './platform-onboarding.service';
import {
  OnboardingApplicationDto,
  CreateOnboardingApplicationDto,
  UpdateOnboardingStatusDto,
  AssignReviewerDto,
  OnboardingDocumentDto,
  UpdateDocumentStatusDto,
  OnboardingStatsDto,
  OnboardingTimelineDto,
  DocumentType
} from './dto/onboarding-application.dto';

@ApiTags('Platform Onboarding')
@Controller('platform/onboarding')
export class PlatformOnboardingController {
  constructor(
    private readonly onboardingService: PlatformOnboardingService
  ) {}

  // Onboarding Applications Endpoints

  /**
   * @endpoint GET /platform/onboarding/tenants
   * @summary Get all onboarding applications
   *
   * @swagger_request none
   * @swagger_response Array of OnboardingApplicationDto (200)
   *
   * @function_input none
   * @function_output Promise<OnboardingApplicationDto[]>
   *
   * @nats_pattern onboarding.applications.findAll
   * @nats_request none
   * @nats_response NatsResponse<OnboardingApplicationDto[]>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Returns all tenant onboarding applications with progress percentage calculated from completion steps
   */
  @Get('tenants')
  @ApiOperation({ summary: 'Get all onboarding applications' })
  @ApiResponse({ status: 200, description: 'List of onboarding applications', type: [OnboardingApplicationDto] })
  async findAllApplications(): Promise<OnboardingApplicationDto[]> {
    const response = await firstValueFrom(this.onboardingService.findAllApplications());
    const data = handleNatsResponse(response, 'Failed to get onboarding applications', HttpStatus.INTERNAL_SERVER_ERROR);
    return (data || []).map(app => ({
      ...app,
      progressPercentage: this.onboardingService.calculateProgress(app)
    }));
  }

  /**
   * @endpoint GET /platform/onboarding/tenants/:id
   * @summary Get onboarding application by ID
   *
   * @swagger_request Path param: id (UUID)
   * @swagger_response OnboardingApplicationDto (200, 404)
   *
   * @function_input id: string (from @Param, ParseUUIDPipe)
   * @function_output Promise<OnboardingApplicationDto>
   *
   * @nats_pattern onboarding.applications.findById
   * @nats_request { id }
   * @nats_response NatsResponse<OnboardingApplicationDto>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Returns onboarding application details with calculated progress percentage; 404 if not found
   */
  @Get('tenants/:id')
  @ApiOperation({ summary: 'Get onboarding application by ID' })
  @ApiParam({ name: 'id', description: 'Application ID' })
  @ApiResponse({ status: 200, description: 'Onboarding application found', type: OnboardingApplicationDto })
  @ApiResponse({ status: 404, description: 'Application not found' })
  async findApplicationById(@Param('id', ParseUUIDPipe) id: string): Promise<OnboardingApplicationDto> {
    const response = await firstValueFrom(this.onboardingService.findApplicationById(id));
    const app = handleNatsResponse(response, 'Application not found', HttpStatus.NOT_FOUND);
    return {
      ...app,
      progressPercentage: this.onboardingService.calculateProgress(app)
    };
  }

  /**
   * @endpoint POST /platform/onboarding/tenants
   * @summary Create new onboarding application
   *
   * @swagger_request CreateOnboardingApplicationDto
   * @swagger_response OnboardingApplicationDto (201, 400)
   *
   * @function_input createDto: CreateOnboardingApplicationDto (from @Body)
   * @function_output Promise<OnboardingApplicationDto>
   *
   * @nats_pattern onboarding.applications.create
   * @nats_request CreateOnboardingApplicationDto
   * @nats_response NatsResponse<OnboardingApplicationDto>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Creates new tenant onboarding application; includes company info, contact details, business license
   */
  @Post('tenants')
  @ApiOperation({ summary: 'Create new onboarding application' })
  @ApiResponse({ status: 201, description: 'Application created successfully', type: OnboardingApplicationDto })
  @ApiResponse({ status: 400, description: 'Bad request' })
  async createApplication(@Body() createDto: CreateOnboardingApplicationDto): Promise<OnboardingApplicationDto> {
    const response = await firstValueFrom(this.onboardingService.createApplication(createDto));
    return handleNatsResponse(response, 'Failed to create application', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint POST /platform/onboarding/tenants/:id/approve
   * @summary Approve onboarding application
   *
   * @swagger_request Path param: id (UUID)
   * @swagger_response OnboardingApplicationDto (200, 404)
   *
   * @function_input id: string (from @Param, ParseUUIDPipe)
   * @function_output Promise<OnboardingApplicationDto>
   *
   * @nats_pattern onboarding.applications.approve
   * @nats_request { id }
   * @nats_response NatsResponse<OnboardingApplicationDto>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Approves tenant onboarding application; triggers tenant creation and provisioning workflow
   */
  @Post('tenants/:id/approve')
  @ApiOperation({ summary: 'Approve onboarding application' })
  @ApiParam({ name: 'id', description: 'Application ID' })
  @ApiResponse({ status: 200, description: 'Application approved successfully', type: OnboardingApplicationDto })
  @ApiResponse({ status: 404, description: 'Application not found' })
  @HttpCode(HttpStatus.OK)
  async approveApplication(@Param('id', ParseUUIDPipe) id: string): Promise<OnboardingApplicationDto> {
    const response = await firstValueFrom(this.onboardingService.approveApplication(id));
    return handleNatsResponse(response, 'Failed to approve application', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint POST /platform/onboarding/tenants/:id/reject
   * @summary Reject onboarding application
   *
   * @swagger_request Path param: id (UUID); Body: { reason: string }
   * @swagger_response OnboardingApplicationDto (200, 404)
   *
   * @function_input id: string (from @Param, ParseUUIDPipe), reason: string (from @Body)
   * @function_output Promise<OnboardingApplicationDto>
   *
   * @nats_pattern onboarding.applications.reject
   * @nats_request { id, reason }
   * @nats_response NatsResponse<OnboardingApplicationDto>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Rejects tenant onboarding application with required rejection reason; notifies applicant
   */
  @Post('tenants/:id/reject')
  @ApiOperation({ summary: 'Reject onboarding application' })
  @ApiParam({ name: 'id', description: 'Application ID' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        reason: { type: 'string', description: 'Reason for rejection' }
      },
      required: ['reason']
    }
  })
  @ApiResponse({ status: 200, description: 'Application rejected successfully', type: OnboardingApplicationDto })
  @ApiResponse({ status: 404, description: 'Application not found' })
  @HttpCode(HttpStatus.OK)
  async rejectApplication(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('reason') reason: string
  ): Promise<OnboardingApplicationDto> {
    const response = await firstValueFrom(this.onboardingService.rejectApplication(id, reason));
    return handleNatsResponse(response, 'Failed to reject application', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint PUT /platform/onboarding/tenants/:id/assign-reviewer
   * @summary Assign reviewer to onboarding application
   *
   * @swagger_request Path param: id (UUID); Body: AssignReviewerDto
   * @swagger_response OnboardingApplicationDto (200, 404)
   *
   * @function_input id: string (from @Param, ParseUUIDPipe), assignDto: AssignReviewerDto (from @Body)
   * @function_output Promise<OnboardingApplicationDto>
   *
   * @nats_pattern onboarding.applications.assignReviewer
   * @nats_request { id, reviewerId }
   * @nats_response NatsResponse<OnboardingApplicationDto>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Assigns platform admin as reviewer for onboarding application; tracks review assignment in timeline
   */
  @Put('tenants/:id/assign-reviewer')
  @ApiOperation({ summary: 'Assign reviewer to onboarding application' })
  @ApiParam({ name: 'id', description: 'Application ID' })
  @ApiResponse({ status: 200, description: 'Reviewer assigned successfully', type: OnboardingApplicationDto })
  @ApiResponse({ status: 404, description: 'Application not found' })
  async assignReviewer(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() assignDto: AssignReviewerDto
  ): Promise<OnboardingApplicationDto> {
    const response = await firstValueFrom(this.onboardingService.assignReviewer(id, assignDto));
    return handleNatsResponse(response, 'Failed to assign reviewer', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint PUT /platform/onboarding/tenants/:id/status
   * @summary Update application status
   *
   * @swagger_request Path param: id (UUID); Body: UpdateOnboardingStatusDto
   * @swagger_response OnboardingApplicationDto (200, 404)
   *
   * @function_input id: string (from @Param, ParseUUIDPipe), updateDto: UpdateOnboardingStatusDto (from @Body)
   * @function_output Promise<OnboardingApplicationDto>
   *
   * @nats_pattern onboarding.applications.updateStatus
   * @nats_request { id, status, notes? }
   * @nats_response NatsResponse<OnboardingApplicationDto>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Updates onboarding application status (PENDING/REVIEWING/APPROVED/REJECTED); adds timeline entry
   */
  @Put('tenants/:id/status')
  @ApiOperation({ summary: 'Update application status' })
  @ApiParam({ name: 'id', description: 'Application ID' })
  @ApiResponse({ status: 200, description: 'Status updated successfully', type: OnboardingApplicationDto })
  @ApiResponse({ status: 404, description: 'Application not found' })
  async updateApplicationStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateDto: UpdateOnboardingStatusDto
  ): Promise<OnboardingApplicationDto> {
    const response = await firstValueFrom(this.onboardingService.updateApplicationStatus(id, updateDto));
    return handleNatsResponse(response, 'Failed to update application status', HttpStatus.BAD_REQUEST);
  }

  // Document Management Endpoints

  /**
   * @endpoint GET /platform/onboarding/tenants/:id/documents
   * @summary Get documents for onboarding application
   *
   * @swagger_request Path param: id (UUID, application ID)
   * @swagger_response Array of OnboardingDocumentDto (200)
   *
   * @function_input applicationId: string (from @Param, ParseUUIDPipe)
   * @function_output Promise<OnboardingDocumentDto[]>
   *
   * @nats_pattern onboarding.documents.findByApplication
   * @nats_request { applicationId }
   * @nats_response NatsResponse<OnboardingDocumentDto[]>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Returns all documents for onboarding application; includes business license, tax ID, proof of address
   */
  @Get('tenants/:id/documents')
  @ApiOperation({ summary: 'Get documents for onboarding application' })
  @ApiParam({ name: 'id', description: 'Application ID' })
  @ApiResponse({ status: 200, description: 'List of documents', type: [OnboardingDocumentDto] })
  async findDocumentsByApplication(@Param('id', ParseUUIDPipe) applicationId: string): Promise<OnboardingDocumentDto[]> {
    const response = await firstValueFrom(this.onboardingService.findDocumentsByApplication(applicationId));
    return handleNatsResponse(response, 'Failed to get documents', HttpStatus.INTERNAL_SERVER_ERROR) || [];
  }

  /**
   * @endpoint POST /platform/onboarding/documents/upload
   * @summary Upload document for onboarding application
   *
   * @swagger_request Multipart form: applicationId (UUID), documentType (enum), file (binary)
   * @swagger_response OnboardingDocumentDto (201)
   *
   * @function_input applicationId: string (from @Body), documentType: string (from @Body), file: any (from @UploadedFile)
   * @function_output Promise<OnboardingDocumentDto>
   *
   * @nats_pattern onboarding.documents.upload
   * @nats_request { applicationId, documentType, file buffer/metadata }
   * @nats_response NatsResponse<OnboardingDocumentDto>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Uploads document for onboarding; uses FileInterceptor; stores in cloud storage; creates document record
   */
  @Post('documents/upload')
  @ApiOperation({ summary: 'Upload document for onboarding application' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        applicationId: { type: 'string', format: 'uuid' },
        documentType: { type: 'string', enum: Object.values(DocumentType) },
        file: { type: 'string', format: 'binary' }
      },
      required: ['applicationId', 'documentType', 'file']
    }
  })
  @ApiResponse({ status: 201, description: 'Document uploaded successfully', type: OnboardingDocumentDto })
  @UseInterceptors(FileInterceptor('file'))
  async uploadDocument(
    @Body('applicationId') applicationId: string,
    @Body('documentType') documentType: string,
    @UploadedFile() file: any
  ): Promise<OnboardingDocumentDto> {
    const response = await firstValueFrom(this.onboardingService.uploadDocument(applicationId, documentType, file));
    return handleNatsResponse(response, 'Failed to upload document', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint POST /platform/onboarding/documents/:id/verify
   * @summary Verify uploaded document
   *
   * @swagger_request Path param: id (UUID, document ID)
   * @swagger_response OnboardingDocumentDto (200, 404)
   *
   * @function_input documentId: string (from @Param, ParseUUIDPipe)
   * @function_output Promise<OnboardingDocumentDto>
   *
   * @nats_pattern onboarding.documents.verify
   * @nats_request { documentId }
   * @nats_response NatsResponse<OnboardingDocumentDto>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Verifies uploaded document; updates status to VERIFIED; advances application progress
   */
  @Post('documents/:id/verify')
  @ApiOperation({ summary: 'Verify uploaded document' })
  @ApiParam({ name: 'id', description: 'Document ID' })
  @ApiResponse({ status: 200, description: 'Document verified successfully', type: OnboardingDocumentDto })
  @ApiResponse({ status: 404, description: 'Document not found' })
  @HttpCode(HttpStatus.OK)
  async verifyDocument(@Param('id', ParseUUIDPipe) documentId: string): Promise<OnboardingDocumentDto> {
    const response = await firstValueFrom(this.onboardingService.verifyDocument(documentId));
    return handleNatsResponse(response, 'Failed to verify document', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint POST /platform/onboarding/documents/:id/reject
   * @summary Reject uploaded document
   *
   * @swagger_request Path param: id (UUID, document ID); Body: { reason: string }
   * @swagger_response OnboardingDocumentDto (200, 404)
   *
   * @function_input documentId: string (from @Param, ParseUUIDPipe), reason: string (from @Body)
   * @function_output Promise<OnboardingDocumentDto>
   *
   * @nats_pattern onboarding.documents.reject
   * @nats_request { documentId, reason }
   * @nats_response NatsResponse<OnboardingDocumentDto>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Rejects uploaded document with reason; requires re-upload; notifies applicant of rejection reason
   */
  @Post('documents/:id/reject')
  @ApiOperation({ summary: 'Reject uploaded document' })
  @ApiParam({ name: 'id', description: 'Document ID' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        reason: { type: 'string', description: 'Reason for rejection' }
      },
      required: ['reason']
    }
  })
  @ApiResponse({ status: 200, description: 'Document rejected successfully', type: OnboardingDocumentDto })
  @ApiResponse({ status: 404, description: 'Document not found' })
  @HttpCode(HttpStatus.OK)
  async rejectDocument(
    @Param('id', ParseUUIDPipe) documentId: string,
    @Body('reason') reason: string
  ): Promise<OnboardingDocumentDto> {
    const response = await firstValueFrom(this.onboardingService.rejectDocument(documentId, reason));
    return handleNatsResponse(response, 'Failed to reject document', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint PUT /platform/onboarding/documents/:id/status
   * @summary Update document status
   *
   * @swagger_request Path param: id (UUID, document ID); Body: UpdateDocumentStatusDto
   * @swagger_response OnboardingDocumentDto (200, 404)
   *
   * @function_input documentId: string (from @Param, ParseUUIDPipe), updateDto: UpdateDocumentStatusDto (from @Body)
   * @function_output Promise<OnboardingDocumentDto>
   *
   * @nats_pattern onboarding.documents.updateStatus
   * @nats_request { documentId, status, notes? }
   * @nats_response NatsResponse<OnboardingDocumentDto>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Updates document status (PENDING/VERIFIED/REJECTED); affects application progress calculation
   */
  @Put('documents/:id/status')
  @ApiOperation({ summary: 'Update document status' })
  @ApiParam({ name: 'id', description: 'Document ID' })
  @ApiResponse({ status: 200, description: 'Document status updated successfully', type: OnboardingDocumentDto })
  @ApiResponse({ status: 404, description: 'Document not found' })
  async updateDocumentStatus(
    @Param('id', ParseUUIDPipe) documentId: string,
    @Body() updateDto: UpdateDocumentStatusDto
  ): Promise<OnboardingDocumentDto> {
    const response = await firstValueFrom(this.onboardingService.updateDocumentStatus(documentId, updateDto));
    return handleNatsResponse(response, 'Failed to update document status', HttpStatus.BAD_REQUEST);
  }

  /**
   * @endpoint DELETE /platform/onboarding/documents/:id
   * @summary Delete document
   *
   * @swagger_request Path param: id (UUID, document ID)
   * @swagger_response No content (204, 404)
   *
   * @function_input documentId: string (from @Param, ParseUUIDPipe)
   * @function_output Promise<any>
   *
   * @nats_pattern onboarding.documents.delete
   * @nats_request { documentId }
   * @nats_response NatsResponse<void>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Deletes document from storage and database; returns 204 on success; 404 if not found
   */
  @Delete('documents/:id')
  @ApiOperation({ summary: 'Delete document' })
  @ApiParam({ name: 'id', description: 'Document ID' })
  @ApiResponse({ status: 204, description: 'Document deleted successfully' })
  @ApiResponse({ status: 404, description: 'Document not found' })
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteDocument(@Param('id', ParseUUIDPipe) documentId: string): Promise<any> {
    const response = await firstValueFrom(this.onboardingService.deleteDocument(documentId));
    return handleNatsResponse(response, 'Failed to delete document', HttpStatus.BAD_REQUEST);
  }

  // Statistics and Timeline Endpoints

  /**
   * @endpoint GET /platform/onboarding/stats
   * @summary Get onboarding statistics
   *
   * @swagger_request none
   * @swagger_response OnboardingStatsDto (200)
   *
   * @function_input none
   * @function_output Promise<OnboardingStatsDto>
   *
   * @nats_pattern onboarding.stats
   * @nats_request none
   * @nats_response NatsResponse<OnboardingStatsDto>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Returns onboarding statistics: total/pending/approved/rejected counts, average processing time, completion rates
   */
  @Get('stats')
  @ApiOperation({ summary: 'Get onboarding statistics' })
  @ApiResponse({ status: 200, description: 'Onboarding statistics', type: OnboardingStatsDto })
  async getOnboardingStats(): Promise<OnboardingStatsDto> {
    const response = await firstValueFrom(this.onboardingService.getOnboardingStats());
    return handleNatsResponse(response, 'Failed to get onboarding stats', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  /**
   * @endpoint GET /platform/onboarding/timeline/:tenantId
   * @summary Get onboarding timeline for application
   *
   * @swagger_request Path param: tenantId (UUID, application ID)
   * @swagger_response Array of OnboardingTimelineDto (200)
   *
   * @function_input applicationId: string (from @Param 'tenantId', ParseUUIDPipe)
   * @function_output Promise<OnboardingTimelineDto[]>
   *
   * @nats_pattern onboarding.timeline
   * @nats_request { applicationId }
   * @nats_response NatsResponse<OnboardingTimelineDto[]>
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Returns chronological timeline of application events: creation, reviews, status changes, approvals/rejections
   */
  @Get('timeline/:tenantId')
  @ApiOperation({ summary: 'Get onboarding timeline for application' })
  @ApiParam({ name: 'tenantId', description: 'Application ID' })
  @ApiResponse({ status: 200, description: 'Application timeline', type: [OnboardingTimelineDto] })
  async getApplicationTimeline(@Param('tenantId', ParseUUIDPipe) applicationId: string): Promise<OnboardingTimelineDto[]> {
    const response = await firstValueFrom(this.onboardingService.getApplicationTimeline(applicationId));
    return handleNatsResponse(response, 'Failed to get application timeline', HttpStatus.INTERNAL_SERVER_ERROR) || [];
  }
}