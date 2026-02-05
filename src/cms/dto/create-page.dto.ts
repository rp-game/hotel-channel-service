import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsObject } from 'class-validator';

/**
 * DTO for creating pages
 * Matches Riptik API structure (snake_case)
 * Note: position is not available in create, only in update
 */
export class CreatePageDto {
  @ApiProperty({ description: 'Page slug (URL-friendly identifier)', example: 'about-us' })
  @IsString()
  slug: string;

  @ApiProperty({
    description: 'Page title (i18n map)',
    example: { en: 'About Us', vi: 'Về chúng tôi' }
  })
  @IsObject()
  title: Record<string, string>;

  @ApiProperty({
    description: 'Page content (i18n map)',
    example: { en: 'Page content...', vi: 'Nội dung trang...' }
  })
  @IsObject()
  content: Record<string, string>;

  @ApiProperty({
    description: 'Page status',
    example: 'draft',
    enum: ['draft', 'published', 'archived']
  })
  @IsString()
  status: string;

  @ApiPropertyOptional({
    description: 'Page metadata (key-value pairs)',
    example: { template: 'default', layout: 'wide' }
  })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, string>;

  @ApiPropertyOptional({ description: 'Publish date (ISO 8601)', example: '2026-02-04T10:00:00Z' })
  @IsOptional()
  @IsString()
  publish_date?: string;
}
