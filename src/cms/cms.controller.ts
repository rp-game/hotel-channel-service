import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Logger,
  BadRequestException,
  NotFoundException,
  Inject,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiBody } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { ClientProxy } from '@nestjs/microservices';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { CmsService } from './cms.service';
import { HotelCacheService } from './hotel-cache.service';
// CmsDataTransformer removed - DTOs now implement protobuf types directly
import { NATS_CLIENT } from './cms.constants';
import { CreateArticleDto } from './dto/create-article.dto';
import { UpdateArticleDto } from './dto/update-article.dto';
import { PublishArticleDto } from './dto/publish-article.dto';
import { CreatePageDto } from './dto/create-page.dto';
import { UpdatePageDto } from './dto/update-page.dto';
import { PublishPageDto } from './dto/publish-page.dto';
import { ArticleResponseDto, ListArticlesResponseDto } from './dto/article-response.dto';
import { PageResponseDto, ListPagesResponseDto } from './dto/page-response.dto';
import { TagResponseDto, ListTagsResponseDto } from './dto/tag-response.dto';
import { CreateTagDto } from './dto/create-tag.dto';
import { UpdateTagDto } from './dto/update-tag.dto';
import { CreateCollectionDto } from './dto/create-collection.dto';
import { UpdateCollectionDto } from './dto/update-collection.dto';
import { CollectionResponseDto, ListCollectionsResponseDto } from './dto/collection-response.dto';
import { CreateImageDto } from './dto/create-image.dto';
import { UpdateImageDto } from './dto/update-image.dto';
import { ImageResponseDto, ListImagesResponseDto } from './dto/image-response.dto';

// Import ts-proto generated types
import * as ArticleProto from './generated/v1/cms/article';
import * as PageProto from './generated/v1/cms/page';
import * as TagProto from './generated/v1/cms/tag';
import * as ImageProto from './generated/v1/cms/image';
import * as CollectionProto from './generated/v1/cms/collection';

@ApiTags('CMS')
@ApiBearerAuth()
@Controller('hotels/:hotel/cms')
@UseGuards(JwtAuthGuard, CasbinAuthorizationGuard)
export class CmsController {
  private readonly logger = new Logger(CmsController.name);

  constructor(
    private readonly cmsService: CmsService,
    private readonly hotelCache: HotelCacheService,
    @Inject(NATS_CLIENT) private natsClient: ClientProxy,
  ) {}

  /**
   * Resolve hotel slug to hotel code (numeric ID for CMS)
   * Validates hotel exists and is active
   * Returns the tenant's numeric code for use as CMS organizerId
   */
  private async resolveHotelCode(hotelSlug: string): Promise<number> {
    const hotel = await this.hotelCache.getBySlug(hotelSlug);
    if (!hotel) {
      throw new NotFoundException(`Hotel ${hotelSlug} not found`);
    }
    if (!hotel.isActive) {
      throw new BadRequestException(`Hotel ${hotelSlug} is not active`);
    }
    console.log(`[DEBUG] resolveHotelCode for ${hotelSlug}:`, {
      slug: hotel.slug,
      code: hotel.code,
      codeType: typeof hotel.code,
      hotelObj: hotel,
    });
    return hotel.code;
  }

  // ============ ARTICLE ENDPOINTS ============

  @Get('articles')
  @ApiOperation({ summary: 'List articles' })
  @ApiResponse({ status: 200, description: 'Articles listed successfully', type: ListArticlesResponseDto })
  async listArticles(
    @Param('hotel') hotelSlug: string,
    @Query('status') status?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ): Promise<ListArticlesResponseDto> {
    const organizerId = await this.resolveHotelCode(hotelSlug);
    const limitNum = limit ? Math.min(parseInt(limit, 10), 100) : 20;
    const offsetNum = offset ? parseInt(offset, 10) : 0;

    const request = {
      organizerId: organizerId,
      status: status || undefined,
      limit: limitNum,
      offset: offsetNum,
    };
    const response = await this.cmsService.listArticles(request).toPromise();
    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to list articles');
    }

    // Convert protobuf response (camelCase) to HTTP response (snake_case)
    // Return list with pagination info directly (Riptik pattern - no wrapper)
    const httpResponse: ListArticlesResponseDto = {
      articles: response.articles.map(article => ({
        id: article.id,
        organizer_id: article.organizerId,
        slug: article.slug,
        title: article.title,
        content: article.content,
        excerpt: article.excerpt,
        featured_image_id: article.featuredImageId || undefined,
        author_id: article.authorId || undefined,
        event_id: article.eventId || undefined,
        type: article.type,
        is_featured: article.isFeatured,
        position: article.position || undefined,
        status: article.status,
        publish_date: article.publishDate || undefined,
        metadata: article.metadata || {},
        created_at: article.createdAt,
        updated_at: article.updatedAt,
      })),
      total: response.total,
      count: response.count,
    };

    return httpResponse;
  }

  @Get('articles/:id')
  @ApiOperation({ summary: 'Get article by ID' })
  @ApiResponse({ status: 200, description: 'Article retrieved successfully', type: ArticleResponseDto })
  async getArticle(
    @Param('hotel') hotelSlug: string,
    @Param('id') id: string,
  ): Promise<ArticleResponseDto> {
    await this.resolveHotelCode(hotelSlug); // Validate hotel exists
    const request = { id };
    const response = await this.cmsService.getArticle(request).toPromise();
    if (!response?.success || !response?.article) {
      throw new BadRequestException(response?.errorMessage || 'Failed to get article');
    }

    // Convert protobuf response (camelCase) to HTTP response (snake_case)
    // Return article object directly (Riptik pattern - no wrapper)
    const article: ArticleResponseDto = {
      id: response.article.id,
      organizer_id: response.article.organizerId,
      slug: response.article.slug,
      title: response.article.title,
      content: response.article.content,
      excerpt: response.article.excerpt,
      featured_image_id: response.article.featuredImageId || undefined,
      author_id: response.article.authorId || undefined,
      event_id: response.article.eventId || undefined,
      type: response.article.type,
      is_featured: response.article.isFeatured,
      position: response.article.position || undefined,
      status: response.article.status,
      publish_date: response.article.publishDate || undefined,
      metadata: response.article.metadata || {},
      created_at: response.article.createdAt,
      updated_at: response.article.updatedAt,
    };

    return article;
  }

  @Post('articles')
  @ApiOperation({ summary: 'Create article' })
  @ApiResponse({ status: 201, description: 'Article created successfully', type: ArticleResponseDto })
  async createArticle(
    @Param('hotel') hotelSlug: string,
    @Body() dto: CreateArticleDto,
  ): Promise<ArticleResponseDto> {
    const organizerId = await this.resolveHotelCode(hotelSlug);

    // Transform DTO (snake_case) to protobuf request (camelCase)
    const request: ArticleProto.CreateArticleRequest = {
      organizerId,
      slug: dto.slug,
      title: dto.title,
      content: dto.content,
      excerpt: dto.excerpt || {},      // Default to empty map like Riptik
      type: dto.type,
      status: dto.status,
      isFeatured: dto.is_featured,
      metadata: dto.metadata || {},    // Default to empty map like Riptik
    };

    // Optional fields
    if (dto.featured_image_id) request.featuredImageId = dto.featured_image_id;
    if (dto.event_id !== undefined) request.eventId = dto.event_id;
    if (dto.publish_date) request.publishDate = dto.publish_date;

    console.log('[DEBUG] createArticle - organizerId:', organizerId);
    console.log('[DEBUG] createArticle - request:', JSON.stringify(request, null, 2));

    const response = await this.cmsService.createArticle(request).toPromise();

    console.log('[DEBUG] createArticle - response:', JSON.stringify(response, null, 2));
    if (!response?.success || !response?.article) {
      throw new BadRequestException(response?.errorMessage || 'Failed to create article');
    }

    // Convert protobuf response (camelCase) to HTTP response (snake_case)
    // Return article object directly (Riptik pattern - no wrapper)
    const article: ArticleResponseDto = {
      id: response.article.id,
      organizer_id: response.article.organizerId,
      slug: response.article.slug,
      title: response.article.title,
      content: response.article.content,
      excerpt: response.article.excerpt,
      featured_image_id: response.article.featuredImageId || undefined,
      author_id: response.article.authorId || undefined,
      event_id: response.article.eventId || undefined,
      type: response.article.type,
      is_featured: response.article.isFeatured,
      position: response.article.position || undefined,
      status: response.article.status,
      publish_date: response.article.publishDate || undefined,
      metadata: response.article.metadata || {},
      created_at: response.article.createdAt,
      updated_at: response.article.updatedAt,
    };

    return article;
  }

  @Put('articles/:id')
  @ApiOperation({ summary: 'Update article' })
  @ApiResponse({ status: 200, description: 'Article updated successfully', type: ArticleResponseDto })
  async updateArticle(
    @Param('hotel') hotelSlug: string,
    @Param('id') id: string,
    @Body() dto: UpdateArticleDto,
  ): Promise<ArticleResponseDto> {
    const organizerId = await this.resolveHotelCode(hotelSlug);

    // Transform DTO (snake_case) to protobuf request (camelCase)
    const request: ArticleProto.UpdateArticleRequest = {
      id,
      title: dto.title,
      content: dto.content,
      excerpt: dto.excerpt,
      type: dto.type,
      isFeatured: dto.is_featured,
      status: dto.status,
      metadata: dto.metadata,
    };

    // Optional fields
    if (dto.featured_image_id) request.featuredImageId = dto.featured_image_id;
    if (dto.event_id !== undefined) request.eventId = dto.event_id;
    if (dto.position !== undefined) request.position = dto.position;
    if (dto.publish_date) request.publishDate = dto.publish_date;

    const response = await this.cmsService.updateArticle(request).toPromise();

    // Cache invalidation (Riptik pattern)
    this.natsClient.emit('cache:invalidate', {
      pattern: `cms:article:${id}`,
      hotel_id: organizerId,
      timestamp: new Date().toISOString(),
    });

    if (!response?.success || !response?.article) {
      throw new BadRequestException(response?.errorMessage || 'Failed to update article');
    }

    // Convert protobuf response (camelCase) to HTTP response (snake_case)
    // Return article object directly (Riptik pattern - no wrapper)
    const article: ArticleResponseDto = {
      id: response.article.id,
      organizer_id: response.article.organizerId,
      slug: response.article.slug,
      title: response.article.title,
      content: response.article.content,
      excerpt: response.article.excerpt,
      featured_image_id: response.article.featuredImageId || undefined,
      author_id: response.article.authorId || undefined,
      event_id: response.article.eventId || undefined,
      type: response.article.type,
      is_featured: response.article.isFeatured,
      position: response.article.position || undefined,
      status: response.article.status,
      publish_date: response.article.publishDate || undefined,
      metadata: response.article.metadata || {},
      created_at: response.article.createdAt,
      updated_at: response.article.updatedAt,
    };

    return article;
  }

  @Delete('articles/:id')
  @ApiOperation({ summary: 'Delete article' })
  @ApiResponse({ status: 204, description: 'Article deleted successfully' })
  async deleteArticle(
    @Param('hotel') hotelSlug: string,
    @Param('id') id: string,
  ): Promise<void> {
    const organizerId = await this.resolveHotelCode(hotelSlug);
    const request = { id };
    const response = await this.cmsService.deleteArticle(request).toPromise();

    // Cache invalidation
    this.natsClient.emit('cache:invalidate', {
      pattern: `cms:article:${id}`,
      hotel_id: organizerId,
      timestamp: new Date().toISOString(),
    });

    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to delete article');
    }
    // Return 204 No Content (Riptik pattern)
  }

  @Post('articles/:id/publish')
  @ApiOperation({ summary: 'Publish article' })
  @ApiResponse({ status: 200, description: 'Article published successfully', type: ArticleResponseDto })
  async publishArticle(
    @Param('hotel') hotelSlug: string,
    @Param('id') id: string,
    @Body() dto?: PublishArticleDto,
  ): Promise<ArticleResponseDto> {
    await this.resolveHotelCode(hotelSlug);

    const request: ArticleProto.PublishArticleRequest = {
      id,
      publishDate: dto?.publish_date,
    };

    const response = await this.cmsService.publishArticle(request).toPromise();
    if (!response?.success || !response?.article) {
      throw new BadRequestException(response?.errorMessage || 'Failed to publish article');
    }

    // Return article object directly (Riptik pattern)
    const article: ArticleResponseDto = {
      id: response.article.id,
      organizer_id: response.article.organizerId,
      slug: response.article.slug,
      title: response.article.title,
      content: response.article.content,
      excerpt: response.article.excerpt,
      featured_image_id: response.article.featuredImageId || undefined,
      author_id: response.article.authorId || undefined,
      event_id: response.article.eventId || undefined,
      type: response.article.type,
      is_featured: response.article.isFeatured,
      position: response.article.position || undefined,
      status: response.article.status,
      publish_date: response.article.publishDate || undefined,
      metadata: response.article.metadata || {},
      created_at: response.article.createdAt,
      updated_at: response.article.updatedAt,
    };

    return article;
  }

  @Post('articles/:id/unpublish')
  @ApiOperation({ summary: 'Unpublish article' })
  @ApiResponse({ status: 200, description: 'Article unpublished successfully', type: ArticleResponseDto })
  async unpublishArticle(
    @Param('hotel') hotelSlug: string,
    @Param('id') id: string,
  ): Promise<ArticleResponseDto> {
    await this.resolveHotelCode(hotelSlug);
    const request = { id };
    const response = await this.cmsService.unpublishArticle(request).toPromise();
    if (!response?.success || !response?.article) {
      throw new BadRequestException(response?.errorMessage || 'Failed to unpublish article');
    }

    // Return article object directly (Riptik pattern)
    const article: ArticleResponseDto = {
      id: response.article.id,
      organizer_id: response.article.organizerId,
      slug: response.article.slug,
      title: response.article.title,
      content: response.article.content,
      excerpt: response.article.excerpt,
      featured_image_id: response.article.featuredImageId || undefined,
      author_id: response.article.authorId || undefined,
      event_id: response.article.eventId || undefined,
      type: response.article.type,
      is_featured: response.article.isFeatured,
      position: response.article.position || undefined,
      status: response.article.status,
      publish_date: response.article.publishDate || undefined,
      metadata: response.article.metadata || {},
      created_at: response.article.createdAt,
      updated_at: response.article.updatedAt,
    };

    return article;
  }

  @Get('articles/featured/list')
  @ApiOperation({ summary: 'List featured articles' })
  @ApiResponse({ status: 200, description: 'Featured articles listed successfully' })
  async listFeaturedArticles(
    @Param('hotel') hotelSlug: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    const organizerId = await this.resolveHotelCode(hotelSlug);
    const limitNum = limit ? Math.min(parseInt(limit, 10), 100) : 20;
    const offsetNum = offset ? parseInt(offset, 10) : 0;

    const request = {
      organizerId: organizerId,
      limit: limitNum,
      offset: offsetNum,
    };
    const response = await this.cmsService.listFeaturedArticles(request).toPromise();
    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to list featured articles');
    }
    return response;
  }

  @Get('articles/type/:type')
  @ApiOperation({ summary: 'List articles by type' })
  @ApiResponse({ status: 200, description: 'Articles filtered by type' })
  async listArticlesByType(
    @Param('hotel') hotelSlug: string,
    @Param('type') type: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    const organizerId = await this.resolveHotelCode(hotelSlug);
    const limitNum = limit ? Math.min(parseInt(limit, 10), 100) : 20;
    const offsetNum = offset ? parseInt(offset, 10) : 0;

    const request = {
      organizerId: organizerId,
      type,
      limit: limitNum,
      offset: offsetNum,
    };
    const response = await this.cmsService.listArticlesByType(request).toPromise();
    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to list articles by type');
    }
    return response;
  }

  @Get('articles/related/:articleId')
  @ApiOperation({ summary: 'Get related articles' })
  @ApiResponse({ status: 200, description: 'Related articles retrieved' })
  async listRelatedArticles(
    @Param('hotel') hotelSlug: string,
    @Param('articleId') articleId: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    await this.resolveHotelCode(hotelSlug);
    const limitNum = limit ? Math.min(parseInt(limit, 10), 50) : 10;
    const offsetNum = offset ? parseInt(offset, 10) : 0;

    const request = {
      articleId,
      limit: limitNum,
      offset: offsetNum,
    };
    const response = await this.cmsService.listRelatedArticles(request).toPromise();
    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to list related articles');
    }
    return response;
  }

  // ============ PAGE ENDPOINTS ============

  @Get('pages')
  @ApiOperation({ summary: 'List pages' })
  @ApiResponse({ status: 200, description: 'Pages listed successfully', type: ListPagesResponseDto })
  async listPages(
    @Param('hotel') hotelSlug: string,
    @Query('status') status?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ): Promise<ListPagesResponseDto> {
    const organizerId = await this.resolveHotelCode(hotelSlug);
    const limitNum = limit ? Math.min(parseInt(limit, 10), 100) : 20;
    const offsetNum = offset ? parseInt(offset, 10) : 0;

    const request = {
      organizerId: organizerId,
      status: status || undefined,
      limit: limitNum,
      offset: offsetNum,
    };
    const response = await this.cmsService.listPages(request).toPromise();
    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to list pages');
    }

    // Transform protobuf (camelCase) to HTTP (snake_case) - Riptik pattern
    const httpResponse: ListPagesResponseDto = {
      pages: (response.pages || []).map(page => ({
        id: page.id,
        organizer_id: page.organizerId,
        slug: page.slug,
        title: page.title || {},
        content: page.content || {},
        status: page.status,
        created_at: page.createdAt,
        updated_at: page.updatedAt,
        position: page.position,
        publish_date: page.publishDate,
      })),
      total: response.total || 0,
      count: response.pages?.length || 0,
    };
    return httpResponse;
  }

  @Get('pages/:id')
  @ApiOperation({ summary: 'Get page by ID' })
  @ApiResponse({ status: 200, description: 'Page retrieved successfully', type: PageResponseDto })
  async getPage(
    @Param('hotel') hotelSlug: string,
    @Param('id') id: string,
  ): Promise<PageResponseDto> {
    await this.resolveHotelCode(hotelSlug);
    const request = { id };
    const response = await this.cmsService.getPage(request).toPromise();
    if (!response?.success || !response?.page) {
      throw new BadRequestException(response?.errorMessage || 'Failed to get page');
    }

    // Transform protobuf (camelCase) to HTTP (snake_case) - Riptik pattern
    // Return page object directly (no wrapper)
    const page: PageResponseDto = {
      id: response.page.id,
      organizer_id: response.page.organizerId,
      slug: response.page.slug,
      title: response.page.title || {},
      content: response.page.content || {},
      status: response.page.status,
      created_at: response.page.createdAt,
      updated_at: response.page.updatedAt,
      position: response.page.position,
      publish_date: response.page.publishDate,
    };
    return page;
  }

  @Post('pages')
  @ApiOperation({ summary: 'Create page' })
  @ApiResponse({ status: 201, description: 'Page created successfully', type: PageResponseDto })
  async createPage(
    @Param('hotel') hotelSlug: string,
    @Body() dto: CreatePageDto,
  ): Promise<PageResponseDto> {
    const organizerId = await this.resolveHotelCode(hotelSlug);

    // Transform DTO (snake_case) to protobuf request (camelCase)
    const request: PageProto.CreatePageRequest = {
      organizerId,
      slug: dto.slug,
      title: dto.title,
      content: dto.content,
      status: dto.status,
      metadata: dto.metadata || {},
    };

    // Optional fields (position not available in create, only in update)
    if (dto.publish_date) request.publishDate = dto.publish_date;

    const response = await this.cmsService.createPage(request).toPromise();
    if (!response?.success || !response?.page) {
      throw new BadRequestException(response?.errorMessage || 'Failed to create page');
    }

    // Transform protobuf (camelCase) to HTTP (snake_case) - Riptik pattern
    // Return page object directly (no wrapper)
    const page: PageResponseDto = {
      id: response.page.id,
      organizer_id: response.page.organizerId,
      slug: response.page.slug,
      title: response.page.title || {},
      content: response.page.content || {},
      status: response.page.status,
      created_at: response.page.createdAt,
      updated_at: response.page.updatedAt,
      position: response.page.position,
      publish_date: response.page.publishDate,
    };
    return page;
  }

  @Put('pages/:id')
  @ApiOperation({ summary: 'Update page' })
  @ApiResponse({ status: 200, description: 'Page updated successfully', type: PageResponseDto })
  async updatePage(
    @Param('hotel') hotelSlug: string,
    @Param('id') id: string,
    @Body() dto: UpdatePageDto,
  ): Promise<PageResponseDto> {
    const organizerId = await this.resolveHotelCode(hotelSlug);

    // Transform DTO (snake_case) to protobuf request (camelCase)
    const request: PageProto.UpdatePageRequest = {
      id,
      title: dto.title,
      content: dto.content,
      status: dto.status,
      metadata: dto.metadata || {},
    };

    // Optional fields
    if (dto.position !== undefined) request.position = dto.position;
    if (dto.publish_date) request.publishDate = dto.publish_date;

    const response = await this.cmsService.updatePage(request).toPromise();

    // Cache invalidation
    this.natsClient.emit('cache:invalidate', {
      pattern: `cms:page:${id}`,
      hotel_id: organizerId,
      timestamp: new Date().toISOString(),
    });

    if (!response?.success || !response?.page) {
      throw new BadRequestException(response?.errorMessage || 'Failed to update page');
    }

    // Transform protobuf (camelCase) to HTTP (snake_case) - Riptik pattern
    // Return page object directly (no wrapper)
    const page: PageResponseDto = {
      id: response.page.id,
      organizer_id: response.page.organizerId,
      slug: response.page.slug,
      title: response.page.title || {},
      content: response.page.content || {},
      status: response.page.status,
      created_at: response.page.createdAt,
      updated_at: response.page.updatedAt,
      position: response.page.position,
      publish_date: response.page.publishDate,
    };
    return page;
  }

  @Delete('pages/:id')
  @ApiOperation({ summary: 'Delete page' })
  @ApiResponse({ status: 204, description: 'Page deleted successfully' })
  async deletePage(
    @Param('hotel') hotelSlug: string,
    @Param('id') id: string,
  ): Promise<void> {
    const organizerId = await this.resolveHotelCode(hotelSlug);
    const request = { id };
    const response = await this.cmsService.deletePage(request).toPromise();

    // Cache invalidation
    this.natsClient.emit('cache:invalidate', {
      pattern: `cms:page:${id}`,
      hotel_id: organizerId,
      timestamp: new Date().toISOString(),
    });

    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to delete page');
    }
    // Return 204 No Content (Riptik pattern)
  }

  @Post('pages/:id/publish')
  @ApiOperation({ summary: 'Publish page' })
  @ApiResponse({ status: 200, description: 'Page published successfully', type: PageResponseDto })
  async publishPage(
    @Param('hotel') hotelSlug: string,
    @Param('id') id: string,
    @Body() dto?: PublishPageDto,
  ): Promise<PageResponseDto> {
    await this.resolveHotelCode(hotelSlug);

    const request: PageProto.PublishPageRequest = {
      id,
      publishDate: dto?.publish_date,
    };

    const response = await this.cmsService.publishPage(request).toPromise();
    if (!response?.success || !response?.page) {
      throw new BadRequestException(response?.errorMessage || 'Failed to publish page');
    }

    // Transform protobuf (camelCase) to HTTP (snake_case) - Riptik pattern
    // Return page object directly (no wrapper)
    const page: PageResponseDto = {
      id: response.page.id,
      organizer_id: response.page.organizerId,
      slug: response.page.slug,
      title: response.page.title || {},
      content: response.page.content || {},
      status: response.page.status,
      created_at: response.page.createdAt,
      updated_at: response.page.updatedAt,
      position: response.page.position,
      publish_date: response.page.publishDate,
    };
    return page;
  }

  @Post('pages/:id/unpublish')
  @ApiOperation({ summary: 'Unpublish page' })
  @ApiResponse({ status: 200, description: 'Page unpublished successfully', type: PageResponseDto })
  async unpublishPage(
    @Param('hotel') hotelSlug: string,
    @Param('id') id: string,
  ): Promise<PageResponseDto> {
    await this.resolveHotelCode(hotelSlug);
    const request = { id };
    const response = await this.cmsService.unpublishPage(request).toPromise();
    if (!response?.success || !response?.page) {
      throw new BadRequestException(response?.errorMessage || 'Failed to unpublish page');
    }

    // Transform protobuf (camelCase) to HTTP (snake_case) - Riptik pattern
    // Return page object directly (no wrapper)
    const page: PageResponseDto = {
      id: response.page.id,
      organizer_id: response.page.organizerId,
      slug: response.page.slug,
      title: response.page.title || {},
      content: response.page.content || {},
      status: response.page.status,
      created_at: response.page.createdAt,
      updated_at: response.page.updatedAt,
      position: response.page.position,
      publish_date: response.page.publishDate,
    };
    return page;
  }

  // ============ TAG ENDPOINTS ============

  @Get('tags')
  @ApiOperation({ summary: 'List tags' })
  @ApiResponse({ status: 200, description: 'Tags listed successfully', type: ListTagsResponseDto })
  async listTags(
    @Param('hotel') hotelSlug: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ): Promise<ListTagsResponseDto> {
    const organizerId = await this.resolveHotelCode(hotelSlug);
    const limitNum = limit ? Math.min(parseInt(limit, 10), 100) : 20;
    const offsetNum = offset ? parseInt(offset, 10) : 0;

    const request = {
      organizerId: organizerId,
      limit: limitNum,
      offset: offsetNum,
    };
    const response = await this.cmsService.listTags(request).toPromise();
    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to list tags');
    }

    // Transform protobuf (camelCase) to HTTP (snake_case) - Riptik pattern
    // No wrapper fields (success, error_code, error_message)
    const httpResponse: ListTagsResponseDto = {
      tags: (response.tags || []).map(tag => ({
        id: tag.id,
        organizer_id: tag.organizerId,
        slug: tag.slug,
        name: tag.name || {},
        description: tag.description || {},
        type: tag.type,
        article_count: tag.articleCount || 0,
        created_at: tag.createdAt,
        updated_at: tag.updatedAt,
        color: tag.color || undefined,
        icon: tag.icon || undefined,
        parent_id: tag.parentId || undefined,
        position: tag.position,
      })),
      total: response.total || 0,
      count: response.tags?.length || 0,
    };

    return httpResponse;
  }

  @Get('tags/:id')
  @ApiOperation({ summary: 'Get tag by ID' })
  @ApiResponse({ status: 200, description: 'Tag retrieved successfully', type: TagResponseDto })
  async getTag(
    @Param('hotel') hotelSlug: string,
    @Param('id') id: string,
  ): Promise<TagResponseDto> {
    await this.resolveHotelCode(hotelSlug);
    const request = { id };
    const response = await this.cmsService.getTag(request).toPromise();
    if (!response?.success || !response?.tag) {
      throw new BadRequestException(response?.errorMessage || 'Failed to get tag');
    }

    // Transform protobuf (camelCase) to HTTP (snake_case) - Riptik pattern
    // Return tag object directly (no wrapper)
    const tag: TagResponseDto = {
      id: response.tag.id,
      organizer_id: response.tag.organizerId,
      slug: response.tag.slug,
      name: response.tag.name || {},
      description: response.tag.description || {},
      type: response.tag.type,
      article_count: response.tag.articleCount || 0,
      created_at: response.tag.createdAt,
      updated_at: response.tag.updatedAt,
      color: response.tag.color || undefined,
      icon: response.tag.icon || undefined,
      parent_id: response.tag.parentId || undefined,
      position: response.tag.position,
    };

    return tag;
  }

  @Get('tags/slug/:slug')
  @ApiOperation({ summary: 'Get tag by slug' })
  @ApiResponse({ status: 200, description: 'Tag retrieved successfully', type: TagResponseDto })
  async getTagBySlug(
    @Param('hotel') hotelSlug: string,
    @Param('slug') slug: string,
  ): Promise<TagResponseDto> {
    const organizerId = await this.resolveHotelCode(hotelSlug);
    const request = { slug, organizerId: organizerId };
    const response = await this.cmsService.getTagBySlug(request).toPromise();
    if (!response?.success || !response?.tag) {
      throw new BadRequestException(response?.errorMessage || 'Failed to get tag by slug');
    }

    // Transform protobuf (camelCase) to HTTP (snake_case) - Riptik pattern
    // Using any to handle proto-types mismatch with generated types
    const responseTag = response.tag as any;
    const tag: TagResponseDto = {
      id: responseTag.id,
      organizer_id: responseTag.organizerId,
      slug: responseTag.slug,
      name: responseTag.name || {},
      description: responseTag.description || {},
      type: responseTag.type || 'category',
      article_count: responseTag.articleCount || 0,
      created_at: responseTag.createdAt,
      updated_at: responseTag.updatedAt,
      color: responseTag.color || undefined,
      icon: responseTag.icon || undefined,
      parent_id: responseTag.parentId || undefined,
      position: responseTag.position,
    };

    return tag;
  }

  @Get('tags/hierarchy')
  @ApiOperation({ summary: 'Get tag hierarchy' })
  @ApiResponse({ status: 200, description: 'Tag hierarchy retrieved', type: ListTagsResponseDto })
  async getTagHierarchy(@Param('hotel') hotelSlug: string): Promise<ListTagsResponseDto> {
    const organizerId = await this.resolveHotelCode(hotelSlug);
    const request = { organizerId: organizerId };
    const response = await this.cmsService.getTagHierarchy(request).toPromise();
    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to get tag hierarchy');
    }

    // Transform protobuf (camelCase) to HTTP (snake_case) - Riptik pattern
    // Using any to handle proto-types mismatch with generated types
    const httpResponse: ListTagsResponseDto = {
      tags: (response.tags || []).map((tag: any) => ({
        id: tag.id,
        organizer_id: tag.organizerId,
        slug: tag.slug,
        name: tag.name || {},
        description: tag.description || {},
        type: tag.type || 'category',
        article_count: tag.articleCount || 0,
        created_at: tag.createdAt,
        updated_at: tag.updatedAt,
        color: tag.color || undefined,
        icon: tag.icon || undefined,
        parent_id: tag.parentId || undefined,
        position: tag.position,
      })),
      total: response.tags?.length || 0,
      count: response.tags?.length || 0,
    };

    return httpResponse;
  }

  @Get('tags/:parentId/children')
  @ApiOperation({ summary: 'Get tag children' })
  @ApiResponse({ status: 200, description: 'Tag children retrieved', type: ListTagsResponseDto })
  async getTagChildren(
    @Param('hotel') hotelSlug: string,
    @Param('parentId') parentId: string,
  ): Promise<ListTagsResponseDto> {
    await this.resolveHotelCode(hotelSlug);
    const request = { parentId };
    const response = await this.cmsService.getTagChildren(request).toPromise();
    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to get tag children');
    }

    // Transform protobuf (camelCase) to HTTP (snake_case) - Riptik pattern
    // Using any to handle proto-types mismatch with generated types
    const httpResponse: ListTagsResponseDto = {
      tags: (response.tags || []).map((tag: any) => ({
        id: tag.id,
        organizer_id: tag.organizerId,
        slug: tag.slug,
        name: tag.name || {},
        description: tag.description || {},
        type: tag.type || 'category',
        article_count: tag.articleCount || 0,
        created_at: tag.createdAt,
        updated_at: tag.updatedAt,
        color: tag.color || undefined,
        icon: tag.icon || undefined,
        parent_id: tag.parentId || undefined,
        position: tag.position,
      })),
      total: response.tags?.length || 0,
      count: response.tags?.length || 0,
    };

    return httpResponse;
  }

  @Post('tags')
  @ApiOperation({ summary: 'Create tag' })
  @ApiResponse({ status: 201, description: 'Tag created successfully', type: TagResponseDto })
  async createTag(
    @Param('hotel') hotelSlug: string,
    @Body() dto: CreateTagDto,
  ): Promise<TagResponseDto> {
    const organizerId = await this.resolveHotelCode(hotelSlug);

    // Convert string to i18n map like Riptik does
    const nameMap: Record<string, string> = typeof dto.name === 'string' 
      ? { en: dto.name } 
      : dto.name || {};
    
    const descriptionMap: Record<string, string> = typeof dto.description === 'string'
      ? { en: dto.description }
      : dto.description || {};

    // Use 'type' if 'status' not provided (Riptik compatibility)
    const status = dto.status || dto.type || 'active';

    // Transform DTO (snake_case) to protobuf request (camelCase)
    const request: TagProto.CreateTagRequest = {
      organizerId,
      slug: dto.slug,
      name: nameMap,
      description: descriptionMap,
      status: status,
    };

    // Optional fields
    if (dto.parent_id) request.parentId = dto.parent_id;

    const response = await this.cmsService.createTag(request).toPromise();

    if (!response?.success || !response?.tag) {
      throw new BadRequestException(response?.errorMessage || 'Failed to create tag');
    }

    // Transform protobuf (camelCase) to HTTP (snake_case) - Riptik pattern
    // Return tag object directly (no wrapper)
    const tag: TagResponseDto = {
      id: response.tag.id,
      organizer_id: response.tag.organizerId,
      slug: response.tag.slug,
      name: response.tag.name || {},
      description: response.tag.description || {},
      type: response.tag.type || status,
      article_count: response.tag.articleCount || 0,
      created_at: response.tag.createdAt,
      updated_at: response.tag.updatedAt,
      color: dto.color || response.tag.color || undefined,
      icon: response.tag.icon || undefined,
      parent_id: response.tag.parentId || undefined,
      position: response.tag.position,
    };

    return tag;
  }

  @Put('tags/:id')
  @ApiOperation({ summary: 'Update tag' })
  @ApiResponse({ status: 200, description: 'Tag updated successfully', type: TagResponseDto })
  async updateTag(
    @Param('hotel') hotelSlug: string,
    @Param('id') id: string,
    @Body() dto: UpdateTagDto,
  ): Promise<TagResponseDto> {
    await this.resolveHotelCode(hotelSlug);

    // Convert string to i18n map like Riptik does
    const nameMap: Record<string, string> = dto.name 
      ? (typeof dto.name === 'string' ? { en: dto.name } : dto.name)
      : {};
    
    const descriptionMap: Record<string, string> = dto.description
      ? (typeof dto.description === 'string' ? { en: dto.description } : dto.description)
      : {};

    // Use 'type' if 'status' not provided (Riptik compatibility), default to 'active'
    const status = dto.status || dto.type || 'active';

    // Transform DTO (snake_case) to protobuf request (camelCase)
    const request: TagProto.UpdateTagRequest = {
      id,
      name: nameMap,
      description: descriptionMap,
      status: status,
    };

    // Optional fields
    if (dto.parent_id) request.parentId = dto.parent_id;
    if (dto.position !== undefined) request.position = dto.position;

    const response = await this.cmsService.updateTag(request).toPromise();

    if (!response?.success || !response?.tag) {
      throw new BadRequestException(response?.errorMessage || 'Failed to update tag');
    }

    // Transform protobuf (camelCase) to HTTP (snake_case) - Riptik pattern
    // Return tag object directly (no wrapper)
    const tag: TagResponseDto = {
      id: response.tag.id,
      organizer_id: response.tag.organizerId,
      slug: response.tag.slug,
      name: response.tag.name || {},
      description: response.tag.description || {},
      type: response.tag.type || status,
      article_count: response.tag.articleCount || 0,
      created_at: response.tag.createdAt,
      updated_at: response.tag.updatedAt,
      color: dto.color || response.tag.color || undefined,
      icon: response.tag.icon || undefined,
      parent_id: response.tag.parentId || undefined,
      position: response.tag.position,
    };

    return tag;
  }

  @Delete('tags/:id')
  @ApiOperation({ summary: 'Delete tag' })
  @ApiResponse({ status: 204, description: 'Tag deleted successfully' })
  async deleteTag(
    @Param('hotel') hotelSlug: string,
    @Param('id') id: string,
  ): Promise<void> {
    await this.resolveHotelCode(hotelSlug);
    const request = { id };
    const response = await this.cmsService.deleteTag(request).toPromise();
    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to delete tag');
    }
    // Return 204 No Content (Riptik pattern)
  }

  // ============ IMAGE ENDPOINTS ============

  @Get('images')
  @ApiOperation({ summary: 'List images' })
  @ApiResponse({ status: 200, description: 'Images listed successfully', type: ListImagesResponseDto })
  async listImages(
    @Param('hotel') hotelSlug: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ): Promise<ListImagesResponseDto> {
    const organizerId = await this.resolveHotelCode(hotelSlug);
    const limitNum = limit ? Math.min(parseInt(limit, 10), 100) : 20;
    const offsetNum = offset ? parseInt(offset, 10) : 0;

    const request = {
      organizerId: organizerId,
      limit: limitNum,
      offset: offsetNum,
    };
    const response = await this.cmsService.listImages(request).toPromise();
    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to list images');
    }

    // Transform protobuf (camelCase) to HTTP (snake_case) - Riptik pattern
    const httpResponse: ListImagesResponseDto = {
      images: (response.images || []).map((img: any) => ({
        id: img.id,
        organizer_id: img.organizerId,
        file_name: img.fileName,
        original_name: img.originalName,
        mime_type: img.mimeType,
        size: img.size,
        width: img.width,
        height: img.height,
        url: img.url,
        thumbnail_url: img.thumbnailUrl || undefined,
        s3_key: img.s3Key || undefined,
        metadata: img.metadata || {},
        created_at: img.createdAt,
        updated_at: img.updatedAt,
        alt: img.alt || img.altText || {},
        caption: img.caption || {},
      })),
      total: response.total || 0,
      count: response.images?.length || 0,
    };

    return httpResponse;
  }

  @Get('images/:id')
  @ApiOperation({ summary: 'Get image by ID' })
  @ApiResponse({ status: 200, description: 'Image retrieved successfully', type: ImageResponseDto })
  async getImage(
    @Param('hotel') hotelSlug: string,
    @Param('id') id: string,
  ): Promise<ImageResponseDto> {
    await this.resolveHotelCode(hotelSlug);
    const request = { id };
    const response = await this.cmsService.getImage(request).toPromise();
    if (!response?.success || !response?.image) {
      throw new BadRequestException(response?.errorMessage || 'Failed to get image');
    }

    // Transform protobuf (camelCase) to HTTP (snake_case) - Riptik pattern
    const img = response.image as any;
    const image: ImageResponseDto = {
      id: img.id,
      organizer_id: img.organizerId,
      file_name: img.fileName,
      original_name: img.originalName,
      mime_type: img.mimeType,
      size: img.size,
      width: img.width,
      height: img.height,
      url: img.url,
      thumbnail_url: img.thumbnailUrl || undefined,
      s3_key: img.s3Key || undefined,
      metadata: img.metadata || {},
      created_at: img.createdAt,
      updated_at: img.updatedAt,
      alt: img.alt || img.altText || {},
      caption: img.caption || {},
    };

    return image;
  }

  @Post('images/upload')
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({ summary: 'Upload image file' })
  @ApiResponse({ status: 201, description: 'Image uploaded successfully', type: ImageResponseDto })
  async uploadImage(
    @Param('hotel') hotelSlug: string,
    @UploadedFile() file: Express.Multer.File,
    @Body('alt_text') altText?: string,
  ): Promise<ImageResponseDto> {
    const organizerId = await this.resolveHotelCode(hotelSlug);

    if (!file) {
      throw new BadRequestException('File is required');
    }

    if (file.size > 50 * 1024 * 1024) {
      throw new BadRequestException('File size exceeds 50MB limit');
    }

    // Service expects snake_case parameters
    const request = {
      file_name: file.originalname,
      file_data: file.buffer,
      content_type: file.mimetype,
      alt_text: altText ? { en: altText } : undefined,
      organizer_id: organizerId,
    };

    const response = await this.cmsService.uploadImage(request).toPromise();

    if (!response?.success || !response?.image) {
      throw new BadRequestException(response?.errorMessage || 'Failed to upload image');
    }

    // Transform protobuf (camelCase) to HTTP (snake_case) - Riptik pattern
    const img = response.image as any;
    const image: ImageResponseDto = {
      id: img.id,
      organizer_id: img.organizerId,
      file_name: img.fileName,
      original_name: img.originalName,
      mime_type: img.mimeType,
      size: img.size,
      width: img.width,
      height: img.height,
      url: img.url,
      thumbnail_url: img.thumbnailUrl || undefined,
      s3_key: img.s3Key || undefined,
      metadata: img.metadata || {},
      created_at: img.createdAt,
      updated_at: img.updatedAt,
      alt: img.alt || img.altText || {},
      caption: img.caption || {},
    };

    return image;
  }

  @Post('images')
  @ApiOperation({ summary: 'Create image metadata' })
  @ApiResponse({ status: 201, description: 'Image created successfully' })
  async createImage(
    @Param('hotel') hotelSlug: string,
    @Body() dto: CreateImageDto,
  ) {
    const organizerId = await this.resolveHotelCode(hotelSlug);

    // TODO: Fix createImage to use proper DTO
    const response = await this.cmsService.createImage({} as any).toPromise();
    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to create image');
    }
    return response;
  }

  @Put('images/:id')
  @ApiOperation({ summary: 'Update image' })
  @ApiResponse({ status: 200, description: 'Image updated successfully', type: ImageResponseDto })
  async updateImage(
    @Param('hotel') hotelSlug: string,
    @Param('id') id: string,
    @Body() dto: UpdateImageDto,
  ): Promise<ImageResponseDto> {
    await this.resolveHotelCode(hotelSlug);

    // Transform DTO (snake_case) to protobuf request (camelCase)
    const request: ImageProto.UpdateImageRequest = {
      id,
      altText: dto.alt_text,
    };

    const response = await this.cmsService.updateImage(request).toPromise();
    if (!response?.success || !response?.image) {
      throw new BadRequestException(response?.errorMessage || 'Failed to update image');
    }

    // Transform protobuf (camelCase) to HTTP (snake_case) - Riptik pattern
    const img = response.image as any;
    const image: ImageResponseDto = {
      id: img.id,
      organizer_id: img.organizerId,
      file_name: img.fileName,
      original_name: img.originalName,
      mime_type: img.mimeType,
      size: img.size,
      width: img.width,
      height: img.height,
      url: img.url,
      thumbnail_url: img.thumbnailUrl || undefined,
      s3_key: img.s3Key || undefined,
      metadata: img.metadata || {},
      created_at: img.createdAt,
      updated_at: img.updatedAt,
      alt: img.alt || img.altText || {},
      caption: img.caption || {},
    };

    return image;
  }

  @Delete('images/:id')
  @ApiOperation({ summary: 'Delete image' })
  @ApiResponse({ status: 204, description: 'Image deleted successfully' })
  async deleteImage(
    @Param('hotel') hotelSlug: string,
    @Param('id') id: string,
  ): Promise<void> {
    await this.resolveHotelCode(hotelSlug);
    const request = { id };
    const response = await this.cmsService.deleteImage(request).toPromise();
    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to delete image');
    }
    // Return 204 No Content (Riptik pattern)
  }

  // ============ COLLECTION ENDPOINTS ============

  @Get('collections')
  @ApiOperation({ summary: 'List collections' })
  @ApiResponse({ status: 200, description: 'Collections listed successfully', type: ListCollectionsResponseDto })
  async listCollections(
    @Param('hotel') hotelSlug: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ): Promise<ListCollectionsResponseDto> {
    const organizerId = await this.resolveHotelCode(hotelSlug);
    const limitNum = limit ? Math.min(parseInt(limit, 10), 100) : 20;
    const offsetNum = offset ? parseInt(offset, 10) : 0;

    const request = {
      organizerId: organizerId,
      limit: limitNum,
      offset: offsetNum,
    };
    const response = await this.cmsService.listCollections(request).toPromise();
    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to list collections');
    }

    // Transform protobuf (camelCase) to HTTP (snake_case) - Riptik pattern
    const httpResponse: ListCollectionsResponseDto = {
      collections: (response.collections || []).map((col: any) => ({
        id: col.id,
        organizer_id: col.organizerId,
        name: col.name || {},
        description: col.description || {},
        position: col.position,
        created_at: col.createdAt,
        updated_at: col.updatedAt,
        parent_id: col.parentId || undefined,
        slug: col.slug || undefined,
      })),
      total: response.total || 0,
      count: response.collections?.length || 0,
    };

    return httpResponse;
  }

  @Get('collections/:id')
  @ApiOperation({ summary: 'Get collection by ID' })
  @ApiResponse({ status: 200, description: 'Collection retrieved successfully', type: CollectionResponseDto })
  async getCollection(
    @Param('hotel') hotelSlug: string,
    @Param('id') id: string,
  ): Promise<CollectionResponseDto> {
    await this.resolveHotelCode(hotelSlug);
    const request = { id };
    const response = await this.cmsService.getCollection(request).toPromise();
    if (!response?.success || !response?.collection) {
      throw new BadRequestException(response?.errorMessage || 'Failed to get collection');
    }

    // Transform protobuf (camelCase) to HTTP (snake_case) - Riptik pattern
    const col = response.collection as any;
    const collection: CollectionResponseDto = {
      id: col.id,
      organizer_id: col.organizerId,
      name: col.name || {},
      description: col.description || {},
      position: col.position,
      created_at: col.createdAt,
      updated_at: col.updatedAt,
      parent_id: col.parentId || undefined,
      slug: col.slug || undefined,
    };

    return collection;
  }

  @Get('collections/:parentId/children')
  @ApiOperation({ summary: 'Get collection children' })
  @ApiResponse({ status: 200, description: 'Collection children retrieved', type: ListCollectionsResponseDto })
  async getCollectionChildren(
    @Param('hotel') hotelSlug: string,
    @Param('parentId') parentId: string,
  ): Promise<ListCollectionsResponseDto> {
    await this.resolveHotelCode(hotelSlug);
    const request = { parentId };
    const response = await this.cmsService.getCollectionChildren(request).toPromise();
    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to get collection children');
    }

    // Transform protobuf (camelCase) to HTTP (snake_case) - Riptik pattern
    const httpResponse: ListCollectionsResponseDto = {
      collections: (response.collections || []).map((col: any) => ({
        id: col.id,
        organizer_id: col.organizerId,
        name: col.name || {},
        description: col.description || {},
        position: col.position,
        created_at: col.createdAt,
        updated_at: col.updatedAt,
        parent_id: col.parentId || undefined,
        slug: col.slug || undefined,
      })),
      total: response.collections?.length || 0,
      count: response.collections?.length || 0,
    };

    return httpResponse;
  }

  @Post('collections')
  @ApiOperation({ summary: 'Create collection' })
  @ApiResponse({ status: 201, description: 'Collection created successfully', type: CollectionResponseDto })
  async createCollection(
    @Param('hotel') hotelSlug: string,
    @Body() dto: CreateCollectionDto,
  ): Promise<CollectionResponseDto> {
    const organizerId = await this.resolveHotelCode(hotelSlug);

    // Transform DTO (snake_case) to protobuf request (camelCase)
    const request: CollectionProto.CreateCollectionRequest = {
      organizerId,
      slug: dto.slug,
      name: dto.name,
      description: dto.description,
      status: dto.status,
    };

    // Optional fields
    if (dto.parent_id) request.parentId = dto.parent_id;
    if (dto.cover_image_id) request.coverImageId = dto.cover_image_id;

    const response = await this.cmsService.createCollection(request).toPromise();
    if (!response?.success || !response?.collection) {
      throw new BadRequestException(response?.errorMessage || 'Failed to create collection');
    }

    // Transform protobuf (camelCase) to HTTP (snake_case) - Riptik pattern
    const col = response.collection as any;
    const collection: CollectionResponseDto = {
      id: col.id,
      organizer_id: col.organizerId,
      name: col.name || {},
      description: col.description || {},
      position: col.position,
      created_at: col.createdAt,
      updated_at: col.updatedAt,
      parent_id: col.parentId || undefined,
      slug: col.slug || undefined,
    };

    return collection;
  }

  @Put('collections/:id')
  @ApiOperation({ summary: 'Update collection' })
  @ApiResponse({ status: 200, description: 'Collection updated successfully', type: CollectionResponseDto })
  async updateCollection(
    @Param('hotel') hotelSlug: string,
    @Param('id') id: string,
    @Body() dto: UpdateCollectionDto,
  ): Promise<CollectionResponseDto> {
    await this.resolveHotelCode(hotelSlug);

    // Transform DTO (snake_case) to protobuf request (camelCase)
    const request: CollectionProto.UpdateCollectionRequest = {
      id,
      name: dto.name,
      description: dto.description,
      status: dto.status,
    };

    // Optional fields
    if (dto.parent_id) request.parentId = dto.parent_id;
    if (dto.position !== undefined) request.position = dto.position;
    if (dto.cover_image_id) request.coverImageId = dto.cover_image_id;

    const response = await this.cmsService.updateCollection(request).toPromise();
    if (!response?.success || !response?.collection) {
      throw new BadRequestException(response?.errorMessage || 'Failed to update collection');
    }

    // Transform protobuf (camelCase) to HTTP (snake_case) - Riptik pattern
    const col = response.collection as any;
    const collection: CollectionResponseDto = {
      id: col.id,
      organizer_id: col.organizerId,
      name: col.name || {},
      description: col.description || {},
      position: col.position,
      created_at: col.createdAt,
      updated_at: col.updatedAt,
      parent_id: col.parentId || undefined,
      slug: col.slug || undefined,
    };

    return collection;
  }

  @Delete('collections/:id')
  @ApiOperation({ summary: 'Delete collection' })
  @ApiResponse({ status: 204, description: 'Collection deleted successfully' })
  async deleteCollection(
    @Param('hotel') hotelSlug: string,
    @Param('id') id: string,
  ): Promise<void> {
    await this.resolveHotelCode(hotelSlug);
    const request = { id };
    const response = await this.cmsService.deleteCollection(request).toPromise();
    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to delete collection');
    }
    // Return 204 No Content (Riptik pattern)
  }

  @Get('collections/:collectionId/media')
  @ApiOperation({ summary: 'List collection media' })
  @ApiResponse({ status: 200, description: 'Collection media listed' })
  async listCollectionMedia(
    @Param('hotel') hotelSlug: string,
    @Param('collectionId') collectionId: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    await this.resolveHotelCode(hotelSlug);
    const limitNum = limit ? Math.min(parseInt(limit, 10), 100) : 20;
    const offsetNum = offset ? parseInt(offset, 10) : 0;

    const request = {
      collectionId,
      limit: limitNum,
      offset: offsetNum,
    };
    const response = await this.cmsService.listCollectionMedia(request).toPromise();
    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to list collection media');
    }

    // Transform protobuf (camelCase) to HTTP (snake_case) - Riptik pattern
    return {
      images: (response.images || []).map((img: any) => ({
        id: img.id,
        organizer_id: img.organizerId,
        url: img.url,
        filename: img.filename,
        mime_type: img.mimeType,
        size: img.size,
        width: img.width,
        height: img.height,
        alt: img.alt || {},
        caption: img.caption || {},
        created_at: img.createdAt,
        updated_at: img.updatedAt,
      })),
      total: response.total || 0,
      count: response.images?.length || 0,
    };
  }

  @Post('collections/:collectionId/media')
  @ApiOperation({ summary: 'Add media to collection' })
  @ApiResponse({ status: 200, description: 'Media added to collection' })
  async addMediaToCollection(
    @Param('hotel') hotelSlug: string,
    @Param('collectionId') collectionId: string,
    @Body('image_id') imageId: string,
  ): Promise<{ added: boolean }> {
    await this.resolveHotelCode(hotelSlug);

    if (!imageId) {
      throw new BadRequestException('image_id is required in request body');
    }

    const request = {
      collectionId,
      imageId,
    };
    const response = await this.cmsService.addMediaToCollection(request).toPromise();
    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to add media to collection');
    }
    
    // Return simple success response (Riptik pattern)
    return { added: true };
  }

  @Delete('collections/:collectionId/media')
  @ApiOperation({ summary: 'Remove media from collection' })
  @ApiResponse({ status: 204, description: 'Media removed from collection' })
  async removeMediaFromCollection(
    @Param('hotel') hotelSlug: string,
    @Param('collectionId') collectionId: string,
    @Body('image_id') imageId: string,
  ): Promise<void> {
    await this.resolveHotelCode(hotelSlug);

    if (!imageId) {
      throw new BadRequestException('image_id is required in request body');
    }

    const request = {
      collectionId,
      imageId,
    };
    const response = await this.cmsService.removeMediaFromCollection(request).toPromise();
    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to remove media from collection');
    }
    // Return 204 No Content (Riptik pattern)
  }
}
