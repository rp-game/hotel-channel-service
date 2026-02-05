import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Tag response DTO
 * Matches Riptik API response format (snake_case properties)
 */
export class TagResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  organizer_id: number;

  @ApiProperty()
  slug: string;

  @ApiProperty()
  name: Record<string, string>;

  @ApiProperty()
  description: Record<string, string>;

  @ApiProperty()
  type: string;

  @ApiProperty()
  article_count: number;

  @ApiProperty()
  created_at: string;

  @ApiProperty()
  updated_at: string;

  @ApiPropertyOptional()
  color?: string;

  @ApiPropertyOptional()
  icon?: string;

  @ApiPropertyOptional()
  parent_id?: string;

  @ApiPropertyOptional()
  position?: number;
}

/**
 * List tags response
 * Returns tags array with pagination info (no wrapper)
 */
export class ListTagsResponseDto {
  @ApiProperty({ type: [TagResponseDto] })
  tags: TagResponseDto[];

  @ApiProperty()
  total: number;

  @ApiProperty()
  count: number;
}
