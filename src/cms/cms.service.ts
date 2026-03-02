import { Injectable, Inject, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { Observable, timeout, catchError, throwError, from } from 'rxjs';
// Import ts-proto generated types directly
import * as ArticleProto from './generated/v1/cms/article';
import * as PageProto from './generated/v1/cms/page';
import * as TagProto from './generated/v1/cms/tag';
import * as ImageProto from './generated/v1/cms/image';
import * as CollectionProto from './generated/v1/cms/collection';

// Import non-migrated types from old proto-types (for methods not yet migrated)
import {
  ListFeaturedArticlesRequest,
  ListFeaturedArticlesResponse,
  ListArticlesByTypeRequest,
  ListArticlesByTypeResponse,
  ListRelatedArticlesRequest,
  ListRelatedArticlesResponse,
  GetTagBySlugRequest,
  GetTagBySlugResponse,
  GetTagHierarchyRequest,
  GetTagHierarchyResponse,
  GetTagChildrenRequest,
  GetTagChildrenResponse,
  GetCollectionChildrenRequest,
  GetCollectionChildrenResponse,
  ListCollectionMediaRequest,
  ListCollectionMediaResponse,
  AddMediaToCollectionRequest,
  AddMediaToCollectionResponse,
  RemoveMediaFromCollectionRequest,
  RemoveMediaFromCollectionResponse,
} from './proto-types';

import { CMS_SERVICE } from './cms.constants';
import { CmsProtobufService } from './cms-protobuf.service';

@Injectable()
export class CmsService {
  private readonly logger = new Logger(CmsService.name);
  private readonly requestTimeout = 10000; // 10 seconds

  constructor(
    @Inject(CMS_SERVICE) private readonly cmsClient: ClientProxy,
    private readonly cmsProtobufService: CmsProtobufService,
  ) {}

  // ============ ARTICLE OPERATIONS ============

  listArticles(request: ArticleProto.ListArticlesRequest): Observable<ArticleProto.ListArticlesResponse> {
    return from(
      this.cmsProtobufService.listArticles(
        request.organizerId,
        request.status || '',
        request.limit,
        request.offset,
      )
    ).pipe(
      timeout(this.requestTimeout),
      catchError((error) => {
        this.logger.error('Failed to list articles', error);
        return throwError(() => error);
      }),
    );
  }

  getArticle(request: ArticleProto.GetArticleRequest): Observable<ArticleProto.GetArticleResponse> {
    return from(
      this.cmsProtobufService.getArticle(request.id)
    ).pipe(
      timeout(this.requestTimeout),
      catchError((error) => {
        this.logger.error('Failed to get article', error);
        return throwError(() => error);
      }),
    );
  }

  createArticle(request: ArticleProto.CreateArticleRequest): Observable<ArticleProto.CreateArticleResponse> {
    return from(
      this.cmsProtobufService.createArticle(request)
    ).pipe(
      timeout(this.requestTimeout),
      catchError((error) => {
        this.logger.error('Failed to create article', error);
        return throwError(() => error);
      }),
    );
  }

  updateArticle(request: ArticleProto.UpdateArticleRequest): Observable<ArticleProto.UpdateArticleResponse> {
    return from(
      this.cmsProtobufService.updateArticle(request.id, request)
    ).pipe(
      timeout(this.requestTimeout),
      catchError((error) => {
        this.logger.error('Failed to update article', error);
        return throwError(() => error);
      }),
    );
  }

  deleteArticle(request: ArticleProto.DeleteArticleRequest): Observable<ArticleProto.DeleteArticleResponse> {
    return from(
      this.cmsProtobufService.deleteArticle(request.id)
    ).pipe(
      timeout(this.requestTimeout),
      catchError((error) => {
        this.logger.error('Failed to delete article', error);
        return throwError(() => error);
      }),
    );
  }

  publishArticle(request: ArticleProto.PublishArticleRequest): Observable<ArticleProto.PublishArticleResponse> {
    return from(
      this.cmsProtobufService.publishArticle(request.id, request.publishDate)
    ).pipe(
      timeout(this.requestTimeout),
      catchError((error) => {
        this.logger.error('Failed to publish article', error);
        return throwError(() => error);
      }),
    );
  }

  unpublishArticle(request: ArticleProto.UnpublishArticleRequest): Observable<ArticleProto.UnpublishArticleResponse> {
    return from(
      this.cmsProtobufService.unpublishArticle(request.id)
    ).pipe(
      timeout(this.requestTimeout),
      catchError((error) => {
        this.logger.error('Failed to unpublish article', error);
        return throwError(() => error);
      }),
    );
  }

  listFeaturedArticles(request: ListFeaturedArticlesRequest): Observable<ListFeaturedArticlesResponse> {
    return this.cmsClient
      .send<ListFeaturedArticlesResponse>('content.articles.listFeatured.proto', request)
      .pipe(
        timeout(this.requestTimeout),
        catchError((error) => {
          this.logger.error('Failed to list featured articles', error);
          return throwError(() => error);
        }),
      );
  }

  listArticlesByType(request: ListArticlesByTypeRequest): Observable<ListArticlesByTypeResponse> {
    return this.cmsClient
      .send<ListArticlesByTypeResponse>('content.articles.listByType.proto', request)
      .pipe(
        timeout(this.requestTimeout),
        catchError((error) => {
          this.logger.error('Failed to list articles by type', error);
          return throwError(() => error);
        }),
      );
  }

  listRelatedArticles(request: ListRelatedArticlesRequest): Observable<ListRelatedArticlesResponse> {
    return this.cmsClient
      .send<ListRelatedArticlesResponse>('content.articles.listRelated.proto', request)
      .pipe(
        timeout(this.requestTimeout),
        catchError((error) => {
          this.logger.error('Failed to list related articles', error);
          return throwError(() => error);
        }),
      );
  }

  // ============ PAGE OPERATIONS ============

  listPages(request: PageProto.ListPagesRequest): Observable<PageProto.ListPagesResponse> {
    return from(
      this.cmsProtobufService.listPages(
        request.organizerId,
        request.status || '',
        request.limit,
        request.offset,
      )
    ).pipe(
      timeout(this.requestTimeout),
      catchError((error) => {
        this.logger.error('Failed to list pages', error);
        return throwError(() => error);
      }),
    );
  }

  getPage(request: PageProto.GetPageRequest): Observable<PageProto.GetPageResponse> {
    return from(this.cmsProtobufService.getPage(request.id)).pipe(
      timeout(this.requestTimeout),
      catchError((error) => {
        this.logger.error('Failed to get page', error);
        return throwError(() => error);
      }),
    );
  }

  createPage(request: PageProto.CreatePageRequest): Observable<PageProto.CreatePageResponse> {
    return from(this.cmsProtobufService.createPage(request)).pipe(
      timeout(this.requestTimeout),
      catchError((error) => {
        this.logger.error('Failed to create page', error);
        return throwError(() => error);
      }),
    );
  }

  updatePage(request: PageProto.UpdatePageRequest): Observable<PageProto.UpdatePageResponse> {
    return from(
      this.cmsProtobufService.updatePage(request.id, request)
    ).pipe(
      timeout(this.requestTimeout),
      catchError((error) => {
        this.logger.error('Failed to update page', error);
        return throwError(() => error);
      }),
    );
  }

  deletePage(request: PageProto.DeletePageRequest): Observable<PageProto.DeletePageResponse> {
    return from(this.cmsProtobufService.deletePage(request.id)).pipe(
      timeout(this.requestTimeout),
      catchError((error) => {
        this.logger.error('Failed to delete page', error);
        return throwError(() => error);
      }),
    );
  }

  publishPage(request: PageProto.PublishPageRequest): Observable<PageProto.PublishPageResponse> {
    return from(
      this.cmsProtobufService.publishPage(request.id, request.publishDate)
    ).pipe(
      timeout(this.requestTimeout),
      catchError((error) => {
        this.logger.error('Failed to publish page', error);
        return throwError(() => error);
      }),
    );
  }

  unpublishPage(request: PageProto.UnpublishPageRequest): Observable<PageProto.UnpublishPageResponse> {
    return from(this.cmsProtobufService.unpublishPage(request.id)).pipe(
      timeout(this.requestTimeout),
      catchError((error) => {
        this.logger.error('Failed to unpublish page', error);
        return throwError(() => error);
      }),
    );
  }

  // ============ TAG OPERATIONS ============

  listTags(request: TagProto.ListTagsRequest): Observable<TagProto.ListTagsResponse> {
    return from(
      this.cmsProtobufService.listTags(request.organizerId, request.status, request.limit, request.offset)
    ).pipe(
      timeout(this.requestTimeout),
      catchError((error) => {
        this.logger.error('Failed to list tags', error);
        return throwError(() => error);
      }),
    );
  }

  getTag(request: TagProto.GetTagRequest): Observable<TagProto.GetTagResponse> {
    return from(
      this.cmsProtobufService.getTag(request.id)
    ).pipe(
      timeout(this.requestTimeout),
      catchError((error) => {
        this.logger.error('Failed to get tag', error);
        return throwError(() => error);
      }),
    );
  }

  getTagBySlug(request: GetTagBySlugRequest): Observable<GetTagBySlugResponse> {
    return this.cmsClient
      .send<GetTagBySlugResponse>('content.tags.getBySlug.proto', request)
      .pipe(
        timeout(this.requestTimeout),
        catchError((error) => {
          this.logger.error('Failed to get tag by slug', error);
          return throwError(() => error);
        }),
      );
  }

  getTagHierarchy(request: GetTagHierarchyRequest): Observable<GetTagHierarchyResponse> {
    return this.cmsClient
      .send<GetTagHierarchyResponse>('content.tags.getHierarchy.proto', request)
      .pipe(
        timeout(this.requestTimeout),
        catchError((error) => {
          this.logger.error('Failed to get tag hierarchy', error);
          return throwError(() => error);
        }),
      );
  }

  getTagChildren(request: GetTagChildrenRequest): Observable<GetTagChildrenResponse> {
    return this.cmsClient
      .send<GetTagChildrenResponse>('content.tags.getChildren.proto', request)
      .pipe(
        timeout(this.requestTimeout),
        catchError((error) => {
          this.logger.error('Failed to get tag children', error);
          return throwError(() => error);
        }),
      );
  }

  createTag(request: TagProto.CreateTagRequest): Observable<TagProto.CreateTagResponse> {
    return from(
      this.cmsProtobufService.createTag(request)
    ).pipe(
      timeout(this.requestTimeout),
      catchError((error) => {
        this.logger.error('Failed to create tag', error);
        return throwError(() => error);
      }),
    );
  }

  updateTag(request: TagProto.UpdateTagRequest): Observable<TagProto.UpdateTagResponse> {
    const { id, ...data } = request;
    return from(
      this.cmsProtobufService.updateTag(id, data)
    ).pipe(
      timeout(this.requestTimeout),
      catchError((error) => {
        this.logger.error('Failed to update tag', error);
        return throwError(() => error);
      }),
    );
  }

  deleteTag(request: TagProto.DeleteTagRequest): Observable<TagProto.DeleteTagResponse> {
    return from(
      this.cmsProtobufService.deleteTag(request.id)
    ).pipe(
      timeout(this.requestTimeout),
      catchError((error) => {
        this.logger.error('Failed to delete tag', error);
        return throwError(() => error);
      }),
    );
  }

  // ============ IMAGE OPERATIONS ============

  listImages(request: ImageProto.ListImagesRequest): Observable<ImageProto.ListImagesResponse> {
    return from(
      this.cmsProtobufService.listImages(request.organizerId, request.limit, request.offset)
    ).pipe(
      timeout(this.requestTimeout),
      catchError((error) => {
        this.logger.error('Failed to list images', error);
        return throwError(() => error);
      }),
    );
  }

  getImage(request: ImageProto.GetImageRequest): Observable<ImageProto.GetImageResponse> {
    return from(
      this.cmsProtobufService.getImage(request.id)
    ).pipe(
      timeout(this.requestTimeout),
      catchError((error) => {
        this.logger.error('Failed to get image', error);
        return throwError(() => error);
      }),
    );
  }

  createImage(request: ImageProto.CreateImageRequest): Observable<ImageProto.CreateImageResponse> {
    return this.cmsClient
      .send<ImageProto.CreateImageResponse>('content.images.create.proto', request)
      .pipe(
        timeout(this.requestTimeout),
        catchError((error) => {
          this.logger.error('Failed to create image', error);
          return throwError(() => error);
        }),
      );
  }

  updateImage(request: ImageProto.UpdateImageRequest): Observable<ImageProto.UpdateImageResponse> {
    return from(
      this.cmsProtobufService.updateImage(request.id, request)
    ).pipe(
      timeout(this.requestTimeout),
      catchError((error) => {
        this.logger.error('Failed to update image', error);
        return throwError(() => error);
      }),
    );
  }

  deleteImage(request: ImageProto.DeleteImageRequest): Observable<ImageProto.DeleteImageResponse> {
    return from(
      this.cmsProtobufService.deleteImage(request.id)
    ).pipe(
      timeout(this.requestTimeout),
      catchError((error) => {
        this.logger.error('Failed to delete image', error);
        return throwError(() => error);
      }),
    );
  }

  /**
   * Upload image file (multipart upload)
   * @param data Image file data with metadata
   */
  uploadImage(data: {
    file_name: string;
    file_data: Buffer;
    content_type: string;
    alt_text?: { en: string };
    organizer_id: number;
  }) {
    return from(
      this.cmsProtobufService.uploadImage({
        organizerId: data.organizer_id,
        filename: data.file_name,
        imageData: data.file_data,
      }),
    );
  }

  // ============ COLLECTION OPERATIONS ============

  listCollections(request: CollectionProto.ListCollectionsRequest): Observable<CollectionProto.ListCollectionsResponse> {
    return from(
      this.cmsProtobufService.listCollections(
        request.organizerId,
        request.limit,
        request.offset,
        request.status,
        request.parentId
      )
    ).pipe(
      timeout(this.requestTimeout),
      catchError((error) => {
        this.logger.error('Failed to list collections', error);
        return throwError(() => error);
      }),
    );
  }

  getCollection(request: CollectionProto.GetCollectionRequest): Observable<CollectionProto.GetCollectionResponse> {
    return from(
      this.cmsProtobufService.getCollection(request.id)
    ).pipe(
      timeout(this.requestTimeout),
      catchError((error) => {
        this.logger.error('Failed to get collection', error);
        return throwError(() => error);
      }),
    );
  }

  getCollectionChildren(request: GetCollectionChildrenRequest): Observable<GetCollectionChildrenResponse> {
    return this.cmsClient
      .send<GetCollectionChildrenResponse>('content.collections.getChildren.proto', request)
      .pipe(
        timeout(this.requestTimeout),
        catchError((error) => {
          this.logger.error('Failed to get collection children', error);
          return throwError(() => error);
        }),
      );
  }

  createCollection(request: CollectionProto.CreateCollectionRequest): Observable<CollectionProto.CreateCollectionResponse> {
    return from(
      this.cmsProtobufService.createCollection(request)
    ).pipe(
      timeout(this.requestTimeout),
      catchError((error) => {
        this.logger.error('Failed to create collection', error);
        return throwError(() => error);
      }),
    );
  }

  updateCollection(request: CollectionProto.UpdateCollectionRequest): Observable<CollectionProto.UpdateCollectionResponse> {
    return from(
      this.cmsProtobufService.updateCollection(request.id, request)
    ).pipe(
      timeout(this.requestTimeout),
      catchError((error) => {
        this.logger.error('Failed to update collection', error);
        return throwError(() => error);
      }),
    );
  }

  deleteCollection(request: CollectionProto.DeleteCollectionRequest): Observable<CollectionProto.DeleteCollectionResponse> {
    return from(
      this.cmsProtobufService.deleteCollection(request.id)
    ).pipe(
      timeout(this.requestTimeout),
      catchError((error) => {
        this.logger.error('Failed to delete collection', error);
        return throwError(() => error);
      }),
    );
  }

  listCollectionMedia(request: ListCollectionMediaRequest): Observable<ListCollectionMediaResponse> {
    return this.cmsClient
      .send<ListCollectionMediaResponse>('content.collections.listMedia.proto', request)
      .pipe(
        timeout(this.requestTimeout),
        catchError((error) => {
          this.logger.error('Failed to list collection media', error);
          return throwError(() => error);
        }),
      );
  }

  addMediaToCollection(request: AddMediaToCollectionRequest): Observable<AddMediaToCollectionResponse> {
    return this.cmsClient
      .send<AddMediaToCollectionResponse>('content.collections.addMedia.proto', request)
      .pipe(
        timeout(this.requestTimeout),
        catchError((error) => {
          this.logger.error('Failed to add media to collection', error);
          return throwError(() => error);
        }),
      );
  }

  removeMediaFromCollection(request: RemoveMediaFromCollectionRequest): Observable<RemoveMediaFromCollectionResponse> {
    return this.cmsClient
      .send<RemoveMediaFromCollectionResponse>('content.collections.removeMedia.proto', request)
      .pipe(
        timeout(this.requestTimeout),
        catchError((error) => {
          this.logger.error('Failed to remove media from collection', error);
          return throwError(() => error);
        }),
      );
  }
}
