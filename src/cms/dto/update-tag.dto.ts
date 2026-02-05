import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsNumber, Allow } from 'class-validator';

/**
 * DTO for updating tags
 * Matches Riptik API - accepts simple strings OR i18n maps
 * Controller converts strings to { en: value } internally
 */
export class UpdateTagDto {
  // id injected by controller from route param - not in request body
  id?: string;

  @ApiPropertyOptional({
    description: 'Tag name - string or i18n map',
    example: 'Updated Tag',
    oneOf: [{ type: 'string' }, { type: 'object' }]
  })
  @IsOptional()
  @Allow()
  name?: string | Record<string, string>;

  @ApiPropertyOptional({
    description: 'Tag description - string or i18n map',
    example: 'Updated description',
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

  @ApiPropertyOptional({ description: 'Tag position/order' })
  @IsOptional()
  @IsNumber()
  position?: number;

  @ApiPropertyOptional({ description: 'Tag color', example: '#1890ff' })
  @IsOptional()
  @IsString()
  color?: string;
}
