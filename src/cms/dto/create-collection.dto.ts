import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsObject } from 'class-validator';

/**
 * DTO for creating collections
 * Matches Riptik API structure (snake_case)
 */
export class CreateCollectionDto {
  @ApiProperty({ description: 'Collection slug (URL-friendly identifier)', example: 'summer-2026' })
  @IsString()
  slug: string;

  @ApiProperty({
    description: 'Collection name (i18n map)',
    example: { en: 'Summer 2026', vi: 'Hè 2026' }
  })
  @IsObject()
  name: Record<string, string>;

  @ApiProperty({
    description: 'Collection description (i18n map)',
    example: { en: 'Summer collection', vi: 'Bộ sưu tập hè' }
  })
  @IsObject()
  description: Record<string, string>;

  @ApiProperty({
    description: 'Collection status',
    example: 'active',
    enum: ['active', 'inactive']
  })
  @IsString()
  status: string;

  @ApiPropertyOptional({ description: 'Parent collection ID (UUID)', format: 'uuid' })
  @IsOptional()
  @IsString()
  parent_id?: string;

  @ApiPropertyOptional({ description: 'Cover image ID (UUID)', format: 'uuid' })
  @IsOptional()
  @IsString()
  cover_image_id?: string;
}
