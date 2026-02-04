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
import { CmsDataTransformer } from './cms-data-transformer';
import { NATS_CLIENT } from './cms.constants';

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
  @ApiResponse({ status: 200, description: 'Articles listed successfully' })
  async listArticles(
    @Param('hotel') hotelSlug: string,
    @Query('status') status?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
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
    return response;
  }

  @Get('articles/:id')
  @ApiOperation({ summary: 'Get article by ID' })
  @ApiResponse({ status: 200, description: 'Article retrieved successfully' })
  async getArticle(
    @Param('hotel') hotelSlug: string,
    @Param('id') id: string,
  ) {
    await this.resolveHotelCode(hotelSlug); // Validate hotel exists
    const request = { id };
    const response = await this.cmsService.getArticle(request).toPromise();
    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to get article');
    }
    return response;
  }

  @Post('articles')
  @ApiOperation({ summary: 'Create article' })
  @ApiResponse({ status: 201, description: 'Article created successfully' })
  async createArticle(
    @Param('hotel') hotelSlug: string,
    @Body() dto: any,
  ) {
    const organizerId = await this.resolveHotelCode(hotelSlug);
    const transformedData = CmsDataTransformer.transformArticleData(dto);
    const request = {
      ...transformedData,
      organizerId: organizerId,
    };
    const response = await this.cmsService.createArticle(request).toPromise();
    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to create article');
    }
    return response;
  }

  @Put('articles/:id')
  @ApiOperation({ summary: 'Update article' })
  @ApiResponse({ status: 200, description: 'Article updated successfully' })
  async updateArticle(
    @Param('hotel') hotelSlug: string,
    @Param('id') id: string,
    @Body() dto: any,
  ) {
    const organizerId = await this.resolveHotelCode(hotelSlug);
    const transformedData = CmsDataTransformer.transformArticleData(dto);
    const request = { ...transformedData, id };
    const response = await this.cmsService.updateArticle(request).toPromise();

    // Cache invalidation (Riptik pattern)
    this.natsClient.emit('cache:invalidate', {
      pattern: `cms:article:${id}`,
      hotel_id: organizerId,
      timestamp: new Date().toISOString(),
    });

    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to update article');
    }
    return response;
  }

  @Delete('articles/:id')
  @ApiOperation({ summary: 'Delete article' })
  @ApiResponse({ status: 200, description: 'Article deleted successfully' })
  async deleteArticle(
    @Param('hotel') hotelSlug: string,
    @Param('id') id: string,
  ) {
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
    return response;
  }

  @Post('articles/:id/publish')
  @ApiOperation({ summary: 'Publish article' })
  @ApiResponse({ status: 200, description: 'Article published successfully' })
  async publishArticle(
    @Param('hotel') hotelSlug: string,
    @Param('id') id: string,
    @Body() dto?: any,
  ) {
    await this.resolveHotelCode(hotelSlug);
    const request = { id, publishDate: dto?.publishDate };
    const response = await this.cmsService.publishArticle(request).toPromise();
    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to publish article');
    }
    return response;
  }

  @Post('articles/:id/unpublish')
  @ApiOperation({ summary: 'Unpublish article' })
  @ApiResponse({ status: 200, description: 'Article unpublished successfully' })
  async unpublishArticle(
    @Param('hotel') hotelSlug: string,
    @Param('id') id: string,
  ) {
    await this.resolveHotelCode(hotelSlug);
    const request = { id };
    const response = await this.cmsService.unpublishArticle(request).toPromise();
    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to unpublish article');
    }
    return response;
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
  @ApiResponse({ status: 200, description: 'Pages listed successfully' })
  async listPages(
    @Param('hotel') hotelSlug: string,
    @Query('status') status?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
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
    return response;
  }

  @Get('pages/:id')
  @ApiOperation({ summary: 'Get page by ID' })
  @ApiResponse({ status: 200, description: 'Page retrieved successfully' })
  async getPage(
    @Param('hotel') hotelSlug: string,
    @Param('id') id: string,
  ) {
    await this.resolveHotelCode(hotelSlug);
    const request = { id };
    const response = await this.cmsService.getPage(request).toPromise();
    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to get page');
    }
    return response;
  }

  @Post('pages')
  @ApiOperation({ summary: 'Create page' })
  @ApiResponse({ status: 201, description: 'Page created successfully' })
  async createPage(
    @Param('hotel') hotelSlug: string,
    @Body() dto: any,
  ) {
    const organizerId = await this.resolveHotelCode(hotelSlug);
    const transformedData = CmsDataTransformer.transformPageData(dto);
    const request = {
      ...transformedData,
      organizerId: organizerId,
    };
    const response = await this.cmsService.createPage(request).toPromise();
    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to create page');
    }
    return response;
  }

  @Put('pages/:id')
  @ApiOperation({ summary: 'Update page' })
  @ApiResponse({ status: 200, description: 'Page updated successfully' })
  async updatePage(
    @Param('hotel') hotelSlug: string,
    @Param('id') id: string,
    @Body() dto: any,
  ) {
    const organizerId = await this.resolveHotelCode(hotelSlug);
    const transformedData = CmsDataTransformer.transformPageData(dto);
    const request = { ...transformedData, id };
    const response = await this.cmsService.updatePage(request).toPromise();

    // Cache invalidation
    this.natsClient.emit('cache:invalidate', {
      pattern: `cms:page:${id}`,
      hotel_id: organizerId,
      timestamp: new Date().toISOString(),
    });

    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to update page');
    }
    return response;
  }

  @Delete('pages/:id')
  @ApiOperation({ summary: 'Delete page' })
  @ApiResponse({ status: 200, description: 'Page deleted successfully' })
  async deletePage(
    @Param('hotel') hotelSlug: string,
    @Param('id') id: string,
  ) {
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
    return response;
  }

  @Post('pages/:id/publish')
  @ApiOperation({ summary: 'Publish page' })
  @ApiResponse({ status: 200, description: 'Page published successfully' })
  async publishPage(
    @Param('hotel') hotelSlug: string,
    @Param('id') id: string,
    @Body() dto?: any,
  ) {
    await this.resolveHotelCode(hotelSlug);
    const request = { id, publishDate: dto?.publishDate };
    const response = await this.cmsService.publishPage(request).toPromise();
    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to publish page');
    }
    return response;
  }

  @Post('pages/:id/unpublish')
  @ApiOperation({ summary: 'Unpublish page' })
  @ApiResponse({ status: 200, description: 'Page unpublished successfully' })
  async unpublishPage(
    @Param('hotel') hotelSlug: string,
    @Param('id') id: string,
  ) {
    await this.resolveHotelCode(hotelSlug);
    const request = { id };
    const response = await this.cmsService.unpublishPage(request).toPromise();
    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to unpublish page');
    }
    return response;
  }

  // ============ TAG ENDPOINTS ============

  @Get('tags')
  @ApiOperation({ summary: 'List tags' })
  @ApiResponse({ status: 200, description: 'Tags listed successfully' })
  async listTags(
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
    const response = await this.cmsService.listTags(request).toPromise();
    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to list tags');
    }
    return response;
  }

  @Get('tags/:id')
  @ApiOperation({ summary: 'Get tag by ID' })
  @ApiResponse({ status: 200, description: 'Tag retrieved successfully' })
  async getTag(
    @Param('hotel') hotelSlug: string,
    @Param('id') id: string,
  ) {
    await this.resolveHotelCode(hotelSlug);
    const request = { id };
    const response = await this.cmsService.getTag(request).toPromise();
    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to get tag');
    }
    return response;
  }

  @Get('tags/slug/:slug')
  @ApiOperation({ summary: 'Get tag by slug' })
  @ApiResponse({ status: 200, description: 'Tag retrieved successfully' })
  async getTagBySlug(
    @Param('hotel') hotelSlug: string,
    @Param('slug') slug: string,
  ) {
    const organizerId = await this.resolveHotelCode(hotelSlug);
    const request = { slug, organizerId: organizerId };
    const response = await this.cmsService.getTagBySlug(request).toPromise();
    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to get tag by slug');
    }
    return response;
  }

  @Get('tags/hierarchy')
  @ApiOperation({ summary: 'Get tag hierarchy' })
  @ApiResponse({ status: 200, description: 'Tag hierarchy retrieved' })
  async getTagHierarchy(@Param('hotel') hotelSlug: string) {
    const organizerId = await this.resolveHotelCode(hotelSlug);
    const request = { organizerId: organizerId };
    const response = await this.cmsService.getTagHierarchy(request).toPromise();
    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to get tag hierarchy');
    }
    return response;
  }

  @Get('tags/:parentId/children')
  @ApiOperation({ summary: 'Get tag children' })
  @ApiResponse({ status: 200, description: 'Tag children retrieved' })
  async getTagChildren(
    @Param('hotel') hotelSlug: string,
    @Param('parentId') parentId: string,
  ) {
    await this.resolveHotelCode(hotelSlug);
    const request = { parentId };
    const response = await this.cmsService.getTagChildren(request).toPromise();
    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to get tag children');
    }
    return response;
  }

  @Post('tags')
  @ApiOperation({ summary: 'Create tag' })
  @ApiBody({
    description: 'Tag data',
    schema: {
      type: 'object',
      properties: {
        name: { type: 'string', example: 'Technology' },
        slug: { type: 'string', example: 'technology' },
        description: { type: 'string', example: 'Tech-related content' },
        parent_id: { type: 'string', format: 'uuid', nullable: true },
        status: { type: 'string', enum: ['active', 'inactive'], default: 'active' },
      },
      required: ['name', 'slug'],
    },
  })
  @ApiResponse({ status: 201, description: 'Tag created successfully' })
  async createTag(
    @Param('hotel') hotelSlug: string,
    @Body() dto: any,
  ) {
    const organizerId = await this.resolveHotelCode(hotelSlug);
    const transformedData = CmsDataTransformer.transformTagData(dto);
    
    // Use camelCase field names - ts-proto will handle conversion to snake_case in protobuf wire format
    const request = {
      slug: dto.slug,
      ...transformedData,
      organizerId,
      parentId: dto.parent_id,
      status: dto.status || 'active',  // Required field, default to 'active'
    };
    
    console.log('[DEBUG] createTag request:', JSON.stringify(request, null, 2));
    const response = await this.cmsService.createTag(request).toPromise();
    console.log('[DEBUG] createTag response:', JSON.stringify(response, null, 2));
    
    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to create tag');
    }
    
    return response;
  }

  @Put('tags/:id')
  @ApiOperation({ summary: 'Update tag' })
  @ApiBody({
    description: 'Tag update data',
    schema: {
      type: 'object',
      properties: {
        name: { type: 'string', example: 'Technology' },
        description: { type: 'string', example: 'Tech-related content' },
        parent_id: { type: 'string', format: 'uuid', nullable: true },
        position: { type: 'integer', example: 1, nullable: true },
        status: { type: 'string', enum: ['active', 'inactive'] },
      },
    },
  })
  @ApiResponse({ status: 200, description: 'Tag updated successfully' })
  async updateTag(
    @Param('hotel') hotelSlug: string,
    @Param('id') id: string,
    @Body() dto: any,
  ) {
    await this.resolveHotelCode(hotelSlug);
    const transformedData = CmsDataTransformer.transformTagData(dto);
    
    // Convert API's snake_case to camelCase for ts-proto
    const request = {
      id,
      ...transformedData,
      parentId: dto.parent_id,
      position: dto.position,
      status: dto.status || 'active',
    };

    const response = await this.cmsService.updateTag(request).toPromise();
    
    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to update tag');
    }
    
    return response;
  }

  @Delete('tags/:id')
  @ApiOperation({ summary: 'Delete tag' })
  @ApiResponse({ status: 200, description: 'Tag deleted successfully' })
  async deleteTag(
    @Param('hotel') hotelSlug: string,
    @Param('id') id: string,
  ) {
    await this.resolveHotelCode(hotelSlug);
    const request = { id };
    const response = await this.cmsService.deleteTag(request).toPromise();
    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to delete tag');
    }
    return response;
  }

  // ============ IMAGE ENDPOINTS ============

  @Get('images')
  @ApiOperation({ summary: 'List images' })
  @ApiResponse({ status: 200, description: 'Images listed successfully' })
  async listImages(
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
    const response = await this.cmsService.listImages(request).toPromise();
    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to list images');
    }
    return response;
  }

  @Get('images/:id')
  @ApiOperation({ summary: 'Get image by ID' })
  @ApiResponse({ status: 200, description: 'Image retrieved successfully' })
  async getImage(
    @Param('hotel') hotelSlug: string,
    @Param('id') id: string,
  ) {
    await this.resolveHotelCode(hotelSlug);
    const request = { id };
    const response = await this.cmsService.getImage(request).toPromise();
    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to get image');
    }
    return response;
  }

  @Post('images/upload')
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({ summary: 'Upload image file' })
  @ApiResponse({ status: 201, description: 'Image uploaded successfully' })
  async uploadImage(
    @Param('hotel') hotelSlug: string,
    @UploadedFile() file: Express.Multer.File,
    @Body('alt_text') altText?: string,
  ) {
    const organizerId = await this.resolveHotelCode(hotelSlug);

    if (!file) {
      throw new BadRequestException('File is required');
    }

    if (file.size > 50 * 1024 * 1024) {
      throw new BadRequestException('File size exceeds 50MB limit');
    }

    const mediaData = {
      file_name: file.originalname,
      file_data: file.buffer, // Binary buffer, NOT base64
      content_type: file.mimetype,
      alt_text: altText,
      organizerId: organizerId,
    };

    const transformedData = CmsDataTransformer.transformMediaData(mediaData);
    const response = await this.cmsService.uploadImage(transformedData).toPromise();

    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to upload image');
    }
    return response;
  }

  @Post('images')
  @ApiOperation({ summary: 'Create image metadata' })
  @ApiResponse({ status: 201, description: 'Image created successfully' })
  async createImage(
    @Param('hotel') hotelSlug: string,
    @Body() dto: any,
  ) {
    const organizerId = await this.resolveHotelCode(hotelSlug);
    const transformedData = CmsDataTransformer.transformMediaData(dto);
    const request = {
      ...transformedData,
      organizerId: organizerId,
    };
    const response = await this.cmsService.createImage(request).toPromise();
    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to create image');
    }
    return response;
  }

  @Put('images/:id')
  @ApiOperation({ summary: 'Update image' })
  @ApiResponse({ status: 200, description: 'Image updated successfully' })
  async updateImage(
    @Param('hotel') hotelSlug: string,
    @Param('id') id: string,
    @Body() dto: any,
  ) {
    await this.resolveHotelCode(hotelSlug);
    const transformedData = CmsDataTransformer.transformMediaData(dto);
    const request = { ...transformedData, id };
    const response = await this.cmsService.updateImage(request).toPromise();
    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to update image');
    }
    return response;
  }

  @Delete('images/:id')
  @ApiOperation({ summary: 'Delete image' })
  @ApiResponse({ status: 200, description: 'Image deleted successfully' })
  async deleteImage(
    @Param('hotel') hotelSlug: string,
    @Param('id') id: string,
  ) {
    await this.resolveHotelCode(hotelSlug);
    const request = { id };
    const response = await this.cmsService.deleteImage(request).toPromise();
    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to delete image');
    }
    return response;
  }

  // ============ COLLECTION ENDPOINTS ============

  @Get('collections')
  @ApiOperation({ summary: 'List collections' })
  @ApiResponse({ status: 200, description: 'Collections listed successfully' })
  async listCollections(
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
    const response = await this.cmsService.listCollections(request).toPromise();
    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to list collections');
    }
    return response;
  }

  @Get('collections/:id')
  @ApiOperation({ summary: 'Get collection by ID' })
  @ApiResponse({ status: 200, description: 'Collection retrieved successfully' })
  async getCollection(
    @Param('hotel') hotelSlug: string,
    @Param('id') id: string,
  ) {
    await this.resolveHotelCode(hotelSlug);
    const request = { id };
    const response = await this.cmsService.getCollection(request).toPromise();
    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to get collection');
    }
    return response;
  }

  @Get('collections/:parentId/children')
  @ApiOperation({ summary: 'Get collection children' })
  @ApiResponse({ status: 200, description: 'Collection children retrieved' })
  async getCollectionChildren(
    @Param('hotel') hotelSlug: string,
    @Param('parentId') parentId: string,
  ) {
    await this.resolveHotelCode(hotelSlug);
    const request = { parentId };
    const response = await this.cmsService.getCollectionChildren(request).toPromise();
    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to get collection children');
    }
    return response;
  }

  @Post('collections')
  @ApiOperation({ summary: 'Create collection' })
  @ApiResponse({ status: 201, description: 'Collection created successfully' })
  async createCollection(
    @Param('hotel') hotelSlug: string,
    @Body() dto: any,
  ) {
    const organizerId = await this.resolveHotelCode(hotelSlug);
    const transformedData = CmsDataTransformer.transformCollectionData(dto);
    const request = {
      ...transformedData,
      organizerId: organizerId,
    };
    const response = await this.cmsService.createCollection(request).toPromise();
    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to create collection');
    }
    return response;
  }

  @Put('collections/:id')
  @ApiOperation({ summary: 'Update collection' })
  @ApiResponse({ status: 200, description: 'Collection updated successfully' })
  async updateCollection(
    @Param('hotel') hotelSlug: string,
    @Param('id') id: string,
    @Body() dto: any,
  ) {
    await this.resolveHotelCode(hotelSlug);
    const transformedData = CmsDataTransformer.transformCollectionData(dto);
    const request = { ...transformedData, id };
    const response = await this.cmsService.updateCollection(request).toPromise();
    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to update collection');
    }
    return response;
  }

  @Delete('collections/:id')
  @ApiOperation({ summary: 'Delete collection' })
  @ApiResponse({ status: 200, description: 'Collection deleted successfully' })
  async deleteCollection(
    @Param('hotel') hotelSlug: string,
    @Param('id') id: string,
  ) {
    await this.resolveHotelCode(hotelSlug);
    const request = { id };
    const response = await this.cmsService.deleteCollection(request).toPromise();
    if (!response?.success) {
      throw new BadRequestException(response?.errorMessage || 'Failed to delete collection');
    }
    return response;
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
    return response;
  }

  @Post('collections/:collectionId/media')
  @ApiOperation({ summary: 'Add media to collection' })
  @ApiResponse({ status: 200, description: 'Media added to collection' })
  async addMediaToCollection(
    @Param('hotel') hotelSlug: string,
    @Param('collectionId') collectionId: string,
    @Body('image_id') imageId: string,
  ) {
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
    return response;
  }

  @Delete('collections/:collectionId/media')
  @ApiOperation({ summary: 'Remove media from collection' })
  @ApiResponse({ status: 200, description: 'Media removed from collection' })
  async removeMediaFromCollection(
    @Param('hotel') hotelSlug: string,
    @Param('collectionId') collectionId: string,
    @Body('image_id') imageId: string,
  ) {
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
    return response;
  }
}
