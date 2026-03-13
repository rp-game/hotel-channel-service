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
  ValidationPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiBody } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { ClientProxy } from '@nestjs/microservices';
import { connect, NatsConnection, StringCodec } from 'nats';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CasbinAuthorizationGuard } from '../casbin/guards/casbin-authorization.guard';
import { CmsService } from './cms.service';
import { CmsProtobufService } from './cms-protobuf.service';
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
import { UpdateOrganizerSettingsBody, OrganizerSettingsResponse, UpdatePageSettingsBody, UpdateMenuBody, UpdateDomainBody, DomainInfoDto } from '@hotel/contracts/cms';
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
  private rawNats: NatsConnection | null = null;
  private readonly sc = StringCodec();

  constructor(
    private readonly cmsService: CmsService,
    private readonly cmsProtobufService: CmsProtobufService,
    private readonly hotelCache: HotelCacheService,
    @Inject(NATS_CLIENT) private natsClient: ClientProxy,
  ) {}

  /** Raw NATS request for Go services (webshop) that don't use NestJS NATS format */
  private async rawNatsRequest(subject: string, payload: any, timeoutMs = 10000): Promise<any> {
    if (!this.rawNats) {
      const natsUrl = process.env.NATS_URL || 'nats://localhost:4222';
      this.rawNats = await connect({ servers: natsUrl });
    }
    const msg = await this.rawNats.request(
      subject,
      this.sc.encode(JSON.stringify(payload)),
      { timeout: timeoutMs },
    );
    return JSON.parse(this.sc.decode(msg.data));
  }

  /** Raw NATS publish for Go services (fire-and-forget, no NestJS envelope) */
  private async rawNatsPublish(subject: string, payload: any): Promise<void> {
    if (!this.rawNats) {
      const natsUrl = process.env.NATS_URL || 'nats://localhost:4222';
      this.rawNats = await connect({ servers: natsUrl });
    }
    this.rawNats.publish(subject, this.sc.encode(JSON.stringify(payload)));
  }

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

  /**
   * @endpoint GET /hotels/:hotel/cms/articles
   * @summary List articles
   *
   * @swagger_request Path param: hotel (slug), Query params: status?, limit?, offset?
   * @swagger_response ListArticlesResponseDto (200)
   *
   * @function_input hotelSlug: string (from @Param), status?: string, limit?: string, offset?: string (from @Query)
   * @function_output Promise<ListArticlesResponseDto>
   *
   * @nats_pattern cms.article.list (via CmsService)
   * @nats_request ListArticlesRequest { organizerId, status?, limit, offset }
   * @nats_response ListArticlesResponse (protobuf)
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Uses CmsService with protobuf, converts hotel slug to organizerId, transforms camelCase to snake_case
   */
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

  /**
   * @endpoint GET /hotels/:hotel/cms/articles/:id
   * @summary Get article by ID
   *
   * @swagger_request Path params: hotel (slug), id (UUID)
   * @swagger_response ArticleResponseDto (200)
   *
   * @function_input hotelSlug: string, id: string (from @Param)
   * @function_output Promise<ArticleResponseDto>
   *
   * @nats_pattern cms.article.get (via CmsService)
   * @nats_request GetArticleRequest { id }
   * @nats_response GetArticleResponse (protobuf)
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Validates hotel exists, transforms protobuf camelCase to HTTP snake_case
   */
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

  /**
   * @endpoint POST /hotels/:hotel/cms/articles
   * @summary Create article
   *
   * @swagger_request Path param: hotel (slug), Body: CreateArticleDto
   * @swagger_response ArticleResponseDto (201)
   *
   * @function_input hotelSlug: string (from @Param), dto: CreateArticleDto (from @Body)
   * @function_output Promise<ArticleResponseDto>
   *
   * @nats_pattern cms.article.create (via CmsService)
   * @nats_request CreateArticleRequest { organizerId, slug, title, content, excerpt?, type, status, isFeatured, metadata?, featuredImageId?, eventId?, publishDate? }
   * @nats_response CreateArticleResponse (protobuf)
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Transforms snake_case DTO to camelCase protobuf, returns direct article object (Riptik pattern)
   */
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

  /**
   * @endpoint PUT /hotels/:hotel/cms/articles/:id
   * @summary Update article
   *
   * @swagger_request Path params: hotel (slug), id (UUID), Body: UpdateArticleDto
   * @swagger_response ArticleResponseDto (200)
   *
   * @function_input hotelSlug: string, id: string (from @Param), dto: UpdateArticleDto (from @Body)
   * @function_output Promise<ArticleResponseDto>
   *
   * @nats_pattern cms.article.update (via CmsService)
   * @nats_request UpdateArticleRequest { id, title?, content?, excerpt?, type?, isFeatured?, status?, metadata?, featuredImageId?, eventId?, position?, publishDate? }
   * @nats_response UpdateArticleResponse (protobuf)
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Emits cache:invalidate event, transforms snake_case to camelCase, returns direct article object (Riptik pattern)
   */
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

  /**
   * @endpoint DELETE /hotels/:hotel/cms/articles/:id
   * @summary Delete article
   *
   * @swagger_request Path params: hotel (slug), id (UUID)
   * @swagger_response 204 No Content
   *
   * @function_input hotelSlug: string, id: string (from @Param)
   * @function_output Promise<void>
   *
   * @nats_pattern cms.article.delete (via CmsService)
   * @nats_request DeleteArticleRequest { id }
   * @nats_response DeleteArticleResponse (protobuf)
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Emits cache:invalidate event, returns 204 No Content (Riptik pattern)
   */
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

  /**
   * @endpoint POST /hotels/:hotel/cms/articles/:id/publish
   * @summary Publish article
   *
   * @swagger_request Path params: hotel (slug), id (UUID), Body: PublishArticleDto (optional)
   * @swagger_response ArticleResponseDto (200)
   *
   * @function_input hotelSlug: string, id: string (from @Param), dto?: PublishArticleDto (from @Body)
   * @function_output Promise<ArticleResponseDto>
   *
   * @nats_pattern cms.article.publish (via CmsService)
   * @nats_request PublishArticleRequest { id, publishDate? }
   * @nats_response PublishArticleResponse (protobuf)
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Changes article status to published, returns direct article object (Riptik pattern)
   */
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

  /**
   * @endpoint POST /hotels/:hotel/cms/articles/:id/unpublish
   * @summary Unpublish article
   *
   * @swagger_request Path params: hotel (slug), id (UUID)
   * @swagger_response ArticleResponseDto (200)
   *
   * @function_input hotelSlug: string, id: string (from @Param)
   * @function_output Promise<ArticleResponseDto>
   *
   * @nats_pattern cms.article.unpublish (via CmsService)
   * @nats_request UnpublishArticleRequest { id }
   * @nats_response UnpublishArticleResponse (protobuf)
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Changes article status to draft, returns direct article object (Riptik pattern)
   */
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

  /**
   * @endpoint GET /hotels/:hotel/cms/articles/featured/list
   * @summary List featured articles
   *
   * @swagger_request Path param: hotel (slug), Query params: limit?, offset?
   * @swagger_response 200 (no explicit DTO)
   *
   * @function_input hotelSlug: string (from @Param), limit?: string, offset?: string (from @Query)
   * @function_output Promise<any>
   *
   * @nats_pattern cms.article.listFeatured (via CmsService)
   * @nats_request ListFeaturedArticlesRequest { organizerId, limit, offset }
   * @nats_response ListFeaturedArticlesResponse (protobuf)
   *
   * @contract_match PARTIAL
   * @mismatch_details No explicit response DTO defined in Swagger, returns raw CMS service response
   * @verified_date 2026-02-05
   * @notes Filters for is_featured=true, max limit 100, default 20
   */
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

  /**
   * @endpoint GET /hotels/:hotel/cms/articles/type/:type
   * @summary List articles by type
   *
   * @swagger_request Path params: hotel (slug), type (string), Query params: limit?, offset?
   * @swagger_response 200 (no explicit DTO)
   *
   * @function_input hotelSlug: string, type: string (from @Param), limit?: string, offset?: string (from @Query)
   * @function_output Promise<any>
   *
   * @nats_pattern cms.article.listByType (via CmsService)
   * @nats_request ListArticlesByTypeRequest { organizerId, type, limit, offset }
   * @nats_response ListArticlesByTypeResponse (protobuf)
   *
   * @contract_match PARTIAL
   * @mismatch_details No explicit response DTO defined in Swagger, returns raw CMS service response
   * @verified_date 2026-02-05
   * @notes Filters articles by type field, max limit 100, default 20
   */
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

  /**
   * @endpoint GET /hotels/:hotel/cms/articles/related/:articleId
   * @summary Get related articles
   *
   * @swagger_request Path params: hotel (slug), articleId (UUID), Query params: limit?, offset?
   * @swagger_response 200 (no explicit DTO)
   *
   * @function_input hotelSlug: string, articleId: string (from @Param), limit?: string, offset?: string (from @Query)
   * @function_output Promise<any>
   *
   * @nats_pattern cms.article.listRelated (via CmsService)
   * @nats_request ListRelatedArticlesRequest { articleId, limit, offset }
   * @nats_response ListRelatedArticlesResponse (protobuf)
   *
   * @contract_match PARTIAL
   * @mismatch_details No explicit response DTO defined in Swagger, returns raw CMS service response
   * @verified_date 2026-02-05
   * @notes Finds related articles based on tags/type, max limit 50, default 10
   */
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

  /**
   * @endpoint GET /hotels/:hotel/cms/pages
   * @summary List pages
   *
   * @swagger_request Path param: hotel (slug), Query params: status?, limit?, offset?
   * @swagger_response ListPagesResponseDto (200)
   *
   * @function_input hotelSlug: string (from @Param), status?: string, limit?: string, offset?: string (from @Query)
   * @function_output Promise<ListPagesResponseDto>
   *
   * @nats_pattern cms.page.list (via CmsService)
   * @nats_request ListPagesRequest { organizerId, status?, limit, offset }
   * @nats_response ListPagesResponse (protobuf)
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Transforms protobuf camelCase to HTTP snake_case, max limit 100, default 20
   */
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

  /**
   * @endpoint GET /hotels/:hotel/cms/pages/:id
   * @summary Get page by ID
   *
   * @swagger_request Path params: hotel (slug), id (UUID)
   * @swagger_response PageResponseDto (200)
   *
   * @function_input hotelSlug: string, id: string (from @Param)
   * @function_output Promise<PageResponseDto>
   *
   * @nats_pattern cms.page.get (via CmsService)
   * @nats_request GetPageRequest { id }
   * @nats_response GetPageResponse (protobuf)
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Validates hotel exists, transforms protobuf camelCase to HTTP snake_case, returns direct page object (Riptik pattern)
   */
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

  /**
   * @endpoint POST /hotels/:hotel/cms/pages
   * @summary Create page
   *
   * @swagger_request Path param: hotel (slug), Body: CreatePageDto
   * @swagger_response PageResponseDto (201)
   *
   * @function_input hotelSlug: string (from @Param), dto: CreatePageDto (from @Body)
   * @function_output Promise<PageResponseDto>
   *
   * @nats_pattern cms.page.create (via CmsService)
   * @nats_request CreatePageRequest { organizerId, slug, title, content, status, metadata?, publishDate? }
   * @nats_response CreatePageResponse (protobuf)
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Transforms snake_case DTO to camelCase protobuf, returns direct page object (Riptik pattern)
   */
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

  /**
   * @endpoint PUT /hotels/:hotel/cms/pages/:id
   * @summary Update page
   *
   * @swagger_request Path params: hotel (slug), id (UUID), Body: UpdatePageDto
   * @swagger_response PageResponseDto (200)
   *
   * @function_input hotelSlug: string, id: string (from @Param), dto: UpdatePageDto (from @Body)
   * @function_output Promise<PageResponseDto>
   *
   * @nats_pattern cms.page.update (via CmsService)
   * @nats_request UpdatePageRequest { id, title?, content?, status?, metadata?, position?, publishDate? }
   * @nats_response UpdatePageResponse (protobuf)
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Emits cache:invalidate event, transforms snake_case to camelCase, returns direct page object (Riptik pattern)
   */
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

  /**
   * @endpoint DELETE /hotels/:hotel/cms/pages/:id
   * @summary Delete page
   *
   * @swagger_request Path params: hotel (slug), id (UUID)
   * @swagger_response 204 No Content
   *
   * @function_input hotelSlug: string, id: string (from @Param)
   * @function_output Promise<void>
   *
   * @nats_pattern cms.page.delete (via CmsService)
   * @nats_request DeletePageRequest { id }
   * @nats_response DeletePageResponse (protobuf)
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Emits cache:invalidate event, returns 204 No Content (Riptik pattern)
   */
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

  /**
   * @endpoint POST /hotels/:hotel/cms/pages/:id/publish
   * @summary Publish page
   *
   * @swagger_request Path params: hotel (slug), id (UUID), Body: PublishPageDto (optional)
   * @swagger_response PageResponseDto (200)
   *
   * @function_input hotelSlug: string, id: string (from @Param), dto?: PublishPageDto (from @Body)
   * @function_output Promise<PageResponseDto>
   *
   * @nats_pattern cms.page.publish (via CmsService)
   * @nats_request PublishPageRequest { id, publishDate? }
   * @nats_response PublishPageResponse (protobuf)
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Changes page status to published, returns direct page object (Riptik pattern)
   */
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

  /**
   * @endpoint POST /hotels/:hotel/cms/pages/:id/unpublish
   * @summary Unpublish page
   *
   * @swagger_request Path params: hotel (slug), id (UUID)
   * @swagger_response PageResponseDto (200)
   *
   * @function_input hotelSlug: string, id: string (from @Param)
   * @function_output Promise<PageResponseDto>
   *
   * @nats_pattern cms.page.unpublish (via CmsService)
   * @nats_request UnpublishPageRequest { id }
   * @nats_response UnpublishPageResponse (protobuf)
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Changes page status to draft, returns direct page object (Riptik pattern)
   */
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

  /**
   * @endpoint GET /hotels/:hotel/cms/tags
   * @summary List tags
   *
   * @swagger_request Path param: hotel (slug), Query params: limit?, offset?
   * @swagger_response ListTagsResponseDto (200)
   *
   * @function_input hotelSlug: string (from @Param), limit?: string, offset?: string (from @Query)
   * @function_output Promise<ListTagsResponseDto>
   *
   * @nats_pattern cms.tag.list (via CmsService)
   * @nats_request ListTagsRequest { organizerId, limit, offset }
   * @nats_response ListTagsResponse (protobuf)
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Transforms protobuf camelCase to HTTP snake_case, max limit 100, default 20
   */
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

  /**
   * @endpoint GET /hotels/:hotel/cms/tags/:id
   * @summary Get tag by ID
   *
   * @swagger_request Path params: hotel (slug), id (UUID)
   * @swagger_response TagResponseDto (200)
   *
   * @function_input hotelSlug: string, id: string (from @Param)
   * @function_output Promise<TagResponseDto>
   *
   * @nats_pattern cms.tag.get (via CmsService)
   * @nats_request GetTagRequest { id }
   * @nats_response GetTagResponse (protobuf)
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Validates hotel exists, transforms protobuf camelCase to HTTP snake_case, returns direct tag object (Riptik pattern)
   */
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

  /**
   * @endpoint GET /hotels/:hotel/cms/tags/slug/:slug
   * @summary Get tag by slug
   *
   * @swagger_request Path params: hotel (slug), slug (string)
   * @swagger_response TagResponseDto (200)
   *
   * @function_input hotelSlug: string, slug: string (from @Param)
   * @function_output Promise<TagResponseDto>
   *
   * @nats_pattern cms.tag.getBySlug (via CmsService)
   * @nats_request GetTagBySlugRequest { slug, organizerId }
   * @nats_response GetTagBySlugResponse (protobuf)
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Uses organizerId for tag lookup, transforms protobuf camelCase to HTTP snake_case, uses 'any' to handle proto-types mismatch
   */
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

  /**
   * @endpoint GET /hotels/:hotel/cms/tags/hierarchy
   * @summary Get tag hierarchy
   *
   * @swagger_request Path param: hotel (slug)
   * @swagger_response ListTagsResponseDto (200)
   *
   * @function_input hotelSlug: string (from @Param)
   * @function_output Promise<ListTagsResponseDto>
   *
   * @nats_pattern cms.tag.getHierarchy (via CmsService)
   * @nats_request GetTagHierarchyRequest { organizerId }
   * @nats_response GetTagHierarchyResponse (protobuf)
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Returns nested tag structure with parent-child relationships, transforms protobuf camelCase to HTTP snake_case
   */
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

  /**
   * @endpoint GET /hotels/:hotel/cms/tags/:parentId/children
   * @summary Get tag children
   *
   * @swagger_request Path params: hotel (slug), parentId (UUID)
   * @swagger_response ListTagsResponseDto (200)
   *
   * @function_input hotelSlug: string, parentId: string (from @Param)
   * @function_output Promise<ListTagsResponseDto>
   *
   * @nats_pattern cms.tag.getChildren (via CmsService)
   * @nats_request GetTagChildrenRequest { parentId }
   * @nats_response GetTagChildrenResponse (protobuf)
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Returns all immediate children of specified parent tag, transforms protobuf camelCase to HTTP snake_case
   */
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

  /**
   * @endpoint POST /hotels/:hotel/cms/tags
   * @summary Create tag
   *
   * @swagger_request Path param: hotel (slug), Body: CreateTagDto
   * @swagger_response TagResponseDto (201)
   *
   * @function_input hotelSlug: string (from @Param), dto: CreateTagDto (from @Body)
   * @function_output Promise<TagResponseDto>
   *
   * @nats_pattern cms.tag.create (via CmsService)
   * @nats_request CreateTagRequest { organizerId, slug, name, description, status, parentId? }
   * @nats_response CreateTagResponse (protobuf)
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Converts string name/description to i18n map (Riptik compatibility), uses 'type' if 'status' not provided, transforms snake_case to camelCase
   */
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

  /**
   * @endpoint PUT /hotels/:hotel/cms/tags/:id
   * @summary Update tag
   *
   * @swagger_request Path params: hotel (slug), id (UUID), Body: UpdateTagDto
   * @swagger_response TagResponseDto (200)
   *
   * @function_input hotelSlug: string, id: string (from @Param), dto: UpdateTagDto (from @Body)
   * @function_output Promise<TagResponseDto>
   *
   * @nats_pattern cms.tag.update (via CmsService)
   * @nats_request UpdateTagRequest { id, name?, description?, status?, parentId?, position? }
   * @nats_response UpdateTagResponse (protobuf)
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Converts string name/description to i18n map (Riptik compatibility), uses 'type' if 'status' not provided, transforms snake_case to camelCase
   */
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

  /**
   * @endpoint DELETE /hotels/:hotel/cms/tags/:id
   * @summary Delete tag
   *
   * @swagger_request Path params: hotel (slug), id (UUID)
   * @swagger_response 204 No Content
   *
   * @function_input hotelSlug: string, id: string (from @Param)
   * @function_output Promise<void>
   *
   * @nats_pattern cms.tag.delete (via CmsService)
   * @nats_request DeleteTagRequest { id }
   * @nats_response DeleteTagResponse (protobuf)
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Returns 204 No Content (Riptik pattern)
   */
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

  /**
   * @endpoint GET /hotels/:hotel/cms/images
   * @summary List images
   *
   * @swagger_request Path param: hotel (slug), Query params: limit?, offset?
   * @swagger_response ListImagesResponseDto (200)
   *
   * @function_input hotelSlug: string (from @Param), limit?: string, offset?: string (from @Query)
   * @function_output Promise<ListImagesResponseDto>
   *
   * @nats_pattern cms.image.list (via CmsService)
   * @nats_request ListImagesRequest { organizerId, limit, offset }
   * @nats_response ListImagesResponse (protobuf)
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Transforms protobuf camelCase to HTTP snake_case, handles alt/altText field mapping, max limit 100, default 20
   */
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

  /**
   * @endpoint GET /hotels/:hotel/cms/images/:id
   * @summary Get image by ID
   *
   * @swagger_request Path params: hotel (slug), id (UUID)
   * @swagger_response ImageResponseDto (200)
   *
   * @function_input hotelSlug: string, id: string (from @Param)
   * @function_output Promise<ImageResponseDto>
   *
   * @nats_pattern cms.image.get (via CmsService)
   * @nats_request GetImageRequest { id }
   * @nats_response GetImageResponse (protobuf)
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Validates hotel exists, transforms protobuf camelCase to HTTP snake_case, returns direct image object (Riptik pattern)
   */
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

  /**
   * @endpoint POST /hotels/:hotel/cms/images/upload
   * @summary Upload image file
   *
   * @swagger_request Path param: hotel (slug), Body: multipart/form-data (file, alt_text?)
   * @swagger_response ImageResponseDto (201)
   *
   * @function_input hotelSlug: string (from @Param), file: Express.Multer.File (from @UploadedFile), altText?: string (from @Body)
   * @function_output Promise<ImageResponseDto>
   *
   * @nats_pattern cms.image.upload (via CmsService)
   * @nats_request UploadImageRequest { file_name, file_data, content_type, alt_text?, organizer_id }
   * @nats_response UploadImageResponse (protobuf)
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Uses FileInterceptor for multipart upload, validates file size (50MB limit), transforms snake_case to camelCase, uploads to S3
   */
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

  /**
   * @endpoint POST /hotels/:hotel/cms/images
   * @summary Create image metadata
   *
   * @swagger_request Path param: hotel (slug), Body: CreateImageDto
   * @swagger_response 201 (no explicit DTO)
   *
   * @function_input hotelSlug: string (from @Param), dto: CreateImageDto (from @Body)
   * @function_output Promise<any>
   *
   * @nats_pattern cms.image.create (via CmsService)
   * @nats_request CreateImageRequest (currently empty object - TODO)
   * @nats_response CreateImageResponse (protobuf)
   *
   * @contract_match PARTIAL
   * @mismatch_details TODO comment indicates incomplete implementation, uses empty object as request, no explicit response DTO
   * @verified_date 2026-02-05
   * @notes INCOMPLETE: Needs proper DTO implementation
   */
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

  /**
   * @endpoint PUT /hotels/:hotel/cms/images/:id
   * @summary Update image
   *
   * @swagger_request Path params: hotel (slug), id (UUID), Body: UpdateImageDto
   * @swagger_response ImageResponseDto (200)
   *
   * @function_input hotelSlug: string, id: string (from @Param), dto: UpdateImageDto (from @Body)
   * @function_output Promise<ImageResponseDto>
   *
   * @nats_pattern cms.image.update (via CmsService)
   * @nats_request UpdateImageRequest { id, altText? }
   * @nats_response UpdateImageResponse (protobuf)
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Updates image metadata (alt text), transforms snake_case to camelCase, returns direct image object (Riptik pattern)
   */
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

  /**
   * @endpoint DELETE /hotels/:hotel/cms/images/:id
   * @summary Delete image
   *
   * @swagger_request Path params: hotel (slug), id (UUID)
   * @swagger_response 204 No Content
   *
   * @function_input hotelSlug: string, id: string (from @Param)
   * @function_output Promise<void>
   *
   * @nats_pattern cms.image.delete (via CmsService)
   * @nats_request DeleteImageRequest { id }
   * @nats_response DeleteImageResponse (protobuf)
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Deletes from S3 and database, returns 204 No Content (Riptik pattern)
   */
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

  /**
   * @endpoint GET /hotels/:hotel/cms/collections
   * @summary List collections
   *
   * @swagger_request Path param: hotel (slug), Query params: limit?, offset?
   * @swagger_response ListCollectionsResponseDto (200)
   *
   * @function_input hotelSlug: string (from @Param), limit?: string, offset?: string (from @Query)
   * @function_output Promise<ListCollectionsResponseDto>
   *
   * @nats_pattern cms.collection.list (via CmsService)
   * @nats_request ListCollectionsRequest { organizerId, limit, offset }
   * @nats_response ListCollectionsResponse (protobuf)
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Transforms protobuf camelCase to HTTP snake_case, name/description are plain strings, max limit 100, default 20
   */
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

    // Transform protobuf to HTTP - Riptik pattern EXACTLY
    // Collection.name and Collection.description are plain strings in proto
    const httpResponse: ListCollectionsResponseDto = {
      collections: (response.collections || []).map((col: any) => ({
        id: col.id,
        organizer_id: col.organizerId,
        name: col.name || '',
        description: col.description || '',
        created_at: col.createdAt,
        parent_id: col.parentId || undefined,
        created_by: col.createdBy || undefined,
      })),
    };

    return httpResponse;
  }

  /**
   * @endpoint GET /hotels/:hotel/cms/collections/:id
   * @summary Get collection by ID
   *
   * @swagger_request Path params: hotel (slug), id (UUID)
   * @swagger_response CollectionResponseDto (200)
   *
   * @function_input hotelSlug: string, id: string (from @Param)
   * @function_output Promise<CollectionResponseDto>
   *
   * @nats_pattern cms.collection.get (via CmsService)
   * @nats_request GetCollectionRequest { id }
   * @nats_response GetCollectionResponse (protobuf)
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Validates hotel exists, transforms protobuf camelCase to HTTP snake_case, returns direct collection object (Riptik pattern)
   */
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

    // Transform protobuf to HTTP - Riptik pattern EXACTLY
    // Collection.name and Collection.description are plain strings in proto
    const col = response.collection as any;
    const collection: CollectionResponseDto = {
      id: col.id,
      organizer_id: col.organizerId,
      name: col.name || '',
      description: col.description || '',
      created_at: col.createdAt,
      parent_id: col.parentId || undefined,
      created_by: col.createdBy || undefined,
    };

    return collection;
  }

  /**
   * @endpoint GET /hotels/:hotel/cms/collections/:parentId/children
   * @summary Get collection children
   *
   * @swagger_request Path params: hotel (slug), parentId (UUID)
   * @swagger_response ListCollectionsResponseDto (200)
   *
   * @function_input hotelSlug: string, parentId: string (from @Param)
   * @function_output Promise<ListCollectionsResponseDto>
   *
   * @nats_pattern cms.collection.getChildren (via CmsService)
   * @nats_request GetCollectionChildrenRequest { parentId }
   * @nats_response GetCollectionChildrenResponse (protobuf)
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Returns all immediate children of specified parent collection, handles response.children or response.collections field
   */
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

    // Transform protobuf to HTTP - Riptik pattern EXACTLY
    // Collection.name and Collection.description are plain strings in proto
    const httpResponse: ListCollectionsResponseDto = {
      collections: ((response as any).children || response.collections || []).map((col: any) => ({
        id: col.id,
        organizer_id: col.organizerId,
        name: col.name || '',
        description: col.description || '',
        created_at: col.createdAt,
        parent_id: col.parentId || undefined,
        created_by: col.createdBy || undefined,
      })),
    };

    return httpResponse;
  }

  /**
   * @endpoint POST /hotels/:hotel/cms/collections
   * @summary Create collection
   *
   * @swagger_request Path param: hotel (slug), Body: CreateCollectionDto
   * @swagger_response CollectionResponseDto (201)
   *
   * @function_input hotelSlug: string (from @Param), dto: CreateCollectionDto (from @Body)
   * @function_output Promise<CollectionResponseDto>
   *
   * @nats_pattern cms.collection.create (via CmsService)
   * @nats_request CreateCollectionRequest { organizerId, slug, name (map), description (map), status, parentId?, coverImageId? }
   * @nats_response CreateCollectionResponse (protobuf)
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Converts string name/description to i18n map for request, protobuf response returns plain strings, transforms snake_case to camelCase
   */
  @Post('collections')
  @ApiOperation({ summary: 'Create collection' })
  @ApiResponse({ status: 201, description: 'Collection created successfully', type: CollectionResponseDto })
  async createCollection(
    @Param('hotel') hotelSlug: string,
    @Body() dto: CreateCollectionDto,
  ): Promise<CollectionResponseDto> {
    const organizerId = await this.resolveHotelCode(hotelSlug);

    // Convert string to i18n map for protobuf request (CreateCollectionRequest uses map)
    const nameMap: Record<string, string> = typeof dto.name === 'string'
      ? { en: dto.name }
      : dto.name || {};

    const descriptionMap: Record<string, string> = typeof dto.description === 'string'
      ? { en: dto.description }
      : dto.description || {};

    // Transform DTO to protobuf request
    const request: CollectionProto.CreateCollectionRequest = {
      organizerId,
      slug: dto.slug,
      name: nameMap,
      description: descriptionMap,
      status: dto.status,
    };

    // Optional fields
    if (dto.parent_id) request.parentId = dto.parent_id;
    if (dto.cover_image_id) request.coverImageId = dto.cover_image_id;

    const response = await this.cmsService.createCollection(request).toPromise();
    if (!response?.success || !response?.collection) {
      throw new BadRequestException(response?.errorMessage || 'Failed to create collection');
    }

    // Transform protobuf to HTTP - Riptik pattern EXACTLY
    // Collection.name and Collection.description are plain strings in proto response
    const col = response.collection as any;
    const collection: CollectionResponseDto = {
      id: col.id,
      organizer_id: col.organizerId,
      name: col.name || '',
      description: col.description || '',
      created_at: col.createdAt,
      parent_id: col.parentId || undefined,
      created_by: col.createdBy || undefined,
    };

    return collection;
  }

  /**
   * @endpoint PUT /hotels/:hotel/cms/collections/:id
   * @summary Update collection
   *
   * @swagger_request Path params: hotel (slug), id (UUID), Body: UpdateCollectionDto
   * @swagger_response CollectionResponseDto (200)
   *
   * @function_input hotelSlug: string, id: string (from @Param), dto: UpdateCollectionDto (from @Body)
   * @function_output Promise<CollectionResponseDto>
   *
   * @nats_pattern cms.collection.update (via CmsService)
   * @nats_request UpdateCollectionRequest { id, name? (map), description? (map), status?, parentId?, position?, coverImageId? }
   * @nats_response UpdateCollectionResponse (protobuf)
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Converts string name/description to i18n map for request, protobuf response returns plain strings, transforms snake_case to camelCase
   */
  @Put('collections/:id')
  @ApiOperation({ summary: 'Update collection' })
  @ApiResponse({ status: 200, description: 'Collection updated successfully', type: CollectionResponseDto })
  async updateCollection(
    @Param('hotel') hotelSlug: string,
    @Param('id') id: string,
    @Body() dto: UpdateCollectionDto,
  ): Promise<CollectionResponseDto> {
    await this.resolveHotelCode(hotelSlug);

    // Convert string to i18n map for protobuf request (UpdateCollectionRequest uses map)
    const nameMap: Record<string, string> = dto.name
      ? (typeof dto.name === 'string' ? { en: dto.name } : dto.name)
      : {};

    const descriptionMap: Record<string, string> = dto.description
      ? (typeof dto.description === 'string' ? { en: dto.description } : dto.description)
      : {};

    // Transform DTO to protobuf request
    const request: CollectionProto.UpdateCollectionRequest = {
      id,
      name: nameMap,
      description: descriptionMap,
      status: dto.status || 'active',
    };

    // Optional fields
    if (dto.parent_id) request.parentId = dto.parent_id;
    if (dto.position !== undefined) request.position = dto.position;
    if (dto.cover_image_id) request.coverImageId = dto.cover_image_id;

    const response = await this.cmsService.updateCollection(request).toPromise();
    if (!response?.success || !response?.collection) {
      throw new BadRequestException(response?.errorMessage || 'Failed to update collection');
    }

    // Transform protobuf to HTTP - Riptik pattern EXACTLY
    // Collection.name and Collection.description are plain strings in proto response
    const col = response.collection as any;
    const collection: CollectionResponseDto = {
      id: col.id,
      organizer_id: col.organizerId,
      name: col.name || '',
      description: col.description || '',
      created_at: col.createdAt,
      parent_id: col.parentId || undefined,
      created_by: col.createdBy || undefined,
    };

    return collection;
  }

  /**
   * @endpoint DELETE /hotels/:hotel/cms/collections/:id
   * @summary Delete collection
   *
   * @swagger_request Path params: hotel (slug), id (UUID)
   * @swagger_response 204 No Content
   *
   * @function_input hotelSlug: string, id: string (from @Param)
   * @function_output Promise<void>
   *
   * @nats_pattern cms.collection.delete (via CmsService)
   * @nats_request DeleteCollectionRequest { id }
   * @nats_response DeleteCollectionResponse (protobuf)
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Returns 204 No Content (Riptik pattern)
   */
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

  /**
   * @endpoint GET /hotels/:hotel/cms/collections/:collectionId/media
   * @summary List collection media
   *
   * @swagger_request Path params: hotel (slug), collectionId (UUID), Query params: limit?, offset?
   * @swagger_response 200 (inline object with images array)
   *
   * @function_input hotelSlug: string, collectionId: string (from @Param), limit?: string, offset?: string (from @Query)
   * @function_output Promise<any>
   *
   * @nats_pattern cms.collection.listMedia (via CmsService)
   * @nats_request ListCollectionMediaRequest { collectionId, limit, offset }
   * @nats_response ListCollectionMediaResponse (protobuf)
   *
   * @contract_match PARTIAL
   * @mismatch_details No explicit response DTO, returns inline object with images array, transforms protobuf camelCase to HTTP snake_case
   * @verified_date 2026-02-05
   * @notes Returns images in collection with metadata, max limit 100, default 20
   */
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

  /**
   * @endpoint POST /hotels/:hotel/cms/collections/:collectionId/media
   * @summary Add media to collection
   *
   * @swagger_request Path params: hotel (slug), collectionId (UUID), Body: { image_id: string }
   * @swagger_response { added: boolean } (200)
   *
   * @function_input hotelSlug: string, collectionId: string (from @Param), imageId: string (from @Body)
   * @function_output Promise<{ added: boolean }>
   *
   * @nats_pattern cms.collection.addMedia (via CmsService)
   * @nats_request AddMediaToCollectionRequest { collectionId, imageId }
   * @nats_response AddMediaToCollectionResponse (protobuf)
   *
   * @contract_match PARTIAL
   * @mismatch_details Returns inline { added: boolean } object, not defined in Swagger
   * @verified_date 2026-02-05
   * @notes Creates association between image and collection (Riptik pattern)
   */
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

  /**
   * @endpoint DELETE /hotels/:hotel/cms/collections/:collectionId/media
   * @summary Remove media from collection
   *
   * @swagger_request Path params: hotel (slug), collectionId (UUID), Body: { image_id: string }
   * @swagger_response 204 No Content
   *
   * @function_input hotelSlug: string, collectionId: string (from @Param), imageId: string (from @Body)
   * @function_output Promise<void>
   *
   * @nats_pattern cms.collection.removeMedia (via CmsService)
   * @nats_request RemoveMediaFromCollectionRequest { collectionId, imageId }
   * @nats_response RemoveMediaFromCollectionResponse (protobuf)
   *
   * @contract_match YES
   * @verified_date 2026-02-05
   * @notes Removes association between image and collection, returns 204 No Content (Riptik pattern)
   */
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

  // ============================================================================
  // ORGANIZER SETTINGS ENDPOINTS
  // ============================================================================

  /**
   * Get organizer/webshop settings
   *
   * @endpoint GET /hotels/:hotel/cms/settings
   * @nats_pattern cms.organizer.settings.get.proto
   * @nats_request GetOrganizerSettingsRequest { org_slug }
   * @nats_response GetOrganizerSettingsResponse { success, settings_json, error_code, error_message }
   */
  @Get('settings')
  @ApiOperation({ summary: 'Get organizer settings (webshop config)' })
  @ApiResponse({ status: 200, description: 'Settings retrieved', type: OrganizerSettingsResponse })
  async getOrganizerSettings(
    @Param('hotel') hotelSlug: string,
  ): Promise<OrganizerSettingsResponse> {
    const response = await this.cmsProtobufService.getOrganizerSettings(hotelSlug);
    if (!response.success) {
      throw new NotFoundException(response.errorMessage || 'Settings not found');
    }
    return { settings: response.settingsJson ? JSON.parse(response.settingsJson) : {} };
  }

  /**
   * Update organizer/webshop settings (shallow merge)
   *
   * @endpoint PUT /hotels/:hotel/cms/settings
   * @nats_pattern cms.organizer.settings.update.proto
   * @nats_request UpdateOrganizerSettingsRequest { org_slug, settings_data_json }
   * @nats_response UpdateOrganizerSettingsResponse { success, settings_json, error_code, error_message }
   */
  @Put('settings')
  @ApiOperation({ summary: 'Update organizer settings (shallow merge)' })
  @ApiResponse({ status: 200, description: 'Settings updated', type: OrganizerSettingsResponse })
  async updateOrganizerSettings(
    @Param('hotel') hotelSlug: string,
    @Body() body: UpdateOrganizerSettingsBody,
  ): Promise<OrganizerSettingsResponse> {
    this.logger.log(`[updateOrganizerSettings] body keys: ${Object.keys(body)}, theme: ${JSON.stringify(body.theme)}`);
    const response = await this.cmsProtobufService.updateOrganizerSettings(
      hotelSlug,
      JSON.stringify(body),
    );
    if (!response.success) {
      throw new BadRequestException(response.errorMessage || 'Failed to update settings');
    }
    return { settings: response.settingsJson ? JSON.parse(response.settingsJson) : {} };
  }

  // ── Merged Pages & Theme (2-source merge) ──────────────────────────────

  @Get('pages-settings')
  @ApiOperation({ summary: 'Get merged page list from DB + base theme' })
  @ApiResponse({ status: 200, description: 'Merged pages with source field' })
  async getPagesSettings(
    @Param('hotel') hotelSlug: string,
  ) {
    // Source 1: DB pages from cms-service protobuf
    const dbPageNames = new Set<string>();
    const pages: Array<{ name: string; title: string; section_count: number; source: string }> = [];

    try {
      const dbResponse = await this.cmsProtobufService.getOrganizerSettings(hotelSlug);
      if (dbResponse.success && dbResponse.settingsJson) {
        const settings = JSON.parse(dbResponse.settingsJson);
        const pagesMap: Record<string, any> = settings.pages || {};
        for (const [name, pageData] of Object.entries(pagesMap)) {
          if (pageData && typeof pageData === 'object') {
            const pd = pageData as Record<string, any>;
            const sections = Array.isArray(pd.sections) ? pd.sections : [];
            pages.push({
              name,
              title: pd.title || pd.name || name,
              section_count: sections.length,
              source: 'database',
            });
            dbPageNames.add(name);
          }
        }
      }
    } catch (err) {
      this.logger.warn(`Failed to fetch DB settings for pages-settings: ${err}`);
    }

    // Source 2: base theme pages from webshop service
    try {
      const themeResponse = await this.rawNatsRequest('webshop.theme.get', { orgSlug: hotelSlug });
      const themeData = themeResponse?.data || themeResponse;
      const themePages: Record<string, any> = themeData?.theme?.pages || {};
      for (const [name, pageData] of Object.entries(themePages)) {
        if (!dbPageNames.has(name) && pageData && typeof pageData === 'object') {
          const pd = pageData as Record<string, any>;
          const sections = Array.isArray(pd.sections) ? pd.sections : [];
          pages.push({
            name,
            title: pd.title || pd.name || name,
            section_count: sections.length,
            source: 'base_theme',
          });
        }
      }
    } catch (err) {
      this.logger.warn(`Failed to fetch webshop theme for pages-settings: ${err}`);
    }

    return { pages, total: pages.length };
  }

  @Get('pages-settings/:name')
  @ApiOperation({ summary: 'Get single page config (DB first, fallback to base theme)' })
  @ApiResponse({ status: 200, description: 'Page config with source field' })
  async getPageSettingsByName(
    @Param('hotel') hotelSlug: string,
    @Param('name') pageName: string,
  ) {
    // Source 1: DB
    try {
      const dbResponse = await this.cmsProtobufService.getOrganizerSettings(hotelSlug);
      if (dbResponse.success && dbResponse.settingsJson) {
        const settings = JSON.parse(dbResponse.settingsJson);
        const page = (settings.pages || {})[pageName];
        if (page) {
          return { ...page, source: 'database' };
        }
      }
    } catch (err) {
      this.logger.warn(`Failed to fetch DB settings for page ${pageName}: ${err}`);
    }

    // Source 2: base theme fallback
    try {
      const themeResponse = await this.rawNatsRequest('webshop.theme.get', { orgSlug: hotelSlug });
      const themeData = themeResponse?.data || themeResponse;
      const page = (themeData?.theme?.pages || {})[pageName];
      if (page) {
        return { ...page, source: 'base_theme' };
      }
    } catch (err) {
      this.logger.warn(`Failed to fetch webshop theme for page ${pageName}: ${err}`);
    }

    throw new NotFoundException(`Page '${pageName}' not found`);
  }

  @Put('pages-settings/:name')
  @ApiOperation({ summary: 'Update a page config in DB settings' })
  @ApiResponse({ status: 200, description: 'Page updated' })
  async updatePageSettingsByName(
    @Param('hotel') hotelSlug: string,
    @Param('name') pageName: string,
    @Body() body: UpdatePageSettingsBody,
  ) {
    const dbResponse = await this.cmsProtobufService.getOrganizerSettings(hotelSlug);
    if (!dbResponse.success) {
      throw new BadRequestException(dbResponse.errorMessage || 'Failed to get settings');
    }
    const settings = dbResponse.settingsJson ? JSON.parse(dbResponse.settingsJson) : {};
    const pages: Record<string, any> = { ...(settings.pages || {}) };
    // Replace page entirely (like riptik), not merge
    pages[pageName] = {
      title: body.title,
      sections: body.sections,
    };

    const payload = JSON.stringify({ ...settings, pages });
    this.logger.log(`[updatePageSettings] body received: ${JSON.stringify(body)}`);
    this.logger.log(`[updatePageSettings] pages[${pageName}]: ${JSON.stringify(pages[pageName])}`);
    this.logger.log(`[updatePageSettings] payload to CMS: ${payload}`);
    const updateResponse = await this.cmsProtobufService.updateOrganizerSettings(
      hotelSlug,
      payload,
    );
    this.logger.log(`[updatePageSettings] updateResponse: ${JSON.stringify(updateResponse)}`);
    if (!updateResponse.success) {
      throw new BadRequestException(updateResponse.errorMessage || 'Failed to update page');
    }
    this.rawNatsPublish('cache:invalidate', {
      operation: 'update', org_slug: hotelSlug, resource_type: 'page', resource_name: pageName,
      timestamp: new Date().toISOString(),
    });
    return { message: `Page '${pageName}' updated successfully`, page: pageName, data: pages[pageName] };
  }

  @Delete('pages-settings/:name')
  @ApiOperation({ summary: 'Delete a page config from DB settings' })
  @ApiResponse({ status: 200, description: 'Page deleted' })
  async deletePageSettingsByName(
    @Param('hotel') hotelSlug: string,
    @Param('name') pageName: string,
  ) {
    const dbResponse = await this.cmsProtobufService.getOrganizerSettings(hotelSlug);
    if (!dbResponse.success) {
      throw new BadRequestException(dbResponse.errorMessage || 'Failed to get settings');
    }
    const settings = dbResponse.settingsJson ? JSON.parse(dbResponse.settingsJson) : {};
    const pages: Record<string, any> = { ...(settings.pages || {}) };
    delete pages[pageName];

    const updateResponse = await this.cmsProtobufService.updateOrganizerSettings(
      hotelSlug,
      JSON.stringify({ ...settings, pages }),
    );
    this.logger.log(`[deletePageSettings] updateResponse: ${JSON.stringify(updateResponse)}`);
    if (!updateResponse.success) {
      throw new BadRequestException(updateResponse.errorMessage || 'Failed to delete page');
    }
    this.rawNatsPublish('cache:invalidate', {
      operation: 'delete', org_slug: hotelSlug, resource_type: 'page', resource_name: pageName,
      timestamp: new Date().toISOString(),
    });
    return { message: `Page '${pageName}' deleted successfully` };
  }

  @Get('theme')
  @ApiOperation({ summary: 'Get section types from webshop theme' })
  @ApiResponse({ status: 200, description: 'Section types from theme config' })
  async getTheme(
    @Param('hotel') hotelSlug: string,
  ) {
    try {
      const themeResponse = await this.rawNatsRequest('webshop.theme.get', { orgSlug: hotelSlug });
      const themeData = themeResponse?.data || themeResponse;
      return {
        sectionTypes: themeData?.sectionTypes || themeData?.theme?.sectionTypes || {},
        footerTypes: themeData?.footerTypes || themeData?.theme?.footerTypes || {},
      };
    } catch (err) {
      this.logger.error(`Failed to fetch theme: ${err}`);
      throw new BadRequestException('Failed to load theme from webshop service');
    }
  }

  @Get('menus')
  @ApiOperation({ summary: 'Get menus (DB overrides, fallback to base theme)' })
  @ApiResponse({ status: 200, description: 'Menu map by type' })
  async getMenus(
    @Param('hotel') hotelSlug: string,
  ) {
    // Source 1: DB settings → theme.customizations.menus
    let allMenus: Record<string, any[]> = {};

    try {
      const dbResponse = await this.cmsProtobufService.getOrganizerSettings(hotelSlug);
      if (dbResponse.success && dbResponse.settingsJson) {
        const settings = JSON.parse(dbResponse.settingsJson);
        const themeData = settings.theme || {};
        const customizations = themeData.customizations || {};
        const dbMenus: Record<string, any[]> = customizations.menus || {};
        const hasItems = Object.values(dbMenus).some(
          (items) => Array.isArray(items) && items.length > 0,
        );
        if (hasItems) {
          allMenus = dbMenus;
        }
      }
    } catch (err) {
      this.logger.warn(`Failed to fetch DB settings for menus: ${err}`);
    }

    // Source 2: if no DB menus, fallback to webshop base theme
    if (Object.keys(allMenus).length === 0) {
      try {
        const themeResponse = await this.rawNatsRequest('webshop.theme.get', { orgSlug: hotelSlug });
        const themeData = themeResponse?.data || themeResponse;
        const baseMenus: Record<string, any[]> = themeData?.theme?.menu || {};
        allMenus = baseMenus;
      } catch (err) {
        this.logger.warn(`Failed to fetch webshop theme for menus: ${err}`);
      }
    }

    return { menus: allMenus };
  }

  @Put('menus/:menuType')
  @ApiOperation({ summary: 'Update menu by type in DB settings' })
  @ApiResponse({ status: 200, description: 'Menu updated' })
  async updateMenuByType(
    @Param('hotel') hotelSlug: string,
    @Param('menuType') menuType: string,
    @Body() body: UpdateMenuBody,
  ) {
    const dbResponse = await this.cmsProtobufService.getOrganizerSettings(hotelSlug);
    if (!dbResponse.success) {
      throw new BadRequestException(dbResponse.errorMessage || 'Failed to get settings');
    }
    const settings = dbResponse.settingsJson ? JSON.parse(dbResponse.settingsJson) : {};
    const theme = { ...(settings.theme || {}) };
    const customizations = { ...(theme.customizations || {}) };
    const menus = { ...(customizations.menus || {}) };
    menus[menuType] = body.items || body;
    customizations.menus = menus;
    theme.customizations = customizations;

    const updateResponse = await this.cmsProtobufService.updateOrganizerSettings(
      hotelSlug,
      JSON.stringify({ ...settings, theme }),
    );
    if (!updateResponse.success) {
      throw new BadRequestException(updateResponse.errorMessage || 'Failed to update menu');
    }
    this.rawNatsPublish('cache:invalidate', {
      operation: 'update', org_slug: hotelSlug, resource_type: 'menu', resource_name: menuType,
      timestamp: new Date().toISOString(),
    });
    return { message: `Menu '${menuType}' updated successfully` };
  }

  @Delete('menus/:menuType')
  @ApiOperation({ summary: 'Delete menu by type from DB settings' })
  @ApiResponse({ status: 200, description: 'Menu deleted' })
  async deleteMenuByType(
    @Param('hotel') hotelSlug: string,
    @Param('menuType') menuType: string,
  ) {
    const dbResponse = await this.cmsProtobufService.getOrganizerSettings(hotelSlug);
    if (!dbResponse.success) {
      throw new BadRequestException(dbResponse.errorMessage || 'Failed to get settings');
    }
    const settings = dbResponse.settingsJson ? JSON.parse(dbResponse.settingsJson) : {};
    const theme = { ...(settings.theme || {}) };
    const customizations = { ...(theme.customizations || {}) };
    const menus = { ...(customizations.menus || {}) };
    delete menus[menuType];
    customizations.menus = menus;
    theme.customizations = customizations;

    const updateResponse = await this.cmsProtobufService.updateOrganizerSettings(
      hotelSlug,
      JSON.stringify({ ...settings, theme }),
    );
    if (!updateResponse.success) {
      throw new BadRequestException(updateResponse.errorMessage || 'Failed to delete menu');
    }
    this.rawNatsPublish('cache:invalidate', {
      operation: 'delete', org_slug: hotelSlug, resource_type: 'menu', resource_name: menuType,
      timestamp: new Date().toISOString(),
    });
    return { message: `Menu '${menuType}' deleted successfully` };
  }

  // ══════════════════════════════════════════════════════════════════════════
  // ██ DOMAINS
  // ══════════════════════════════════════════════════════════════════════════

  @Get('domains')
  @ApiOperation({ summary: 'Get custom domains for the organization' })
  @ApiResponse({ status: 200, description: 'List of domains', type: [DomainInfoDto] })
  async getDomains(@Param('hotel') hotelSlug: string) {
    const response = await this.rawNatsRequest('webshop.domain.get', {
      org_slug: hotelSlug,
    });
    if (!response.success) {
      throw new BadRequestException(response.error?.message || 'Failed to get domains');
    }
    const data = response.data || response;
    return data.domains || [];
  }

  @Put('domains')
  @ApiOperation({ summary: 'Upsert a custom domain for the organization' })
  @ApiBody({ type: UpdateDomainBody })
  @ApiResponse({ status: 200, description: 'Domain upserted successfully', type: DomainInfoDto })
  async upsertDomain(
    @Param('hotel') hotelSlug: string,
    @Body(new ValidationPipe({ whitelist: true })) body: UpdateDomainBody,
  ) {
    const response = await this.rawNatsRequest('webshop.domain.upsert', {
      org_slug: hotelSlug,
      domain_name: body.domain_name,
      domain_type: body.domain_type || 'organizer',
    });
    if (!response.success) {
      throw new BadRequestException(response.error?.message || 'Failed to upsert domain');
    }
    const data = response.data || response;
    return data.domain || data;
  }
}
