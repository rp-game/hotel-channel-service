import { IsEnum, IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export enum OnboardingStatus {
  DRAFT = 'DRAFT',
  SUBMITTED = 'SUBMITTED',
  UNDER_REVIEW = 'UNDER_REVIEW',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  ONBOARDED = 'ONBOARDED'
}

export enum DocumentStatus {
  PENDING = 'PENDING',
  UPLOADED = 'UPLOADED',
  VERIFIED = 'VERIFIED',
  REJECTED = 'REJECTED'
}

export enum DocumentType {
  BUSINESS_LICENSE = 'BUSINESS_LICENSE',
  TAX_CERTIFICATE = 'TAX_CERTIFICATE',
  TOURISM_LICENSE = 'TOURISM_LICENSE',
  INSURANCE_CERTIFICATE = 'INSURANCE_CERTIFICATE',
  FIRE_SAFETY_CERTIFICATE = 'FIRE_SAFETY_CERTIFICATE'
}

export class OnboardingApplicationDto {
  @ApiProperty({ description: 'Application ID', example: '123e4567-e89b-12d3-a456-426614174000' })
  id: string;

  @ApiProperty({ description: 'Tenant ID', example: '123e4567-e89b-12d3-a456-426614174001' })
  tenantId: string;

  @ApiProperty({ enum: OnboardingStatus, description: 'Current application status' })
  status: OnboardingStatus;

  @ApiProperty({ description: 'Current step in the onboarding process (1-5)', example: 2 })
  currentStep: number;

  @ApiProperty({ description: 'Assigned reviewer ID', nullable: true })
  assignedReviewerId?: string;

  @ApiProperty({ description: 'Date when application was submitted', nullable: true })
  submittedAt?: Date;

  @ApiProperty({ description: 'Date when application was approved', nullable: true })
  approvedAt?: Date;

  @ApiProperty({ description: 'Date when application was rejected', nullable: true })
  rejectedAt?: Date;

  @ApiProperty({ description: 'Reason for rejection', nullable: true })
  rejectionReason?: string;

  @ApiProperty({ description: 'Creation date' })
  createdAt: Date;

  @ApiProperty({ description: 'Last update date' })
  updatedAt: Date;

  // Populated tenant information
  @ApiProperty({ description: 'Tenant information' })
  tenant?: {
    name: string;
    type: string;
    contactEmail: string;
    contactPhone: string;
    city: string;
    country: string;
  };

  // Progress calculation
  @ApiProperty({ description: 'Progress percentage (0-100)', example: 40 })
  progressPercentage?: number;
}

export class CreateOnboardingApplicationDto {
  @ApiProperty({ description: 'Tenant ID to create application for' })
  @IsNotEmpty()
  @IsUUID()
  tenantId: string;

  @ApiProperty({ description: 'Initial status', enum: OnboardingStatus, default: OnboardingStatus.DRAFT })
  @IsOptional()
  @IsEnum(OnboardingStatus)
  status?: OnboardingStatus = OnboardingStatus.DRAFT;
}

export class UpdateOnboardingStatusDto {
  @ApiProperty({ enum: OnboardingStatus, description: 'New status for the application' })
  @IsNotEmpty()
  @IsEnum(OnboardingStatus)
  status: OnboardingStatus;

  @ApiProperty({ description: 'Reason for status change (required for rejection)', required: false })
  @IsOptional()
  @IsString()
  reason?: string;
}

export class AssignReviewerDto {
  @ApiProperty({ description: 'Reviewer user ID' })
  @IsNotEmpty()
  @IsUUID()
  reviewerId: string;
}

export class OnboardingDocumentDto {
  @ApiProperty({ description: 'Document ID' })
  id: string;

  @ApiProperty({ description: 'Application ID this document belongs to' })
  applicationId: string;

  @ApiProperty({ enum: DocumentType, description: 'Type of document' })
  documentType: DocumentType;

  @ApiProperty({ description: 'File path or URL' })
  filePath: string;

  @ApiProperty({ enum: DocumentStatus, description: 'Document verification status' })
  status: DocumentStatus;

  @ApiProperty({ description: 'User ID who verified the document', nullable: true })
  verifiedBy?: string;

  @ApiProperty({ description: 'Date when document was verified', nullable: true })
  verifiedAt?: Date;

  @ApiProperty({ description: 'Reason for document rejection', nullable: true })
  rejectionReason?: string;

  @ApiProperty({ description: 'Creation date' })
  createdAt: Date;

  @ApiProperty({ description: 'Last update date' })
  updatedAt: Date;
}

export class UpdateDocumentStatusDto {
  @ApiProperty({ enum: DocumentStatus, description: 'New document status' })
  @IsNotEmpty()
  @IsEnum(DocumentStatus)
  status: DocumentStatus;

  @ApiProperty({ description: 'Reason for rejection (required when rejecting)', required: false })
  @IsOptional()
  @IsString()
  rejectionReason?: string;
}

export class OnboardingStatsDto {
  @ApiProperty({ description: 'Total number of applications' })
  totalApplications: number;

  @ApiProperty({ description: 'Number of submitted applications' })
  submittedApplications: number;

  @ApiProperty({ description: 'Number of applications under review' })
  underReviewApplications: number;

  @ApiProperty({ description: 'Number of approved applications' })
  approvedApplications: number;

  @ApiProperty({ description: 'Number of rejected applications' })
  rejectedApplications: number;

  @ApiProperty({ description: 'Number of onboarded applications' })
  onboardedApplications: number;
}

export class OnboardingTimelineDto {
  @ApiProperty({ description: 'Timeline event ID' })
  id: string;

  @ApiProperty({ description: 'Application ID' })
  applicationId: string;

  @ApiProperty({ description: 'Type of event' })
  eventType: string;

  @ApiProperty({ description: 'Event description' })
  description: string;

  @ApiProperty({ description: 'User who performed the action', nullable: true })
  performedBy?: string;

  @ApiProperty({ description: 'Event timestamp' })
  createdAt: Date;
}