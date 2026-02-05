import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Collection response DTO
 * Matches Riptik API response format (snake_case properties)
 */
export class CollectionResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  organizer_id: number;

  @ApiProperty()
  name: Record<string, string>;

  @ApiPropertyOptional()
  description?: Record<string, string>;

  @ApiPropertyOptional()
  position?: number;

  @ApiProperty()
  created_at: string;

  @ApiProperty()
  updated_at: string;

  @ApiPropertyOptional()
  parent_id?: string;

  @ApiPropertyOptional()
  slug?: string;
}

/**
 * List collections response
 * Returns collections array with pagination info (no wrapper)
 */
export class ListCollectionsResponseDto {
  @ApiProperty({ type: [CollectionResponseDto] })
  collections: CollectionResponseDto[];

  @ApiProperty()
  total: number;

  @ApiProperty()
  count: number;
}
