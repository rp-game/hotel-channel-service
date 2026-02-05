import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Article response DTO
 * Matches Riptik API response format (snake_case properties)
 * Returns article object directly (no wrapper)
 */
export class ArticleResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  organizer_id: number;

  @ApiProperty()
  slug: string;

  @ApiProperty()
  title: Record<string, string>;

  @ApiProperty()
  content: Record<string, string>;

  @ApiProperty()
  excerpt: Record<string, string>;

  @ApiPropertyOptional()
  featured_image_id?: string;

  @ApiPropertyOptional()
  author_id?: string;

  @ApiPropertyOptional()
  event_id?: number;

  @ApiProperty()
  type: string;

  @ApiProperty()
  is_featured: boolean;

  @ApiPropertyOptional()
  position?: number;

  @ApiProperty()
  status: string;

  @ApiPropertyOptional()
  publish_date?: string;

  @ApiProperty()
  metadata: Record<string, string>;

  @ApiProperty()
  created_at: string;

  @ApiProperty()
  updated_at: string;
}

/**
 * List articles response
 * Returns articles array with pagination info (no wrapper)
 */
export class ListArticlesResponseDto {
  @ApiProperty({ type: [ArticleResponseDto] })
  articles: ArticleResponseDto[];

  @ApiProperty()
  total: number;

  @ApiProperty()
  count: number;
}
