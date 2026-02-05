import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsObject, IsNumber } from 'class-validator';

/**
 * DTO for updating pages
 * Matches Riptik API structure (snake_case)
 */
export class UpdatePageDto {
  // id injected by controller from route param - not in request body
  id?: string;

  @ApiProperty({
    description: 'Page title (i18n map)',
    example: { en: 'Updated Title', vi: 'Tiêu đề cập nhật' }
  })
  @IsObject()
  title: Record<string, string>;

  @ApiProperty({
    description: 'Page content (i18n map)',
    example: { en: 'Updated content...', vi: 'Nội dung cập nhật...' }
  })
  @IsObject()
  content: Record<string, string>;

  @ApiProperty({
    description: 'Page status',
    example: 'published',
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

  @ApiPropertyOptional({ description: 'Page position/order' })
  @IsOptional()
  @IsNumber()
  position?: number;

  @ApiPropertyOptional({ description: 'Publish date (ISO 8601)', example: '2026-02-04T10:00:00Z' })
  @IsOptional()
  @IsString()
  publish_date?: string;
}
