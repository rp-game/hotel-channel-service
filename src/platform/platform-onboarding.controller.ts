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

  @Post('tenants')
  @ApiOperation({ summary: 'Create new onboarding application' })
  @ApiResponse({ status: 201, description: 'Application created successfully', type: OnboardingApplicationDto })
  @ApiResponse({ status: 400, description: 'Bad request' })
  async createApplication(@Body() createDto: CreateOnboardingApplicationDto): Promise<OnboardingApplicationDto> {
    const response = await firstValueFrom(this.onboardingService.createApplication(createDto));
    return handleNatsResponse(response, 'Failed to create application', HttpStatus.BAD_REQUEST);
  }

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

  @Get('tenants/:id/documents')
  @ApiOperation({ summary: 'Get documents for onboarding application' })
  @ApiParam({ name: 'id', description: 'Application ID' })
  @ApiResponse({ status: 200, description: 'List of documents', type: [OnboardingDocumentDto] })
  async findDocumentsByApplication(@Param('id', ParseUUIDPipe) applicationId: string): Promise<OnboardingDocumentDto[]> {
    const response = await firstValueFrom(this.onboardingService.findDocumentsByApplication(applicationId));
    return handleNatsResponse(response, 'Failed to get documents', HttpStatus.INTERNAL_SERVER_ERROR) || [];
  }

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

  @Get('stats')
  @ApiOperation({ summary: 'Get onboarding statistics' })
  @ApiResponse({ status: 200, description: 'Onboarding statistics', type: OnboardingStatsDto })
  async getOnboardingStats(): Promise<OnboardingStatsDto> {
    const response = await firstValueFrom(this.onboardingService.getOnboardingStats());
    return handleNatsResponse(response, 'Failed to get onboarding stats', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('timeline/:tenantId')
  @ApiOperation({ summary: 'Get onboarding timeline for application' })
  @ApiParam({ name: 'tenantId', description: 'Application ID' })
  @ApiResponse({ status: 200, description: 'Application timeline', type: [OnboardingTimelineDto] })
  async getApplicationTimeline(@Param('tenantId', ParseUUIDPipe) applicationId: string): Promise<OnboardingTimelineDto[]> {
    const response = await firstValueFrom(this.onboardingService.getApplicationTimeline(applicationId));
    return handleNatsResponse(response, 'Failed to get application timeline', HttpStatus.INTERNAL_SERVER_ERROR) || [];
  }
}