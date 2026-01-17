import { ApiProperty } from '@nestjs/swagger';

// Single Preference DTO
export class CustomerPreferenceDto {
  @ApiProperty({
    description: 'Preference ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  id: string;

  @ApiProperty({
    description: 'Tenant ID',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  tenantId: string;

  @ApiProperty({
    description: 'Hotel ID',
    example: '550e8400-e29b-41d4-a716-446655440002',
  })
  hotelId: string;

  @ApiProperty({
    description: 'Customer ID',
    example: '550e8400-e29b-41d4-a716-446655440003',
  })
  customerId: string;

  @ApiProperty({
    description: 'Preference type',
    example: 'ROOM_TYPE',
  })
  preferenceType: string;

  @ApiProperty({
    description: 'Preference value',
    example: 'Deluxe Double Room',
  })
  preferenceValue: string;

  @ApiProperty({
    description: 'Preference description',
    example: 'Customer prefers deluxe double rooms',
    required: false,
  })
  preferenceDescription?: string;

  @ApiProperty({
    description: 'Is preference active',
    example: true,
  })
  isActive: boolean;

  @ApiProperty({
    description: 'Priority level (1-10)',
    example: 5,
  })
  priority: number;

  @ApiProperty({
    description: 'Source of preference',
    example: 'GUEST_REQUEST',
    required: false,
  })
  source?: string;

  @ApiProperty({
    description: 'Created at timestamp (ISO string)',
    example: '2025-01-15T10:30:00Z',
  })
  createdAt: string;

  @ApiProperty({
    description: 'Updated at timestamp (ISO string)',
    example: '2025-01-15T10:30:00Z',
  })
  updatedAt: string;

  @ApiProperty({
    description: 'Created by user ID',
    example: 'user-123',
    required: false,
  })
  createdBy?: string;

  @ApiProperty({
    description: 'Updated by user ID',
    example: 'user-456',
    required: false,
  })
  updatedBy?: string;
}

// Preference Suggestion DTO
export class PreferenceSuggestionDto {
  @ApiProperty({
    description: 'Suggestion type',
    example: 'AUTO_APPLY',
  })
  type: string;

  @ApiProperty({
    description: 'Suggestion description',
    example: 'Apply customer preference: Deluxe Double Room',
  })
  description: string;

  @ApiProperty({
    description: 'Related preference ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  preferenceId: string;

  @ApiProperty({
    description: 'Preference type',
    example: 'ROOM_TYPE',
  })
  preferenceType: string;

  @ApiProperty({
    description: 'Priority level',
    example: 5,
  })
  priority: number;

  @ApiProperty({
    description: 'Can be auto-applied',
    example: true,
  })
  autoApplyable: boolean;
}

// Apply Preferences Response DTO
export class ApplyPreferencesResponseDto {
  @ApiProperty({
    description: 'Applicable preferences for this request',
    type: [CustomerPreferenceDto],
  })
  applicablePreferences: CustomerPreferenceDto[];

  @ApiProperty({
    description: 'Preference suggestions',
    type: [PreferenceSuggestionDto],
  })
  suggestions: PreferenceSuggestionDto[];
}

// Preferences List Response DTO
export class PreferencesListResponseDto {
  @ApiProperty({
    description: 'List of preferences',
    type: [CustomerPreferenceDto],
  })
  data: CustomerPreferenceDto[];

  @ApiProperty({
    description: 'Total count',
    example: 5,
  })
  total: number;

  @ApiProperty({
    description: 'Current page',
    example: 1,
  })
  page: number;

  @ApiProperty({
    description: 'Items per page',
    example: 10,
  })
  limit: number;
}

// Interaction DTO
export class CustomerInteractionDto {
  @ApiProperty({
    description: 'Interaction ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  id: string;

  @ApiProperty({
    description: 'Tenant ID',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  tenantId: string;

  @ApiProperty({
    description: 'Hotel ID',
    example: '550e8400-e29b-41d4-a716-446655440002',
  })
  hotelId: string;

  @ApiProperty({
    description: 'Customer ID',
    example: '550e8400-e29b-41d4-a716-446655440003',
  })
  customerId: string;

  @ApiProperty({
    description: 'Type of interaction',
    example: 'COMPLAINT',
  })
  interactionType: string;

  @ApiProperty({
    description: 'Communication channel',
    example: 'PHONE',
  })
  channel: string;

  @ApiProperty({
    description: 'Date of interaction (ISO string)',
    example: '2025-01-15T10:30:00Z',
  })
  interactionDate: string;

  @ApiProperty({
    description: 'Interaction subject',
    example: 'Room temperature too cold',
  })
  subject: string;

  @ApiProperty({
    description: 'Detailed notes',
    example: 'Guest complained about AC temperature',
  })
  notes: string;

  @ApiProperty({
    description: 'Staff member ID',
    example: 'staff-123',
  })
  staffId: string;

  @ApiProperty({
    description: 'Staff member name',
    example: 'John Doe',
  })
  staffName: string;

  @ApiProperty({
    description: 'Satisfaction rating (0-5)',
    example: 3,
  })
  satisfactionRating: number;

  @ApiProperty({
    description: 'Requires follow-up',
    example: true,
  })
  followUpRequired: boolean;

  @ApiProperty({
    description: 'Follow-up date (ISO string)',
    example: '2025-01-16T10:30:00Z',
    required: false,
  })
  followUpDate?: string | null;

  @ApiProperty({
    description: 'Resolution status',
    example: 'RESOLVED',
  })
  resolutionStatus: string;

  @ApiProperty({
    description: 'Resolution notes',
    example: 'Temperature adjusted successfully',
  })
  resolutionNotes: string;

  @ApiProperty({
    description: 'Associated tags',
    example: ['urgent', 'hvac'],
    type: [String],
  })
  tags: string[];

  @ApiProperty({
    description: 'Created at timestamp (ISO string)',
    example: '2025-01-15T10:30:00Z',
  })
  createdAt: string;

  @ApiProperty({
    description: 'Updated at timestamp (ISO string)',
    example: '2025-01-15T10:30:00Z',
  })
  updatedAt: string;

  @ApiProperty({
    description: 'Created by user ID',
    example: 'user-123',
  })
  createdBy: string;

  @ApiProperty({
    description: 'Updated by user ID',
    example: 'user-456',
  })
  updatedBy: string;
}

// Interactions List Response DTO
export class InteractionsListResponseDto {
  @ApiProperty({
    description: 'List of interactions',
    type: [CustomerInteractionDto],
  })
  data: CustomerInteractionDto[];

  @ApiProperty({
    description: 'Total count',
    example: 25,
  })
  total: number;

  @ApiProperty({
    description: 'Current page',
    example: 1,
  })
  page: number;

  @ApiProperty({
    description: 'Items per page',
    example: 10,
  })
  limit: number;
}
