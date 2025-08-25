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
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiConsumes, ApiBody } from '@nestjs/swagger';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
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
  findAllApplications(): Observable<OnboardingApplicationDto[]> {
    return this.onboardingService.findAllApplications().pipe(
      map(response => (response?.data || []).map(app => ({
        ...app,
        progressPercentage: this.onboardingService.calculateProgress(app)
      })))
    );
  }

  @Get('tenants/:id')
  @ApiOperation({ summary: 'Get onboarding application by ID' })
  @ApiParam({ name: 'id', description: 'Application ID' })
  @ApiResponse({ status: 200, description: 'Onboarding application found', type: OnboardingApplicationDto })
  @ApiResponse({ status: 404, description: 'Application not found' })
  findApplicationById(@Param('id', ParseUUIDPipe) id: string): Observable<OnboardingApplicationDto> {
    return this.onboardingService.findApplicationById(id).pipe(
      map(response => {
        const app = response?.data;
        if (!app) throw new Error('Application not found');
        return {
          ...app,
          progressPercentage: this.onboardingService.calculateProgress(app)
        };
      })
    );
  }

  @Post('tenants')
  @ApiOperation({ summary: 'Create new onboarding application' })
  @ApiResponse({ status: 201, description: 'Application created successfully', type: OnboardingApplicationDto })
  @ApiResponse({ status: 400, description: 'Bad request' })
  createApplication(@Body() createDto: CreateOnboardingApplicationDto): Observable<OnboardingApplicationDto> {
    return this.onboardingService.createApplication(createDto).pipe(
      map(response => {
        if (!response?.data) throw new Error('Failed to create application');
        return response.data;
      })
    );
  }

  @Post('tenants/:id/approve')
  @ApiOperation({ summary: 'Approve onboarding application' })
  @ApiParam({ name: 'id', description: 'Application ID' })
  @ApiResponse({ status: 200, description: 'Application approved successfully', type: OnboardingApplicationDto })
  @ApiResponse({ status: 404, description: 'Application not found' })
  @HttpCode(HttpStatus.OK)
  approveApplication(@Param('id', ParseUUIDPipe) id: string): Observable<OnboardingApplicationDto> {
    return this.onboardingService.approveApplication(id).pipe(
      map(response => {
        if (!response?.data) throw new Error('Failed to approve application');
        return response.data;
      })
    );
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
  rejectApplication(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('reason') reason: string
  ): Observable<OnboardingApplicationDto> {
    return this.onboardingService.rejectApplication(id, reason).pipe(
      map(response => {
        if (!response?.data) throw new Error('Failed to reject application');
        return response.data;
      })
    );
  }

  @Put('tenants/:id/assign-reviewer')
  @ApiOperation({ summary: 'Assign reviewer to onboarding application' })
  @ApiParam({ name: 'id', description: 'Application ID' })
  @ApiResponse({ status: 200, description: 'Reviewer assigned successfully', type: OnboardingApplicationDto })
  @ApiResponse({ status: 404, description: 'Application not found' })
  assignReviewer(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() assignDto: AssignReviewerDto
  ): Observable<OnboardingApplicationDto> {
    return this.onboardingService.assignReviewer(id, assignDto).pipe(
      map(response => {
        if (!response?.data) throw new Error('Failed to assign reviewer');
        return response.data;
      })
    );
  }

  @Put('tenants/:id/status')
  @ApiOperation({ summary: 'Update application status' })
  @ApiParam({ name: 'id', description: 'Application ID' })
  @ApiResponse({ status: 200, description: 'Status updated successfully', type: OnboardingApplicationDto })
  @ApiResponse({ status: 404, description: 'Application not found' })
  updateApplicationStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateDto: UpdateOnboardingStatusDto
  ): Observable<OnboardingApplicationDto> {
    return this.onboardingService.updateApplicationStatus(id, updateDto).pipe(
      map(response => {
        if (!response?.data) throw new Error('Failed to update application status');
        return response.data;
      })
    );
  }

  // Document Management Endpoints

  @Get('tenants/:id/documents')
  @ApiOperation({ summary: 'Get documents for onboarding application' })
  @ApiParam({ name: 'id', description: 'Application ID' })
  @ApiResponse({ status: 200, description: 'List of documents', type: [OnboardingDocumentDto] })
  findDocumentsByApplication(@Param('id', ParseUUIDPipe) applicationId: string): Observable<OnboardingDocumentDto[]> {
    return this.onboardingService.findDocumentsByApplication(applicationId).pipe(
      map(response => response?.data || [])
    );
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
  uploadDocument(
    @Body('applicationId') applicationId: string,
    @Body('documentType') documentType: string,
    @UploadedFile() file: any
  ): Observable<OnboardingDocumentDto> {
    return this.onboardingService.uploadDocument(applicationId, documentType, file).pipe(
      map(response => {
        if (!response?.data) throw new Error('Failed to upload document');
        return response.data;
      })
    );
  }

  @Post('documents/:id/verify')
  @ApiOperation({ summary: 'Verify uploaded document' })
  @ApiParam({ name: 'id', description: 'Document ID' })
  @ApiResponse({ status: 200, description: 'Document verified successfully', type: OnboardingDocumentDto })
  @ApiResponse({ status: 404, description: 'Document not found' })
  @HttpCode(HttpStatus.OK)
  verifyDocument(@Param('id', ParseUUIDPipe) documentId: string): Observable<OnboardingDocumentDto> {
    return this.onboardingService.verifyDocument(documentId).pipe(
      map(response => {
        if (!response?.data) throw new Error('Failed to verify document');
        return response.data;
      })
    );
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
  rejectDocument(
    @Param('id', ParseUUIDPipe) documentId: string,
    @Body('reason') reason: string
  ): Observable<OnboardingDocumentDto> {
    return this.onboardingService.rejectDocument(documentId, reason).pipe(
      map(response => {
        if (!response?.data) throw new Error('Failed to reject document');
        return response.data;
      })
    );
  }

  @Put('documents/:id/status')
  @ApiOperation({ summary: 'Update document status' })
  @ApiParam({ name: 'id', description: 'Document ID' })
  @ApiResponse({ status: 200, description: 'Document status updated successfully', type: OnboardingDocumentDto })
  @ApiResponse({ status: 404, description: 'Document not found' })
  updateDocumentStatus(
    @Param('id', ParseUUIDPipe) documentId: string,
    @Body() updateDto: UpdateDocumentStatusDto
  ): Observable<OnboardingDocumentDto> {
    return this.onboardingService.updateDocumentStatus(documentId, updateDto).pipe(
      map(response => {
        if (!response?.data) throw new Error('Failed to update document status');
        return response.data;
      })
    );
  }

  @Delete('documents/:id')
  @ApiOperation({ summary: 'Delete document' })
  @ApiParam({ name: 'id', description: 'Document ID' })
  @ApiResponse({ status: 204, description: 'Document deleted successfully' })
  @ApiResponse({ status: 404, description: 'Document not found' })
  @HttpCode(HttpStatus.NO_CONTENT)
  deleteDocument(@Param('id', ParseUUIDPipe) documentId: string): Observable<any> {
    return this.onboardingService.deleteDocument(documentId).pipe(
      map(response => response?.data)
    );
  }

  // Statistics and Timeline Endpoints

  @Get('stats')
  @ApiOperation({ summary: 'Get onboarding statistics' })
  @ApiResponse({ status: 200, description: 'Onboarding statistics', type: OnboardingStatsDto })
  getOnboardingStats(): Observable<OnboardingStatsDto> {
    return this.onboardingService.getOnboardingStats().pipe(
      map(response => {
        if (!response?.data) throw new Error('Failed to get onboarding stats');
        return response.data;
      })
    );
  }

  @Get('timeline/:tenantId')
  @ApiOperation({ summary: 'Get onboarding timeline for application' })
  @ApiParam({ name: 'tenantId', description: 'Application ID' })
  @ApiResponse({ status: 200, description: 'Application timeline', type: [OnboardingTimelineDto] })
  getApplicationTimeline(@Param('tenantId', ParseUUIDPipe) applicationId: string): Observable<OnboardingTimelineDto[]> {
    return this.onboardingService.getApplicationTimeline(applicationId).pipe(
      map(response => response?.data || [])
    );
  }
}