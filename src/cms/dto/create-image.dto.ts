import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsObject } from 'class-validator';

/**
 * DTO for creating image metadata
 * Matches Go backend: riptik/main-api-go-gateway/cms/images.go CreateImageRequest
 * Note: This is for metadata only. File upload uses multipart/form-data.
 */
export class CreateImageDto {
  @ApiProperty({ description: 'Image filename', example: 'photo.jpg' })
  @IsString()
  filename: string;

  @ApiProperty({ description: 'Image MIME type', example: 'image/jpeg' })
  @IsString()
  mime_type: string;

  @ApiPropertyOptional({
    description: 'Image alt text for accessibility (i18n map)',
    example: { en: 'Beautiful sunset', vi: 'Hoàng hôn đẹp' }
  })
  @IsOptional()
  @IsObject()
  alt_text?: Record<string, string>;
}
