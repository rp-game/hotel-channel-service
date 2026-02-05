import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Image response DTO
 * Matches Riptik API response format (snake_case properties)
 */
export class ImageResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  organizer_id: number;

  @ApiProperty()
  file_name: string;

  @ApiProperty()
  original_name: string;

  @ApiProperty()
  mime_type: string;

  @ApiProperty()
  size: number;

  @ApiPropertyOptional()
  width?: number;

  @ApiPropertyOptional()
  height?: number;

  @ApiProperty()
  url: string;

  @ApiPropertyOptional()
  thumbnail_url?: string;

  @ApiPropertyOptional()
  s3_key?: string;

  @ApiProperty()
  metadata: Record<string, string>;

  @ApiProperty()
  created_at: string;

  @ApiProperty()
  updated_at: string;

  @ApiPropertyOptional()
  alt?: Record<string, string>;

  @ApiPropertyOptional()
  caption?: Record<string, string>;
}

/**
 * List images response
 * Returns images array with pagination info (no wrapper)
 */
export class ListImagesResponseDto {
  @ApiProperty({ type: [ImageResponseDto] })
  images: ImageResponseDto[];

  @ApiProperty()
  total: number;

  @ApiProperty()
  count: number;
}
