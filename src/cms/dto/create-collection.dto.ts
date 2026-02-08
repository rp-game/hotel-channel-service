import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, Allow } from 'class-validator';

/**
 * DTO for creating collections
 * Matches Riptik API - accepts simple strings OR i18n maps
 * Controller converts strings to { en: value } internally
 */
export class CreateCollectionDto {
  @ApiProperty({ description: 'Collection slug (URL-friendly identifier)', example: 'summer-2026' })
  @IsString()
  slug: string;

  @ApiProperty({
    description: 'Collection name - string or i18n map',
    example: 'Summer 2026',
    oneOf: [{ type: 'string' }, { type: 'object', additionalProperties: { type: 'string' } }]
  })
  @Allow()
  name: string | Record<string, string>;

  @ApiPropertyOptional({
    description: 'Collection description - string or i18n map',
    example: 'Summer collection',
    oneOf: [{ type: 'string' }, { type: 'object', additionalProperties: { type: 'string' } }]
  })
  @IsOptional()
  @Allow()
  description?: string | Record<string, string>;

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
