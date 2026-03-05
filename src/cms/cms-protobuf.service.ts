import { Injectable, OnModuleInit, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { load, Type, Root } from 'protobufjs';
import { join } from 'path';
import { firstValueFrom } from 'rxjs';
import { BinaryWriter, BinaryReader } from '@bufbuild/protobuf/wire';

// Import ts-proto generated types and codecs
import * as TagProto from './generated/v1/cms/tag';
import * as ArticleProto from './generated/v1/cms/article';
import * as PageProto from './generated/v1/cms/page';
import * as ImageProto from './generated/v1/cms/image';
import * as CollectionProto from './generated/v1/cms/collection';
import * as OrganizerSettingsProto from './generated/v1/cms/organizer_settings';

@Injectable()
export class CmsProtobufService implements OnModuleInit {
  private protoRoot: any;
  private messageTypes: Map<string, Type> = new Map();

  constructor(
    @Inject('CMS_SERVICE') private readonly natsClient: ClientProxy,
  ) {}

  async onModuleInit() {
    try {
      // Load all CMS proto files from dist/cms/proto directory
      // The proto files use imports like "v1/cms/image.proto", so we need
      // to configure protobufjs to resolve these imports from the proto root
      const protoRootPath = join(__dirname, 'proto');

      // Create a new Root with custom path resolution
      const root = new Root();

      // Override resolvePath to resolve imports from the proto root directory
      root.resolvePath = (origin: string, target: string) => {
        // If target starts with "v1/cms/", resolve it from the proto root
        if (target.startsWith('v1/cms/')) {
          return join(protoRootPath, target);
        }
        // Otherwise use default resolution
        return join(origin, '..', target);
      };

      // Load main proto files - they will automatically import shared dependencies
      // Don't load image.proto and common.proto directly as they're imported by others
      this.protoRoot = await root.load(
        [
          join(protoRootPath, 'v1/cms/page.proto'),
          join(protoRootPath, 'v1/cms/article.proto'),
          join(protoRootPath, 'v1/cms/tag.proto'),
          join(protoRootPath, 'v1/cms/collection.proto'),
          join(protoRootPath, 'v1/cms/organizer_settings.proto'),
        ],
        { keepCase: true }
      );

      // Cache message types for faster access
      // Pages
      this.cacheMessageType('hotel.cms.v1.ListPagesRequest');
      this.cacheMessageType('hotel.cms.v1.ListPagesResponse');
      this.cacheMessageType('hotel.cms.v1.GetPageRequest');
      this.cacheMessageType('hotel.cms.v1.GetPageResponse');
      this.cacheMessageType('hotel.cms.v1.CreatePageRequest');
      this.cacheMessageType('hotel.cms.v1.CreatePageResponse');
      this.cacheMessageType('hotel.cms.v1.UpdatePageRequest');
      this.cacheMessageType('hotel.cms.v1.UpdatePageResponse');
      this.cacheMessageType('hotel.cms.v1.DeletePageRequest');
      this.cacheMessageType('hotel.cms.v1.DeletePageResponse');
      this.cacheMessageType('hotel.cms.v1.PublishPageRequest');
      this.cacheMessageType('hotel.cms.v1.PublishPageResponse');
      this.cacheMessageType('hotel.cms.v1.UnpublishPageRequest');
      this.cacheMessageType('hotel.cms.v1.UnpublishPageResponse');

      // Articles
      this.cacheMessageType('hotel.cms.v1.ListArticlesRequest');
      this.cacheMessageType('hotel.cms.v1.ListArticlesResponse');
      this.cacheMessageType('hotel.cms.v1.GetArticleRequest');
      this.cacheMessageType('hotel.cms.v1.GetArticleResponse');
      this.cacheMessageType('hotel.cms.v1.CreateArticleRequest');
      this.cacheMessageType('hotel.cms.v1.CreateArticleResponse');
      this.cacheMessageType('hotel.cms.v1.UpdateArticleRequest');
      this.cacheMessageType('hotel.cms.v1.UpdateArticleResponse');
      this.cacheMessageType('hotel.cms.v1.DeleteArticleRequest');
      this.cacheMessageType('hotel.cms.v1.DeleteArticleResponse');
      this.cacheMessageType('hotel.cms.v1.PublishArticleRequest');
      this.cacheMessageType('hotel.cms.v1.PublishArticleResponse');
      this.cacheMessageType('hotel.cms.v1.UnpublishArticleRequest');
      this.cacheMessageType('hotel.cms.v1.UnpublishArticleResponse');

      // Tags
      this.cacheMessageType('hotel.cms.v1.ListTagsRequest');
      this.cacheMessageType('hotel.cms.v1.ListTagsResponse');
      this.cacheMessageType('hotel.cms.v1.GetTagRequest');
      this.cacheMessageType('hotel.cms.v1.GetTagResponse');
      this.cacheMessageType('hotel.cms.v1.CreateTagRequest');
      this.cacheMessageType('hotel.cms.v1.CreateTagResponse');
      this.cacheMessageType('hotel.cms.v1.UpdateTagRequest');
      this.cacheMessageType('hotel.cms.v1.UpdateTagResponse');
      this.cacheMessageType('hotel.cms.v1.DeleteTagRequest');
      this.cacheMessageType('hotel.cms.v1.DeleteTagResponse');

      // Images
      this.cacheMessageType('hotel.cms.v1.ListImagesRequest');
      this.cacheMessageType('hotel.cms.v1.ListImagesResponse');
      this.cacheMessageType('hotel.cms.v1.GetImageRequest');
      this.cacheMessageType('hotel.cms.v1.GetImageResponse');
      this.cacheMessageType('hotel.cms.v1.UpdateImageRequest');
      this.cacheMessageType('hotel.cms.v1.UpdateImageResponse');
      this.cacheMessageType('hotel.cms.v1.DeleteImageRequest');
      this.cacheMessageType('hotel.cms.v1.DeleteImageResponse');

      // Collections
      this.cacheMessageType('hotel.cms.v1.ListCollectionsRequest');
      this.cacheMessageType('hotel.cms.v1.ListCollectionsResponse');
      this.cacheMessageType('hotel.cms.v1.GetCollectionRequest');
      this.cacheMessageType('hotel.cms.v1.GetCollectionResponse');
      this.cacheMessageType('hotel.cms.v1.CreateCollectionRequest');
      this.cacheMessageType('hotel.cms.v1.CreateCollectionResponse');
      this.cacheMessageType('hotel.cms.v1.UpdateCollectionRequest');
      this.cacheMessageType('hotel.cms.v1.UpdateCollectionResponse');
      this.cacheMessageType('hotel.cms.v1.DeleteCollectionRequest');
      this.cacheMessageType('hotel.cms.v1.DeleteCollectionResponse');

      // Organizer Settings
      this.cacheMessageType('hotel.cms.v1.GetOrganizerSettingsRequest');
      this.cacheMessageType('hotel.cms.v1.GetOrganizerSettingsResponse');
      this.cacheMessageType('hotel.cms.v1.UpdateOrganizerSettingsRequest');
      this.cacheMessageType('hotel.cms.v1.UpdateOrganizerSettingsResponse');

      console.log('✅ CMS Protobuf types loaded successfully');
    } catch (error) {
      console.error('❌ Failed to load CMS proto files:', error);
      throw error;
    }
  }

  private cacheMessageType(typeName: string) {
    const messageType = this.protoRoot.lookupType(typeName);
    this.messageTypes.set(typeName, messageType);
  }

  private getMessageType(typeName: string): Type {
    const type = this.messageTypes.get(typeName);
    if (!type) {
      throw new Error(`Message type ${typeName} not found`);
    }
    return type;
  }

  /**
   * Send a protobuf-encoded message via NATS using ts-proto generated codecs
   * This provides type safety and automatic field name conversion (camelCase ↔ snake_case)
   */
  async sendProtobufTyped<TRequest, TResponse>(
    pattern: string,
    requestCodec: { encode(message: TRequest, writer?: BinaryWriter): BinaryWriter },
    responseCodec: { decode(input: BinaryReader | Uint8Array, length?: number): TResponse },
    data: TRequest,
  ): Promise<TResponse> {
    try {
      // Encode request using ts-proto generated encoder
      const writer = new BinaryWriter();
      requestCodec.encode(data, writer);
      const requestBuffer = writer.finish();

      // Ensure the client is connected
      await this.natsClient.connect();

      // Access the underlying NATS connection
      const natsConnection = (this.natsClient as any).natsClient;

      if (!natsConnection) {
        console.error('natsClient is undefined');
        console.error('Available properties:', Object.keys(this.natsClient));
        throw new Error('Unable to access NATS client connection');
      }

      if (!natsConnection.request) {
        console.error('natsConnection.request is undefined');
        console.error('Available methods on natsConnection:', Object.keys(natsConnection));
        throw new Error('NATS connection does not have request method');
      }

      // Send raw NATS request with protobuf payload
      const response = await natsConnection.request(pattern, requestBuffer, { timeout: 10000 });

      // Decode response using ts-proto generated decoder
      const responseMessage = responseCodec.decode(new Uint8Array(response.data));
      return responseMessage;
    } catch (error) {
      console.error(`Protobuf NATS error for ${pattern}:`, error);
      throw error;
    }
  }

  /**
   * List pages with protobuf encoding
   */
  async listPages(organizerId: number, status: string, limit: number, offset: number): Promise<PageProto.ListPagesResponse> {
    return this.sendProtobufTyped<PageProto.ListPagesRequest, PageProto.ListPagesResponse>(
      'content.pages.list.proto',
      PageProto.ListPagesRequest,
      PageProto.ListPagesResponse,
      {
        organizerId,
        status: status || undefined,
        limit,
        offset,
      },
    );
  }

  /**
   * Get page by ID with protobuf encoding
   */
  async getPage(id: string): Promise<PageProto.GetPageResponse> {
    return this.sendProtobufTyped<PageProto.GetPageRequest, PageProto.GetPageResponse>(
      'content.pages.get.proto',
      PageProto.GetPageRequest,
      PageProto.GetPageResponse,
      { id },
    );
  }

  /**
   * Create page with protobuf encoding
   */
  async createPage(data: PageProto.CreatePageRequest): Promise<PageProto.CreatePageResponse> {
    return this.sendProtobufTyped<PageProto.CreatePageRequest, PageProto.CreatePageResponse>(
      'content.pages.create.proto',
      PageProto.CreatePageRequest,
      PageProto.CreatePageResponse,
      data,
    );
  }

  /**
   * Update page with protobuf encoding
   */
  async updatePage(id: string, data: any): Promise<PageProto.UpdatePageResponse> {
    return this.sendProtobufTyped<PageProto.UpdatePageRequest, PageProto.UpdatePageResponse>(
      'content.pages.update.proto',
      PageProto.UpdatePageRequest,
      PageProto.UpdatePageResponse,
      { id, ...data },
    );
  }

  /**
   * Delete page with protobuf encoding
   */
  async deletePage(id: string): Promise<PageProto.DeletePageResponse> {
    return this.sendProtobufTyped<PageProto.DeletePageRequest, PageProto.DeletePageResponse>(
      'content.pages.delete.proto',
      PageProto.DeletePageRequest,
      PageProto.DeletePageResponse,
      { id },
    );
  }

  /**
   * Publish page with protobuf encoding
   */
  async publishPage(id: string, publishDate?: string): Promise<PageProto.PublishPageResponse> {
    return this.sendProtobufTyped<PageProto.PublishPageRequest, PageProto.PublishPageResponse>(
      'content.pages.publish.proto',
      PageProto.PublishPageRequest,
      PageProto.PublishPageResponse,
      { id, publishDate },
    );
  }

  /**
   * Unpublish page with protobuf encoding
   */
  async unpublishPage(id: string): Promise<PageProto.UnpublishPageResponse> {
    return this.sendProtobufTyped<PageProto.UnpublishPageRequest, PageProto.UnpublishPageResponse>(
      'content.pages.unpublish.proto',
      PageProto.UnpublishPageRequest,
      PageProto.UnpublishPageResponse,
      { id },
    );
  }

  // ============ ARTICLE OPERATIONS ============

  async listArticles(organizerId: number, status: string, limit: number, offset: number): Promise<ArticleProto.ListArticlesResponse> {
    return this.sendProtobufTyped<ArticleProto.ListArticlesRequest, ArticleProto.ListArticlesResponse>(
      'content.articles.list.proto',
      ArticleProto.ListArticlesRequest,
      ArticleProto.ListArticlesResponse,
      { organizerId, status: status || undefined, limit, offset },
    );
  }

  async getArticle(id: string): Promise<ArticleProto.GetArticleResponse> {
    return this.sendProtobufTyped<ArticleProto.GetArticleRequest, ArticleProto.GetArticleResponse>(
      'content.articles.get.proto',
      ArticleProto.GetArticleRequest,
      ArticleProto.GetArticleResponse,
      { id },
    );
  }

  async createArticle(data: ArticleProto.CreateArticleRequest): Promise<ArticleProto.CreateArticleResponse> {
    return this.sendProtobufTyped<ArticleProto.CreateArticleRequest, ArticleProto.CreateArticleResponse>(
      'content.articles.create.proto',
      ArticleProto.CreateArticleRequest,
      ArticleProto.CreateArticleResponse,
      data,
    );
  }

  async updateArticle(id: string, data: Omit<ArticleProto.UpdateArticleRequest, 'id'>): Promise<ArticleProto.UpdateArticleResponse> {
    return this.sendProtobufTyped<ArticleProto.UpdateArticleRequest, ArticleProto.UpdateArticleResponse>(
      'content.articles.update.proto',
      ArticleProto.UpdateArticleRequest,
      ArticleProto.UpdateArticleResponse,
      { id, ...data },
    );
  }

  async deleteArticle(id: string): Promise<ArticleProto.DeleteArticleResponse> {
    return this.sendProtobufTyped<ArticleProto.DeleteArticleRequest, ArticleProto.DeleteArticleResponse>(
      'content.articles.delete.proto',
      ArticleProto.DeleteArticleRequest,
      ArticleProto.DeleteArticleResponse,
      { id },
    );
  }

  async publishArticle(id: string, publishDate?: string): Promise<ArticleProto.PublishArticleResponse> {
    return this.sendProtobufTyped<ArticleProto.PublishArticleRequest, ArticleProto.PublishArticleResponse>(
      'content.articles.publish.proto',
      ArticleProto.PublishArticleRequest,
      ArticleProto.PublishArticleResponse,
      { id, publishDate },
    );
  }

  async unpublishArticle(id: string): Promise<ArticleProto.UnpublishArticleResponse> {
    return this.sendProtobufTyped<ArticleProto.UnpublishArticleRequest, ArticleProto.UnpublishArticleResponse>(
      'content.articles.unpublish.proto',
      ArticleProto.UnpublishArticleRequest,
      ArticleProto.UnpublishArticleResponse,
      { id },
    );
  }

  // ============ TAG OPERATIONS ============

  async listTags(organizerId: number, status?: string, limit: number = 100, offset: number = 0): Promise<TagProto.ListTagsResponse> {
    return this.sendProtobufTyped<TagProto.ListTagsRequest, TagProto.ListTagsResponse>(
      'content.tags.list.proto',
      TagProto.ListTagsRequest,
      TagProto.ListTagsResponse,
      { organizerId, status, limit, offset },
    );
  }

  async getTag(id: string): Promise<TagProto.GetTagResponse> {
    return this.sendProtobufTyped<TagProto.GetTagRequest, TagProto.GetTagResponse>(
      'content.tags.get.proto',
      TagProto.GetTagRequest,
      TagProto.GetTagResponse,
      { id },
    );
  }

  async createTag(data: TagProto.CreateTagRequest): Promise<TagProto.CreateTagResponse> {
    return this.sendProtobufTyped<TagProto.CreateTagRequest, TagProto.CreateTagResponse>(
      'content.tags.create.proto',
      TagProto.CreateTagRequest,
      TagProto.CreateTagResponse,
      data,
    );
  }

  async updateTag(id: string, data: Omit<TagProto.UpdateTagRequest, 'id'>): Promise<TagProto.UpdateTagResponse> {
    return this.sendProtobufTyped<TagProto.UpdateTagRequest, TagProto.UpdateTagResponse>(
      'content.tags.update.proto',
      TagProto.UpdateTagRequest,
      TagProto.UpdateTagResponse,
      { id, ...data },
    );
  }

  async deleteTag(id: string): Promise<TagProto.DeleteTagResponse> {
    return this.sendProtobufTyped<TagProto.DeleteTagRequest, TagProto.DeleteTagResponse>(
      'content.tags.delete.proto',
      TagProto.DeleteTagRequest,
      TagProto.DeleteTagResponse,
      { id },
    );
  }

  // ============ IMAGE OPERATIONS ============

  async listImages(organizerId: number, limit: number, offset: number): Promise<ImageProto.ListImagesResponse> {
    return this.sendProtobufTyped<ImageProto.ListImagesRequest, ImageProto.ListImagesResponse>(
      'content.images.list.proto',
      ImageProto.ListImagesRequest,
      ImageProto.ListImagesResponse,
      { organizerId, limit, offset },
    );
  }

  async getImage(id: string): Promise<ImageProto.GetImageResponse> {
    return this.sendProtobufTyped<ImageProto.GetImageRequest, ImageProto.GetImageResponse>(
      'content.images.get.proto',
      ImageProto.GetImageRequest,
      ImageProto.GetImageResponse,
      { id },
    );
  }

  async updateImage(id: string, data: Omit<ImageProto.UpdateImageRequest, 'id'>): Promise<ImageProto.UpdateImageResponse> {
    return this.sendProtobufTyped<ImageProto.UpdateImageRequest, ImageProto.UpdateImageResponse>(
      'content.images.update.proto',
      ImageProto.UpdateImageRequest,
      ImageProto.UpdateImageResponse,
      { id, ...data },
    );
  }

  async deleteImage(id: string): Promise<ImageProto.DeleteImageResponse> {
    return this.sendProtobufTyped<ImageProto.DeleteImageRequest, ImageProto.DeleteImageResponse>(
      'content.images.delete.proto',
      ImageProto.DeleteImageRequest,
      ImageProto.DeleteImageResponse,
      { id },
    );
  }

  async uploadImage(data: {
    organizerId: number;
    filename: string;
    imageData: Uint8Array;
  }): Promise<ImageProto.UploadImageResponse> {
    return this.sendProtobufTyped<ImageProto.UploadImageRequest, ImageProto.UploadImageResponse>(
      'content.images.upload.proto',
      ImageProto.UploadImageRequest,
      ImageProto.UploadImageResponse,
      {
        organizerId: data.organizerId,
        filename: data.filename,
        imageData: data.imageData,
        altText: {},
      },
    );
  }

  // ============ COLLECTION OPERATIONS ============

  async listCollections(
    organizerId: number,
    limit: number = 10,
    offset: number = 0,
    status?: string,
    parentId?: string
  ): Promise<CollectionProto.ListCollectionsResponse> {
    return this.sendProtobufTyped<CollectionProto.ListCollectionsRequest, CollectionProto.ListCollectionsResponse>(
      'content.collections.list.proto',
      CollectionProto.ListCollectionsRequest,
      CollectionProto.ListCollectionsResponse,
      {
        organizerId,
        limit,
        offset,
        status,
        parentId,
      },
    );
  }

  async getCollection(id: string): Promise<CollectionProto.GetCollectionResponse> {
    return this.sendProtobufTyped<CollectionProto.GetCollectionRequest, CollectionProto.GetCollectionResponse>(
      'content.collections.get.proto',
      CollectionProto.GetCollectionRequest,
      CollectionProto.GetCollectionResponse,
      { id },
    );
  }

  async createCollection(data: CollectionProto.CreateCollectionRequest): Promise<CollectionProto.CreateCollectionResponse> {
    return this.sendProtobufTyped<CollectionProto.CreateCollectionRequest, CollectionProto.CreateCollectionResponse>(
      'content.collections.create.proto',
      CollectionProto.CreateCollectionRequest,
      CollectionProto.CreateCollectionResponse,
      data,
    );
  }

  async updateCollection(id: string, data: Omit<CollectionProto.UpdateCollectionRequest, 'id'>): Promise<CollectionProto.UpdateCollectionResponse> {
    return this.sendProtobufTyped<CollectionProto.UpdateCollectionRequest, CollectionProto.UpdateCollectionResponse>(
      'content.collections.update.proto',
      CollectionProto.UpdateCollectionRequest,
      CollectionProto.UpdateCollectionResponse,
      { id, ...data },
    );
  }

  async deleteCollection(id: string): Promise<CollectionProto.DeleteCollectionResponse> {
    return this.sendProtobufTyped<CollectionProto.DeleteCollectionRequest, CollectionProto.DeleteCollectionResponse>(
      'content.collections.delete.proto',
      CollectionProto.DeleteCollectionRequest,
      CollectionProto.DeleteCollectionResponse,
      { id },
    );
  }

  // ============ ORGANIZER SETTINGS OPERATIONS ============

  async getOrganizerSettings(orgSlug: string): Promise<OrganizerSettingsProto.GetOrganizerSettingsResponse> {
    return this.sendProtobufTyped<OrganizerSettingsProto.GetOrganizerSettingsRequest, OrganizerSettingsProto.GetOrganizerSettingsResponse>(
      'cms.organizer.settings.get.proto',
      OrganizerSettingsProto.GetOrganizerSettingsRequest,
      OrganizerSettingsProto.GetOrganizerSettingsResponse,
      { orgSlug },
    );
  }

  async updateOrganizerSettings(orgSlug: string, settingsDataJson: string): Promise<OrganizerSettingsProto.UpdateOrganizerSettingsResponse> {
    return this.sendProtobufTyped<OrganizerSettingsProto.UpdateOrganizerSettingsRequest, OrganizerSettingsProto.UpdateOrganizerSettingsResponse>(
      'cms.organizer.settings.update.proto',
      OrganizerSettingsProto.UpdateOrganizerSettingsRequest,
      OrganizerSettingsProto.UpdateOrganizerSettingsResponse,
      { orgSlug, settingsDataJson },
    );
  }
}
