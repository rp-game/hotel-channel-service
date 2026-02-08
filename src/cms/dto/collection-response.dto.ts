import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Collection response DTO
 * Matches Riptik proto EXACTLY:
 * - Collection.name = string (NOT map)
 * - Collection.description = string (NOT map)
 *
 * Note: This differs from Tag/Article which use map<string,string> for i18n
 */
export class CollectionResponseDto {
  @ApiProperty({ description: 'Collection UUID' })
  id: string;

  @ApiProperty({ description: 'Organizer ID' })
  organizer_id: number;

  @ApiProperty({ description: 'Collection name (plain string per Riptik proto)' })
  name: string;

  @ApiPropertyOptional({ description: 'Collection description (plain string per Riptik proto)' })
  description?: string;

  @ApiProperty({ description: 'Creation timestamp' })
  created_at: string;

  @ApiPropertyOptional({ description: 'Parent collection ID' })
  parent_id?: string;

  @ApiPropertyOptional({ description: 'Created by user ID' })
  created_by?: string;
}

/**
 * List collections response
 * Matches Riptik: returns { collections: [...] } only - NO total/count
 */
export class ListCollectionsResponseDto {
  @ApiProperty({ type: [CollectionResponseDto], description: 'List of collections' })
  collections: CollectionResponseDto[];
}
