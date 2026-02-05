import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Page response DTO
 * Matches Riptik API response format (snake_case properties)
 */
export class PageResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  organizer_id: number;

  @ApiProperty()
  slug: string;

  @ApiProperty()
  title: Record<string, string>;

  @ApiProperty()
  content: Record<string, string>;

  @ApiProperty()
  status: string;

  @ApiProperty()
  created_at: string;

  @ApiProperty()
  updated_at: string;

  @ApiPropertyOptional()
  position?: number;

  @ApiPropertyOptional()
  publish_date?: string;
}

/**
 * List pages response
 * Returns pages array with pagination info (no wrapper)
 */
export class ListPagesResponseDto {
  @ApiProperty({ type: [PageResponseDto] })
  pages: PageResponseDto[];

  @ApiProperty()
  total: number;

  @ApiProperty()
  count: number;
}
