import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, Allow } from 'class-validator';

/**
 * DTO for creating tags
 * Matches Riptik API - accepts simple strings OR i18n maps
 * Controller converts strings to { en: value } internally
 */
export class CreateTagDto {
  @ApiProperty({ description: 'Tag slug (URL-friendly identifier)', example: 'technology' })
  @IsString()
  slug: string;

  @ApiProperty({
    description: 'Tag name - string or i18n map',
    example: 'Technology',
    oneOf: [{ type: 'string' }, { type: 'object' }]
  })
  @Allow()
  name: string | Record<string, string>;

  @ApiPropertyOptional({
    description: 'Tag description - string or i18n map',
    example: 'Tech articles',
    oneOf: [{ type: 'string' }, { type: 'object' }]
  })
  @IsOptional()
  @Allow()
  description?: string | Record<string, string>;

  @ApiPropertyOptional({
    description: 'Tag status (alternative to type)',
    example: 'active',
    enum: ['active', 'inactive']
  })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional({
    description: 'Tag type (Riptik compatibility)',
    example: 'general'
  })
  @IsOptional()
  @IsString()
  type?: string;

  @ApiPropertyOptional({ description: 'Parent tag ID (UUID)', format: 'uuid' })
  @IsOptional()
  @IsString()
  parent_id?: string;

  @ApiPropertyOptional({ description: 'Tag color', example: '#1890ff' })
  @IsOptional()
  @IsString()
  color?: string;
}
