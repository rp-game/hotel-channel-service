import { Injectable, Inject } from '@nestjs/common';
import type { NatsResponse } from '@hotel/contracts/common';
import { ClientProxy } from '@nestjs/microservices';
import { Observable } from 'rxjs';

// Response Types
export { NatsResponse } from '@hotel/contracts/common';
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
  findAllApplications(): Observable<NatsResponse<OnboardingApplicationDto[]>> {
    return this.natsClient.send<NatsResponse<OnboardingApplicationDto[]>, {}>('onboarding.applications.findAll', {});
  }

  findApplicationById(id: string): Observable<NatsResponse<OnboardingApplicationDto>> {
    return this.natsClient.send<NatsResponse<OnboardingApplicationDto>, { id: string }>('onboarding.applications.findById', { id });
  }

  createApplication(createDto: CreateOnboardingApplicationDto): Observable<NatsResponse<OnboardingApplicationDto>> {
    return this.natsClient.send<NatsResponse<OnboardingApplicationDto>, CreateOnboardingApplicationDto>('onboarding.applications.create', createDto);
  }

  updateApplicationStatus(id: string, updateDto: UpdateOnboardingStatusDto): Observable<NatsResponse<OnboardingApplicationDto>> {
    return this.natsClient.send<NatsResponse<OnboardingApplicationDto>, { id: string } & UpdateOnboardingStatusDto>('onboarding.applications.updateStatus', { id, ...updateDto });
  }

  approveApplication(id: string): Observable<NatsResponse<OnboardingApplicationDto>> {
    return this.natsClient.send<NatsResponse<OnboardingApplicationDto>, { id: string }>('onboarding.applications.approve', { id });
  }

  rejectApplication(id: string, reason: string): Observable<NatsResponse<OnboardingApplicationDto>> {
    return this.natsClient.send<NatsResponse<OnboardingApplicationDto>, { id: string; reason: string }>('onboarding.applications.reject', { id, reason });
  }

  assignReviewer(id: string, assignDto: AssignReviewerDto): Observable<NatsResponse<OnboardingApplicationDto>> {
    return this.natsClient.send<NatsResponse<OnboardingApplicationDto>, { id: string } & AssignReviewerDto>('onboarding.applications.assignReviewer', { id, ...assignDto });
  }

  // Document Management
  findDocumentsByApplication(applicationId: string): Observable<NatsResponse<OnboardingDocumentDto[]>> {
    return this.natsClient.send<NatsResponse<OnboardingDocumentDto[]>, { applicationId: string }>('onboarding.documents.findByApplication', { applicationId });
  }

  uploadDocument(applicationId: string, documentType: string, file: any): Observable<NatsResponse<OnboardingDocumentDto>> {
    return this.natsClient.send<NatsResponse<OnboardingDocumentDto>, { applicationId: string; documentType: string; fileName: string; fileBuffer: Buffer; mimeType: string }>('onboarding.documents.upload', {
      applicationId,
      documentType,
      fileName: file.originalname,
      fileBuffer: file.buffer,
      mimeType: file.mimetype
    });
  }

  verifyDocument(documentId: string): Observable<NatsResponse<OnboardingDocumentDto>> {
    return this.natsClient.send<NatsResponse<OnboardingDocumentDto>, { id: string }>('onboarding.documents.verify', { id: documentId });
  }

  rejectDocument(documentId: string, reason: string): Observable<NatsResponse<OnboardingDocumentDto>> {
    return this.natsClient.send<NatsResponse<OnboardingDocumentDto>, { id: string; reason: string }>('onboarding.documents.reject', { id: documentId, reason });
  }

  updateDocumentStatus(documentId: string, updateDto: UpdateDocumentStatusDto): Observable<NatsResponse<OnboardingDocumentDto>> {
    return this.natsClient.send<NatsResponse<OnboardingDocumentDto>, { id: string } & UpdateDocumentStatusDto>('onboarding.documents.updateStatus', { id: documentId, ...updateDto });
  }

  deleteDocument(documentId: string): Observable<NatsResponse<{ success: boolean; message: string }>> {
    return this.natsClient.send<NatsResponse<{ success: boolean; message: string }>, { id: string }>('onboarding.documents.delete', { id: documentId });
  }

  // Statistics and Timeline
  getOnboardingStats(): Observable<NatsResponse<OnboardingStatsDto>> {
    return this.natsClient.send<NatsResponse<OnboardingStatsDto>, {}>('onboarding.stats.get', {});
  }

  getApplicationTimeline(applicationId: string): Observable<NatsResponse<OnboardingTimelineDto[]>> {
    return this.natsClient.send<NatsResponse<OnboardingTimelineDto[]>, { applicationId: string }>('onboarding.timeline.findByApplication', { applicationId });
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
