import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsNumber, Allow } from 'class-validator';

/**
 * DTO for updating collections
 * Matches Riptik API - accepts simple strings OR i18n maps
 * Controller converts strings to { en: value } internally
 */
export class UpdateCollectionDto {
  // id injected by controller from route param - not in request body
  id?: string;

  @ApiPropertyOptional({
    description: 'Collection name - string or i18n map',
    example: 'Updated Collection',
    oneOf: [{ type: 'string' }, { type: 'object', additionalProperties: { type: 'string' } }]
  })
  @IsOptional()
  @Allow()
  name?: string | Record<string, string>;

  @ApiPropertyOptional({
    description: 'Collection description - string or i18n map',
    example: 'Updated description',
    oneOf: [{ type: 'string' }, { type: 'object', additionalProperties: { type: 'string' } }]
  })
  @IsOptional()
  @Allow()
  description?: string | Record<string, string>;

  @ApiPropertyOptional({
    description: 'Collection status',
    example: 'active',
    enum: ['active', 'inactive']
  })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional({ description: 'Parent collection ID (UUID)', format: 'uuid' })
  @IsOptional()
  @IsString()
  parent_id?: string;

  @ApiPropertyOptional({ description: 'Position/order' })
  @IsOptional()
  @IsNumber()
  position?: number;

  @ApiPropertyOptional({ description: 'Cover image ID (UUID)', format: 'uuid' })
  @IsOptional()
  @IsString()
  cover_image_id?: string;
}
