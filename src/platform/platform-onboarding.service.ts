import { Injectable, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { Observable } from 'rxjs';
import {
  OnboardingApplicationDto,
  CreateOnboardingApplicationDto,
  UpdateOnboardingStatusDto,
  AssignReviewerDto,
  OnboardingDocumentDto,
  UpdateDocumentStatusDto,
  OnboardingStatsDto,
  OnboardingTimelineDto
} from './dto/onboarding-application.dto';

@Injectable()
export class PlatformOnboardingService {
  constructor(
    @Inject('NATS_CLIENT') private readonly natsClient: ClientProxy,
  ) {}

  // Onboarding Application Management
  findAllApplications(): Observable<OnboardingApplicationDto[]> {
    return this.natsClient.send('onboarding.applications.findAll', {});
  }

  findApplicationById(id: string): Observable<OnboardingApplicationDto> {
    return this.natsClient.send('onboarding.applications.findById', { id });
  }

  createApplication(createDto: CreateOnboardingApplicationDto): Observable<OnboardingApplicationDto> {
    return this.natsClient.send('onboarding.applications.create', createDto);
  }

  updateApplicationStatus(id: string, updateDto: UpdateOnboardingStatusDto): Observable<OnboardingApplicationDto> {
    return this.natsClient.send('onboarding.applications.updateStatus', { id, ...updateDto });
  }

  approveApplication(id: string): Observable<OnboardingApplicationDto> {
    return this.natsClient.send('onboarding.applications.approve', { id });
  }

  rejectApplication(id: string, reason: string): Observable<OnboardingApplicationDto> {
    return this.natsClient.send('onboarding.applications.reject', { id, reason });
  }

  assignReviewer(id: string, assignDto: AssignReviewerDto): Observable<OnboardingApplicationDto> {
    return this.natsClient.send('onboarding.applications.assignReviewer', { id, ...assignDto });
  }

  // Document Management
  findDocumentsByApplication(applicationId: string): Observable<OnboardingDocumentDto[]> {
    return this.natsClient.send('onboarding.documents.findByApplication', { applicationId });
  }

  uploadDocument(applicationId: string, documentType: string, file: any): Observable<OnboardingDocumentDto> {
    return this.natsClient.send('onboarding.documents.upload', {
      applicationId,
      documentType,
      fileName: file.originalname,
      fileBuffer: file.buffer,
      mimeType: file.mimetype
    });
  }

  verifyDocument(documentId: string): Observable<OnboardingDocumentDto> {
    return this.natsClient.send('onboarding.documents.verify', { id: documentId });
  }

  rejectDocument(documentId: string, reason: string): Observable<OnboardingDocumentDto> {
    return this.natsClient.send('onboarding.documents.reject', { id: documentId, reason });
  }

  updateDocumentStatus(documentId: string, updateDto: UpdateDocumentStatusDto): Observable<OnboardingDocumentDto> {
    return this.natsClient.send('onboarding.documents.updateStatus', { id: documentId, ...updateDto });
  }

  deleteDocument(documentId: string): Observable<void> {
    return this.natsClient.send('onboarding.documents.delete', { id: documentId });
  }

  // Statistics and Timeline
  getOnboardingStats(): Observable<OnboardingStatsDto> {
    return this.natsClient.send('onboarding.stats.get', {});
  }

  getApplicationTimeline(applicationId: string): Observable<OnboardingTimelineDto[]> {
    return this.natsClient.send('onboarding.timeline.findByApplication', { applicationId });
  }

  // Utility methods for progress calculation
  calculateProgress(application: OnboardingApplicationDto): number {
    switch (application.status) {
      case 'DRAFT':
        return 10;
      case 'SUBMITTED':
        return 25;
      case 'UNDER_REVIEW':
        return 50;
      case 'APPROVED':
        return 80;
      case 'ONBOARDED':
        return 100;
      case 'REJECTED':
        return 0;
      default:
        return 0;
    }
  }
}