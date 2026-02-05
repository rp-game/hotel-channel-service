import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

/**
 * DTO for publishing articles
 * Matches Riptik API structure (snake_case)
 */
export class PublishArticleDto {
  @ApiPropertyOptional({
    description: 'Publish date (ISO 8601). If not provided, uses current timestamp',
    example: '2026-02-05T10:00:00Z'
  })
  @IsOptional()
  @IsString()
  publish_date?: string;
}
