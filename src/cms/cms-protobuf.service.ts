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

// Legacy imports (keeping for backward compatibility during migration)
import {
  ListPagesResponse,
  GetPageResponse,
  CreatePageResponse,
  UpdatePageResponse,
  DeletePageResponse,
  PublishPageResponse,
  UnpublishPageResponse,
} from './proto-types';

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
   * Send a protobuf-encoded message via NATS and decode the response
   */
  async sendProtobuf<TResponse>(
    pattern: string,
    requestTypeName: string,
    responseTypeName: string,
    data: any,
  ): Promise<TResponse> {
    // Get message types
    const RequestType = this.getMessageType(requestTypeName);
    const ResponseType = this.getMessageType(responseTypeName);

    // Encode request to protobuf
    const requestMessage = RequestType.create(data);
    const requestBuffer = RequestType.encode(requestMessage).finish();

    try {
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

      // Decode response from protobuf
      const responseMessage = ResponseType.decode(new Uint8Array(response.data));
      return ResponseType.toObject(responseMessage, {
        longs: String,
        enums: String,
        bytes: String,
        defaults: true,
        arrays: true,
        objects: true,
        oneofs: true,
      }) as TResponse;
    } catch (error) {
      console.error(`Protobuf NATS error for ${pattern}:`, error);
      throw error;
    }
  }

  /**
   * Send a protobuf-encoded message via NATS using ts-proto generated codecs
   * This provides type safety and automatic field name conversion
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
  async listPages(organizerId: number, status: string, limit: number, offset: number): Promise<ListPagesResponse> {
    return this.sendProtobuf<ListPagesResponse>(
      'content.pages.list.proto',
      'hotel.cms.v1.ListPagesRequest',
      'hotel.cms.v1.ListPagesResponse',
      {
        organizer_id: organizerId,
        status: status || undefined,
        limit,
        offset,
      },
    );
  }

  /**
   * Get page by ID with protobuf encoding
   */
  async getPage(id: string): Promise<GetPageResponse> {
    return this.sendProtobuf<GetPageResponse>(
      'content.pages.get.proto',
      'hotel.cms.v1.GetPageRequest',
      'hotel.cms.v1.GetPageResponse',
      { id },
    );
  }

  /**
   * Create page with protobuf encoding
   */
  async createPage(data: any): Promise<CreatePageResponse> {
    return this.sendProtobuf<CreatePageResponse>(
      'content.pages.create.proto',
      'hotel.cms.v1.CreatePageRequest',
      'hotel.cms.v1.CreatePageResponse',
      data,
    );
  }

  /**
   * Update page with protobuf encoding
   */
  async updatePage(id: string, data: any): Promise<UpdatePageResponse> {
    return this.sendProtobuf<UpdatePageResponse>(
      'content.pages.update.proto',
      'hotel.cms.v1.UpdatePageRequest',
      'hotel.cms.v1.UpdatePageResponse',
      { id, ...data },
    );
  }

  /**
   * Delete page with protobuf encoding
   */
  async deletePage(id: string): Promise<DeletePageResponse> {
    return this.sendProtobuf<DeletePageResponse>(
      'content.pages.delete.proto',
      'hotel.cms.v1.DeletePageRequest',
      'hotel.cms.v1.DeletePageResponse',
      { id },
    );
  }

  /**
   * Publish page with protobuf encoding
   */
  async publishPage(id: string, publishDate?: string): Promise<PublishPageResponse> {
    return this.sendProtobuf<PublishPageResponse>(
      'content.pages.publish.proto',
      'hotel.cms.v1.PublishPageRequest',
      'hotel.cms.v1.PublishPageResponse',
      { id, publish_date: publishDate },
    );
  }

  /**
   * Unpublish page with protobuf encoding
   */
  async unpublishPage(id: string): Promise<UnpublishPageResponse> {
    return this.sendProtobuf<UnpublishPageResponse>(
      'content.pages.unpublish.proto',
      'hotel.cms.v1.UnpublishPageRequest',
      'hotel.cms.v1.UnpublishPageResponse',
      { id },
    );
  }

  // ============ ARTICLE OPERATIONS ============

  async listArticles(organizerId: number, status: string, limit: number, offset: number): Promise<any> {
    return this.sendProtobuf(
      'content.articles.list.proto',
      'hotel.cms.v1.ListArticlesRequest',
      'hotel.cms.v1.ListArticlesResponse',
      { organizer_id: organizerId, status: status || undefined, limit, offset },
    );
  }

  async getArticle(id: string): Promise<any> {
    return this.sendProtobuf(
      'content.articles.get.proto',
      'hotel.cms.v1.GetArticleRequest',
      'hotel.cms.v1.GetArticleResponse',
      { id },
    );
  }

  async createArticle(data: any): Promise<any> {
    return this.sendProtobuf(
      'content.articles.create.proto',
      'hotel.cms.v1.CreateArticleRequest',
      'hotel.cms.v1.CreateArticleResponse',
      data,
    );
  }

  async updateArticle(id: string, data: any): Promise<any> {
    return this.sendProtobuf(
      'content.articles.update.proto',
      'hotel.cms.v1.UpdateArticleRequest',
      'hotel.cms.v1.UpdateArticleResponse',
      { id, ...data },
    );
  }

  async deleteArticle(id: string): Promise<any> {
    return this.sendProtobuf(
      'content.articles.delete.proto',
      'hotel.cms.v1.DeleteArticleRequest',
      'hotel.cms.v1.DeleteArticleResponse',
      { id },
    );
  }

  async publishArticle(id: string, publishDate?: string): Promise<any> {
    return this.sendProtobuf(
      'content.articles.publish.proto',
      'hotel.cms.v1.PublishArticleRequest',
      'hotel.cms.v1.PublishArticleResponse',
      { id, publish_date: publishDate },
    );
  }

  async unpublishArticle(id: string): Promise<any> {
    return this.sendProtobuf(
      'content.articles.unpublish.proto',
      'hotel.cms.v1.UnpublishArticleRequest',
      'hotel.cms.v1.UnpublishArticleResponse',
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

  async listImages(organizerId: number, limit: number, offset: number): Promise<any> {
    return this.sendProtobuf(
      'content.images.list.proto',
      'hotel.cms.v1.ListImagesRequest',
      'hotel.cms.v1.ListImagesResponse',
      { organizer_id: organizerId, limit, offset },
    );
  }

  async getImage(id: string): Promise<any> {
    return this.sendProtobuf(
      'content.images.get.proto',
      'hotel.cms.v1.GetImageRequest',
      'hotel.cms.v1.GetImageResponse',
      { id },
    );
  }

  async updateImage(id: string, data: any): Promise<any> {
    return this.sendProtobuf(
      'content.images.update.proto',
      'hotel.cms.v1.UpdateImageRequest',
      'hotel.cms.v1.UpdateImageResponse',
      { id, ...data },
    );
  }

  async deleteImage(id: string): Promise<any> {
    return this.sendProtobuf(
      'content.images.delete.proto',
      'hotel.cms.v1.DeleteImageRequest',
      'hotel.cms.v1.DeleteImageResponse',
      { id },
    );
  }

  // ============ COLLECTION OPERATIONS ============

  async listCollections(organizerId: number): Promise<any> {
    return this.sendProtobuf(
      'content.collections.list.proto',
      'hotel.cms.v1.ListCollectionsRequest',
      'hotel.cms.v1.ListCollectionsResponse',
      { organizer_id: organizerId },
    );
  }

  async getCollection(id: string): Promise<any> {
    return this.sendProtobuf(
      'content.collections.get.proto',
      'hotel.cms.v1.GetCollectionRequest',
      'hotel.cms.v1.GetCollectionResponse',
      { id },
    );
  }

  async createCollection(data: any): Promise<any> {
    return this.sendProtobuf(
      'content.collections.create.proto',
      'hotel.cms.v1.CreateCollectionRequest',
      'hotel.cms.v1.CreateCollectionResponse',
      data,
    );
  }

  async updateCollection(id: string, data: any): Promise<any> {
    return this.sendProtobuf(
      'content.collections.update.proto',
      'hotel.cms.v1.UpdateCollectionRequest',
      'hotel.cms.v1.UpdateCollectionResponse',
      { id, ...data },
    );
  }

  async deleteCollection(id: string): Promise<any> {
    return this.sendProtobuf(
      'content.collections.delete.proto',
      'hotel.cms.v1.DeleteCollectionRequest',
      'hotel.cms.v1.DeleteCollectionResponse',
      { id },
    );
  }
}
