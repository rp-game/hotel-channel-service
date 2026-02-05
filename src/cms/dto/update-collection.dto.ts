import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsObject, IsNumber } from 'class-validator';

/**
 * DTO for updating collections
 * Matches Riptik API structure (snake_case)
 */
export class UpdateCollectionDto {
  // id injected by controller from route param - not in request body
  id?: string;

  @ApiProperty({
    description: 'Collection name (i18n map)',
    example: { en: 'Updated Collection', vi: 'Bộ sưu tập cập nhật' }
  })
  @IsObject()
  name: Record<string, string>;

  @ApiProperty({
    description: 'Collection description (i18n map)',
    example: { en: 'Updated description', vi: 'Mô tả cập nhật' }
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

  @ApiPropertyOptional({ description: 'Position/order' })
  @IsOptional()
  @IsNumber()
  position?: number;

  @ApiPropertyOptional({ description: 'Cover image ID (UUID)', format: 'uuid' })
  @IsOptional()
  @IsString()
  cover_image_id?: string;
}
