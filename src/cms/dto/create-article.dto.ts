import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsBoolean, IsOptional, IsObject, IsNumber } from 'class-validator';

/**
 * DTO for creating articles
 * Matches Riptik API structure (snake_case)
 */
export class CreateArticleDto {
  @ApiProperty({ description: 'Article slug (URL-friendly identifier)', example: 'my-article' })
  @IsString()
  slug: string;

  @ApiProperty({
    description: 'Article title (i18n map)',
    example: { en: 'Article Title', vi: 'Tiêu đề bài viết' }
  })
  @IsObject()
  title: Record<string, string>;

  @ApiProperty({
    description: 'Article content (i18n map)',
    example: { en: 'Article content...', vi: 'Nội dung bài viết...' }
  })
  @IsObject()
  content: Record<string, string>;

  @ApiPropertyOptional({
    description: 'Article excerpt (i18n map)',
    example: { en: 'Brief description', vi: 'Mô tả ngắn' }
  })
  @IsOptional()
  @IsObject()
  excerpt?: Record<string, string>;

  @ApiProperty({
    description: 'Article type',
    example: 'blog',
    enum: ['blog', 'news', 'guide', 'announcement']
  })
  @IsString()
  type: string;

  @ApiProperty({
    description: 'Article status',
    example: 'draft',
    enum: ['draft', 'published', 'archived']
  })
  @IsString()
  status: string;

  @ApiProperty({ description: 'Whether article is featured', example: false })
  @IsBoolean()
  is_featured: boolean;

  @ApiPropertyOptional({
    description: 'Article metadata (key-value pairs)',
    example: { category: 'tech', author: 'John Doe' }
  })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, string>;

  @ApiPropertyOptional({ description: 'Featured image ID (UUID)', format: 'uuid' })
  @IsOptional()
  @IsString()
  featured_image_id?: string;

  @ApiPropertyOptional({ description: 'Event ID (for event-specific articles)' })
  @IsOptional()
  @IsNumber()
  event_id?: number;

  @ApiPropertyOptional({ description: 'Publish date (ISO 8601)', example: '2026-02-04T10:00:00Z' })
  @IsOptional()
  @IsString()
  publish_date?: string;
}
