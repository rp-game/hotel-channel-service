import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsObject, IsOptional, IsString } from 'class-validator';

/**
 * DTO for updating images
 * Matches Riptik API structure (snake_case)
 */
export class UpdateImageDto {
  // id injected by controller from route param - not in request body
  id?: string;

  @ApiProperty({
    description: 'Image alt text (i18n map)',
    example: { en: 'Hotel lobby', vi: 'Sảnh khách sạn' }
  })
  @IsObject()
  alt_text: Record<string, string>;

  @ApiPropertyOptional({
    description: 'Image caption (i18n map)',
    example: { en: 'Main entrance', vi: 'Lối vào chính' }
  })
  @IsOptional()
  @IsObject()
  caption?: Record<string, string>;

  @ApiPropertyOptional({
    description: 'Image metadata',
    example: { photographer: 'John Doe' }
  })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, string>;
}
