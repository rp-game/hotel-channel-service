import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsBoolean, IsOptional, IsObject, IsNumber } from 'class-validator';

/**
 * DTO for updating articles
 * Matches Riptik API structure (snake_case)
 */
export class UpdateArticleDto {
  // id injected by controller from route param - not in request body
  id?: string;

  @ApiProperty({
    description: 'Article title (i18n map)',
    example: { en: 'Updated Title', vi: 'Tiêu đề cập nhật' }
  })
  @IsObject()
  title: Record<string, string>;

  @ApiProperty({
    description: 'Article content (i18n map)',
    example: { en: 'Updated content...', vi: 'Nội dung cập nhật...' }
  })
  @IsObject()
  content: Record<string, string>;

  @ApiProperty({
    description: 'Article excerpt (i18n map)',
    example: { en: 'Updated excerpt', vi: 'Trích đoạn cập nhật' }
  })
  @IsObject()
  excerpt: Record<string, string>;

  @ApiProperty({
    description: 'Article type',
    example: 'blog',
    enum: ['blog', 'news', 'guide', 'announcement']
  })
  @IsString()
  type: string;

  @ApiProperty({ description: 'Whether article is featured' })
  @IsBoolean()
  is_featured: boolean;

  @ApiProperty({
    description: 'Article status',
    example: 'published',
    enum: ['draft', 'published', 'archived']
  })
  @IsString()
  status: string;

  @ApiProperty({
    description: 'Article metadata (key-value pairs)',
    example: { category: 'tech', author: 'John Doe' }
  })
  @IsObject()
  metadata: Record<string, string>;

  @ApiPropertyOptional({ description: 'Featured image ID (UUID)', format: 'uuid' })
  @IsOptional()
  @IsString()
  featured_image_id?: string;

  @ApiPropertyOptional({ description: 'Event ID' })
  @IsOptional()
  @IsNumber()
  event_id?: number;

  @ApiPropertyOptional({ description: 'Article position/order' })
  @IsOptional()
  @IsNumber()
  position?: number;

  @ApiPropertyOptional({ description: 'Publish date (ISO 8601)', example: '2026-02-04T10:00:00Z' })
  @IsOptional()
  @IsString()
  publish_date?: string;
}
